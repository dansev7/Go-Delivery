import { useRef, useState } from 'react';
import { PanResponder, View } from 'react-native';
import { color, lift } from '@shared/theme';
import { DAY_END, DAY_START, MOMENTS } from '../lib/day';

const THUMB = 36;
const STEP = 15;
const clamp = (n: number) => Math.min(DAY_END, Math.max(DAY_START, n));

/** Drag the sun through the day, from 6 AM to midnight. `value` is in minutes. */
export function DaySlider({ value, text, onChange }: { value: number; text: string; onChange: (minutes: number) => void }) {
  const [width, setWidth] = useState(0);
  const track = useRef(1);
  const from = useRef(0);
  const latest = useRef({ value, onChange });
  latest.current = { value, onChange };

  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: ({ nativeEvent }) => {
      // Touching the track moves the sun there; dragging continues from that point
      from.current = DAY_START + ((nativeEvent.locationX - THUMB / 2) / track.current) * (DAY_END - DAY_START);
      latest.current.onChange(clamp(Math.round(from.current / STEP) * STEP));
    },
    onPanResponderMove: (_, g) => {
      const minutes = from.current + (g.dx / track.current) * (DAY_END - DAY_START);
      latest.current.onChange(clamp(Math.round(minutes / STEP) * STEP));
    },
  })).current;

  const left = ((clamp(value) - DAY_START) / (DAY_END - DAY_START)) * width;
  let start = DAY_START;
  return (
    <View
      {...pan.panHandlers}
      onLayout={({ nativeEvent }) => { track.current = Math.max(1, nativeEvent.layout.width - THUMB); setWidth(track.current); }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Time of day"
      accessibilityValue={{ text }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={({ nativeEvent }) => onChange(clamp(value + (nativeEvent.actionName === 'increment' ? 60 : -60)))}
      style={{ height: 46, justifyContent: 'center' }}
    >
      <View pointerEvents="none" style={{ height: 10, borderRadius: 5, overflow: 'hidden', flexDirection: 'row', marginHorizontal: THUMB / 2 }}>
        {MOMENTS.map((m) => {
          const end = Math.min(m.until, DAY_END);
          const flex = end - start;
          start = end;
          return <View key={m.meal} style={{ flex, backgroundColor: m.sky }} />;
        })}
      </View>
      <View pointerEvents="none" style={[{ position: 'absolute', left, width: THUMB, height: THUMB, borderRadius: THUMB / 2, backgroundColor: color.sun, borderWidth: 4, borderColor: color.card }, lift]} />
    </View>
  );
}
