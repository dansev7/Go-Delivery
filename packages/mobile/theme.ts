// Market Signal: colours, type and shapes of both phone apps. The websites use the same values in packages/web/theme.css.
// Every pair that carries text keeps at least 4.5:1. Amber (accent) is a filled plate with dark text, never thin text on a light surface.
import { createContext, useContext } from 'react';
import type { TextStyle, ViewStyle } from 'react-native';

export type Scheme = 'light' | 'dark';
/** What the person chose: follow the phone, or always one of the two */
export type ThemeMode = 'auto' | Scheme;

const light = {
  bg: '#F6F7F4',
  surface: '#FFFFFF',
  surface2: '#EEF1EC',
  text: '#17211D',
  muted: '#59665F',
  border: '#D9E0D9',
  primary: '#B83A25', // the one main action of a screen, and links
  accent: '#D6A545', // promised times and the chosen day, always with onAccent on it
  borderStrong: '#818E85', // the edge of a field or a switch: 3:1 against its background
  onPrimary: '#FFFFFF',
  onAccent: '#17211D',
  strong: '#17211D', // the chosen tab or option
  onStrong: '#FFFFFF',
  focus: '#245B8F',
  chart: '#3F6F57',
  star: '#8B5A12',
  scrim: 'rgba(16,23,20,0.5)',
  onPhoto: '#FFFFFF', // text on a darkened photo, the same in both themes
};
export type Palette = typeof light;

// Dark is built from its own surfaces and borders, not from the light colours turned round
const dark: Palette = {
  bg: '#101714',
  surface: '#17211C',
  surface2: '#202C25',
  text: '#EDF3EE',
  muted: '#B2C0B6',
  border: '#35443B',
  primary: '#F0785E',
  accent: '#E4B95D',
  borderStrong: '#6F8277',
  onPrimary: '#25110D',
  onAccent: '#101714',
  strong: '#EDF3EE',
  onStrong: '#101714',
  focus: '#82B7EA',
  chart: '#7DB99B',
  star: '#E8B45C',
  scrim: 'rgba(0,0,0,0.6)',
  onPhoto: '#FFFFFF',
};

export const palettes: Record<Scheme, Palette> = { light, dark };

const tones = {
  light: {
    good: { fg: '#276749', bg: '#E2F0E7' },
    soon: { fg: '#8B5A12', bg: '#F7EDD6' },
    bad: { fg: '#B42318', bg: '#FBE7E4' },
    info: { fg: '#245B8F', bg: '#E2EDF7' },
    cook: { fg: '#17211D', bg: '#DCE3DC' },
    quiet: { fg: '#55625B', bg: '#EEF1EC' },
  },
  dark: {
    good: { fg: '#70C59A', bg: '#1A3327' },
    soon: { fg: '#E8B45C', bg: '#3A2D12' },
    bad: { fg: '#FF8177', bg: '#43201C' },
    info: { fg: '#82B7EA', bg: '#1A2F44' },
    cook: { fg: '#EDF3EE', bg: '#2E3D34' },
    quiet: { fg: '#B2C0B6', bg: '#202C25' },
  },
} as const;
export type Tone = keyof typeof tones.light;

export const font = {
  regular: 'Inter-Regular',
  semi: 'Inter-SemiBold',
  bold: 'Inter-Bold',
  head: 'Inter-ExtraBold',
  number: 'Inter-ExtraBold',
} as const;

// Latin only. Amharic falls back to the phone's own Ethiopic typeface, which on Android is Noto Sans Ethiopic.
export const fontFiles = {
  [font.regular]: require('./fonts/Inter-Regular.ttf'),
  [font.semi]: require('./fonts/Inter-SemiBold.ttf'),
  [font.bold]: require('./fonts/Inter-Bold.ttf'),
  [font.head]: require('./fonts/Inter-ExtraBold.ttf'),
};

/** Corners: 8 for tags, 12 for buttons and fields, 16 for cards, 24 for sheets and photos that fill the width */
export const radius = { tag: 8, control: 12, card: 16, sheet: 24 } as const;

const makeText = (color: Palette) => ({
  hero: { fontFamily: font.head, fontSize: 40, lineHeight: 42, letterSpacing: -1.6, color: color.text },
  title: { fontFamily: font.head, fontSize: 30, lineHeight: 34, letterSpacing: -1, color: color.text },
  section: { fontFamily: font.bold, fontSize: 20, lineHeight: 26, letterSpacing: -0.3, color: color.text },
  name: { fontFamily: font.bold, fontSize: 17, lineHeight: 23, letterSpacing: -0.1, color: color.text },
  body: { fontFamily: font.regular, fontSize: 16, lineHeight: 23, color: color.text },
  strong: { fontFamily: font.semi, fontSize: 16, lineHeight: 22, color: color.text },
  small: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: color.muted },
}) satisfies Record<string, TextStyle>;

const build = (scheme: Scheme) => {
  const color = palettes[scheme];
  const ink = scheme === 'light' ? '16,23,20' : '0,0,0';
  return {
    scheme,
    color,
    tone: tones[scheme] as Record<Tone, { fg: string; bg: string }>,
    text: makeText(color),
    /** Cards are told apart by their border. The shadow is only a hint of depth. */
    shadow: { boxShadow: `0 1px 2px rgba(${ink},0.06)` } as ViewStyle,
    /** For what floats above the page: a bar at the bottom, a sheet */
    lift: { boxShadow: `0 -6px 18px rgba(${ink},${scheme === 'light' ? 0.1 : 0.4})` } as ViewStyle,
  };
};
export type Theme = ReturnType<typeof build>;
export const themes: Record<Scheme, Theme> = { light: build('light'), dark: build('dark') };

type ThemeState = Theme & { mode: ThemeMode; setMode: (mode: ThemeMode) => void };
export const ThemeContext = createContext<ThemeState>({ ...themes.light, mode: 'auto', setMode: () => {} });

/** Colours and type for the theme that is on. Ask for it inside the component: the values change with the theme. */
export const useTheme = () => useContext(ThemeContext);
