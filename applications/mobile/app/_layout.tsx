import { useEffect, useState } from 'react';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Platform, View } from 'react-native';
import { useColorScheme as useNativeWindColorScheme } from 'nativewind';
import Constants from 'expo-constants';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { AdsConsentContext } from '@/contexts/ads-consent-context';
import { IntegrityGate } from '@/components/integrity-gate';
import { OnboardingProvider } from '@/onboarding/OnboardingProvider';
import { useAuthState } from '@/auth/useAuthState';
// Importing firebaseClient eagerly ensures auth + emulator are initialized at module load
import '@/auth/firebaseClient';

export const unstable_settings = {
  anchor: '(tabs)',
};

function AppContent() {
  const { user } = useAuthState();

  const content = (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="activity/[id]" options={{ title: 'Activity Details' }} />
      <Stack.Screen name="achievement/[id]" options={{ title: 'Achievement' }} />
      <Stack.Screen name="activity/history" options={{ title: 'Activity History' }} />
      <Stack.Screen name="todo-settings" options={{ title: 'Todo Settings' }} />
      <Stack.Screen name="privacy-policy" options={{ title: 'Privacy Policy' }} />
    </Stack>
  );

  if (!user) return content;

  return <OnboardingProvider>{content}</OnboardingProvider>;
}

function RootLayoutInner() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const { setColorScheme } = useNativeWindColorScheme();
  const isNotNative = Platform.OS === 'web' || Constants.appOwnership === 'expo';
  const [consentState, setConsentState] = useState<{ ready: boolean; nonPersonalizedOnly: boolean }>(
    // On web and Expo Go there is no consent flow — treat as immediately ready.
    { ready: isNotNative, nonPersonalizedOnly: false },
  );

  useEffect(() => {
    // Ensures Tailwind `dark:` variants respond to the app theme
    setColorScheme(colorScheme === 'dark' ? 'dark' : 'light');
  }, [colorScheme, setColorScheme]);

  useEffect(() => {
    // Initialize Google UMP consent on every app start.
    // For EEA/UK/CH users this shows the GDPR consent form if required.
    // Skipped in Expo Go and on web where the native module is unavailable.
    if (Platform.OS === 'web' || Constants.appOwnership === 'expo') return;
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { AdsConsent } = require('react-native-google-mobile-ads');
      AdsConsent.requestInfoUpdate()
        .then(() => AdsConsent.loadAndShowConsentFormIfRequired())
        .then(() => setConsentState({ ready: true, nonPersonalizedOnly: false }))
        .catch(() => setConsentState({ ready: true, nonPersonalizedOnly: true }));
    } catch {
      setConsentState({ ready: true, nonPersonalizedOnly: true });
    }
  }, []);

  return (
    <AdsConsentContext.Provider value={consentState}>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <IntegrityGate>
          <View style={{ flex: 1, paddingTop: insets.top, paddingBottom: insets.bottom }}>
            <AppContent />
          </View>
        </IntegrityGate>

        <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      </ThemeProvider>
    </AdsConsentContext.Provider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <RootLayoutInner />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
