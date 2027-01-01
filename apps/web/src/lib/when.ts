import { clockText, isOpenAt, minutesOfDay, openingHours, partOfDay } from '../../../../packages/mobile/time';
import type { Place } from './data';

export const USUAL = 45; // minutes, for a restaurant that has not said
export const nowMinutes = () => minutesOfDay(new Date());
export const takesOrders = (p: Pick<Place, 'opening_hours' | 'paused'>) => !p.paused && isOpenAt(p.opening_hours, nowMinutes());
/** 8:55 PM: when food ordered now is at the door */
export const arrival = (minutes: number | null) => { const at = nowMinutes() + (minutes || USUAL); return { time: clockText(at), part: partOfDay(at) }; };
export const arrivalText = (minutes: number | null) => { const a = arrival(minutes); return `${a.time} ${a.part}`; };
/** Open until 10 PM, opens at 9 AM, busy */
export const stateText = (p: Pick<Place, 'opening_hours' | 'paused'>) => {
  const hours = openingHours(p.opening_hours);
  const say = (m: number) => `${clockText(m)} ${partOfDay(m)}`;
  if (p.paused) return 'Too busy for new orders';
  if (!hours) return 'Open';
  return isOpenAt(p.opening_hours, nowMinutes()) ? `Open until ${say(hours.to)}` : `Opens at ${say(hours.from)}`;
};
/** Which meal people order at this time of day */
export const mealTime = (minutes = nowMinutes()) => (minutes < 300 || minutes >= 1230 ? 'night' : minutes < 630 ? 'morning' : minutes < 960 ? 'midday' : 'evening');
export const MEALS = { night: 'Late food', morning: 'Breakfast', midday: 'Lunch', evening: 'Dinner' } as const;
