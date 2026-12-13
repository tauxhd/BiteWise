import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ActivityIndicator, StatusBar, KeyboardAvoidingView,
  Platform, ScrollView, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Mail, Lock, Eye, EyeOff, User, ArrowRight } from 'lucide-react-native';
import { Colors } from '../../constants/colors';
import { supabase } from '../../services/api/supabase';
import { sanitiseInput } from '../../services/security/sanitise';
import { showToast } from '../../utils/toast';
import { haptic } from '../../utils/haptics';

interface Props {
  onSwitch: () => void;
  onSuccess: () => void;
}

export default function SignupScreen({ onSwitch, onSuccess }: Props) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const handleSignup = async () => {
    if (!fullName || !email || !password || !confirmPassword) {
      setError('Please fill in all fields.'); haptic.warning(); return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.'); haptic.warning(); return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.'); haptic.warning(); return;
    }

    setLoading(true);
    setError(null);

    const { error: authError } = await supabase.auth.signUp({
      email: sanitiseInput(email.trim().toLowerCase()),
      password: sanitiseInput(password),
      options: { data: { full_name: sanitiseInput(fullName.trim()) } },
    });

    setLoading(false);

    if (authError) {
      setError(authError.message);
      haptic.error();
      showToast.error('Sign up failed', authError.message);
    } else {
      haptic.success();
      onSuccess();
    }
  };

  const focused = (field: string) => focusedField === field;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary.dark} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

          {/* Hero */}
          <View style={styles.hero}>
            <View style={styles.deco1} />
            <View style={styles.deco2} />
            <Image source={require('../../../assets/images/logoWhite.png')} style={styles.logo} resizeMode="contain" />
            <Text style={styles.heroTitle}>Join BiteWise</Text>
            <Text style={styles.heroSub}>Track smarter. Eat better. Live healthier.</Text>
          </View>

          {/* Progress dots */}
          <View style={styles.progressRow}>
            <View style={[styles.dot, styles.dotActive]} />
            <View style={styles.dotLine} />
            <View style={styles.dot} />
            <View style={styles.dotLine} />
            <View style={styles.dot} />
            <View style={styles.dotLine} />
            <View style={styles.dot} />
          </View>
          <Text style={styles.progressLabel}>Step 1 of 5 — Create your account</Text>

          {/* Form card */}
          <View style={styles.card}>
            {error && (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            <View style={[styles.inputWrap, focused('name') && styles.inputWrapFocused]}>
              <User size={16} color={focused('name') ? Colors.primary.accent : '#bbb'} />
              <TextInput
                style={styles.input}
                placeholder="Full name"
                placeholderTextColor="#ccc"
                value={fullName}
                onChangeText={setFullName}
                autoCapitalize="words"
                maxLength={100}
                onFocus={() => setFocusedField('name')}
                onBlur={() => setFocusedField(null)}
              />
            </View>

            <View style={[styles.inputWrap, focused('email') && styles.inputWrapFocused]}>
              <Mail size={16} color={focused('email') ? Colors.primary.accent : '#bbb'} />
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

            <View style={[styles.inputWrap, focused('password') && styles.inputWrapFocused]}>
              <Lock size={16} color={focused('password') ? Colors.primary.accent : '#bbb'} />
              <TextInput
                style={styles.input}
                placeholder="Password (min 8 characters)"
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

            <View style={[styles.inputWrap, focused('confirm') && styles.inputWrapFocused]}>
              <Lock size={16} color={focused('confirm') ? Colors.primary.accent : '#bbb'} />
              <TextInput
                style={styles.input}
                placeholder="Confirm password"
                placeholderTextColor="#ccc"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showPassword}
                maxLength={128}
                onFocus={() => setFocusedField('confirm')}
                onBlur={() => setFocusedField(null)}
              />
            </View>

            <TouchableOpacity
              style={[styles.btn, loading && styles.btnDisabled]}
              onPress={handleSignup}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#1a3a1a" />
              ) : (
                <>
                  <Text style={styles.btnText}>Continue</Text>
                  <ArrowRight size={18} color="#1a3a1a" />
                </>
              )}
            </TouchableOpacity>

            <Text style={styles.terms}>
              By signing up you agree to our Terms of Service and Privacy Policy.
            </Text>

            <View style={styles.switchRow}>
              <Text style={styles.switchText}>Already have an account? </Text>
              <TouchableOpacity onPress={onSwitch}>
                <Text style={styles.switchLink}>Sign in</Text>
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

  hero: {
    backgroundColor: Colors.primary.dark,
    paddingHorizontal: 28, paddingTop: 28, paddingBottom: 24,
    alignItems: 'center', gap: 6, overflow: 'hidden',
  },
  deco1: {
    position: 'absolute', width: 200, height: 200, borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.04)', top: -70, right: -50,
  },
  deco2: {
    position: 'absolute', width: 120, height: 120, borderRadius: 60,
    backgroundColor: 'rgba(192,221,151,0.07)', bottom: 0, left: -30,
  },
  logo: { width: 160, height: 80 },
  heroTitle: { fontSize: 22, fontWeight: '800', color: '#fff', marginTop: 4 },
  heroSub: { fontSize: 13, color: '#9FE1CB' },

  progressRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 0, paddingVertical: 12, backgroundColor: Colors.primary.dark },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.25)' },
  dotActive: { backgroundColor: '#C0DD97', width: 20, borderRadius: 4 },
  dotLine: { width: 24, height: 2, backgroundColor: 'rgba(255,255,255,0.15)' },
  progressLabel: { fontSize: 11, color: '#9FE1CB', textAlign: 'center', paddingBottom: 4, backgroundColor: Colors.primary.dark, fontWeight: '500' },

  card: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    padding: 28, paddingBottom: 40, gap: 14, flex: 1,
  },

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

  terms: { fontSize: 11, color: '#ccc', textAlign: 'center', lineHeight: 16 },

  switchRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  switchText: { fontSize: 13, color: '#aaa' },
  switchLink: { fontSize: 13, color: Colors.primary.accent, fontWeight: '700' },
});
