// Pays for an order that already exists. The server asks Chapa whether the
// money arrived; what the payment page says is only a hint to go and check.
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { errorText } from '@shared/api';
import { useTheme } from '@shared/theme';
import { Button, Notice, Screen, T } from '@shared/ui';
import { checkPayment, startPayment } from '../../lib/api';

type State = { step: 'starting' | 'paying' | 'checking' } | { step: 'stopped'; title: string; message: string };

export default function PaymentScreen() {
  const { color } = useTheme();
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const [state, setState] = useState<State>({ step: 'starting' });
  const [page, setPage] = useState<string>();
  const checking = useRef(false); // the payment page can report the same address twice

  const finish = useCallback(() => router.replace({ pathname: '/SuccessScreen', params: { orderId } }), [router, orderId]);

  const start = useCallback(async () => {
    setState({ step: 'starting' });
    try {
      const { paymentStatus, checkout_url } = await startPayment(Number(orderId));
      if (paymentStatus === 'paid' || !checkout_url) return finish();
      setPage(checkout_url);
      setState({ step: 'paying' });
    } catch (error) {
      setState({ step: 'stopped', title: 'The payment could not start', message: errorText(error, 'Please try again.') });
    }
  }, [orderId, finish]);

  const check = useCallback(async () => {
    if (checking.current) return;
    checking.current = true;
    setState({ step: 'checking' });
    try {
      // Chapa can need a moment to register a payment
      for (let attempt = 0; attempt < 5; attempt += 1) {
        if (await checkPayment(Number(orderId))) return finish();
        await new Promise((resolve) => { setTimeout(resolve, 2000); });
      }
      setState({ step: 'stopped', title: 'The payment did not go through', message: 'Your order is saved. If you were charged, wait a minute and try again: we check first. Anything paid twice comes back to you.' });
    } catch (error) {
      setState({ step: 'stopped', title: 'We could not check the payment', message: errorText(error, 'Please try again.') });
    } finally {
      checking.current = false;
    }
  }, [orderId, finish]);

  useEffect(() => { start(); }, [start]);

  if (state.step === 'paying' && page) {
    return (
      <View style={{ flex: 1, paddingTop: top, paddingBottom: bottom, backgroundColor: color.surface }}>
        <WebView
          source={{ uri: page }}
          startInLoadingState
          onNavigationStateChange={({ url }) => { if (url.includes('/chapa/payment-success')) check(); }}
        />
        <View style={{ padding: 12 }}><Button title="I have paid, or want to stop" kind="soft" height={50} onPress={check} /></View>
      </View>
    );
  }
  if (state.step === 'stopped') {
    return (
      <Screen>
        <Notice title={state.title} message={state.message} action="Try again" onAction={start} />
        <Button title="Go to my order" kind="soft" onPress={() => router.replace({ pathname: '/OrderDetailScreen', params: { orderId } })} />
      </Screen>
    );
  }
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 30, backgroundColor: color.bg }}>
      <ActivityIndicator size="large" color={color.primary} />
      <T as="section" accessibilityLiveRegion="polite">{state.step === 'checking' ? 'Checking your payment' : 'Opening the payment page'}</T>
    </View>
  );
}
