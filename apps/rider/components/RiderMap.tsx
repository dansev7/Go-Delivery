import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { House, Navigation, Store } from '@shared/icons';
import { useTheme } from '@shared/theme';
import { T, useStyles } from '@shared/ui';
import { roadRoute } from '../lib/geo';
import { type Point } from '@shared/geo';

export const ADDIS_ABABA = { latitude: 9.0108, longitude: 38.7613 };
const NIGHT = [
  { elementType: 'geometry', stylers: [{ color: '#17211C' }] }, { elementType: 'labels.text.fill', stylers: [{ color: '#B2C0B6' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#101714' }] }, { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#35443B' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#1A2F44' }] }, { featureType: 'poi', stylers: [{ visibility: 'off' }] },
];

/** The rider, the restaurants around, and the road to one of them */
export function RiderMap({ me, pins, target, onPick, bottomSpace = 40 }: {
  me: Point | null; pins: (Point & { id: number; title: string; home?: boolean })[]; target?: number; onPick?: (id: number) => void; bottomSpace?: number;
}) {
  const { color, scheme } = useTheme();
  const night = scheme === 'dark'; // the map follows the theme
  const styles = useStyles();
  const map = useRef<MapView>(null);
  const [route, setRoute] = useState<Point[] | null>(null);
  const goal = pins.find((p) => p.id === target);
  // A few steps should not ask for a new route: about 100 m does
  const from = me && { latitude: Number(me.latitude.toFixed(3)), longitude: Number(me.longitude.toFixed(3)) };
  const key = from && goal ? `${from.latitude},${from.longitude},${goal.id}` : '';

  useEffect(() => {
    let current = true;
    setRoute(null);
    if (key && from && goal) roadRoute(from, goal).then((r) => { if (current) setRoute(r); });
    return () => { current = false; };
    // `key` stands for both ends of the route
  }, [key]);

  useEffect(() => {
    const points = goal ? [goal, ...(me ? [me] : [])] : [...pins, ...(me ? [me] : [])];
    if (points.length > 1) map.current?.fitToCoordinates(route ?? points, { edgePadding: { top: 130, right: 60, bottom: bottomSpace + 30, left: 60 }, animated: true });
    else if (points[0]) map.current?.animateToRegion({ ...points[0], latitudeDelta: 0.04, longitudeDelta: 0.04 });
    // Follow the plan, not every step of the rider
  }, [route, target, pins.length, Boolean(me)]);

  return (
    <MapView ref={map} style={StyleSheet.absoluteFill} initialRegion={{ ...(goal ?? me ?? ADDIS_ABABA), latitudeDelta: 0.06, longitudeDelta: 0.06 }} customMapStyle={night ? NIGHT : undefined} toolbarEnabled={false} showsPointsOfInterests={false}>
      {route && <Polyline coordinates={route} strokeWidth={6} strokeColor={color.primary} />}
      {pins.map((p) => {
        const on = p.id === target;
        return (
          <Marker key={`${p.id}-${on}`} coordinate={p} title={p.title} anchor={{ x: 0.5, y: 0.5 }} onPress={() => onPick?.(p.id)}>
            <View style={[styles.row, { gap: 7, height: 40, paddingHorizontal: 10, borderRadius: 12, borderWidth: 1, borderColor: on ? color.strong : color.borderStrong, backgroundColor: on ? color.strong : color.surface }]}>
              {p.home ? <House size={20} color={on ? color.onStrong : color.text} /> : <Store size={20} color={on ? color.onStrong : color.text} />}
              {on && <T as="strong" style={{ color: color.onStrong, fontSize: 15 }}>{p.title}</T>}
            </View>
          </Marker>
        );
      })}
      {me && (
        <Marker coordinate={me} title="You" anchor={{ x: 0.5, y: 0.5 }}>
          <View style={[styles.center, { width: 38, height: 38, borderRadius: 19, backgroundColor: color.focus, borderWidth: 4, borderColor: color.surface }]}><Navigation size={15} color={color.onStrong} strokeWidth={2.8} /></View>
        </Marker>
      )}
    </MapView>
  );
}
