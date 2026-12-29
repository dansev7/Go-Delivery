import type { Point } from '@shared/geo';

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
