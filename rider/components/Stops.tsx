import { View } from 'react-native';
import { House, Store, type LucideIcon } from '@shared/icons';
import { color } from '@shared/theme';
import { T, Tile } from '@shared/ui';

/** From the restaurant to the customer */
export function Stops({ from, fromDetail, to, toDetail, dark = false, big = false }: { from: string; fromDetail: string; to: string; toDetail: string; dark?: boolean; big?: boolean }) {
  const ink = dark ? color.card : color.ink;
  const quiet = dark ? '#D9C3D3' : color.muted;
  const stop = (icon: LucideIcon, label: string, name: string, detail: string, bg: string, fg: string) => (
    <View accessible style={{ flexDirection: 'row', gap: 13 }}>
      <Tile icon={icon} size={40} bg={bg} fg={fg} />
      <View style={{ flex: 1 }}>
        <T as="small" style={{ color: quiet, fontSize: 14 }}>{label}</T>
        <T as="name" style={{ color: ink, fontSize: big ? 21 : 18, lineHeight: big ? 26 : 23 }}>{name}</T>
        <T as="small" style={{ color: quiet, fontSize: big ? 16 : 15, lineHeight: 21 }}>{detail}</T>
      </View>
    </View>
  );
  return (
    <View style={{ gap: 14 }}>
      <View style={{ position: 'absolute', left: 18, top: 44, bottom: 74, width: 4, borderRadius: 2, backgroundColor: color.sun }} />
      {stop(Store, 'Pick up from', from, fromDetail, dark ? '#5B2A4F' : color.tint, dark ? color.card : color.plum)}
      {stop(House, 'Take to', to, toDetail, dark ? color.card : color.ink, dark ? color.ink : color.card)}
    </View>
  );
}
