import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { LucideIcon } from './icons';
import { color, font } from './theme';

type Props = {
  state: { index: number; routes: { key: string; name: string }[] };
  emitter: { emit: (event: { type: 'tabPress'; target: string; canPreventDefault: true }) => { defaultPrevented: boolean } };
  navigateToTab: (routeKey: string) => void;
};

/** The bar at the bottom. `tabs` says how each route is called and drawn. */
export const makeTabBar = (tabs: Record<string, { title: string; icon: LucideIcon }>) => function TabBar({ state, emitter, navigateToTab }: Props) {
  const { bottom } = useSafeAreaInsets();
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: color.card, borderTopWidth: 1, borderTopColor: color.line, paddingTop: 8, paddingBottom: Math.max(bottom, 8) }}>
      {state.routes.map((route, i) => {
        const tab = tabs[route.name];
        if (!tab) return null;
        const on = i === state.index;
        const press = () => {
          const { defaultPrevented } = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!on && !defaultPrevented) navigateToTab(route.key);
        };
        return (
          <Pressable key={route.key} onPress={press} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={tab.title} style={{ flex: 1, alignItems: 'center', gap: 4, minHeight: 52 }}>
            <View style={{ width: 58, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? color.sun : 'transparent' }}>
              <tab.icon size={22} color={on ? color.ink : color.muted} />
            </View>
            <Text maxFontSizeMultiplier={1.2} style={{ fontFamily: on ? font.bold : font.regular, fontSize: 14, color: on ? color.ink : color.muted }}>{tab.title}</Text>
          </Pressable>
        );
      })}
    </View>
  );
};
