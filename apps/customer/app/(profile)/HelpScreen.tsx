import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { dayText } from '@shared/time';
import { BackButton, Button, Card, Loading, Notice, Screen, T, Tag, useStyles } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { getComplaints } from '../../lib/api';

/** What the customer told the office, and the answers */
export default function HelpScreen() {
  const styles = useStyles();
  const router = useRouter();
  const { data, error, refreshing, refresh } = useLoad(getComplaints);
  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <BackButton />
      <T as="title" style={{ marginTop: 18, marginBottom: 20 }}>Help with an order</T>
      {!data && (error ? <Notice title="Could not load this" message={error} action="Try again" onAction={refresh} /> : <Loading />)}
      {data?.length === 0 && <Notice title="All good so far" message="When something is wrong with an order, open it and press Something went wrong." action="See my orders" onAction={() => router.navigate('/OrderScreen')} />}
      <View style={{ gap: 12 }}>
        {data?.map((c) => (
          <Card key={c.complaint_id} style={{ gap: 8 }}>
            <View style={[styles.row, { justifyContent: 'space-between', gap: 10 }]}><T as="name" style={{ flex: 1 }}>{c.restaurant_name}</T><Tag title={c.status === 'solved' ? 'Answered' : 'We are on it'} kind={c.status === 'solved' ? 'good' : 'soon'} /></View>
            <T as="small">Order {c.order_id}, {dayText(c.created_at)}</T>
            <T>“{c.message}”</T>
            {c.answer ? <T as="strong">Our answer: {c.answer}</T> : null}
          </Card>
        ))}
      </View>
      <Button title="Contact us" kind="soft" height={54} onPress={() => router.push('/ContactSupport')} style={{ marginTop: 18 }} />
    </Screen>
  );
}
