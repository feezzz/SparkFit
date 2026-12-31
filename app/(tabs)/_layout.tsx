import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, ICON_SIZE } from '../../src/theme/tokens';

type SparkTabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>
>[0];

interface TabMeta {
  label: string;
  activeIcon: keyof typeof Ionicons.glyphMap;
  inactiveIcon: keyof typeof Ionicons.glyphMap;
  activeColor: string;
  activeBg: string;
}

const TAB_META: Record<string, TabMeta> = {
  index: {
    label: '今日',
    activeIcon: 'flame',
    inactiveIcon: 'flame-outline',
    activeColor: COLORS.primaryDark,
    activeBg: COLORS.primarySoft,
  },
  plans: {
    label: '计划',
    activeIcon: 'barbell',
    inactiveIcon: 'barbell-outline',
    activeColor: COLORS.blueDark,
    activeBg: COLORS.blueSoft,
  },
  calendar: {
    label: '记录',
    activeIcon: 'calendar',
    inactiveIcon: 'calendar-outline',
    activeColor: COLORS.duoGreenDark,
    activeBg: COLORS.duoGreenSoft,
  },
  profile: {
    label: '我的',
    activeIcon: 'trophy',
    inactiveIcon: 'trophy-outline',
    activeColor: COLORS.purple,
    activeBg: COLORS.purpleSoft,
  },
};

function SparkFitTabBar({ state, emitter, navigateToTab, insets }: SparkTabBarProps) {
  const bottomPad = Math.max(insets.bottom, Platform.OS === 'ios' ? 14 : 8);

  return (
    <View style={[styles.barOuter, { paddingBottom: bottomPad }]}>
      <View style={styles.barInner}>
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const meta = TAB_META[route.name] ?? {
            label: route.name,
            activeIcon: 'ellipse',
            inactiveIcon: 'ellipse-outline',
            activeColor: COLORS.blueDark,
            activeBg: COLORS.blueSoft,
          };

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityLabel={meta.label}
              accessibilityState={{ selected: isFocused }}
              style={({ pressed }) => [styles.tabBtn, pressed && { opacity: 0.72 }]}
            >
              <View style={[styles.pillTile, isFocused && { backgroundColor: meta.activeBg }]}>
                <Ionicons
                  name={isFocused ? meta.activeIcon : meta.inactiveIcon}
                  size={ICON_SIZE.md + 1}
                  color={isFocused ? meta.activeColor : COLORS.inkMuted}
                />
                <Text
                  style={[
                    styles.tabLabel,
                    isFocused && { color: meta.activeColor, fontWeight: '700' },
                  ]}
                >
                  {meta.label}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <SparkFitTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" options={{ title: '今日' }} />
      <Tabs.Screen name="plans" options={{ title: '计划' }} />
      <Tabs.Screen name="calendar" options={{ title: '记录' }} />
      <Tabs.Screen name="profile" options={{ title: '我的' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  barOuter: {
    backgroundColor: COLORS.white,
    borderTopWidth: 1.5,
    borderTopColor: COLORS.border,
    paddingTop: 8,
    paddingHorizontal: 12,
  },
  barInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  tabBtn: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillTile: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 14,
    minWidth: 68,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.inkMuted,
    marginTop: 2,
  },
});
