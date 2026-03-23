import { createContext } from 'react';

export interface AdsConsentState {
  /** True once UMP has resolved (or failed gracefully). Gates ad loading. */
  ready: boolean;
  /** True when UMP failed — fall back to non-personalized ads only. */
  nonPersonalizedOnly: boolean;
}

export const AdsConsentContext = createContext<AdsConsentState>({
  ready: false,
  nonPersonalizedOnly: false,
});
