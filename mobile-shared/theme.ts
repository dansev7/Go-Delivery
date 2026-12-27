// Colours, type and shapes used by both mobile apps. Design board: docs/PROJECT_ROADMAP.md
import type { TextStyle, ViewStyle } from 'react-native';

export const color = {
  ink: '#32102A', // text, main buttons
  plum: '#93357A', // links, icons
  tint: '#F6E8F1', // icon tiles, quiet buttons
  sun: '#FFB800', // now, promised times, where you are
  ground: '#F8F4F7',
  card: '#FFFFFF',
  line: '#E9DEE6',
  muted: '#6A5264',
  morning: '#F9BDC0',
  midday: '#A8D5F2',
  evening: '#C0AEF4',
  night: '#32102A',
  cream: '#FFF3D1',
  mint: '#CDEBD8',
  onInk: '#EBD9E4', // quiet text on dark
} as const;

export const tone = {
  good: { fg: '#0A6343', bg: '#DDF3E8' },
  soon: { fg: '#7A4A00', bg: '#FFEFC9' },
  bad: { fg: '#B01228', bg: '#FCE4E7' },
  info: { fg: '#1B5785', bg: '#DFF0FC' },
  cook: { fg: '#4B2FA8', bg: '#ECE6FD' },
  quiet: { fg: '#5D4A58', bg: '#EFE8ED' },
} as const;
export type Tone = keyof typeof tone;

export const font = {
  regular: 'Archivo-Regular',
  semi: 'Archivo-SemiBold',
  bold: 'Archivo-Bold',
  head: 'Archivo-Head',
  number: 'Archivo-Number',
} as const;

export const fontFiles = {
  [font.regular]: require('./fonts/Archivo-Regular.ttf'),
  [font.semi]: require('./fonts/Archivo-SemiBold.ttf'),
  [font.bold]: require('./fonts/Archivo-Bold.ttf'),
  [font.head]: require('./fonts/Archivo-Head.ttf'),
  [font.number]: require('./fonts/Archivo-Number.ttf'),
};

export const text = {
  hero: { fontFamily: font.head, fontSize: 46, lineHeight: 47, letterSpacing: -1.6, color: color.ink },
  title: { fontFamily: font.head, fontSize: 36, lineHeight: 38, letterSpacing: -1.1, color: color.ink },
  section: { fontFamily: font.head, fontSize: 22, lineHeight: 27, letterSpacing: -0.4, color: color.ink },
  name: { fontFamily: font.bold, fontSize: 18, lineHeight: 23, color: color.ink },
  body: { fontFamily: font.regular, fontSize: 16, lineHeight: 23, color: color.ink },
  strong: { fontFamily: font.semi, fontSize: 16, lineHeight: 22, color: color.ink },
  small: { fontFamily: font.regular, fontSize: 15, lineHeight: 20, color: color.muted },
} satisfies Record<string, TextStyle>;

export const shadow: ViewStyle = { boxShadow: '0 1px 2px rgba(50,16,42,0.05), 0 8px 22px rgba(50,16,42,0.07)' };
export const lift: ViewStyle = { boxShadow: '0 10px 30px rgba(50,16,42,0.18)' };
