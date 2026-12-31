import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../../src/theme/tokens';

type SparkTabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>
>[0];

interface TabMeta {
  label: string;
  activeIcon: keyof typeof Ionicons.glyphMap;
  inactiveIcon: keyof typeof Ionicons.glyphMap;
  activeColor: string;
  activeBg: string;
  activeBorder: string;
}

const TAB_META: Record<string, TabMeta> = {
  index: {
    label: '今日',
    activeIcon: 'flame',
    inactiveIcon: 'flame-outline',
    activeColor: COLORS.primaryDark,
    activeBg: COLORS.primarySoft,
    activeBorder: COLORS.primaryBorder,
  },
  plans: {
    label: '计划',
    activeIcon: 'barbell',
    inactiveIcon: 'barbell-outline',
    activeColor: COLORS.blueDark,
    activeBg: COLORS.blueSoft,
    activeBorder: COLORS.blueBorder,
  },
  calendar: {
    label: '日历',
    activeIcon: 'calendar',
    inactiveIcon: 'calendar-outline',
    activeColor: COLORS.duoGreenDark,
    activeBg: COLORS.duoGreenSoft,
    activeBorder: COLORS.duoGreenBorder,
  },
  profile: {
    label: '我的',
    activeIcon: 'trophy',
    inactiveIcon: 'trophy-outline',
    activeColor: COLORS.purpleDark,
    activeBg: COLORS.purpleSoft,
    activeBorder: COLORS.purpleBorder,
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
            activeBorder: COLORS.blueBorder,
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
              accessibilityState={{ selected: isFocused }}
              style={({ pressed }) => [styles.tabBtn, pressed && { transform: [{ scale: 0.94 }] }]}
            >
              <View
                style={[
                  styles.duoTile,
                  isFocused && {
                    backgroundColor: meta.activeBg,
                    borderColor: meta.activeBorder,
                    borderWidth: 2,
                  },
                ]}
              >
                <Ionicons
                  name={isFocused ? meta.activeIcon : meta.inactiveIcon}
                  size={22}
                  color={isFocused ? meta.activeColor : COLORS.inkMuted}
                />
                <Text
                  style={[
                    styles.tabLabel,
                    isFocused && { color: meta.activeColor, fontWeight: '900' },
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
      <Tabs.Screen name="calendar" options={{ title: '日历' }} />
      <Tabs.Screen name="profile" options={{ title: '我的' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  barOuter: {
    backgroundColor: COLORS.white,
    borderTopWidth: 2,
    borderTopColor: COLORS.border,
    paddingTop: 7,
    paddingHorizontal: 10,
  },
  barInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  duoTile: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'transparent',
    minWidth: 64,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkMuted,
    marginTop: 2,
  },
});
