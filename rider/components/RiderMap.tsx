import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { House, Navigation, Store } from '@shared/icons';
import { color, lift } from '@shared/theme';
import { T, styles } from '@shared/ui';
import { roadRoute } from '../lib/geo';
import { type Point } from '@shared/geo';

export const ADDIS_ABABA = { latitude: 9.0108, longitude: 38.7613 };
const NIGHT = [
  { elementType: 'geometry', stylers: [{ color: '#3B1732' }] }, { elementType: 'labels.text.fill', stylers: [{ color: '#C9AFC2' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#32102A' }] }, { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#6B3A5E' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#2C4560' }] }, { featureType: 'poi', stylers: [{ visibility: 'off' }] },
];

/** The rider, the restaurants around, and the road to one of them */
export function RiderMap({ me, pins, target, night = false, onPick, bottomSpace = 40 }: {
  me: Point | null; pins: (Point & { id: number; title: string; home?: boolean })[]; target?: number; night?: boolean; onPick?: (id: number) => void; bottomSpace?: number;
}) {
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
      {route && <Polyline coordinates={route} strokeWidth={6} strokeColor={night ? color.sun : color.plum} />}
      {pins.map((p) => {
        const on = p.id === target;
        return (
          <Marker key={`${p.id}-${on}`} coordinate={p} title={p.title} anchor={{ x: 0.5, y: 0.5 }} onPress={() => onPick?.(p.id)}>
            <View style={[styles.row, { gap: 7, height: 40, paddingHorizontal: 10, borderRadius: 14, backgroundColor: on ? color.ink : color.card }]}>
              {p.home ? <House size={20} color={on ? color.card : color.plum} /> : <Store size={20} color={on ? color.card : color.plum} />}
              {on && <T as="strong" style={{ color: color.card, fontSize: 15 }}>{p.title}</T>}
            </View>
          </Marker>
        );
      })}
      {me && (
        <Marker coordinate={me} title="You" anchor={{ x: 0.5, y: 0.5 }}>
          <View style={[styles.center, { width: 38, height: 38, borderRadius: 19, backgroundColor: color.sun, borderWidth: 4, borderColor: color.card }, lift]}><Navigation size={15} color={color.ink} strokeWidth={2.8} /></View>
        </Marker>
      )}
    </MapView>
  );
}
