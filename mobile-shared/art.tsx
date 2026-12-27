// Drawings used by both apps
import Svg, { Path, Rect } from 'react-native-svg';
import { color } from './theme';

const TOWERS = [[0, 34, 46], [30, 26, 70], [54, 40, 38], [92, 22, 88], [112, 34, 52], [150, 30, 64], [178, 18, 100], [196, 38, 44], [238, 28, 78], [264, 36, 50], [300, 24, 92], [322, 34, 58], [354, 40, 40]] as const;

/** A row of city buildings, as wide as its parent. Purely decorative. */
export function Skyline({ height = 110, fill = '#5B2A4F', lit = true }: { height?: number; fill?: string; lit?: boolean }) {
  const h = 110;
  const windows = !lit ? [] : TOWERS.flatMap(([x, w, t]) =>
    Array.from({ length: Math.floor((w - 8) / 10) * Math.max(0, Math.floor((t - 14) / 14)) }, (_, i) => {
      const columns = Math.floor((w - 8) / 10);
      return { x: x + 6 + (i % columns) * 10, y: h - t + 10 + Math.floor(i / columns) * 14, on: (x + (i % columns) * 7 + Math.floor(i / columns) * 5) % 3 === 0 };
    }).filter((s) => s.on));
  return (
    <Svg width="100%" height={height} viewBox={`0 0 390 ${h}`} preserveAspectRatio="xMidYMax slice" aria-hidden>
      {TOWERS.map(([x, w, t]) => <Rect key={x} x={x} y={h - t} width={w + 4} height={t + 4} rx={3} fill={fill} />)}
      <Path d={`M178 ${h - 100}l9 -15 9 15z M54 ${h - 38}a20 20 0 0 1 40 0z M196 ${h - 44}a19 17 0 0 1 38 0z`} fill={fill} />
      {windows.map((s) => <Rect key={`${s.x}-${s.y}`} x={s.x} y={s.y} width={5} height={6} rx={1} fill={color.sun} opacity={0.85} />)}
    </Svg>
  );
}
