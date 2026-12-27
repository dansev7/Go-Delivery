// Times are always shown in Ethiopia (UTC+3, no daylight saving), whatever the
// phone is set to. Ethiopians often count hours from sunrise: 7:00 AM is 1:00.
export type Clock = 'standard' | 'ethiopian';

const ZONE_MINUTES = 3 * 60;
const pad = (n: number) => String(n).padStart(2, '0');
const local = (date: Date) => new Date(date.getTime() + ZONE_MINUTES * 60000);

export const minutesOfDay = (date: Date) => {
  const d = local(date);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
};

/** 1:20 for a number of minutes after midnight */
export const clockText = (minutes: number, clock: Clock = 'standard') => {
  const m = ((Math.round(minutes) + (clock === 'ethiopian' ? 360 : 0)) % 1440 + 1440) % 1440;
  return `${((Math.floor(m / 60) + 11) % 12) + 1}:${pad(m % 60)}`;
};

/** The small word under a time */
export const partOfDay = (minutes: number, clock: Clock = 'standard') => {
  const m = ((minutes % 1440) + 1440) % 1440;
  if (clock === 'standard') return m < 720 ? 'AM' : 'PM';
  if (m < 360) return 'night';
  return m < 1080 ? 'daytime' : 'evening';
};

export const timeText = (value: string | Date, clock: Clock = 'standard') => clockText(minutesOfDay(new Date(value)), clock);

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dayNumber = (d: Date) => Math.floor(local(d).getTime() / 86400000);

/** Today, Yesterday, Friday, or 20 December */
export const dayText = (value: string | Date, now = new Date()) => {
  const date = new Date(value);
  const age = dayNumber(now) - dayNumber(date);
  const d = local(date);
  if (age === 0) return 'Today';
  if (age === 1) return 'Yesterday';
  if (age > 1 && age < 7) return DAYS[d.getUTCDay()];
  const sameYear = d.getUTCFullYear() === local(now).getUTCFullYear();
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}${sameYear ? '' : ` ${d.getUTCFullYear()}`}`;
};

/** Reads "Mon-Sun 09:00-22:00". Returns null when a restaurant wrote something else. */
export const openingHours = (value: unknown): { from: number; to: number } | null => {
  const m = typeof value === 'string' && /(\d{1,2}):(\d{2})\s*(?:-|–|to)\s*(\d{1,2}):(\d{2})/.exec(value);
  if (!m) return null;
  const from = Number(m[1]) * 60 + Number(m[2]);
  let to = Number(m[3]) * 60 + Number(m[4]);
  if (to <= from) to += 1440; // closes after midnight
  return { from, to };
};

/** 09:00 for a time field */
export const fieldTime = (minutes: number) => `${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)}`;
/** What `openingHours` reads, from two time fields */
export const everyDay = (from: string, to: string) => `Mon-Sun ${from}-${to}`;

/** Unknown hours count as open: better to show a restaurant than to hide it */
export const isOpenAt = (value: unknown, minutes: number) => {
  const hours = openingHours(value);
  return !hours || (minutes >= hours.from && minutes < hours.to) || minutes + 1440 < hours.to;
};
