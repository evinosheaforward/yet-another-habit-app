import { useEffect, useState } from 'react';
import { Platform, ScrollView, TouchableOpacity } from 'react-native';
import Constants from 'expo-constants';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

const isNative = Platform.OS !== 'web' && Constants.appOwnership !== 'expo';

export default function PrivacyPolicyScreen() {
  const [consentFormAvailable, setConsentFormAvailable] = useState(false);

  useEffect(() => {
    if (!isNative) return;
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { AdsConsent } = require('react-native-google-mobile-ads');
      AdsConsent.getConsentInfo()
        .then(({ isConsentFormAvailable }: { isConsentFormAvailable: boolean }) => {
          setConsentFormAvailable(isConsentFormAvailable);
        })
        .catch(() => {});
    } catch {}
  }, []);

  async function handleManageConsent() {
    if (!isNative) return;
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { AdsConsent } = require('react-native-google-mobile-ads');
      await AdsConsent.showForm();
    } catch {}
  }

  return (
    <ThemedView className="flex-1">
      <ScrollView contentContainerClassName="p-5 pb-10">
        <ThemedText type="title" className="mb-4 text-neutral-900 dark:text-white">
          Privacy Policy
        </ThemedText>

        <ThemedText type="subtitle" className="mb-1 mt-3 text-neutral-900 dark:text-white">
          Your Data
        </ThemedText>
        <ThemedText className="leading-5 text-neutral-700 dark:text-neutral-300">
          Your habit data is not sold or shared with third parties. It is stored solely to provide
          app functionality.
        </ThemedText>

        <ThemedText type="subtitle" className="mb-1 mt-5 text-neutral-900 dark:text-white">
          Advertising
        </ThemedText>
        <ThemedText className="leading-5 text-neutral-700 dark:text-neutral-300">
          We use Google AdMob to display ads. AdMob may collect device identifiers, IP address, and
          ad interaction data to serve and measure ads. See Google&apos;s privacy policy at
          policies.google.com/privacy for details. You can opt out of personalized ads in your device
          settings.
        </ThemedText>

        <ThemedText type="subtitle" className="mb-1 mt-5 text-neutral-900 dark:text-white">
          Authentication
        </ThemedText>
        <ThemedText className="leading-5 text-neutral-700 dark:text-neutral-300">
          Email and password authentication is managed by Firebase Authentication. We never store
          your password directly — it is handled entirely by Firebase.
        </ThemedText>

        <ThemedText type="subtitle" className="mb-1 mt-5 text-neutral-900 dark:text-white">
          What We Store
        </ThemedText>
        <ThemedText className="leading-5 text-neutral-700 dark:text-neutral-300">
          We store your activities and their history, linked to your Firebase user ID. No other
          personal information is collected or stored.
        </ThemedText>

        <ThemedText type="subtitle" className="mb-1 mt-5 text-neutral-900 dark:text-white">
          Deleting Your Data
        </ThemedText>
        <ThemedText className="leading-5 text-neutral-700 dark:text-neutral-300">
          You can delete individual activities from the activity detail page. To delete your entire
          account and all associated data, use the &ldquo;Delete Account&rdquo; button on the home
          screen.
        </ThemedText>

        {isNative && consentFormAvailable && (
          <>
            <ThemedText type="subtitle" className="mb-1 mt-5 text-neutral-900 dark:text-white">
              Ad Preferences
            </ThemedText>
            <ThemedText className="leading-5 text-neutral-700 dark:text-neutral-300">
              You can review or withdraw your ad personalisation consent at any time.
            </ThemedText>
            <TouchableOpacity
              onPress={handleManageConsent}
              className="mt-3 self-start rounded-lg bg-neutral-200 px-4 py-2 dark:bg-neutral-700"
            >
              <ThemedText className="font-medium text-neutral-900 dark:text-white">
                Manage Ad Preferences
              </ThemedText>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </ThemedView>
  );
}
