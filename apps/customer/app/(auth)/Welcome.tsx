import { useState } from 'react';
import { Image, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Skyline } from '@shared/art';
import { color } from '@shared/theme';
import { Button, Sun, T } from '@shared/ui';
import { MOMENTS } from '../../lib/day';

export const WELCOMED = 'welcomed';
const PAGES = [
  { sky: color.morning, dark: false, time: '8:20', plate: MOMENTS[0], title: 'See when it arrives', text: 'Every restaurant shows the time your food is at your door, before you order.' },
  { sky: color.midday, dark: false, time: '1:05', plate: MOMENTS[1], title: 'Say what you feel like', text: 'Write “spicy chicken under 300 birr”, or ask for ideas. Only dishes that are on a menu now come back.' },
  { sky: color.night, dark: true, time: '8:40', plate: MOMENTS[3], title: 'Watch it come closer', text: 'Cooked, picked up, on the way: you hear about each step and see how far your rider is.' },
];

/** Shown once, before the first sign-in */
export default function Welcome() {
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  const [at, setAt] = useState(0);
  const page = PAGES[at];
  const ink = page.dark ? color.card : color.ink;
  const done = async () => { await SecureStore.setItemAsync(WELCOMED, 'yes').catch(() => {}); router.replace('/SignIn'); };
  return (
    <View style={{ flex: 1, backgroundColor: page.sky }}>
      <StatusBar style={page.dark ? 'light' : 'dark'} />
      <View style={{ flex: 1, overflow: 'hidden', justifyContent: 'flex-end' }}>
        <Sun size={212} time={page.time} label="at your door" style={{ position: 'absolute', right: 20, top: top + 24 }} />
        <Skyline height={150} fill={page.dark ? '#5B2A4F' : 'rgba(50,16,42,0.14)'} lit={page.dark} />
        <Image source={page.plate.plate} accessibilityLabel={page.plate.alt} resizeMode="contain" style={{ position: 'absolute', width: 270, height: 270, left: -74, bottom: -56 }} />
      </View>
      <View style={{ paddingHorizontal: 24, paddingTop: 26, paddingBottom: bottom + 24, gap: 14 }}>
        <T as="hero" accessibilityLiveRegion="polite" style={{ color: ink }}>{page.title}</T>
        <T style={{ color: ink, fontSize: 18, lineHeight: 26, minHeight: 78 }}>{page.text}</T>
        <View accessible accessibilityLabel={`Page ${at + 1} of ${PAGES.length}`} style={{ flexDirection: 'row', gap: 8, marginBottom: 6 }}>{PAGES.map((p, i) => <View key={p.title} style={{ width: i === at ? 30 : 10, height: 10, borderRadius: 5, backgroundColor: ink, opacity: i === at ? 1 : 0.3 }} />)}</View>
        <Button title={at < PAGES.length - 1 ? 'Next' : 'Start'} kind={page.dark ? 'plain' : 'main'} height={62} onPress={() => (at < PAGES.length - 1 ? setAt(at + 1) : done())} />
        {at < PAGES.length - 1 && <Button title="Skip" kind={page.dark ? 'clear' : 'soft'} height={50} onPress={done} />}
      </View>
    </View>
  );
}
