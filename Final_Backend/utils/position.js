/** Both numbers, on Earth */
const validPosition = (latitude, longitude) =>
  Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;

module.exports = { validPosition };
