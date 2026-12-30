// The life of an order, and who may move it. Every change of a status goes through here.
//
//   pending -> confirmed -> preparing -> ready -> on_the_way -> delivered
//
// A restaurant may skip steps (small dishes are ready at once) but not go back. A rider can take an
// order from "confirmed" on and picks it up when it is there. Cancelling ends an order at any step.
const { query, pool } = require('../config/db');
const { orderChanged } = require('./live');
const { orderMoved, riderLeft } = require('./push');

const KITCHEN = ['pending', 'confirmed', 'preparing', 'ready'];
const RESTAURANT = {
  confirmed: ['pending'],
  preparing: ['pending', 'confirmed'],
  ready: ['pending', 'confirmed', 'preparing'],
  cancelled: KITCHEN,
};
const WITH_RIDER = ['confirmed', 'preparing', 'ready', 'on_the_way']; // while a rider has it
const MAX_DELIVERIES = 3; // more at once and the food gets cold

class FlowError extends Error {}

/** update('column = $2', 'order_id = $1', [...]) */
const update = async (set, where, params) => {
  const { rows: [order] } = await query(`UPDATE Orders SET ${set}, updated_at = CURRENT_TIMESTAMP WHERE ${where} RETURNING *`, params);
  if (order) orderChanged(order);
  return order;
};
const NAMES = { pending: 'waiting', confirmed: 'accepted', preparing: 'being cooked', ready: 'ready', on_the_way: 'on its way', delivered: 'delivered', cancelled: 'cancelled' };
const already = (order) => new FlowError(`This order is already ${NAMES[order.order_status]} and can no longer be changed that way`);

const setStatus = "order_status = $2::text, cancelled_by = CASE WHEN $2::text = 'cancelled' THEN $3::text END, cancel_reason = CASE WHEN $2::text = 'cancelled' THEN $4::text END";

/** The restaurant accepts, cooks, finishes or refuses. `order` is the order as it was. */
const moveByRestaurant = async (order, status, reason) => {
  const from = RESTAURANT[status];
  if (!from) throw new FlowError('A restaurant cannot set this status');
  if (status !== 'cancelled' && !order.placed) throw new FlowError('This order has not been paid yet');
  const moved = await update(setStatus, 'order_id = $1 AND order_status = ANY($5)', [order.order_id, status, 'restaurant', reason, from]);
  if (!moved) {
    if (order.order_status === status) return order;
    throw already(order);
  }
  orderMoved(moved, order.order_status);
  return moved;
};

/** The office can correct anything */
const moveByOffice = async (order, status, reason) => {
  const moved = await update(setStatus, 'order_id = $1', [order.order_id, status, 'office', reason]);
  orderMoved(moved, order.order_status);
  return moved;
};

/** Customers can change their mind until the restaurant accepts */
const cancelByCustomer = async (order) => {
  const moved = await update("order_status = 'cancelled', cancelled_by = 'customer'", "order_id = $1 AND order_status = 'pending'", [order.order_id]);
  if (!moved) throw new FlowError(order.order_status === 'cancelled' ? 'This order is already cancelled' : 'The restaurant has already accepted this order. Please call them.');
  return moved;
};

/** One statement takes the order, so of two riders only one gets it; the lock stops one rider from taking too many at once */
const acceptByRider = async (orderId, riderId) => {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    await db.query('SELECT 1 FROM Riders WHERE rider_id = $1 FOR UPDATE', [riderId]);
    const taken = await take(db, orderId, riderId);
    await db.query('COMMIT');
    orderChanged(taken);
    return taken;
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  } finally {
    db.release();
  }
};
const take = async (db, orderId, riderId) => {
  const { rows: [{ count }] } = await db.query('SELECT COUNT(*)::int AS count FROM Orders WHERE rider_id = $1 AND order_status = ANY($2)', [riderId, WITH_RIDER]);
  if (count >= MAX_DELIVERIES) throw new FlowError(`You have ${count} deliveries. Finish one first.`);
  const { rows: [taken] } = await db.query(
    `UPDATE Orders SET rider_id = $1, updated_at = CURRENT_TIMESTAMP
     WHERE order_id = $2 AND rider_id IS NULL AND placed AND order_status IN ('confirmed', 'preparing', 'ready') RETURNING *`,
    [riderId, orderId]
  );
  if (!taken) throw new FlowError('Another rider was faster, or the order was cancelled');
  return taken;
};

/** Something came up before the food was picked up: the order goes back to the others */
const releaseByRider = async (orderId, riderId) => {
  const released = await update("rider_id = NULL", "order_id = $1 AND rider_id = $2 AND order_status IN ('confirmed', 'preparing', 'ready')", [orderId, riderId]);
  if (!released) throw new FlowError('You can only give back a delivery before you pick it up');
  riderLeft(released);
  return released;
};

const pickUpByRider = async (orderId, riderId) => {
  const { rows: [order] } = await query('SELECT * FROM Orders WHERE order_id = $1 AND rider_id = $2', [orderId, riderId]);
  const moved = await update("order_status = 'on_the_way'", "order_id = $1 AND rider_id = $2 AND order_status IN ('confirmed', 'preparing', 'ready')", [orderId, riderId]);
  if (!moved) throw new FlowError(order ? already(order).message : 'This delivery is not yours');
  orderMoved(moved, order.order_status);
  return moved;
};

const deliverByRider = async (orderId, riderId) => {
  const moved = await update("order_status = 'delivered'", "order_id = $1 AND rider_id = $2 AND order_status = 'on_the_way'", [orderId, riderId]);
  if (!moved) throw new FlowError('Pick the order up before you deliver it');
  orderMoved(moved, 'on_the_way');
  return moved;
};

module.exports = { FlowError, WITH_RIDER, moveByRestaurant, moveByOffice, cancelByCustomer, acceptByRider, releaseByRider, pickUpByRider, deliverByRider };
