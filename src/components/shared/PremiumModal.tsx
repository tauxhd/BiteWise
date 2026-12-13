import React from 'react';
import {
  Modal, View, Text, StyleSheet,
  TouchableOpacity, TouchableWithoutFeedback,
} from 'react-native';
import { Check, X, Zap } from 'lucide-react-native';
import { Colors } from '../../constants/colors';
import { showToast } from '../../utils/toast';
import { haptic } from '../../utils/haptics';

const FEATURES = [
  'Unlimited AI nutrition assistant',
  'Personalised 7-day meal plans',
  'Smart grocery list generation',
  'Advanced progress tracking & insights',
  'Priority support',
];

interface Props {
  visible: boolean;
  onClose: () => void;
}

export default function PremiumModal({ visible, onClose }: Props) {
  const handleUpgrade = () => {
    haptic.success();
    onClose();
    showToast.info('Coming soon!', 'Premium subscriptions launching very soon.');
  };

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback>
            <View style={styles.card}>

              {/* Dismiss */}
              <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                <X size={18} color="#9FE1CB" />
              </TouchableOpacity>

              {/* Header */}
              <View style={styles.iconWrap}>
                <Zap size={32} color="#C0DD97" fill="#C0DD97" />
              </View>
              <Text style={styles.title}>Upgrade to Premium</Text>
              <Text style={styles.subtitle}>
                Unlock the full BiteWise experience
              </Text>

              {/* Feature list */}
              <View style={styles.features}>
                {FEATURES.map((f) => (
                  <View key={f} style={styles.featureRow}>
                    <View style={styles.checkCircle}>
                      <Check size={12} color="#fff" strokeWidth={3} />
                    </View>
                    <Text style={styles.featureText}>{f}</Text>
                  </View>
                ))}
              </View>

              {/* CTA */}
              <TouchableOpacity style={styles.upgradeBtn} onPress={handleUpgrade} activeOpacity={0.85}>
                <Zap size={16} color="#1a3a1a" fill="#1a3a1a" />
                <Text style={styles.upgradeBtnText}>Upgrade Now</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={onClose} style={styles.laterBtn}>
                <Text style={styles.laterText}>Maybe later</Text>
              </TouchableOpacity>

            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    backgroundColor: Colors.primary.dark,
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(159,225,203,0.2)',
  },
  closeBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primary.accent,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: '#9FE1CB',
    textAlign: 'center',
    marginBottom: 24,
  },
  features: { width: '100%', gap: 12, marginBottom: 28 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.primary.green,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  featureText: { fontSize: 14, color: '#fff', flex: 1, lineHeight: 20 },
  upgradeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    width: '100%',
    backgroundColor: '#C0DD97',
    paddingVertical: 16,
    borderRadius: 99,
    justifyContent: 'center',
    marginBottom: 12,
  },
  upgradeBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.primary.dark,
  },
  laterBtn: { paddingVertical: 8 },
  laterText: { fontSize: 13, color: '#9FE1CB', fontWeight: '500' },
});
