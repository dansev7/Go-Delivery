import { Redirect } from 'expo-router';
import { useSession } from '@shared/session';

export default function Start() {
  const { ready, signedIn } = useSession();
  if (!ready) return null;
  return <Redirect href={signedIn ? '/HomeScreen' : '/SignIn'} />;
}
