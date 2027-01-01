import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { birr, plural } from '@shared/format';
import { useSession } from '@shared/session';
import { useTheme } from '@shared/theme';
import { timeText } from '@shared/time';
import { Button, T, TimePlate, useStyles } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { useState } from 'react';
import { account, getEarnings } from '../../lib/api';

export default function DoneScreen() {
  const { color } = useTheme();
  const styles = useStyles();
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
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: top + 32, paddingHorizontal: 20, paddingBottom: bottom + 16 }}>
      <T as="hero">{`${birr(fee)} earned. ${customer?.split(' ')[0]} has the food.`}</T>
      <View style={[styles.band, styles.center, { flex: 1, marginVertical: 20 }]}>
        <TimePlate size={176} time={timeText(at, clock)} label={punctual || 'delivered'} />
      </View>
      <View style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {facts.map(([n, label]) => <View key={label} accessible style={[styles.card, { flex: 1, padding: 12 }]}><T as="name" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 19 }}>{n}</T><T as="small" style={{ fontSize: 13 }}>{label}</T></View>)}
        </View>
        <Button title="Next delivery" height={68} onPress={() => router.replace('/AvailableDeliveriesScreen')} />
        <Button title="Back to the map" kind="soft" height={56} onPress={() => router.replace('/HomeScreen')} />
      </View>
    </View>
  );
}
