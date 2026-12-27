import { Tabs } from 'expo-router';
import { History, Map, UserRound, Wallet } from '@shared/icons';
import { makeTabBar } from '@shared/TabBar';

const TabBar = makeTabBar({
  HomeScreen: { title: 'Home', icon: Map },
  EarningScreen: { title: 'Earnings', icon: Wallet },
  HistoryScreen: { title: 'History', icon: History },
  ProfileScreen: { title: 'Profile', icon: UserRound },
});

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="HomeScreen" />
      <Tabs.Screen name="EarningScreen" />
      <Tabs.Screen name="HistoryScreen" />
      <Tabs.Screen name="ProfileScreen" />
    </Tabs>
  );
}
