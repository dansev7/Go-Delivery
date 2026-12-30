// Which delivery suits a rider best, and when food will arrive. Estimates from distance, not from traffic.
const { distanceKm } = require('../utils/position');

const DETOUR = 1.35;    // roads are longer than a straight line
const KM_PER_HOUR = 20; // a motorcycle in Addis Ababa, with lights and traffic
const DOOR = 3;         // finding the gate
const minutesFor = (km) => Math.max(1, Math.round((km * DETOUR * 60) / KM_PER_HOUR));

/**
 * Near, urgent and ready food first. Without the rider's position the most urgent comes first.
 * Every rider still sees everything: the order is a suggestion, not an assignment.
 */
const bestFirst = (orders, rider, now = Date.now()) => {
  const scored = orders.map((o) => {
    const km = distanceKm(rider, o);
    const left = o.promised_at ? (new Date(o.promised_at) - now) / 60000 : 60;
    const urgent = Math.max(0, Math.min(3, (45 - left) / 15)); // from 45 minutes before the promise on
    return { order: { ...o, distance_km: km }, score: urgent + (o.order_status === 'ready' ? 1.5 : 0) + Math.min(2, Number(o.delivery_fee) / 50) - (km ?? 3) * 0.6 };
  });
  return scored.sort((a, b) => b.score - a.score).map((s) => s.order);
};

/** Minutes until the food is at the door, or null when one of the two places is unknown */
const arrivesIn = (rider, door) => {
  const km = distanceKm(rider, door);
  return km === null ? null : minutesFor(km) + DOOR;
};

module.exports = { bestFirst, arrivesIn };
