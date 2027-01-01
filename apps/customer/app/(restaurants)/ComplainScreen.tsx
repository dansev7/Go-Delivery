import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { errorText } from '@shared/api';
import { Check } from '@shared/icons';
import { useTheme } from '@shared/theme';
import { BackButton, Button, Field, Screen, T, useStyles } from '@shared/ui';
import { complain } from '../../lib/api';

const TOPICS = [['late', 'It came late'], ['missing', 'Something is missing'], ['quality', 'The food is not good'], ['rider', 'About the rider'], ['payment', 'About the payment'], ['other', 'Something else']] as const;

export default function ComplainScreen() {
  const { color } = useTheme();
  const styles = useStyles();
  const router = useRouter();
  const orderId = Number(useLocalSearchParams<{ orderId: string }>().orderId);
  const [topic, setTopic] = useState<string>();
  const [message, setMessage] = useState('');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setTried(true);
    if (!topic || message.trim().length < 5) return;
    setBusy(true);
    try {
      await complain(orderId, topic, message.trim());
      Alert.alert('We have it', 'The office reads it and answers you. You find the answer under You, Help.');
      router.back();
    } catch (e) {
      Alert.alert('Not sent', errorText(e, 'Please try again.'));
      setBusy(false);
    }
  };
  return (
    <Screen>
      <BackButton />
      <T as="title" style={{ marginTop: 18, marginBottom: 6 }}>What went wrong?</T>
      <T as="small" style={{ marginBottom: 18 }}>Order {orderId}</T>
      <View accessibilityRole="radiogroup" style={[styles.card, { paddingVertical: 4, marginBottom: 18 }]}>
        {TOPICS.map(([value, title], i) => {
          const on = topic === value;
          return (
            <Pressable key={value} onPress={() => setTopic(value)} accessibilityRole="radio" accessibilityState={{ checked: on }} style={[styles.row, { gap: 13, minHeight: 54 }, i < TOPICS.length - 1 && styles.divider]}>
              <View style={[styles.center, { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: on ? color.strong : color.borderStrong, backgroundColor: on ? color.strong : color.surface }]}>{on && <Check size={16} color={color.onStrong} strokeWidth={3} />}</View>
              <T style={{ fontSize: 17 }}>{title}</T>
            </Pressable>
          );
        })}
      </View>
      <Field label="What happened?" value={message} onChangeText={setMessage} multiline maxLength={1000} placeholder="One drink was not in the bag" error={tried && message.trim().length < 5 ? 'Please write what happened' : tried && !topic ? 'Choose what it is about' : undefined} />
      <Button title="Send to the office" height={60} busy={busy} onPress={send} />
    </Screen>
  );
}
