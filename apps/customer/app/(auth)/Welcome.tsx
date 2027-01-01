import { useState } from 'react';
import { Image, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@shared/theme';
import { Button, T, TimePlate, useStyles } from '@shared/ui';
import { MOMENTS } from '../../lib/day';

export const WELCOMED = 'welcomed';
const PAGES = [
  { time: '8:20', plate: MOMENTS[0], title: 'See when it arrives', text: 'Every restaurant shows the time your food is at your door, before you order.' },
  { time: '1:05', plate: MOMENTS[1], title: 'Say what you feel like', text: 'Write “spicy chicken under 300 birr”, or ask for ideas. Only dishes that are on a menu now come back.' },
  { time: '8:40', plate: MOMENTS[3], title: 'Watch it come closer', text: 'Cooked, picked up, on the way: you hear about each step and see how far your rider is.' },
];

/** Shown once, before the first sign-in */
export default function Welcome() {
  const { color } = useTheme();
  const styles = useStyles();
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  const [at, setAt] = useState(0);
  const page = PAGES[at];
  const last = at === PAGES.length - 1;
  const done = async () => { await SecureStore.setItemAsync(WELCOMED, 'yes').catch(() => {}); router.replace('/SignIn'); };
  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: top + 16, paddingHorizontal: 20, paddingBottom: bottom + 20 }}>
      <T as="name">Go Delivery</T>
      <View style={[styles.band, { flex: 1, marginTop: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }]}>
        <Image source={page.plate.plate} accessibilityLabel={page.plate.alt} resizeMode="contain" style={{ width: '92%', height: '92%' }} />
        <TimePlate size={112} time={page.time} label="at your door" style={{ position: 'absolute', right: 16, bottom: 16 }} />
      </View>
      <View style={{ paddingTop: 24, gap: 12 }}>
        <T as="title" accessibilityLiveRegion="polite">{page.title}</T>
        <T style={{ fontSize: 17, lineHeight: 25, minHeight: 76, color: color.muted }}>{page.text}</T>
        <View accessible accessibilityLabel={`Page ${at + 1} of ${PAGES.length}`} style={{ flexDirection: 'row', gap: 6, marginBottom: 8 }}>
          {PAGES.map((p, i) => <View key={p.title} style={{ width: i === at ? 28 : 8, height: 8, borderRadius: 4, backgroundColor: i === at ? color.strong : color.borderStrong }} />)}
        </View>
        <Button title={last ? 'Start' : 'Next'} height={60} onPress={() => (last ? done() : setAt(at + 1))} />
        {!last && <Button title="Skip" kind="soft" height={52} onPress={done} />}
      </View>
    </View>
  );
}
