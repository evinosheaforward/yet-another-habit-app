import React from 'react';
import { render } from '@testing-library/react-native';

import { AdsConsentContext } from '@/contexts/ads-consent-context';
import { BannerAdView } from '../banner-ad';

// Override the global string mock with a jest.fn() so we can inspect rendered props.
jest.mock('react-native-google-mobile-ads', () => ({
  BannerAd: jest.fn(() => null),
  BannerAdSize: { ANCHORED_ADAPTIVE_BANNER: 'ANCHORED_ADAPTIVE_BANNER' },
}));

// Imported after the mock so we get the jest.fn() reference.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { BannerAd: MockBannerAd } = require('react-native-google-mobile-ads');

function renderWithConsent(ready: boolean, nonPersonalizedOnly = false) {
  return render(
    <AdsConsentContext.Provider value={{ ready, nonPersonalizedOnly }}>
      <BannerAdView />
    </AdsConsentContext.Provider>,
  );
}

describe('BannerAdView', () => {
  beforeEach(() => MockBannerAd.mockClear());

  it('does not render the ad while consent is pending', () => {
    renderWithConsent(false);
    expect(MockBannerAd).not.toHaveBeenCalled();
  });

  it('renders the ad once consent is ready', () => {
    renderWithConsent(true);
    expect(MockBannerAd).toHaveBeenCalledTimes(1);
  });

  it('passes empty requestOptions when consent was obtained normally', () => {
    renderWithConsent(true, false);
    expect(MockBannerAd.mock.calls[0][0].requestOptions).toEqual({});
  });

  it('passes requestNonPersonalizedAdsOnly when UMP failed', () => {
    renderWithConsent(true, true);
    expect(MockBannerAd.mock.calls[0][0].requestOptions).toEqual({
      requestNonPersonalizedAdsOnly: true,
    });
  });
});
