import { Tabs } from 'expo-router';
import Icon from '@expo/vector-icons/FontAwesome';

const icon = (name) =>
  function TabIcon({ focused }) {
    return <Icon name={name} size={30} color={focused ? 'orange' : 'gray'} />;
  };

export default function TabsLayout() {
  return (
    <Tabs
      // The root layout already keeps every screen above the system navigation bar
      safeAreaInsets={{ bottom: 0 }}
      screenOptions={{
        tabBarActiveTintColor: 'orange',
        tabBarInactiveTintColor: 'gray',
        headerShown: false,
        tabBarStyle: { height: 60, paddingBottom: 6, borderTopWidth: 1 },
      }}
    >
      <Tabs.Screen name="HomeScreen" options={{ title: 'Home', tabBarIcon: icon('home') }} />
      <Tabs.Screen name="EarningScreen" options={{ title: 'Earning', tabBarIcon: icon('dollar') }} />
      <Tabs.Screen name="HistoryScreen" options={{ title: 'History', tabBarIcon: icon('history') }} />
      <Tabs.Screen name="ProfileScreen" options={{ title: 'Profile', tabBarIcon: icon('user') }} />
    </Tabs>
  );
}
