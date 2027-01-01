import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useSession } from '@shared/session';
import { WELCOMED } from './(auth)/Welcome';

export default function Start() {
  const { ready, signedIn } = useSession();
  const [welcomed, setWelcomed] = useState<boolean>();
  useEffect(() => { SecureStore.getItemAsync(WELCOMED).then((v) => setWelcomed(v === 'yes'), () => setWelcomed(true)); }, []);
  if (!ready || welcomed === undefined) return null;
  return <Redirect href={signedIn ? '/HomeScreen' : welcomed ? '/SignIn' : '/Welcome'} />;
}
