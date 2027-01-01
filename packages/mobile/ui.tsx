// The building blocks of both mobile apps
import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputProps, type TextProps, type ViewStyle,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ChevronRight, Eye, EyeOff, Minus, Plus, Star, Utensils, type LucideIcon } from './icons';
import { font, radius, themes, useTheme, type Scheme, type Theme, type Tone } from './theme';
import { imageUrl } from './api';
import { initials } from './format';

type Style = StyleProp<ViewStyle>;

/** Text in one of the styles of the type scale. Headings are announced as such. */
export function T({ as = 'body', style, ...props }: TextProps & { as?: keyof Theme['text'] }) {
  const { text } = useTheme();
  const heading = as === 'hero' || as === 'title' || as === 'section';
  return <Text accessibilityRole={heading ? 'header' : undefined} maxFontSizeMultiplier={1.4} style={[text[as], style]} {...props} />;
}

export function Card({ children, style }: { children: ReactNode; style?: Style }) {
  const styles = useStyles();
  return <View style={[styles.card, style]}>{children}</View>;
}

/** `main` is the one thing a screen asks for. There is at most one on a screen. */
export type ButtonKind = 'main' | 'accent' | 'strong' | 'soft' | 'plain' | 'danger';

export function Button({ title, onPress, kind = 'main', icon: Icon, right, height = 56, busy = false, disabled = false, style }: {
  title: string; onPress: () => void; kind?: ButtonKind; icon?: LucideIcon; right?: string;
  height?: number; busy?: boolean; disabled?: boolean; style?: Style;
}) {
  const { color, tone } = useTheme();
  const styles = useStyles();
  const { bg, fg, line } = {
    main: { bg: color.primary, fg: color.onPrimary, line: color.primary },
    accent: { bg: color.accent, fg: color.onAccent, line: color.accent },
    strong: { bg: color.strong, fg: color.onStrong, line: color.strong },
    soft: { bg: color.surface2, fg: color.text, line: color.surface2 },
    plain: { bg: color.surface, fg: color.text, line: color.borderStrong },
    danger: { bg: color.surface, fg: tone.bad.fg, line: color.borderStrong },
  }[kind];
  const off = busy || disabled;
  // Switched off: grey with readable text, not the same colour made faint
  const shown = disabled ? { bg: color.surface2, fg: color.muted, line: color.border } : { bg, fg, line };
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={right ? `${title}, ${right}` : title}
      accessibilityState={{ disabled: off, busy }}
      style={({ pressed }) => [styles.button, { minHeight: height, backgroundColor: shown.bg, borderColor: shown.line, opacity: pressed ? 0.8 : 1 }, style]}
    >
      {busy ? <ActivityIndicator color={shown.fg} /> : (
        <>
          {Icon && <Icon size={20} color={shown.fg} />}
          <Text maxFontSizeMultiplier={1.3} style={[styles.buttonText, { color: shown.fg }, height < 50 && { fontSize: 16 }, right !== undefined && { flex: 1 }]}>{title}</Text>
          {right !== undefined && <Text maxFontSizeMultiplier={1.3} style={[styles.buttonText, { color: shown.fg }]}>{right}</Text>}
        </>
      )}
    </Pressable>
  );
}

export function IconButton({ icon: Icon, label, onPress, style }: { icon: LucideIcon; label: string; onPress: () => void; style?: Style }) {
  const { color } = useTheme();
  const styles = useStyles();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.7 }, style]}>
      <Icon size={22} color={color.text} strokeWidth={2.2} />
    </Pressable>
  );
}

export function BackButton({ style }: { style?: Style }) {
  const router = useRouter();
  return <IconButton icon={ArrowLeft} label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={style} />;
}

/** A promised time on an amber plate. Amber means a time, nothing else. */
export function TimePlate({ size, time, label, style }: { size: number; time: string; label?: string; style?: Style }) {
  const styles = useStyles();
  return (
    <View accessible accessibilityLabel={`${time} ${label ?? ''}`} style={[styles.plate, { minWidth: size, height: size, borderRadius: size < 84 ? radius.control : radius.card }, style]}>
      <Text allowFontScaling={false} style={[styles.plateTime, { fontSize: size * (time.length > 4 ? 0.29 : 0.33), lineHeight: size * 0.36 }]}>{time}</Text>
      {label ? <Text allowFontScaling={false} style={[styles.plateLabel, { fontSize: Math.max(12, size * 0.13) }]}>{label}</Text> : null}
    </View>
  );
}

