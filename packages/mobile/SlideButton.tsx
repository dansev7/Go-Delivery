import { useRef, useState } from 'react';
import { Animated, PanResponder, View } from 'react-native';
import { ChevronsRight } from './icons';
import { useTheme } from './theme';
import { T } from './ui';

const HEIGHT = 76;
const THUMB = 64;

/** Slide to the end to confirm. Hard to do by accident in a pocket or with gloves. */
export function SlideButton({ title, onDone, busy = false }: { title: string; onDone: () => void; busy?: boolean }) {
  const { color } = useTheme();
  const [width, setWidth] = useState(0);
  const x = useRef(new Animated.Value(0)).current;
  const latest = useRef({ end: 1, onDone, busy });
  latest.current = { end: Math.max(1, width - THUMB - 12), onDone, busy };

  const back = () => Animated.spring(x, { toValue: 0, useNativeDriver: false, bounciness: 4 }).start();
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => !latest.current.busy,
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_, g) => x.setValue(Math.max(0, Math.min(latest.current.end, g.dx))),
    onPanResponderRelease: (_, g) => {
      if (g.dx >= latest.current.end * 0.85) {
        Animated.timing(x, { toValue: latest.current.end, duration: 120, useNativeDriver: false }).start(() => { latest.current.onDone(); back(); });
      } else back();
    },
    onPanResponderTerminate: back,
  })).current;

  return (
    <View
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      accessible
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ busy }}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={() => { if (!busy) onDone(); }}
      style={{ height: HEIGHT, borderRadius: 16, backgroundColor: color.primary, justifyContent: 'center', opacity: busy ? 0.6 : 1 }}
    >
      <T as="name" style={{ textAlign: 'center', paddingLeft: THUMB, fontSize: 19, color: color.onPrimary }}>{busy ? 'One moment' : title}</T>
      <Animated.View {...pan.panHandlers} style={{ position: 'absolute', left: 6, width: THUMB, height: THUMB, borderRadius: 12, backgroundColor: color.onPrimary, alignItems: 'center', justifyContent: 'center', transform: [{ translateX: x }] }}>
        <ChevronsRight size={32} color={color.primary} strokeWidth={2.6} />
      </Animated.View>
    </View>
  );
}
