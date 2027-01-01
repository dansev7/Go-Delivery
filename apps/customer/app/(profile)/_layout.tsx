import { Stack } from 'expo-router';
import { useTheme } from '@shared/theme';

export default function Layout() {
  const { color } = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg } }} />;
}
