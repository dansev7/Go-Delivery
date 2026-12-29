// The building blocks of both mobile apps
import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputProps, type TextProps, type ViewStyle,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronRight, Eye, EyeOff, Minus, Plus, Star, Utensils, type LucideIcon } from './icons';
import { color, font, lift, shadow, text, tone, type Tone } from './theme';
import { imageUrl } from './api';
import { initials } from './format';

type Style = StyleProp<ViewStyle>;

/** Text in one of the styles of the type scale. Headings are announced as such. */
export function T({ as = 'body', style, ...props }: TextProps & { as?: keyof typeof text }) {
  const heading = as === 'hero' || as === 'title' || as === 'section';
  return <Text accessibilityRole={heading ? 'header' : undefined} maxFontSizeMultiplier={1.4} style={[text[as], style]} {...props} />;
}

export function Card({ children, style }: { children: ReactNode; style?: Style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const BUTTONS = {
  main: { bg: color.ink, fg: color.card },
  sun: { bg: color.sun, fg: color.ink },
  soft: { bg: color.tint, fg: color.ink },
  plain: { bg: color.card, fg: color.ink },
  danger: { bg: color.card, fg: tone.bad.fg },
  clear: { bg: 'transparent', fg: color.card },
} as const;

export function Button({ title, onPress, kind = 'main', icon: Icon, right, height = 58, busy = false, disabled = false, style }: {
  title: string; onPress: () => void; kind?: keyof typeof BUTTONS; icon?: LucideIcon; right?: string;
  height?: number; busy?: boolean; disabled?: boolean; style?: Style;
}) {
  const { bg, fg } = BUTTONS[kind];
  const off = busy || disabled;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={right ? `${title}, ${right}` : title}
      accessibilityState={{ disabled: off, busy }}
      style={({ pressed }) => [styles.button, { minHeight: height, backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 }, style]}
    >
      {busy ? <ActivityIndicator color={fg} /> : (
        <>
          {Icon && <Icon size={20} color={fg} />}
          <Text maxFontSizeMultiplier={1.3} style={[styles.buttonText, { color: fg }, height < 50 && { fontSize: 16 }, right !== undefined && { flex: 1 }]}>{title}</Text>
          {right !== undefined && <Text maxFontSizeMultiplier={1.3} style={[styles.buttonText, { color: fg }]}>{right}</Text>}
        </>
      )}
    </Pressable>
  );
}

export function IconButton({ icon: Icon, label, onPress, style }: { icon: LucideIcon; label: string; onPress: () => void; style?: Style }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.7 }, style]}>
      <Icon size={24} color={color.ink} strokeWidth={2.3} />
    </Pressable>
  );
}

export function BackButton({ style }: { style?: Style }) {
  const router = useRouter();
  return <IconButton icon={ChevronLeft} label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={style} />;
}

/** The sun: now, or a promised time. Never decoration around other text. */
export function Sun({ size, time, label, ring, style }: { size: number; time?: string; label?: string; ring?: string; style?: Style }) {
  return (
    <View
      accessible={Boolean(time)}
      accessibilityLabel={time ? `${time} ${label ?? ''}` : undefined}
      style={[styles.sun, { width: size, height: size, borderRadius: size / 2 }, ring ? { borderWidth: Math.max(4, size / 22), borderColor: ring } : null, style]}
    >
      {time ? <Text allowFontScaling={false} style={[styles.sunTime, { fontSize: size * (time.length > 4 ? 0.27 : 0.31), lineHeight: size * 0.33 }]}>{time}</Text> : null}
      {time && label ? <Text allowFontScaling={false} style={[styles.sunLabel, { fontSize: Math.max(12, size * 0.115) }]}>{label}</Text> : null}
    </View>
  );
}

export function Tag({ title, kind, icon: Icon }: { title: string; kind: Tone; icon?: LucideIcon }) {
  const { fg, bg } = tone[kind];
  return (
    <View style={[styles.tag, { backgroundColor: bg }]}>
      {Icon && <Icon size={14} color={fg} strokeWidth={2.5} />}
      <Text style={{ fontFamily: font.semi, fontSize: 14, color: fg }}>{title}</Text>
    </View>
  );
}

