/** Both numbers, on Earth */
const validPosition = (latitude, longitude) =>
  Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;

/** Kilometres in a straight line, or null when one of the places is unknown */
const distanceKm = (a, b) => {
  if (!a || !b || !validPosition(a.latitude, a.longitude) || !validPosition(b.latitude, b.longitude)) return null;
  const rad = Math.PI / 180;
  const h = Math.sin(((b.latitude - a.latitude) * rad) / 2) ** 2
    + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(((b.longitude - a.longitude) * rad) / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(h)) * 10) / 10;
};

/** "?lat=9.01&lng=38.76" of an address, or null */
const positionOf = (q) => {
  const [latitude, longitude] = [Number(q.lat), Number(q.lng)];
  return q.lat && q.lng && validPosition(latitude, longitude) ? { latitude, longitude } : null;
};

module.exports = { distanceKm, positionOf, validPosition };
