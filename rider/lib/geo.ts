export type Point = { latitude: number; longitude: number };

const rad = (d: number) => (d * Math.PI) / 180;
/** Straight-line distance in kilometres */
export const distance = (a: Point, b: Point) => {
  const h = Math.sin(rad(b.latitude - a.latitude) / 2) ** 2
    + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
export const kmText = (km: number) => (km < 1 ? `${Math.max(50, Math.round(km * 20) * 50)} m` : `${km.toFixed(1)} km`);

export const pointOf = (o: { latitude: number | null; longitude: number | null }): Point | null =>
  (o.latitude !== null && o.longitude !== null ? { latitude: o.latitude, longitude: o.longitude } : null);

/** The way by road, from the public OSRM service. Null when it cannot be reached. */
export const roadRoute = async (from: Point, to: Point): Promise<Point[] | null> => {
  try {
    const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${from.longitude},${from.latitude};${to.longitude},${to.latitude}?overview=full&geometries=geojson`);
    const { routes } = (await res.json()) as { routes?: { geometry: { coordinates: [number, number][] } }[] };
    return routes?.[0]?.geometry.coordinates.map(([longitude, latitude]) => ({ latitude, longitude })) ?? null;
  } catch {
    return null;
  }
};
