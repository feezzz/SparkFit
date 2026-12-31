import { Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold } from '@expo-google-fonts/nunito';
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
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;

    // UI/UX Pro Max Athletic Font Pair: Barlow Condensed (numerals) + Barlow + 100% Simplified Noto Sans SC
    const linkId = 'sparkfit-promax-fonts';
    ['sparkfit-rounded-fonts', 'sparkfit-clean-fonts'].forEach((oldId) => {
      const el = document.getElementById(oldId);
      if (el) el.remove();
    });

    if (!document.getElementById(linkId)) {
      const link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.loli.net/css2?family=Barlow+Condensed:wght@600;700&family=Barlow:wght@500;600;700&family=Noto+Sans+SC:wght@400;500;600;700&display=swap';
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
        text-rendering: optimizeLegibility;
      }
      [class*="css-text-"]:not([style*="font-family"]),
      [class*="r-fontFamily-"]:not([style*="font-family"]) {
        font-family: ${FONT_FAMILY} !important;
      }
      [role="button"], [role="tab"], [role="checkbox"], button {
        cursor: pointer;
        transition: opacity 180ms ease, background-color 180ms ease, border-color 180ms ease, box-shadow 180ms ease;
      }
      [role="button"]:focus-visible, [role="tab"]:focus-visible, [role="checkbox"]:focus-visible, input:focus-visible {
        outline: 2px solid ${COLORS.primary};
        outline-offset: 2px;
      }
      input, textarea {
        font-family: ${FONT_FAMILY} !important;
        outline: none;
      }
      @media (prefers-reduced-motion: reduce) {
        *, *::before, *::after {
          animation-duration: 0.01ms !important;
          transition-duration: 0.01ms !important;
        }
      }
      ::-webkit-scrollbar {
        width: 5px;
        height: 5px;
      }
      ::-webkit-scrollbar-thumb {
        background: rgba(100, 116, 139, 0.35);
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
