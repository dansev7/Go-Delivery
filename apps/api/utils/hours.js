// Opening hours such as "Mon-Sun 09:00-22:00", read the same way as in packages/mobile/time.ts.
// The server runs in APP_TIMEZONE, so its clock is the restaurants' clock.
const openingHours = (value) => {
  const m = typeof value === 'string' && /(\d{1,2}):(\d{2})\s*(?:-|–|to)\s*(\d{1,2}):(\d{2})/.exec(value);
  if (!m) return null;
  const from = Number(m[1]) * 60 + Number(m[2]);
  let to = Number(m[3]) * 60 + Number(m[4]);
  if (to <= from) to += 1440; // closes after midnight
  return { from, to };
};

// Unknown hours count as open
const isOpen = (value, now = new Date()) => {
  const hours = openingHours(value);
  const minutes = now.getHours() * 60 + now.getMinutes();
  return !hours || (minutes >= hours.from && minutes < hours.to) || minutes + 1440 < hours.to;
};

module.exports = { isOpen };
