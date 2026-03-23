import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';

import PrivacyPolicyScreen from '../privacy-policy';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { AdsConsent } = require('react-native-google-mobile-ads');

describe('PrivacyPolicyScreen', () => {
  beforeEach(() => {
    AdsConsent.getConsentInfo.mockReset();
    AdsConsent.showForm.mockReset();
    // Default: form not available (non-EEA user)
    AdsConsent.getConsentInfo.mockResolvedValue({ isConsentFormAvailable: false });
    AdsConsent.showForm.mockResolvedValue(undefined);
  });

  it('renders all static policy sections', () => {
    render(<PrivacyPolicyScreen />);
    expect(screen.getByText('Privacy Policy')).toBeOnTheScreen();
    expect(screen.getByText('Your Data')).toBeOnTheScreen();
    expect(screen.getByText('Advertising')).toBeOnTheScreen();
    expect(screen.getByText('Authentication')).toBeOnTheScreen();
    expect(screen.getByText('What We Store')).toBeOnTheScreen();
    expect(screen.getByText('Deleting Your Data')).toBeOnTheScreen();
  });

  it('does not show the consent button when the UMP form is not available', async () => {
    AdsConsent.getConsentInfo.mockResolvedValue({ isConsentFormAvailable: false });
    render(<PrivacyPolicyScreen />);
    await waitFor(() => {
      expect(screen.queryByText('Manage Ad Preferences')).toBeNull();
    });
  });

  it('shows the consent button when the UMP form is available', async () => {
    AdsConsent.getConsentInfo.mockResolvedValue({ isConsentFormAvailable: true });
    render(<PrivacyPolicyScreen />);
    expect(await screen.findByText('Manage Ad Preferences')).toBeOnTheScreen();
  });

  it('calls AdsConsent.showForm when the button is pressed', async () => {
    AdsConsent.getConsentInfo.mockResolvedValue({ isConsentFormAvailable: true });
    render(<PrivacyPolicyScreen />);
    fireEvent.press(await screen.findByText('Manage Ad Preferences'));
    expect(AdsConsent.showForm).toHaveBeenCalledTimes(1);
  });
});
