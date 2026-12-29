import { useEffect, useState } from 'react';
import * as Location from 'expo-location';
import type { Point } from '@shared/geo';

/** Where the rider is, kept up to date while the screen is open. Null without permission: everything else still works. */
export function useMyPosition() {
  const [position, setPosition] = useState<Point | null>(null);
  useEffect(() => {
    let watcher: Location.LocationSubscription | undefined;
    let closed = false;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted' || closed) return;
      const last = await Location.getLastKnownPositionAsync();
      if (last && !closed) setPosition(last.coords);
      watcher = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, distanceInterval: 30 }, ({ coords }) => setPosition(coords));
      if (closed) watcher.remove();
    })().catch(() => {});
    return () => { closed = true; watcher?.remove(); };
  }, []);
  return position;
}
