import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Skyline } from '@shared/art';
import { birr, plural } from '@shared/format';
import { useSession } from '@shared/session';
import { color } from '@shared/theme';
import { timeText } from '@shared/time';
import { Button, Card, Sun, T } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { useState } from 'react';
import { account, getEarnings } from '../../lib/api';

export default function DoneScreen() {
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  const { clock, user } = useSession();
  const { fee, customer, promised } = useLocalSearchParams<{ fee: string; customer: string; promised: string }>();
  const [at] = useState(() => new Date());
  const { data } = useLoad(async () => getEarnings(user?.user_id ?? (await account.getProfile()).user_id));
  const early = promised ? Math.round((new Date(promised).getTime() - at.getTime()) / 60000) : null;
  const punctual = early === null ? '' : early > 0 ? `${plural(early, 'minute')} early` : early === 0 ? 'right on time' : `${plural(-early, 'minute')} late`;
  const facts = data ? [[birr(data.today_earnings), 'today'], [String(data.today_deliveries), 'delivered'], [birr(data.week_earnings), 'this week']] : [];
  return (
    <View style={{ flex: 1, backgroundColor: color.evening }}>
      <T as="hero" style={{ paddingTop: top + 36, paddingHorizontal: 20 }}>{`${birr(fee)} earned. ${customer?.split(' ')[0]} has the food.`}</T>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Sun size={250} time={timeText(at, clock)} label={punctual} style={{ alignSelf: 'center', marginBottom: -48 }} />
        <Skyline height={120} fill={color.ink} />
      </View>
      <View style={{ backgroundColor: color.ink, padding: 20, paddingBottom: bottom + 16, gap: 12, marginTop: -1 }}>
        <Card style={{ flexDirection: 'row', paddingHorizontal: 0, minHeight: 78 }}>
          {facts.map(([n, label]) => <View key={label} accessible style={{ flex: 1, alignItems: 'center' }}><T as="section">{n}</T><T as="small">{label}</T></View>)}
        </Card>
        <Button title="Next delivery" kind="sun" height={64} onPress={() => router.replace('/AvailableDeliveriesScreen')} />
        <Button title="Back to the map" kind="clear" height={48} onPress={() => router.replace('/HomeScreen')} />
      </View>
    </View>
  );
}
