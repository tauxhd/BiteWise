import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X, Zap, ZapOff } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation';
import { getFoodByBarcode } from '../../services/api/foodApi';
import { Colors } from '../../constants/colors';
import { haptic } from '../../utils/haptics';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const FRAME_SIZE = 240;

export default function ScannerScreen() {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [torch, setTorch] = useState(false);
  const lastScanned = useRef<string>('');

  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain) {
      requestPermission();
    }
  }, [permission]);

  const handleBarcodeScan = async ({ data }: { data: string }) => {
    if (scanned || loading || data === lastScanned.current) return;
    lastScanned.current = data;
    setScanned(true);
    setLoading(true);
    setError(null);
    haptic.medium();

    try {
      const food = await getFoodByBarcode(data);
      if (food) {
        haptic.success();
        navigation.replace('NutritionDetail', { food });
      } else {
        haptic.error();
        setError('Product not found. Try searching by name instead.');
        setTimeout(() => {
          setScanned(false);
          setLoading(false);
          setError(null);
          lastScanned.current = '';
        }, 3000);
      }
    } catch (err) {
      haptic.error();
      setError('Something went wrong. Check your connection.');
      setTimeout(() => {
        setScanned(false);
        setLoading(false);
        setError(null);
        lastScanned.current = '';
      }, 3000);
    } finally {
      setLoading(false);
    }
  };

  if (!permission) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={Colors.primary.green} size="large" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.permissionScreen}>
        <StatusBar barStyle="light-content" />
        <View style={styles.permissionContent}>
          <Text style={styles.permissionTitle}>Camera Access Needed</Text>
          <Text style={styles.permissionText}>
            BiteWise needs camera access to scan barcodes on food products.
          </Text>
          <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission}>
            <Text style={styles.permissionBtnText}>Allow Camera</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancelBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.cancelBtnText}>Not now</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />

      <CameraView
        style={styles.camera}
        facing="back"
        enableTorch={torch}
        onBarcodeScanned={scanned ? undefined : handleBarcodeScan}
        barcodeScannerSettings={{
          barcodeTypes: [
            'ean13', 'ean8', 'upc_a', 'upc_e',
            'code128', 'code39', 'qr',
          ],
        }}
      />

      <View style={styles.overlayTop} pointerEvents="none" />
      <View style={styles.overlayMiddle} pointerEvents="none">
        <View style={styles.overlaySide} />
        <View style={styles.scanFrame}>
          <View style={[styles.corner, styles.cornerTL]} />
          <View style={[styles.corner, styles.cornerTR]} />
          <View style={[styles.corner, styles.cornerBL]} />
          <View style={[styles.corner, styles.cornerBR]} />
          {!loading && !error && <View style={styles.scanLine} />}
        </View>
        <View style={styles.overlaySide} />
      </View>
      <View style={styles.overlayBottom} pointerEvents="none" />

      {loading && (
        <View style={styles.loadingOverlay} pointerEvents="none">
          <ActivityIndicator size="large" color={Colors.primary.green} />
          <Text style={styles.loadingText}>Looking up product…</Text>
        </View>
      )}

      <SafeAreaView style={styles.topBar} edges={['top']}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => {
            haptic.light();
            navigation.goBack();
          }}
        >
          <X size={22} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Scan Barcode</Text>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => {
            haptic.light();
            setTorch(!torch);
          }}
        >
          {torch
            ? <Zap size={22} color={Colors.primary.green} />
            : <ZapOff size={22} color="#fff" />
          }
        </TouchableOpacity>
      </SafeAreaView>

      <View style={styles.bottomHint}>
        {error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : (
          <Text style={styles.hintText}>
            Point camera at the barcode on any food product
          </Text>
        )}
      </View>
    </View>
  );
}

const TOP_OFFSET = SCREEN_HEIGHT * 0.30;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  camera: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000' },
  permissionScreen: { flex: 1, backgroundColor: Colors.primary.dark },
  permissionContent: {
    flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32, gap: 16,
  },
  permissionTitle: { fontSize: 22, fontWeight: '700', color: '#fff', textAlign: 'center' },
  permissionText: { fontSize: 14, color: '#9FE1CB', textAlign: 'center', lineHeight: 22 },
  permissionBtn: {
    backgroundColor: Colors.primary.green, paddingVertical: 14,
    paddingHorizontal: 40, borderRadius: 99, marginTop: 8,
  },
  permissionBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  cancelBtn: { paddingVertical: 10 },
  cancelBtnText: { color: '#9FE1CB', fontSize: 14 },
  overlayTop: {
    position: 'absolute', top: 0, left: 0, right: 0,
    height: TOP_OFFSET, backgroundColor: 'rgba(0,0,0,0.62)',
  },
  overlayMiddle: {
    position: 'absolute', top: TOP_OFFSET, left: 0, right: 0,
    height: FRAME_SIZE, flexDirection: 'row',
  },
  overlaySide: { flex: 1, backgroundColor: 'rgba(0,0,0,0.62)' },
  overlayBottom: {
    position: 'absolute', top: TOP_OFFSET + FRAME_SIZE,
    left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.62)',
  },
  scanFrame: { width: FRAME_SIZE, height: FRAME_SIZE, position: 'relative' },
  corner: {
    position: 'absolute', width: 24, height: 24,
    borderColor: Colors.primary.green, borderStyle: 'solid',
  },
  cornerTL: { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderRadius: 2 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3, borderRadius: 2 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3, borderRadius: 2 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3, borderRadius: 2 },
  scanLine: {
    position: 'absolute', left: 8, right: 8, height: 2,
    backgroundColor: Colors.primary.green, top: '50%', opacity: 0.8,
  },
  loadingOverlay: {
    position: 'absolute', top: TOP_OFFSET, left: 0, right: 0,
    height: FRAME_SIZE, justifyContent: 'center', alignItems: 'center', gap: 12,
  },
  loadingText: { color: '#fff', fontSize: 13, fontWeight: '500' },
  topBar: {
    position: 'absolute', top: 0, left: 0, right: 0,
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingHorizontal: 16, paddingBottom: 12,
  },
  topTitle: { fontSize: 16, fontWeight: '600', color: '#fff' },
  iconBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center',
  },
  bottomHint: {
    position: 'absolute', bottom: 60, left: 0, right: 0,
    alignItems: 'center', paddingHorizontal: 32,
  },
  hintText: { color: 'rgba(255,255,255,0.7)', fontSize: 13, textAlign: 'center' },
  errorCard: {
    backgroundColor: 'rgba(226,75,74,0.9)', paddingVertical: 12,
    paddingHorizontal: 20, borderRadius: 12,
  },
  errorText: { color: '#fff', fontSize: 13, textAlign: 'center', fontWeight: '500' },
});