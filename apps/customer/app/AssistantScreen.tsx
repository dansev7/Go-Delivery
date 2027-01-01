import { useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SendHorizontal } from '@shared/icons';
import { errorText } from '@shared/api';
import { useSession } from '@shared/session';
import { font, useTheme } from '@shared/theme';
import { BackButton, T, useStyles } from '@shared/ui';
import { DishCard } from '../components/DishCard';
import { askFood, type FoodAnswer } from '../lib/api';

type Said = { role: 'user' | 'assistant'; text: string; answer?: FoodAnswer; failed?: boolean };
const START = ['What should I eat tonight?', 'Spicy chicken', 'I have 300 birr', 'Fasting food'];

export default function AssistantScreen() {
  const { color, tone } = useTheme();
  const styles = useStyles();
  const { top, bottom } = useSafeAreaInsets();
  const { user } = useSession();
  const [said, setSaid] = useState<Said[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const list = useRef<ComponentRef<typeof ScrollView>>(null);

  const ask = async (question: string) => {
    const clean = question.trim();
    if (!clean || busy) return;
    const asked: Said[] = [...said.filter((s) => !s.failed), { role: 'user', text: clean }];
    setSaid(asked);
    setText('');
    setBusy(true);
    try {
      const answer = await askFood(asked.slice(-9).map(({ role, text: t }) => ({ role, text: t })));
      setSaid([...asked, { role: 'assistant', text: answer.reply, answer }]);
    } catch (e) {
      setSaid([...asked, { role: 'assistant', text: errorText(e, 'I could not answer that. Please try again.'), failed: true }]);
    }
    setBusy(false);
  };
  const bubble = (mine: boolean) => ({ alignSelf: mine ? 'flex-end' as const : 'flex-start' as const, maxWidth: '88%' as const, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, borderWidth: 1, borderColor: mine ? color.strong : color.border, backgroundColor: mine ? color.strong : color.surface, [mine ? 'borderBottomRightRadius' : 'borderBottomLeftRadius']: 4 });
  const last = said.at(-1);
  const next = last ? (last.failed ? [] : last.answer?.next ?? []) : START;

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <View style={[styles.row, { gap: 14, paddingTop: top + 12, paddingHorizontal: 20, paddingBottom: 12 }]}><BackButton /><T as="title" style={{ flex: 1, fontSize: 26 }}>Ask for ideas</T></View>
      <ScrollView ref={list} automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })} contentContainerStyle={{ padding: 20, gap: 12 }}>
        <View style={bubble(false)}><T style={{ fontSize: 17, lineHeight: 24 }}>{`Hello${user ? ` ${user.name.split(' ')[0]}` : ''}. Tell me what you feel like, or how much you want to spend. I look through the menus of today.`}</T></View>
        {said.map((s, i) => (
          <View key={i} style={{ gap: 10 }} accessibilityLiveRegion={i === said.length - 1 ? 'polite' : 'none'}>
            <View style={bubble(s.role === 'user')}><T style={{ fontSize: 17, lineHeight: 24, color: s.role === 'user' ? color.onStrong : s.failed ? tone.bad.fg : color.text }}>{s.text}</T></View>
            {s.answer?.dishes.map((d) => <DishCard key={d.menu_item_id} dish={d} />)}
            {s.answer && <T as="small">{s.answer.source === 'ai' ? 'AI answer. It can be wrong.' : 'Answered by fixed rules, without AI.'}</T>}
          </View>
        ))}
        {busy && <View style={bubble(false)}><ActivityIndicator color={color.primary} accessibilityLabel="Thinking" /></View>}
        {!busy && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{next.map((n) => <Pressable key={n} onPress={() => ask(n)} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 22, borderWidth: 1, borderColor: color.borderStrong, backgroundColor: color.surface }}><T as="strong">{n}</T></Pressable>)}</View>}
      </ScrollView>
      <View style={[styles.row, { gap: 10, padding: 14, paddingBottom: bottom + 14, backgroundColor: color.surface, borderTopWidth: 1, borderTopColor: color.border }]}>
        <TextInput value={text} onChangeText={setText} onSubmitEditing={() => ask(text)} returnKeyType="send" maxLength={500} accessibilityLabel="Your question" placeholder="Something warm for two" placeholderTextColor={color.muted} style={{ flex: 1, minHeight: 52, borderRadius: 12, borderWidth: 1, borderColor: color.borderStrong, paddingHorizontal: 16, backgroundColor: color.surface, fontFamily: font.regular, fontSize: 17, color: color.text }} />
        <Pressable onPress={() => ask(text)} disabled={!text.trim() || busy} accessibilityRole="button" accessibilityLabel="Ask" style={[styles.center, { width: 52, height: 52, borderRadius: 12, backgroundColor: !text.trim() || busy ? color.surface2 : color.primary }]}><SendHorizontal size={23} color={!text.trim() || busy ? color.muted : color.onPrimary} /></Pressable>
      </View>
    </View>
  );
}
