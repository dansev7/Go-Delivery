import { useRef, useState } from 'react';
import { View } from 'react-native';
import { birr, plural } from '@shared/format';
import { useSession } from '@shared/session';
import { useTheme } from '@shared/theme';
import { dayText, timeText } from '@shared/time';
import { Button, Card, Loading, Notice, Photo, Screen, T, Tag, useStyles } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { DELIVERY_PAGE, getDelivered, type MyDelivery } from '../../lib/api';

function Punctual({ delivery: d }: { delivery: MyDelivery }) {
  if (!d.promised_at) return null; // delivered before times were recorded
  const late = Math.round((new Date(d.delivered_at).getTime() - new Date(d.promised_at).getTime()) / 60000);
  return late > 0 ? <Tag title={`${late} min late`} kind="bad" /> : <Tag title={late < -2 ? 'Early' : 'On time'} kind="good" />;
}

export default function HistoryScreen() {
  const { color } = useTheme();
  const styles = useStyles();
  const { clock } = useSession();
  const pages = useRef(1);
  const [loading, setLoading] = useState(false);
  const { data, error, refreshing, refresh, reload } = useLoad(async () => {
    const lists = await Promise.all(Array.from({ length: pages.current }, (_, i) => getDelivered(i + 1)));
    // A delivery finished while the pages were loading would show up twice
    return [...new Map(lists.flat().map((d) => [d.order_id, d])).values()];
  });
  const more = data !== undefined && data.length >= pages.current * DELIVERY_PAGE;
  const older = async () => {
    setLoading(true);
    pages.current += 1;
    await reload();
    setLoading(false);
  };
  const days = new Map<string, MyDelivery[]>();
  for (const d of data ?? []) days.set(dayText(d.delivered_at), [...(days.get(dayText(d.delivered_at)) ?? []), d]);
  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <T as="title">History</T>
      {data && data.length > 0 && <T style={{ color: color.muted, marginTop: 4 }}>{more ? `Your last ${data.length} deliveries` : plural(data.length, 'delivery', 'deliveries')}</T>}
      {!data && <View style={{ marginTop: 18 }}>{error ? <Notice title="Could not load your history" message={error} action="Try again" onAction={refresh} /> : <Loading rows={4} />}</View>}
      {data?.length === 0 && <Notice title="No deliveries yet" message="Every delivery you finish is kept here." />}
      {[...days].map(([day, list]) => (
        <View key={day}>
          <View style={[styles.row, { justifyContent: 'space-between', marginTop: 22, marginBottom: 10 }]}><T as="section">{day}</T><T style={{ color: color.muted }}>{list.length}, {birr(list.reduce((n, d) => n + Number(d.delivery_fee), 0))}</T></View>
          <Card style={{ paddingVertical: 2, paddingHorizontal: 14 }}>
            {list.map((d, i) => (
              <View key={d.order_id} accessible style={[styles.row, { gap: 13, paddingVertical: 12 }, i < list.length - 1 && styles.divider]}>
                <Photo image={d.restaurant_image} style={{ width: 58, height: 58, borderRadius: 12 }} />
                <View style={{ flex: 1 }}><T as="strong">{d.restaurant_name}</T><T as="small" numberOfLines={1}>{d.order_id}, to {d.delivery_address}</T><T as="small">{timeText(d.delivered_at, clock)}</T></View>
                <View style={{ alignItems: 'flex-end', gap: 5 }}><T as="name">{birr(d.delivery_fee)}</T><Punctual delivery={d} /></View>
              </View>
            ))}
          </Card>
        </View>
      ))}
      {more && <Button title="Show older deliveries" kind="soft" busy={loading} onPress={older} style={{ marginTop: 20 }} />}
    </Screen>
  );
}
