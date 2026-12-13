import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { BANNER_UNIT_ID } from '../../constants/ads';

// BannerAd requires a native build — it is not available in Expo Go.
// This wrapper catches the import error so the app doesn't crash during development.
let BannerAd: any = null;
let BannerAdSize: any = null;
try {
  const ads = require('react-native-google-mobile-ads');
  BannerAd = ads.BannerAd;
  BannerAdSize = ads.BannerAdSize;
} catch (_) {}

interface Props {
  style?: object;
}

export default function AdBanner({ style }: Props) {
  const [failed, setFailed] = useState(false);

  if (!BannerAd || !BannerAdSize || failed) return null;

  return (
    <View style={[styles.wrap, style]}>
      <BannerAd
        unitId={BANNER_UNIT_ID}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        onAdFailedToLoad={() => setFailed(true)}
        requestOptions={{ requestNonPersonalizedAdsOnly: true }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', backgroundColor: '#f5f5f5' },
});