export function Tile({ icon: Icon, bg = color.tint, fg = color.plum, size = 42 }: { icon: LucideIcon; bg?: string; fg?: string; size?: number }) {
  return <View style={[styles.center, { width: size, height: size, borderRadius: size * 0.32, backgroundColor: bg }]}><Icon size={size * 0.5} color={fg} /></View>;
}

/** An uploaded photo, or a quiet placeholder when there is none or it fails */
export function Photo({ image, style, label }: { image?: string | null; style?: Style; label?: string }) {
  const [failed, setFailed] = useState(false);
  const uri = imageUrl(image);
  return (
    <View style={[styles.photo, style]}>
      {uri && !failed
        ? <Image source={{ uri }} onError={() => setFailed(true)} accessibilityLabel={label} accessible={Boolean(label)} resizeMode="cover" style={StyleSheet.absoluteFill} />
        : <Utensils size={26} color={color.plum} opacity={0.55} />}
    </View>
  );
}

export function Avatar({ name, size = 52, dark = true }: { name: string; size?: number; dark?: boolean }) {
  return (
    <View style={[styles.center, { width: size, height: size, borderRadius: size / 2, backgroundColor: dark ? color.ink : color.tint }]}>
      <Text allowFontScaling={false} style={{ fontFamily: font.bold, fontSize: size * 0.36, color: dark ? color.card : color.plum }}>{initials(name)}</Text>
    </View>
  );
}

/** 4.7, or "New" before anyone has rated it */
export function Rating({ value, count }: { value: number | string | null; count?: number }) {
  const rated = Number(value) > 0;
  return (
    <View style={styles.row} accessible accessibilityLabel={rated ? `Rated ${Number(value).toFixed(1)} out of 5${count ? ` by ${count}` : ''}` : 'Not rated yet'}>
      <Star size={16} color="#B87400" fill={rated ? color.sun : 'none'} />
      <Text style={[text.strong, { marginLeft: 4 }]}>{rated ? Number(value).toFixed(1) : 'New'}</Text>
    </View>
  );
}

export function Stars({ value, size = 18, onChange }: { value: number; size?: number; onChange?: (value: number) => void }) {
  const star = (n: number) => <Star size={size} color={n <= value ? '#B87400' : '#B99FB0'} fill={n <= value ? color.sun : 'none'} strokeWidth={1.6} />;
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
  return (
    <View style={[styles.stepper, style]}>
      <Pressable onPress={() => onChange(value - 1)} disabled={value <= min} accessibilityRole="button" accessibilityLabel={`Remove one ${name}`} style={[styles.step, value <= min && { opacity: 0.35 }]}><Minus size={18} color={color.ink} strokeWidth={2.6} /></Pressable>
      <Text accessibilityLabel={`${value} ${name}`} style={[text.name, { minWidth: 20, textAlign: 'center' }]}>{value}</Text>
      <Pressable onPress={() => onChange(value + 1)} disabled={value >= 99} accessibilityRole="button" accessibilityLabel={`Add one ${name}`} style={styles.step}><Plus size={18} color={color.ink} strokeWidth={2.6} /></Pressable>
    </View>
  );
}

export function Field({ label, icon: Icon, error, secret = false, style, ...input }: TextInputProps & { label: string; icon?: LucideIcon; error?: string; secret?: boolean; style?: Style }) {
  const [hidden, setHidden] = useState(secret);
  const [focused, setFocused] = useState(false);
  const Toggle = hidden ? Eye : EyeOff;
  return (
    <View style={[{ marginBottom: 14 }, style as Style]}>
      <Text style={[text.strong, { marginBottom: 6 }]}>{label}</Text>
      <View style={[styles.field, input.multiline && { alignItems: 'flex-start', paddingVertical: 14 }, focused && { borderColor: color.ink }, error && { borderColor: tone.bad.fg }]}>
        {Icon && <Icon size={20} color={color.muted} />}
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor="#8A7484"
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
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.choice}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="radio" accessibilityState={{ checked: on }} style={[styles.choiceItem, on && { backgroundColor: color.ink }]}>
            <Text style={[text.strong, on && { color: color.card }]}>{o.title}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Scrolls, reloads when pulled down, and keeps clear of the status bar unless a picture goes under it */
export function Screen({ children, bleed = false, refreshing, onRefresh, footer, bottom = 28, background = color.ground }: {
  children: ReactNode; bleed?: boolean; refreshing?: boolean; onRefresh?: () => void; footer?: ReactNode; bottom?: number; background?: string;
}) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: background }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: bleed ? 0 : top + 16, paddingHorizontal: bleed ? 0 : 20, paddingBottom: bottom }}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
        refreshControl={onRefresh ? <RefreshControl refreshing={Boolean(refreshing)} onRefresh={onRefresh} colors={[color.plum]} tintColor={color.plum} progressViewOffset={top} /> : undefined}
      >
        {children}
      </ScrollView>
      {footer}
    </View>
  );
}

