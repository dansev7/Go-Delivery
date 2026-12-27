import { Tabs } from 'expo-router';
import { ReceiptText, UserRound, Utensils } from '@shared/icons';
import { makeTabBar } from '@shared/TabBar';

const TabBar = makeTabBar({
  HomeScreen: { title: 'Eat', icon: Utensils },
  OrderScreen: { title: 'Orders', icon: ReceiptText },
  ProfileScreen: { title: 'You', icon: UserRound },
});

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="HomeScreen" />
      <Tabs.Screen name="OrderScreen" />
      <Tabs.Screen name="ProfileScreen" />
    </Tabs>
  );
}
