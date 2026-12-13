import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ActivityIndicator, StatusBar, KeyboardAvoidingView,
  Platform, ScrollView, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react-native';
import { Colors } from '../../constants/colors';
import { supabase } from '../../services/api/supabase';
import { sanitiseInput } from '../../services/security/sanitise';
import { showToast } from '../../utils/toast';
import { haptic } from '../../utils/haptics';

const FEATURES = ['Track Nutrition', 'AI Coach', 'Meal Plans', 'Barcode Scanner'];

interface Props {
  onSwitch: () => void;
  onSuccess: () => void;
}

export default function LoginScreen({ onSwitch, onSuccess }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const handleLogin = async () => {
    if (!email || !password) { setError('Please fill in all fields.'); haptic.warning(); return; }

    setLoading(true);
    setError(null);

    const { error: authError } = await supabase.auth.signInWithPassword({
      email: sanitiseInput(email.trim().toLowerCase()),
      password: sanitiseInput(password),
    });

    setLoading(false);

    if (authError) {
      setError(authError.message);
      haptic.error();
    } else {
      haptic.success();
      showToast.success('Welcome back!');
      onSuccess();
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary.dark} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

          {/* Top hero area */}
          <View style={styles.hero}>
            {/* Decorative circles */}
            <View style={styles.deco1} />
            <View style={styles.deco2} />

            <Image source={require('../../../assets/images/logoWhite.png')} style={styles.logo} resizeMode="contain" />
            <Text style={styles.tagline}>Your smart nutrition partner</Text>

            {/* Feature chips */}
            <View style={styles.chips}>
              {FEATURES.map((f) => (
                <View key={f} style={styles.chip}>
                  <Text style={styles.chipText}>{f}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Form card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Welcome back</Text>
            <Text style={styles.cardSub}>Sign in to continue your journey</Text>

            {error && (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            <View style={[styles.inputWrap, focusedField === 'email' && styles.inputWrapFocused]}>
              <Mail size={16} color={focusedField === 'email' ? Colors.primary.accent : '#bbb'} />
              <TextInput
                style={styles.input}
                placeholder="Email address"
                placeholderTextColor="#ccc"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={254}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
              />
            </View>

            <View style={[styles.inputWrap, focusedField === 'password' && styles.inputWrapFocused]}>
              <Lock size={16} color={focusedField === 'password' ? Colors.primary.accent : '#bbb'} />
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor="#ccc"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                maxLength={128}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                {showPassword ? <EyeOff size={16} color="#bbb" /> : <Eye size={16} color="#bbb" />}
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.btn, loading && styles.btnDisabled]}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#1a3a1a" />
              ) : (
                <>
                  <Text style={styles.btnText}>Sign in</Text>
                  <ArrowRight size={18} color="#1a3a1a" />
                </>
              )}
            </TouchableOpacity>

            <View style={styles.switchRow}>
              <Text style={styles.switchText}>Don't have an account? </Text>
              <TouchableOpacity onPress={onSwitch}>
                <Text style={styles.switchLink}>Sign up</Text>
              </TouchableOpacity>
            </View>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.primary.dark },
  flex: { flex: 1 },
  scroll: { flexGrow: 1 },

  /* Hero */
  hero: {
    backgroundColor: Colors.primary.dark,
    paddingHorizontal: 28, paddingTop: 36, paddingBottom: 40,
    alignItems: 'center', gap: 12, overflow: 'hidden',
  },
  deco1: {
    position: 'absolute', width: 220, height: 220, borderRadius: 110,
    backgroundColor: 'rgba(255,255,255,0.04)', top: -60, right: -60,
  },
  deco2: {
    position: 'absolute', width: 140, height: 140, borderRadius: 70,
    backgroundColor: 'rgba(192,221,151,0.08)', bottom: -20, left: -40,
  },
  logo: { width: 200, height: 110 },
  tagline: { fontSize: 14, color: '#9FE1CB', fontWeight: '500' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 4 },
  chip: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 12, paddingVertical: 5, borderRadius: 99,
  },
  chipText: { fontSize: 12, color: '#C0DD97', fontWeight: '500' },

  /* Card */
  card: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    padding: 28, paddingBottom: 40, gap: 14, flex: 1,
  },
  cardTitle: { fontSize: 24, fontWeight: '800', color: Colors.primary.dark },
  cardSub: { fontSize: 14, color: '#aaa', marginTop: -8 },

  errorBanner: {
    backgroundColor: '#fef2f2', borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: '#fca5a5',
  },
  errorText: { fontSize: 13, color: Colors.ui.danger },

  inputWrap: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1.5, borderColor: '#eee',
    borderRadius: 14, paddingHorizontal: 14, paddingVertical: 13,
    gap: 10, backgroundColor: '#fafafa',
  },
  inputWrapFocused: { borderColor: Colors.primary.accent, backgroundColor: '#fff' },
  input: { flex: 1, fontSize: 14, color: '#1a1a1a', padding: 0 },

  btn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, backgroundColor: '#C0DD97',
    borderRadius: 14, paddingVertical: 16, marginTop: 4,
  },
  btnDisabled: { backgroundColor: '#ddd' },
  btnText: { color: '#1a3a1a', fontSize: 16, fontWeight: '700' },

  switchRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 4 },
  switchText: { fontSize: 13, color: '#aaa' },
  switchLink: { fontSize: 13, color: Colors.primary.accent, fontWeight: '700' },
});