/** Shown when there is nothing yet, or when loading failed */
export function Notice({ title, message, action, onAction }: { title: string; message: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 36, paddingHorizontal: 20 }}>
      <View style={styles.emptySun} />
      <T as="section" style={{ textAlign: 'center', marginTop: 18 }}>{title}</T>
      <T style={{ textAlign: 'center', color: color.muted, marginTop: 6, marginBottom: 18 }}>{message}</T>
      {action && onAction && <Button title={action} onPress={onAction} height={52} style={{ paddingHorizontal: 28 }} />}
    </View>
  );
}

/** Grey shapes where content is about to appear */
export function Loading({ rows = 3 }: { rows?: number }) {
  return (
    <View accessible accessibilityLabel="Loading" accessibilityState={{ busy: true }} style={{ gap: 14 }}>
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={[styles.card, { flexDirection: 'row', gap: 14, padding: 12 }]}>
          <View style={[styles.bone, { width: 78, height: 78, borderRadius: 16 }]} />
          <View style={{ flex: 1, gap: 10, justifyContent: 'center' }}>
            <View style={[styles.bone, { width: '70%', height: 16 }]} />
            <View style={[styles.bone, { width: '45%', height: 14 }]} />
          </View>
        </View>
      ))}
    </View>
  );
}

export const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: color.card, borderRadius: 22, padding: 16, ...shadow },
  divider: { borderBottomWidth: 1, borderBottomColor: color.line },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 18, paddingHorizontal: 20, paddingVertical: 10 },
  buttonText: { fontFamily: font.bold, fontSize: 18 },
  iconButton: { width: 48, height: 48, borderRadius: 16, backgroundColor: color.card, alignItems: 'center', justifyContent: 'center', ...shadow },
  sun: { backgroundColor: color.sun, alignItems: 'center', justifyContent: 'center' },
  sunTime: { fontFamily: font.number, color: color.ink, letterSpacing: -0.8 },
  sunLabel: { fontFamily: font.semi, color: color.ink, marginTop: 1 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', borderRadius: 9, paddingHorizontal: 9, paddingVertical: 5 },
  photo: { backgroundColor: color.tint, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', backgroundColor: color.tint, borderRadius: 14 },
  step: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  field: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, borderRadius: 16, backgroundColor: color.card, borderWidth: 1.5, borderColor: '#DCCAD6', paddingHorizontal: 16 },
  input: { flex: 1, fontFamily: font.regular, fontSize: 17, color: color.ink, paddingVertical: 0 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 62 },
  choice: { flexDirection: 'row', padding: 3, borderRadius: 14, backgroundColor: color.ground },
  choiceItem: { minHeight: 44, paddingHorizontal: 14, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  emptySun: { width: 104, height: 104, borderRadius: 52, borderWidth: 3, borderStyle: 'dashed', borderColor: '#B99FB0' },
  bone: { backgroundColor: '#EFE6EC', borderRadius: 7 },
  sheet: { backgroundColor: color.ground, borderTopLeftRadius: 32, borderTopRightRadius: 32, marginTop: -34, paddingHorizontal: 20, paddingTop: 24 },
  bottomBar: { backgroundColor: color.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, boxShadow: '0 -8px 26px rgba(50,16,42,0.1)' },
  lift,
});