export function Tag({ title, kind, icon: Icon }: { title: string; kind: Tone; icon?: LucideIcon }) {
  const styles = useStyles();
  const { fg, bg } = useTheme().tone[kind];
  return (
    <View style={[styles.tag, { backgroundColor: bg }]}>
      {Icon && <Icon size={14} color={fg} strokeWidth={2.5} />}
      <Text style={{ fontFamily: font.semi, fontSize: 14, color: fg }}>{title}</Text>
    </View>
  );
}

export function Tile({ icon: Icon, bg, fg, size = 42 }: { icon: LucideIcon; bg?: string; fg?: string; size?: number }) {
  const { color } = useTheme();
  const styles = useStyles();
  return <View style={[styles.center, { width: size, height: size, borderRadius: size > 44 ? radius.control : 10, backgroundColor: bg ?? color.surface2 }]}><Icon size={size * 0.5} color={fg ?? color.text} /></View>;
}

/** An uploaded photo, or a quiet placeholder when there is none or it fails */
export function Photo({ image, style, label }: { image?: string | null; style?: Style; label?: string }) {
  const { color } = useTheme();
  const styles = useStyles();
  const [failed, setFailed] = useState(false);
  const uri = imageUrl(image);
  return (
    <View style={[styles.photo, style]}>
      {uri && !failed
        ? <Image source={{ uri }} onError={() => setFailed(true)} accessibilityLabel={label} accessible={Boolean(label)} resizeMode="cover" style={StyleSheet.absoluteFill} />
        : <Utensils size={26} color={color.muted} />}
    </View>
  );
}

export function Avatar({ name, size = 52, dark = true }: { name: string; size?: number; dark?: boolean }) {
  const { color } = useTheme();
  const styles = useStyles();
  return (
    <View style={[styles.center, { width: size, height: size, borderRadius: size / 2, backgroundColor: dark ? color.strong : color.surface2 }]}>
      <Text allowFontScaling={false} style={{ fontFamily: font.bold, fontSize: size * 0.36, color: dark ? color.onStrong : color.text }}>{initials(name)}</Text>
    </View>
  );
}

/** 4.7, or "New" before anyone has rated it */
export function Rating({ value, count }: { value: number | string | null; count?: number }) {
  const { color, text } = useTheme();
  const styles = useStyles();
  const rated = Number(value) > 0;
  return (
    <View style={styles.row} accessible accessibilityLabel={rated ? `Rated ${Number(value).toFixed(1)} out of 5${count ? ` by ${count}` : ''}` : 'Not rated yet'}>
      <Star size={16} color={color.star} fill={rated ? color.accent : 'none'} />
      <Text style={[text.strong, { marginLeft: 4 }]}>{rated ? Number(value).toFixed(1) : 'New'}</Text>
    </View>
  );
}

export function Stars({ value, size = 18, onChange }: { value: number; size?: number; onChange?: (value: number) => void }) {
  const { color } = useTheme();
  const styles = useStyles();
  const star = (n: number) => <Star size={size} color={n <= value ? color.star : color.borderStrong} fill={n <= value ? color.accent : 'none'} strokeWidth={1.6} />;
  if (!onChange) {
    return <View style={styles.row} accessible accessibilityLabel={`${value} out of 5 stars`}>{[1, 2, 3, 4, 5].map((n) => <View key={n}>{star(n)}</View>)}</View>;
  }
  return (
    <View style={[styles.row, { justifyContent: 'space-between' }]}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable key={n} onPress={() => onChange(n)} accessibilityRole="button" accessibilityLabel={`${n} ${n === 1 ? 'star' : 'stars'}`} accessibilityState={{ selected: n === value }} style={{ padding: 6 }}>{star(n)}</Pressable>
      ))}
    </View>
  );
}

