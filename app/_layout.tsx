import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ResponsiveAppShell } from '../src/components/ResponsiveShell';
import { FitnessProvider } from '../src/store/FitnessContext';
import { COLORS, FONT_FAMILY } from '../src/theme/tokens';

export default function RootLayout() {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const styleId = 'sparkfit-web-polish';
    if (document.getElementById(styleId)) return;
    const styleEl = document.createElement('style');
    styleEl.id = styleId;
    styleEl.textContent = `
      html, body, #root {
        background-color: ${COLORS.studioBg};
        font-family: ${FONT_FAMILY ?? 'sans-serif'};
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
      }
      input, textarea {
        outline: none;
      }
      ::-webkit-scrollbar {
        width: 5px;
        height: 5px;
      }
      ::-webkit-scrollbar-thumb {
        background: rgba(139, 152, 171, 0.35);
        border-radius: 999px;
      }
      ::-webkit-scrollbar-track {
        background: transparent;
      }
    `;
    document.head.appendChild(styleEl);
  }, []);

  return (
    <SafeAreaProvider>
      <FitnessProvider>
        <StatusBar style="dark" />
        <ResponsiveAppShell>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: COLORS.bg },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          </Stack>
        </ResponsiveAppShell>
      </FitnessProvider>
    </SafeAreaProvider>
  );
}
