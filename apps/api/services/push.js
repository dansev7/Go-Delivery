// Notifications on phones, sent through Expo. Sending never delays or breaks the
// request that caused it: a notification that fails is only logged.
const axios = require('axios');
const { query } = require('../config/db');

const PUSH_URL = process.env.EXPO_PUSH_URL || 'https://exp.host/--/api/v2/push/send';
const AT_ONCE = 100; // Expo's limit for one request
const TOKEN = /^(Exponent|Expo)PushToken\[[\w-]{10,100}\]$/;

const isPushToken = (token) => typeof token === 'string' && TOKEN.test(token);

const saveToken = (userId, token) => query(
  `INSERT INTO PushTokens (token, user_id) VALUES ($1, $2)
   ON CONFLICT (token) DO UPDATE SET user_id = $2, updated_at = CURRENT_TIMESTAMP`,
  [token, userId]
);
const removeToken = (userId, token) => query('DELETE FROM PushTokens WHERE token = $1 AND user_id = $2', [token, userId]);

const send = async (tokens, message) => {
  const headers = process.env.EXPO_ACCESS_TOKEN ? { Authorization: `Bearer ${process.env.EXPO_ACCESS_TOKEN}` } : {};
  for (let i = 0; i < tokens.length; i += AT_ONCE) {
    const batch = tokens.slice(i, i + AT_ONCE);
    const { data } = await axios.post(
      PUSH_URL,
      batch.map((to) => ({ to, sound: 'default', priority: 'high', channelId: 'orders', ...message })),
      { timeout: 15000, headers }
    );
    // The app was removed from these phones
    const gone = batch.filter((_, n) => data.data?.[n]?.details?.error === 'DeviceNotRegistered');
    if (gone.length) await query('DELETE FROM PushTokens WHERE token = ANY($1)', [gone]);
    const problem = data.data?.find((ticket) => ticket.status === 'error' && ticket.details?.error !== 'DeviceNotRegistered');
    if (problem) console.error('Notification refused:', problem.message);
  }
};

const tell = async (userId, order, title, body) => {
  const { rows } = await query('SELECT token FROM PushTokens WHERE user_id = $1', [userId]);
  if (rows.length) await send(rows.map((r) => r.token), { title, body, data: { orderId: order.order_id } });
};

const tellCustomer = (order, title, body) => tell(order.customer_id, order, title, body);

// Riders on duty who are not already delivering something
const tellFreeRiders = async (order, restaurant, title = 'New delivery waiting') => {
  const { rows } = await query(
    `SELECT t.token FROM PushTokens t JOIN Riders r ON r.rider_id = t.user_id
     WHERE r.status <> 'offline'
       AND NOT EXISTS (SELECT 1 FROM Orders o WHERE o.rider_id = r.rider_id AND o.order_status IN ('confirmed', 'preparing', 'ready', 'on_the_way'))`
  );
  if (!rows.length) return;
  await send(rows.map((r) => r.token), {
    title, body: `${Number(order.delivery_fee)} Br, pick up at ${restaurant}`, data: { orderId: order.order_id },
  });
};

const announce = async (order) => {
  const { rows: [{ restaurant, rider }] } = await query(
    `SELECT r.name AS restaurant, SPLIT_PART(u.name, ' ', 1) AS rider
     FROM Restaurants r LEFT JOIN Users u ON u.user_id = $2 WHERE r.restaurant_id = $1`,
    [order.restaurant_id, order.rider_id]
  );
  switch (order.order_status) {
    case 'confirmed':
      return Promise.all([
        tellCustomer(order, 'Your order is accepted', `${restaurant} is getting it ready.`),
        order.rider_id ? null : tellFreeRiders(order, restaurant),
      ]);
    case 'ready':
      return order.rider_id
        ? tell(order.rider_id, order, `Order ${order.order_id} is ready`, `Pick it up at ${restaurant}.`)
        : tellFreeRiders(order, restaurant, 'Food is ready and waiting');
    case 'on_the_way':
      return tellCustomer(order, 'Your food is on its way', rider ? `${rider} is bringing it from ${restaurant}.` : `It left ${restaurant}.`);
    case 'delivered':
      return tellCustomer(order, 'Your food is here', `Enjoy it! You can rate ${restaurant} in the app.`);
    case 'cancelled': {
      const why = order.cancel_reason ? ` Reason: ${order.cancel_reason}.` : '';
      const money = order.payment_status === 'paid' ? ' You get all your money back.' : '';
      return Promise.all([
        order.placed ? tellCustomer(order, 'Your order was cancelled', `Your order from ${restaurant} will not come.${why}${money}`) : null,
        order.rider_id && tell(order.rider_id, order, `Order ${order.order_id} was cancelled`, 'You do not need to deliver it.'),
      ]);
    }
    default:
      return null;
  }
};

/** Call after an order moved on. `before` is its earlier status: repeating a status says nothing new. */
const orderMoved = (order, before) => {
  if (order.order_status === before) return;
  announce(order).catch((error) => console.error('Notification not sent:', error.response?.status || error.message));
};

/** A rider gave the delivery back: somebody else has to take it */
const riderLeft = async (order) => {
  try {
    const { rows: [{ name }] } = await query('SELECT name FROM Restaurants WHERE restaurant_id = $1', [order.restaurant_id]);
    await tellFreeRiders(order, name);
  } catch (error) {
    console.error('Notification not sent:', error.response?.status || error.message);
  }
};

const moneyReturned = (order) => {
  tellCustomer(order, 'Your money is back', `We returned ${Number(order.total_price)} Br for order ${order.order_id}.`)
    .catch((error) => console.error('Notification not sent:', error.response?.status || error.message));
};

const complaintSolved = (complaint) => {
  tell(complaint.customer_id, complaint, 'We answered you', complaint.answer.slice(0, 150)).catch((error) => console.error('Notification not sent:', error.response?.status || error.message));
};

module.exports = { complaintSolved, isPushToken, saveToken, removeToken, orderMoved, riderLeft, moneyReturned };
