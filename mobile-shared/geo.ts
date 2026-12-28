export type Point = { latitude: number; longitude: number };

const rad = (d: number) => (d * Math.PI) / 180;
/** Straight-line distance in kilometres */
export const distance = (a: Point, b: Point) => {
  const h = Math.sin(rad(b.latitude - a.latitude) / 2) ** 2
    + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
export const kmText = (km: number) => (km < 1 ? `${Math.max(50, Math.round(km * 20) * 50)} m` : `${km.toFixed(1)} km`);
