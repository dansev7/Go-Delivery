import { useState } from 'react';
import { Alert, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorText } from '@shared/api';
import { useTheme } from '@shared/theme';
import { BackButton, Button, Card, Field, Photo, Screen, Stars, T, useStyles } from '@shared/ui';
import { sendReview } from '../../lib/api';

const WORDS = ['Tap a star', 'Bad', 'Not great', 'It was fine', 'Good', 'Loved it'];

export default function ReviewScreen() {
  const { color } = useTheme();
  const styles = useStyles();
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  const { itemId, itemName, itemImage, from } = useLocalSearchParams<{ itemId: string; itemName: string; itemImage: string; from: string }>();
  const [rating, setRating] = useState(0);
  const [words, setWords] = useState('');
  const [busy, setBusy] = useState(false);

  const send = async () => {
    setBusy(true);
    try {
      await sendReview({ menu_item_id: Number(itemId), rating, review_text: words.trim() });
      Alert.alert('Thank you', 'Your rating helps others choose.');
      router.back();
    } catch (error) {
      Alert.alert('Your rating was not sent', errorText(error, 'Please try again.'));
      setBusy(false);
    }
  };

  return (
    <Screen bleed bottom={bottom + 28}>
      <Photo image={itemImage} label={itemName} style={{ height: 300 + top }} />
      <BackButton style={{ position: 'absolute', left: 16, top: top + 10 }} />
      <View style={styles.sheet}>
        <T as="title">How was the {itemName}?</T>
        <T style={{ color: color.muted, marginTop: 6, marginBottom: 14 }}>{from}</T>
        <Card style={{ paddingVertical: 12, marginBottom: 18 }}>
          <Stars value={rating} size={46} onChange={setRating} />
          <T as="name" accessibilityLiveRegion="polite" style={{ textAlign: 'center', marginTop: 4 }}>{WORDS[rating]}</T>
        </Card>
        <Field label="Anything the kitchen should know?" value={words} onChangeText={setWords} placeholder="You can leave this empty" maxLength={1000} multiline />
        <Button title="Send rating" height={60} busy={busy} disabled={rating === 0} onPress={send} />
      </View>
    </Screen>
  );
}
