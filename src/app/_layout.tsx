import { DMMono_400Regular, DMMono_500Medium } from '@expo-google-fonts/dm-mono';
import { Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold, useFonts } from '@expo-google-fonts/figtree';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { color } from '../design/tokens';
import { AppProvider, useApp } from '../state/app';
import { HealthProvider } from '../state/health';
import { NightProvider } from '../state/night';
import { PurchasesProvider } from '../state/purchases';
import { RemindersProvider } from '../state/reminders';

if (__DEV__ && Platform.OS === 'web') require('../dev/devNative').installDevNative(window.location.search);

void SplashScreen.preventAutoHideAsync();

function WhenReady({ children }: { children: ReactNode }) {
  const { ready } = useApp();
  const [fonts, fontError] = useFonts({ DMMono_400Regular, DMMono_500Medium, Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold });
  const show = ready && (fonts || !!fontError);
  useEffect(() => {
    if (show) void SplashScreen.hideAsync();
  }, [show]);
  return show ? children : null;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider style={{ backgroundColor: color.bg }}>
      <AppProvider>
        <PurchasesProvider>
          <NightProvider>
            <HealthProvider>
              <RemindersProvider>
              <StatusBar style="light" />
              <WhenReady>
                <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg } }}>
                  <Stack.Screen name="(tabs)" />
                  <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
                  <Stack.Screen name="session/[id]" options={{ presentation: 'fullScreenModal', animation: 'fade', gestureEnabled: false }} />
                  <Stack.Screen name="sound/[id]" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
                  <Stack.Screen name="paywall" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
                  <Stack.Screen name="schedule" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
                  <Stack.Screen name="help" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
                </Stack>
              </WhenReady>
              </RemindersProvider>
            </HealthProvider>
          </NightProvider>
        </PurchasesProvider>
      </AppProvider>
    </SafeAreaProvider>
  );
}
