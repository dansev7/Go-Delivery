import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { birr, plural } from '@shared/format';
import { useSession } from '@shared/session';
import { useTheme } from '@shared/theme';
import { clockText, partOfDay } from '@shared/time';
import { BackButton, Card, Loading, Notice, Screen, T, useStyles } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { getHabits } from '../../lib/api';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function HabitsScreen() {
  const { color } = useTheme();
  const styles = useStyles();
  const router = useRouter();
  const { clock } = useSession();
  const { data: h, error, refreshing, refresh } = useLoad(getHabits);
  const most = Math.max(1, ...(h?.months ?? []).map((m) => Number(m.spent)));
  const portions = Math.max(1, ...(h?.kinds ?? []).map((k) => k.portions));
  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <BackButton />
      <T as="title" style={{ marginTop: 18, marginBottom: 20 }}>Your habits</T>
      {!h && (error ? <Notice title="Could not load your habits" message={error} action="Try again" onAction={refresh} /> : <Loading />)}
      {h?.orders === 0 && <Notice title="Nothing to tell yet" message="After your first orders you see here what you spend and what you like." action="Find food" onAction={() => router.navigate('/HomeScreen')} />}
      {h && h.orders > 0 && (
        <View style={{ gap: 14 }}>
          <Card>
            <T as="small">This month</T>
            <T as="hero" style={{ fontVariant: ['tabular-nums'] }}>{birr(Math.round(Number(h.this_month)))}</T>
            <T as="small">{`${birr(Math.round(Number(h.last_month)))} last month`}</T>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 20 }}>
              {h.months.map((m, i) => (
                <View key={m.month} accessible accessibilityLabel={`${MONTHS[Number(m.month.slice(5)) - 1]}: ${birr(m.spent)}`} style={{ flex: 1, height: 122, alignItems: 'center', justifyContent: 'flex-end', gap: 7 }}>
                  {/* This month is not over yet: it has an outline, and its name is heavier */}
                  <View style={[{ width: '100%', maxWidth: 40, height: Math.max(5, (Number(m.spent) / most) * 90), borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: color.chart }, i === h.months.length - 1 && { borderWidth: 2, borderColor: color.text, opacity: 0.75 }]} />
                  <T as={i === h.months.length - 1 ? 'strong' : 'small'} style={{ fontSize: 14 }}>{MONTHS[Number(m.month.slice(5)) - 1]}</T>
                </View>
              ))}
            </View>
          </Card>
          <Card style={{ flexDirection: 'row' }}>
            {[[String(h.orders), 'orders'], [birr(Math.round(Number(h.average))), 'on average'], [h.usual_hour === null ? 'None yet' : `${clockText(h.usual_hour * 60, clock)} ${partOfDay(h.usual_hour * 60, clock)}`, 'usual time']].map(([n, label]) => <View key={label} accessible style={{ flex: 1, alignItems: 'center' }}><T as="name" style={{ fontSize: 17 }}>{n}</T><T as="small">{label}</T></View>)}
          </Card>
          {Number(h.saved) > 0 && <Card><T as="strong">You saved {birr(h.saved)} with promo codes</T></Card>}
          <Card style={{ gap: 14 }}>
            <T as="section">What you like</T>
            {h.kinds.map((k) => (
              <View key={k.name} accessible accessibilityLabel={`${k.name}, ${plural(k.portions, 'portion')}`}>
                <View style={[styles.row, { justifyContent: 'space-between', marginBottom: 6 }]}><T as="strong">{k.name}</T><T as="small">{plural(k.portions, 'portion')}</T></View>
                <View style={{ height: 10, borderRadius: 5, backgroundColor: color.surface2 }}><View style={{ height: 10, borderRadius: 5, backgroundColor: color.chart, width: `${(k.portions / portions) * 100}%` }} /></View>
              </View>
            ))}
          </Card>
        </View>
      )}
    </Screen>
  );
}
