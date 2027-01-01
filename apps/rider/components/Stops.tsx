import { View } from 'react-native';
import { House, Store, type LucideIcon } from '@shared/icons';
import { useTheme } from '@shared/theme';
import { T, Tile } from '@shared/ui';

/** From the restaurant to the customer */
export function Stops({ from, fromDetail, to, toDetail, big = false }: { from: string; fromDetail: string; to: string; toDetail: string; big?: boolean }) {
  const { color } = useTheme();
  const stop = (icon: LucideIcon, label: string, name: string, detail: string, bg: string, fg: string) => (
    <View accessible style={{ flexDirection: 'row', gap: 13 }}>
      <Tile icon={icon} size={40} bg={bg} fg={fg} />
      <View style={{ flex: 1 }}>
        <T as="small">{label}</T>
        <T as="name" style={{ fontSize: big ? 20 : 17, lineHeight: big ? 26 : 23 }}>{name}</T>
        <T as="small" style={{ fontSize: big ? 16 : 15, lineHeight: 21 }}>{detail}</T>
      </View>
    </View>
  );
  return (
    <View style={{ gap: 14 }}>
      <View style={{ position: 'absolute', left: 19, top: 44, bottom: 74, width: 2, backgroundColor: color.borderStrong }} />
      {stop(Store, 'Pick up from', from, fromDetail, color.surface2, color.text)}
      {stop(House, 'Take to', to, toDetail, color.strong, color.onStrong)}
    </View>
  );
}