export function Stepper({ value, name, onChange, min = 0, style }: { value: number; name: string; onChange: (value: number) => void; min?: number; style?: Style }) {
  const { color, text } = useTheme();
  const styles = useStyles();
  return (
    <View style={[styles.stepper, style]}>
      <Pressable onPress={() => onChange(value - 1)} disabled={value <= min} accessibilityRole="button" accessibilityLabel={`Remove one ${name}`} style={[styles.step, value <= min && { opacity: 0.35 }]}><Minus size={18} color={color.text} strokeWidth={2.6} /></Pressable>
      <Text accessibilityLabel={`${value} ${name}`} style={[text.name, { minWidth: 20, textAlign: 'center' }]}>{value}</Text>
      <Pressable onPress={() => onChange(value + 1)} disabled={value >= 99} accessibilityRole="button" accessibilityLabel={`Add one ${name}`} style={styles.step}><Plus size={18} color={color.text} strokeWidth={2.6} /></Pressable>
    </View>
  );
}

export function Field({ label, icon: Icon, error, secret = false, style, ...input }: TextInputProps & { label: string; icon?: LucideIcon; error?: string; secret?: boolean; style?: Style }) {
  const { color, text, tone } = useTheme();
  const styles = useStyles();
  const [hidden, setHidden] = useState(secret);
  const [focused, setFocused] = useState(false);
  const Toggle = hidden ? Eye : EyeOff;
  return (
    <View style={[{ marginBottom: 14 }, style as Style]}>
      <Text style={[text.strong, { marginBottom: 6 }]}>{label}</Text>
      <View style={[styles.field, input.multiline && { alignItems: 'flex-start', paddingVertical: 14 }, focused && { borderColor: color.focus, borderWidth: 2 }, error && { borderColor: tone.bad.fg, borderWidth: 2 }]}>
        {Icon && <Icon size={20} color={color.muted} />}
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={color.muted}
          selectionColor={color.focus}
          secureTextEntry={hidden}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[styles.input, input.multiline && { minHeight: 76, textAlignVertical: 'top' }]}
          {...input}
        />
        {secret && <Pressable onPress={() => setHidden(!hidden)} hitSlop={12} accessibilityRole="button" accessibilityLabel={hidden ? 'Show password' : 'Hide password'}><Toggle size={21} color={color.muted} /></Pressable>}
      </View>
      {error ? <Text accessibilityLiveRegion="polite" style={{ fontFamily: font.semi, fontSize: 15, color: tone.bad.fg, marginTop: 6 }}>{error}</Text> : null}
    </View>
  );
}

/** A row that opens another page. Use inside a Card with no padding. */
export function LinkRow({ icon, title, value, onPress, last = false }: { icon: LucideIcon; title: string; value?: string; onPress: () => void; last?: boolean }) {
  const { color, text } = useTheme();
  const styles = useStyles();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.linkRow, !last && styles.divider, pressed && { opacity: 0.6 }]}>
      <Tile icon={icon} size={40} />
      <Text style={[text.strong, { flex: 1, fontSize: 17 }]}>{title}</Text>
      {value ? <Text numberOfLines={1} style={[text.body, { color: color.muted, maxWidth: 150 }]}>{value}</Text> : null}
      <ChevronRight size={19} color={color.muted} />
    </Pressable>
  );
}

/** Two or more choices, one of them on */
export function Choice<V extends string>({ options, value, onChange, label }: { options: { value: V; title: string }[]; value: V; onChange: (value: V) => void; label: string }) {
  const { color, text } = useTheme();
  const styles = useStyles();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.choice}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="radio" accessibilityState={{ checked: on }} style={[styles.choiceItem, on && { backgroundColor: color.strong }]}>
            <Text maxFontSizeMultiplier={1.3} style={[text.strong, { fontSize: 15 }, on && { color: color.onStrong }]}>{o.title}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * Scrolls, reloads when pulled down, and stays below the status bar.
 * `wide` leaves the sides to the page; `bleed` also lets the top go under the status bar.
 * `photo` says that the top is a picture: the status bar then gets a dark band and light signs.
 */
export function Screen({ children, bleed = false, wide = false, photo = false, refreshing, onRefresh, footer, bottom = 28, background }: {
  children: ReactNode; bleed?: boolean; wide?: boolean; photo?: boolean; refreshing?: boolean; onRefresh?: () => void; footer?: ReactNode; bottom?: number; background?: string;
}) {
  const { color } = useTheme();
  const { top } = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: background ?? color.bg, paddingTop: bleed ? 0 : top }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: bleed || wide ? 0 : 16, paddingHorizontal: bleed || wide ? 0 : 20, paddingBottom: bottom }}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
        refreshControl={onRefresh ? <RefreshControl refreshing={Boolean(refreshing)} onRefresh={onRefresh} colors={[color.primary]} progressBackgroundColor={color.surface} tintColor={color.primary} progressViewOffset={bleed ? top : 0} /> : undefined}
      >
        {children}
      </ScrollView>
      {photo && <><StatusBar style="light" /><View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: top, backgroundColor: color.scrim }} /></>}
      {footer}
    </View>
  );
}

