import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { LucideIcon } from './icons';
import { font, useTheme } from './theme';

type Props = {
  state: { index: number; routes: { key: string; name: string }[] };
  emitter: { emit: (event: { type: 'tabPress'; target: string; canPreventDefault: true }) => { defaultPrevented: boolean } };
  navigateToTab: (routeKey: string) => void;
};

/** The bar at the bottom. `tabs` says how each route is called and drawn. */
export const makeTabBar = (tabs: Record<string, { title: string; icon: LucideIcon }>) => function TabBar({ state, emitter, navigateToTab }: Props) {
  const { color } = useTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: color.surface, borderTopWidth: 1, borderTopColor: color.border, paddingBottom: Math.max(bottom, 8) }}>
      {state.routes.map((route, i) => {
        const tab = tabs[route.name];
        if (!tab) return null;
        const on = i === state.index;
        const press = () => {
          const { defaultPrevented } = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!on && !defaultPrevented) navigateToTab(route.key);
        };
        return (
          <Pressable key={route.key} onPress={press} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={tab.title} style={{ flex: 1, alignItems: 'center', gap: 4, minHeight: 56, paddingTop: 10 }}>
            {/* Where you are is a line and a heavier word, not only a colour */}
            <View style={{ position: 'absolute', top: 0, left: 12, right: 12, height: 3, borderRadius: 2, backgroundColor: on ? color.strong : 'transparent' }} />
            <tab.icon size={23} color={on ? color.text : color.muted} strokeWidth={on ? 2.4 : 2} />
            <Text maxFontSizeMultiplier={1.2} style={{ fontFamily: on ? font.bold : font.regular, fontSize: 13, color: on ? color.text : color.muted }}>{tab.title}</Text>
          </Pressable>
        );
      })}
    </View>
  );
};
