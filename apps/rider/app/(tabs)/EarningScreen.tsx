import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { birr, plural } from '@shared/format';
import { useSession } from '@shared/session';
import { Banknote } from '@shared/icons';
import { font, useTheme } from '@shared/theme';
import { clockText, dayText, partOfDay, timeText } from '@shared/time';
import { Card, Loading, Notice, Photo, Screen, T, useStyles } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { account, getDelivered, getEarnings, getStats } from '../../lib/api';

const noon = (date: string) => new Date(`${date}T12:00:00+03:00`);
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function EarningScreen() {
  const { color, tone } = useTheme();
  const styles = useStyles();
  const router = useRouter();
  const { clock, user } = useSession();
  const [picked, setPicked] = useState<number | null>(null);
  const { data, error, refreshing, refresh } = useLoad(async () => {
    const id = user?.user_id ?? (await account.getProfile()).user_id;
    const [earnings, delivered, stats] = await Promise.all([getEarnings(id), getDelivered(), getStats()]);
    return { earnings, delivered, stats };
  });
  if (!data) return <Screen><T as="title" style={{ marginBottom: 16 }}>Earnings</T>{error ? <Notice title="Could not load your earnings" message={error} action="Try again" onAction={refresh} /> : <Loading />}</Screen>;

  const { earnings, delivered, stats } = data;
  const { days } = earnings;
  const most = Math.max(1, ...days.map((d) => Number(d.earnings)));
  const shown = picked === null ? null : days[picked];
  const count = shown ? shown.deliveries : days.reduce((n, d) => n + d.deliveries, 0);
  const sum = shown ? Number(shown.earnings) : days.reduce((n, d) => n + Number(d.earnings), 0);
  const today = delivered.filter((d) => dayText(d.delivered_at) === 'Today');
  const totals = [['This week', earnings.week_earnings], ['This month', earnings.month_earnings], ['In total', earnings.all_time_earnings]];

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <T as="title" style={{ marginBottom: 16 }}>Earnings</T>
      <View style={{ gap: 12 }}>
        <Card>
          <T as="small">{shown ? `Your pay, ${dayText(noon(shown.date)).toLowerCase()}` : 'Your pay, last 7 days'}</T>
          <T accessibilityLiveRegion="polite" style={{ fontFamily: font.number, fontSize: 48, lineHeight: 56, letterSpacing: -2, fontVariant: ['tabular-nums'] }} adjustsFontSizeToFit numberOfLines={1}>{birr(sum)}</T>
          <T as="small">{plural(count, 'delivery', 'deliveries')}</T>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 16 }}>
            {days.map((d, i) => {
              const on = picked === i;
              const last = i === days.length - 1;
              return (
                <Pressable key={d.date} onPress={() => setPicked(on ? null : i)} accessibilityRole="button" accessibilityLabel={`${dayText(noon(d.date))}, ${birr(d.earnings)}`} accessibilityState={{ selected: on }} style={{ flex: 1, height: 168, justifyContent: 'flex-end', alignItems: 'center', gap: 6 }}>
                  <T as="small" style={{ fontSize: 13 }}>{Number(d.earnings) || ''}</T>
                  {/* Today is not over: an outline. The chosen day: the darkest bar. Neither is told by colour alone. */}
                  <View style={[{ width: '100%', maxWidth: 38, height: Math.max(6, (Number(d.earnings) / most) * 104), borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: on ? color.strong : color.chart }, last && !on && { borderWidth: 2, borderColor: color.text, opacity: 0.75 }]} />
                  <T as={on || last ? 'strong' : 'small'} style={{ fontSize: 13 }}>{last ? 'Today' : WEEKDAYS[noon(d.date).getUTCDay()]}</T>
                </Pressable>
              );
            })}
          </View>
        </Card>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {totals.map(([label, n]) => <View key={label} accessible style={[styles.card, { flex: 1, padding: 12 }]}><T as="name" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 17 }}>{birr(n)}</T><T as="small" style={{ fontSize: 13 }}>{label}</T></View>)}
        </View>
        {Number(earnings.cash_held) > 0 && (
          <View style={[styles.row, { gap: 13, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: tone.soon.fg, backgroundColor: tone.soon.bg }]}>
            <Banknote size={24} color={tone.soon.fg} />
            <View style={{ flex: 1 }}><T as="name">{birr(earnings.cash_held)} to hand in</T><T as="small" style={{ color: tone.soon.fg }}>Cash you collected for the office. It is not income and never counts as your pay.</T></View>
          </View>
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
          <Pressable onPress={() => router.navigate('/HistoryScreen')} hitSlop={14} accessibilityRole="link"><T as="strong" style={{ color: color.primary, textDecorationLine: 'underline' }}>All deliveries</T></Pressable>
        </View>
        {today.length === 0 ? <T style={{ color: color.muted }}>No deliveries yet today.</T> : (
          <Card style={{ paddingVertical: 4, paddingHorizontal: 14 }}>
            {today.map((d, i) => (
              <View key={d.order_id} accessible style={[styles.row, { gap: 13, paddingVertical: 10 }, i < today.length - 1 && styles.divider]}>
                <Photo image={d.restaurant_image} style={{ width: 50, height: 50, borderRadius: 12 }} />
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
