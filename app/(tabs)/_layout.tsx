import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { COLORS } from '../../src/theme/tokens';

type SparkTabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>
>[0];

interface TabMeta {
  label: string;
  activeIcon: keyof typeof Ionicons.glyphMap;
  inactiveIcon: keyof typeof Ionicons.glyphMap;
}

const TAB_META: Record<string, TabMeta> = {
  index: { label: '今日', activeIcon: 'flame', inactiveIcon: 'flame-outline' },
  plans: { label: '计划', activeIcon: 'barbell', inactiveIcon: 'barbell-outline' },
  calendar: { label: '日历', activeIcon: 'calendar', inactiveIcon: 'calendar-outline' },
  profile: { label: '我的', activeIcon: 'trophy', inactiveIcon: 'trophy-outline' },
};

function SparkFitTabBar({ state, emitter, navigateToTab, insets }: SparkTabBarProps) {
  const bottomPad = Math.max(insets.bottom, Platform.OS === 'ios' ? 16 : 8);

  return (
    <View style={[styles.barOuter, { paddingBottom: bottomPad }]}>
      <View style={styles.barInner}>
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const meta = TAB_META[route.name] ?? {
            label: route.name,
            activeIcon: 'ellipse',
            inactiveIcon: 'ellipse-outline',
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
              style={({ pressed }) => [
                styles.tabBtn,
                pressed && { opacity: 0.78 },
              ]}
            >
              <View style={[styles.pillWrap, isFocused && styles.pillWrapActive]}>
                <Ionicons
                  name={isFocused ? meta.activeIcon : meta.inactiveIcon}
                  size={21}
                  color={isFocused ? COLORS.primary : COLORS.inkMuted}
                />
                <Text style={[styles.tabLabel, isFocused && styles.tabLabelActive]}>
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
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen name="index" options={{ title: '今日' }} />
      <Tabs.Screen name="plans" options={{ title: '计划' }} />
      <Tabs.Screen name="calendar" options={{ title: '日历' }} />
      <Tabs.Screen name="profile" options={{ title: '我的' }} />
    </Tabs>
  );
}

const barShadow: ViewStyle =
  Platform.OS === 'web'
    ? ({
        boxShadow: '0 -6px 24px rgba(21, 29, 44, 0.06)',
      } as ViewStyle)
    : {
        shadowColor: '#151D2C',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.06,
        shadowRadius: 12,
        elevation: 10,
      };

const styles = StyleSheet.create({
  barOuter: {
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
    paddingHorizontal: 10,
    ...barShadow,
  },
  barInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 16,
    minWidth: 66,
  },
  pillWrapActive: {
    backgroundColor: COLORS.primarySoft,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkMuted,
    marginTop: 2,
  },
  tabLabelActive: {
    color: COLORS.primaryDark,
    fontWeight: '800',
  },
});
