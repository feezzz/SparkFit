import { Fredoka_600SemiBold, Fredoka_700Bold } from '@expo-google-fonts/fredoka';
import { Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black } from '@expo-google-fonts/nunito';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ResponsiveAppShell } from '../src/components/ResponsiveShell';
import { FitnessProvider } from '../src/store/FitnessContext';
import { COLORS, FONT_FAMILY } from '../src/theme/tokens';

export default function RootLayout() {
  useFonts({
    Fredoka_600SemiBold,
    Fredoka_700Bold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    Nunito_900Black,
  });

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;

    // Load rounded Duolingo-style Latin + CJK web fonts via fast China-accessible mirror
    const linkId = 'sparkfit-rounded-fonts';
    if (!document.getElementById(linkId)) {
      const link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.loli.net/css2?family=Fredoka:wght@600;700&family=Nunito:wght@700;800;900&family=M+PLUS+Rounded+1c:wght@500;700;800;900&family=Noto+Sans+SC:wght@500;700;900&display=swap';
      document.head.appendChild(link);
    }

    const styleId = 'sparkfit-web-polish';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `
      html, body, #root {
        background-color: ${COLORS.studioBg};
        font-family: ${FONT_FAMILY};
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
      }
      [class*="css-text-"]:not([style*="font-family"]),
      [class*="r-fontFamily-"]:not([style*="font-family"]) {
        font-family: ${FONT_FAMILY} !important;
      }
      input, textarea {
        font-family: ${FONT_FAMILY} !important;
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
