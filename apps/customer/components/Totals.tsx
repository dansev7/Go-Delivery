import { View } from 'react-native';
import { birr } from '@shared/format';
import { useTheme } from '@shared/theme';
import { T, useStyles } from '@shared/ui';

/** How the total comes about. A line without an amount is left out. */
export function Totals({ food, discount, fee, total, code }: { food: number | string; discount: number | string; fee: number | string; total: number | string; code?: string | null }) {
  const { tone } = useTheme();
  const styles = useStyles();
  const line = (title: string, value: string, good = false) => (
    <View key={title} style={[styles.row, { justifyContent: 'space-between', paddingVertical: 4 }]}><T style={good && { color: tone.good.fg }}>{title}</T><T style={good && { color: tone.good.fg }}>{value}</T></View>
  );
  const parts = [
    Number(discount) > 0 && line(code ? `Discount, ${code}` : 'Discount', `-${birr(discount)}`, true),
    Number(fee) > 0 && line('Delivery', birr(fee)),
  ].filter(Boolean);
  return (
    <View style={{ paddingVertical: 10 }}>
      {parts.length > 0 && [line('Food', birr(food)), ...parts]}
      <View style={[styles.row, { justifyContent: 'space-between', paddingTop: 4 }]}><T as="strong">Total</T><T as="name">{birr(total)}</T></View>
    </View>
  );
}
