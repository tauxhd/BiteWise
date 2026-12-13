import { Platform } from 'react-native';

// Google's official hardcoded test IDs — no library import needed
const TEST_BANNER       = 'ca-app-pub-3940256099942544/6300978111';
const TEST_INTERSTITIAL = 'ca-app-pub-3940256099942544/1033173712';

const REAL = {
  android: {
    banner:       'ca-app-pub-8039624306902735/9807300305',
    interstitial: 'ca-app-pub-8039624306902735/8985173227',
  },
  ios: {
    banner:       TEST_BANNER,       // replace when iOS AdMob is set up
    interstitial: TEST_INTERSTITIAL, // replace when iOS AdMob is set up
  },
};

export const BANNER_UNIT_ID =
  Platform.OS === 'ios' ? REAL.ios.banner : REAL.android.banner;

export const INTERSTITIAL_UNIT_ID =
  Platform.OS === 'ios' ? REAL.ios.interstitial : REAL.android.interstitial;