/** Shown when there is nothing yet, or when loading failed */
export function Notice({ title, message, action, onAction }: { title: string; message: string; action?: string; onAction?: () => void }) {
  const { color } = useTheme();
  const styles = useStyles();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 36, paddingHorizontal: 20 }}>
      <View style={styles.emptyPlate} />
      <T as="section" style={{ textAlign: 'center', marginTop: 18 }}>{title}</T>
      <T style={{ textAlign: 'center', color: color.muted, marginTop: 6, marginBottom: 18 }}>{message}</T>
      {action && onAction && <Button title={action} onPress={onAction} kind="plain" height={52} style={{ paddingHorizontal: 28 }} />}
    </View>
  );
}

/** Grey shapes where content is about to appear */
export function Loading({ rows = 3 }: { rows?: number }) {
  const styles = useStyles();
  return (
    <View accessible accessibilityLabel="Loading" accessibilityState={{ busy: true }} style={{ gap: 12 }}>
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={[styles.card, { flexDirection: 'row', gap: 14, padding: 12 }]}>
          <View style={[styles.bone, { width: 78, height: 78, borderRadius: radius.control }]} />
          <View style={{ flex: 1, gap: 10, justifyContent: 'center' }}>
            <View style={[styles.bone, { width: '70%', height: 16 }]} />
            <View style={[styles.bone, { width: '45%', height: 14 }]} />
          </View>
        </View>
      ))}
    </View>
  );
}

const makeStyles = ({ color, shadow, lift }: Theme) => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: color.surface, borderRadius: radius.card, borderWidth: 1, borderColor: color.border, padding: 16, ...shadow },
  /** A quiet band for the one fact a screen is about, such as when the food arrives */
  band: { backgroundColor: color.surface2, borderRadius: radius.sheet, borderWidth: 1, borderColor: color.border, padding: 20 },
  divider: { borderBottomWidth: 1, borderBottomColor: color.border },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: radius.control, borderWidth: 1, paddingHorizontal: 20, paddingVertical: 10 },
  buttonText: { fontFamily: font.bold, fontSize: 17 },
  iconButton: { width: 48, height: 48, borderRadius: radius.control, backgroundColor: color.surface, borderWidth: 1, borderColor: color.border, alignItems: 'center', justifyContent: 'center' },
  plate: { backgroundColor: color.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  plateTime: { fontFamily: font.number, color: color.onAccent, letterSpacing: -1, fontVariant: ['tabular-nums'] },
  plateLabel: { fontFamily: font.semi, color: color.onAccent, marginTop: 1 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', borderRadius: radius.tag, paddingHorizontal: 9, paddingVertical: 5 },
  photo: { backgroundColor: color.surface2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', backgroundColor: color.surface2, borderRadius: radius.control },
  step: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  field: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, borderRadius: radius.control, backgroundColor: color.surface, borderWidth: 1, borderColor: color.borderStrong, paddingHorizontal: 16 },
  input: { flex: 1, fontFamily: font.regular, fontSize: 17, color: color.text, paddingVertical: 0 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 62 },
  choice: { flexDirection: 'row', alignSelf: 'flex-start', padding: 3, borderRadius: radius.control, backgroundColor: color.surface2 },
  choiceItem: { minHeight: 44, paddingHorizontal: 13, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  emptyPlate: { width: 88, height: 88, borderRadius: radius.card, borderWidth: 2, borderStyle: 'dashed', borderColor: color.borderStrong },
  bone: { backgroundColor: color.surface2, borderRadius: 7 },
  sheet: { backgroundColor: color.bg, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, marginTop: -24, paddingHorizontal: 20, paddingTop: 24 },
  bottomBar: { backgroundColor: color.surface, borderTopWidth: 1, borderTopColor: color.border, padding: 20, ...lift },
});
const sheets: Record<Scheme, ReturnType<typeof makeStyles>> = { light: makeStyles(themes.light), dark: makeStyles(themes.dark) };

/** Shapes shared by the screens, in the colours of the theme that is on */
export const useStyles = () => sheets[useTheme().scheme];
