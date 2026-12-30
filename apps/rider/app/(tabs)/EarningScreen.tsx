import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { birr, plural } from '@shared/format';
import { useSession } from '@shared/session';
import { Banknote } from '@shared/icons';
import { color, font, tone } from '@shared/theme';
import { clockText, dayText, partOfDay, timeText } from '@shared/time';
import { Card, Loading, Notice, Photo, Screen, T, Tile, styles } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { account, getDelivered, getEarnings, getStats } from '../../lib/api';

const noon = (date: string) => new Date(`${date}T12:00:00+03:00`);
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function EarningScreen() {
  const router = useRouter();
  const { top } = useSafeAreaInsets();
  const { clock, user } = useSession();
  const [picked, setPicked] = useState<number | null>(null);
  const { data, error, refreshing, refresh } = useLoad(async () => {
    const id = user?.user_id ?? (await account.getProfile()).user_id;
    const [earnings, delivered, stats] = await Promise.all([getEarnings(id), getDelivered(), getStats()]);
    return { earnings, delivered, stats };
  });
  if (!data) return <Screen><T as="hero" style={{ marginBottom: 18 }}>Earnings</T>{error ? <Notice title="Could not load your earnings" message={error} action="Try again" onAction={refresh} /> : <Loading />}</Screen>;

  const { earnings, delivered, stats } = data;
  const { days } = earnings;
  const most = Math.max(1, ...days.map((d) => Number(d.earnings)));
  const shown = picked === null ? null : days[picked];
  const count = shown ? shown.deliveries : days.reduce((n, d) => n + d.deliveries, 0);
  const sum = shown ? Number(shown.earnings) : days.reduce((n, d) => n + Number(d.earnings), 0);
  const today = delivered.filter((d) => dayText(d.delivered_at) === 'Today');
  const totals = [['This week', earnings.week_earnings], ['This month', earnings.month_earnings], ['In total', earnings.all_time_earnings]];

  return (
    <Screen bleed refreshing={refreshing} onRefresh={refresh}>
      <View style={{ backgroundColor: color.ink, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, paddingTop: top + 22, padding: 20, paddingBottom: 24 }}>
        <T style={{ color: color.onInk, fontSize: 17 }}>{shown ? dayText(noon(shown.date)) : 'Last 7 days'}</T>
        <T accessibilityLiveRegion="polite" style={{ color: color.card, fontFamily: font.number, fontSize: 60, lineHeight: 66, letterSpacing: -2.4 }} adjustsFontSizeToFit numberOfLines={1}>{birr(sum)}</T>
        <T style={{ color: color.onInk, fontSize: 17 }}>{plural(count, 'delivery', 'deliveries')}</T>
        <View style={{ flexDirection: 'row', gap: 7, marginTop: 20 }}>
          {days.map((d, i) => (
            <Pressable key={d.date} onPress={() => setPicked(picked === i ? null : i)} accessibilityRole="button" accessibilityLabel={`${dayText(noon(d.date))}, ${birr(d.earnings)}`} accessibilityState={{ selected: picked === i }} style={{ flex: 1, height: 172, justifyContent: 'flex-end', alignItems: 'center', gap: 7 }}>
              <T as="strong" style={{ color: color.card, fontSize: 14 }}>{Number(d.earnings) || ''}</T>
              <View style={{ width: '100%', maxWidth: 38, height: Math.max(6, (Number(d.earnings) / most) * 108), borderRadius: 11, backgroundColor: (picked === null ? i === days.length - 1 : i === picked) ? color.sun : '#6B3A5E' }} />
              <T style={{ color: color.card, fontSize: 14 }}>{WEEKDAYS[noon(d.date).getUTCDay()]}</T>
            </Pressable>
          ))}
        </View>
      </View>
      <View style={{ padding: 20, gap: 14 }}>
        <Card style={{ flexDirection: 'row', paddingHorizontal: 4 }}>
          {totals.map(([label, n]) => <View key={label} accessible style={{ flex: 1, alignItems: 'center' }}><T as="name" style={{ fontSize: 17 }}>{birr(n)}</T><T as="small" style={{ fontSize: 14 }}>{label}</T></View>)}
        </Card>
        {Number(earnings.cash_held) > 0 && (
          <Card style={[styles.row, { gap: 13 }]}><Tile icon={Banknote} bg={tone.soon.bg} fg={tone.soon.fg} /><View style={{ flex: 1 }}><T as="name">{birr(earnings.cash_held)} to hand in</T><T as="small">Cash you collected for the office</T></View></Card>
        )}
        {stats.delivered > 0 && (
          <Card style={{ gap: 12 }}>
            <T as="section">Your last 30 days</T>
            <View style={{ flexDirection: 'row' }}>
              {[[`${Math.round((stats.on_time / stats.delivered) * 100)}%`, 'on time'], [stats.ride_minutes === null ? 'No data' : `${stats.ride_minutes} min`, 'per ride'], [String(Math.round((stats.delivered / Math.max(1, stats.days)) * 10) / 10), 'a day']].map(([n, label]) => <View key={label} accessible style={{ flex: 1 }}><T as="name" style={{ fontSize: 22 }}>{n}</T><T as="small">{label}</T></View>)}
            </View>
            {stats.busy_hours.length > 0 && <T style={{ color: color.muted }}>{`Most orders in the city come around ${stats.busy_hours.map((h) => `${clockText(h * 60, clock)} ${partOfDay(h * 60, clock)}`).join(', ')}.`}</T>}
          </Card>
        )}
        <View style={[styles.row, { justifyContent: 'space-between', marginTop: 8 }]}>
          <T as="section">Today</T>
          <Pressable onPress={() => router.navigate('/HistoryScreen')} hitSlop={14} accessibilityRole="link"><T as="strong" style={{ color: color.plum }}>All deliveries</T></Pressable>
        </View>
        {today.length === 0 ? <T style={{ color: color.muted }}>No deliveries yet today.</T> : (
          <Card style={{ paddingVertical: 4, paddingHorizontal: 14 }}>
            {today.map((d, i) => (
              <View key={d.order_id} accessible style={[styles.row, { gap: 13, paddingVertical: 10 }, i < today.length - 1 && styles.divider]}>
                <Photo image={d.restaurant_image} style={{ width: 50, height: 50, borderRadius: 15 }} />
                <View style={{ flex: 1 }}><T as="strong">{d.restaurant_name}</T><T as="small" numberOfLines={1}>{timeText(d.delivered_at, clock)}, to {d.delivery_address}</T></View>
                <T as="name">{birr(d.delivery_fee)}</T>
              </View>
            ))}
          </Card>
        )}
      </View>
    </Screen>
  );
}
