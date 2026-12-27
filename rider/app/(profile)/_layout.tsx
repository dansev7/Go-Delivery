import { Stack } from 'expo-router';
import { color } from '@shared/theme';

export default function Layout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.ground } }} />;
}
