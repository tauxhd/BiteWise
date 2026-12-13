import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  TextInput, StatusBar, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowRight, ArrowLeft, Target, Activity, Salad,
  Scale, Ruler, Zap, Check, Star,
} from 'lucide-react-native';
import { Colors } from '../../constants/colors';
import { supabase } from '../../services/api/supabase';
import { haptic } from '../../utils/haptics';
import { showToast } from '../../utils/toast';

interface Props {
  onComplete: () => void;
}

const FITNESS_GOALS = [
  { key: 'lose_weight',    label: 'Lose weight',    icon: '🔥', desc: 'Burn fat, feel lighter' },
  { key: 'maintain',       label: 'Maintain',        icon: '⚖️', desc: 'Stay where I am' },
  { key: 'gain_muscle',    label: 'Gain muscle',     icon: '💪', desc: 'Build strength & size' },
  { key: 'improve_health', label: 'Improve health',  icon: '❤️', desc: 'Better overall wellness' },
];

const ACTIVITY_LEVELS = [
  { key: 'sedentary',   label: 'Sedentary',   desc: 'Little to no exercise' },
  { key: 'light',       label: 'Light',        desc: '1–3 days/week' },
  { key: 'moderate',    label: 'Moderate',     desc: '3–5 days/week' },
  { key: 'active',      label: 'Active',       desc: '6–7 days/week' },
  { key: 'very_active', label: 'Very active',  desc: 'Physical job + training' },
];

const DIET_TYPES = [
  { key: 'balanced',    label: 'Balanced',    icon: '🥗' },
  { key: 'halal',       label: 'Halal',       icon: '☪️' },
  { key: 'vegetarian',  label: 'Vegetarian',  icon: '🥦' },
  { key: 'vegan',       label: 'Vegan',       icon: '🌱' },
  { key: 'keto',        label: 'Keto',        icon: '🥩' },
];

const FREE_FEATURES = [
  'Food logging & barcode scanner',
  'Calorie & macro tracking',
  'Recipe discovery',
  '5 AI messages per session',
];

const PREMIUM_FEATURES = [
  'Unlimited AI nutrition assistant',
  'Personalised 7-day meal plans',
  'Smart grocery list generation',
  'Advanced progress tracking',
  'Diet plans for allergies & goals',
];

const STEPS = ['Goal', 'Body', 'Diet', 'Plan'];

function ProgressBar({ step }: { step: number }) {
  return (
    <View style={pb.wrap}>
      {STEPS.map((label, i) => (
        <React.Fragment key={label}>
          <View style={pb.step}>
            <View style={[pb.circle, i < step && pb.circleActive, i === step - 1 && pb.circleCurrent]}>
              {i < step - 1
                ? <Check size={12} color="#fff" strokeWidth={3} />
                : <Text style={[pb.circleText, i === step - 1 && pb.circleTextActive]}>{i + 1}</Text>
              }
            </View>
            <Text style={[pb.label, i === step - 1 && pb.labelActive]}>{label}</Text>
          </View>
          {i < STEPS.length - 1 && (
            <View style={[pb.line, i < step - 1 && pb.lineActive]} />
          )}
        </React.Fragment>
      ))}
    </View>
  );
}

const pb = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 16 },
  step: { alignItems: 'center', gap: 4 },
  circle: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center', alignItems: 'center',
  },
  circleActive: { backgroundColor: Colors.primary.green },
  circleCurrent: { backgroundColor: '#C0DD97' },
  circleText: { fontSize: 12, fontWeight: '700', color: 'rgba(255,255,255,0.5)' },
  circleTextActive: { color: Colors.primary.dark },
  label: { fontSize: 10, color: 'rgba(255,255,255,0.4)', fontWeight: '500' },
  labelActive: { color: '#C0DD97' },
  line: { flex: 1, height: 2, backgroundColor: 'rgba(255,255,255,0.15)', marginTop: 13, marginHorizontal: 4 },
  lineActive: { backgroundColor: Colors.primary.green },
});

export default function OnboardingScreen({ onComplete }: Props) {
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);

  // Step 1 — Goal
  const [fitnessGoal, setFitnessGoal] = useState('maintain');
  const [activityLevel, setActivityLevel] = useState('moderate');

  // Step 2 — Body
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [targetWeight, setTargetWeight] = useState('');

  // Step 3 — Diet
  const [dietType, setDietType] = useState('balanced');
  const [allergies, setAllergies] = useState('');

  const next = () => { haptic.light(); setStep((s) => s + 1); };
  const back = () => { haptic.light(); setStep((s) => s - 1); };

  const handleFinish = async (isPremium: boolean) => {
    setSaving(true);
    haptic.success();

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const allergiesArr = allergies
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean);

      await supabase.from('profiles').update({
        fitness_goal: fitnessGoal,
        activity_level: activityLevel,
        weight_kg: weight ? parseFloat(weight) : null,
        height_cm: height ? parseFloat(height) : null,
        target_weight_kg: targetWeight ? parseFloat(targetWeight) : null,
        diet_type: dietType,
        allergies: allergiesArr,
        is_premium: false,
      }).eq('id', user.id);

      if (isPremium) {
        showToast.info('Coming soon!', 'Premium subscriptions launching very soon.');
      } else {
        showToast.success('Welcome to BiteWise!', 'Your profile is all set.');
      }

      onComplete();
    } catch (e: any) {
      showToast.error('Something went wrong', e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary.dark} />

      {/* Header */}
      <View style={styles.header}>
        {step > 1 && (
          <TouchableOpacity style={styles.backBtn} onPress={back}>
            <ArrowLeft size={20} color="#9FE1CB" />
          </TouchableOpacity>
        )}
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>
            {step === 1 ? 'Your Goals' : step === 2 ? 'Your Body' : step === 3 ? 'Your Diet' : 'Choose Your Plan'}
          </Text>
          <Text style={styles.headerSub}>Step {step} of {STEPS.length}</Text>
        </View>
        <View style={{ width: 36 }} />
      </View>

      <ProgressBar step={step} />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* ── Step 1: Goals ── */}
        {step === 1 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Target size={20} color="#C0DD97" />
              <Text style={styles.sectionTitle}>What's your main goal?</Text>
            </View>
            <View style={styles.goalGrid}>
              {FITNESS_GOALS.map((g) => (
                <TouchableOpacity
                  key={g.key}
                  style={[styles.goalCard, fitnessGoal === g.key && styles.goalCardActive]}
                  onPress={() => { haptic.light(); setFitnessGoal(g.key); }}
                  activeOpacity={0.75}
                >
                  <Text style={styles.goalEmoji}>{g.icon}</Text>
                  <Text style={[styles.goalLabel, fitnessGoal === g.key && styles.goalLabelActive]}>{g.label}</Text>
                  <Text style={[styles.goalDesc, fitnessGoal === g.key && styles.goalDescActive]}>{g.desc}</Text>
                  {fitnessGoal === g.key && (
                    <View style={styles.goalCheck}>
                      <Check size={11} color="#fff" strokeWidth={3} />
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>

            <View style={[styles.sectionHeader, { marginTop: 24 }]}>
              <Activity size={20} color="#C0DD97" />
              <Text style={styles.sectionTitle}>How active are you?</Text>
            </View>
            {ACTIVITY_LEVELS.map((a) => (
              <TouchableOpacity
                key={a.key}
                style={[styles.activityRow, activityLevel === a.key && styles.activityRowActive]}
                onPress={() => { haptic.light(); setActivityLevel(a.key); }}
                activeOpacity={0.75}
              >
                <View style={styles.activityDot}>
                  {activityLevel === a.key && <View style={styles.activityDotFill} />}
                </View>
                <View>
                  <Text style={[styles.activityLabel, activityLevel === a.key && styles.activityLabelActive]}>{a.label}</Text>
                  <Text style={styles.activityDesc}>{a.desc}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* ── Step 2: Body ── */}
        {step === 2 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Scale size={20} color="#C0DD97" />
              <Text style={styles.sectionTitle}>Tell us about yourself</Text>
            </View>
            <Text style={styles.sectionDesc}>This helps us calculate your personalised calorie goals. You can always update this later.</Text>

            <View style={styles.bodyGrid}>
              <View style={styles.bodyField}>
                <View style={styles.bodyFieldIcon}>
                  <Scale size={18} color={Colors.primary.accent} />
                </View>
                <Text style={styles.bodyFieldLabel}>Current weight</Text>
                <View style={styles.bodyInput}>
                  <TextInput
                    style={styles.bodyInputText}
                    value={weight}
                    onChangeText={setWeight}
                    keyboardType="decimal-pad"
                    placeholder="—"
                    placeholderTextColor="#ccc"
                    maxLength={5}
                  />
                  <Text style={styles.bodyInputUnit}>kg</Text>
                </View>
              </View>

              <View style={styles.bodyField}>
                <View style={styles.bodyFieldIcon}>
                  <Ruler size={18} color={Colors.primary.accent} />
                </View>
                <Text style={styles.bodyFieldLabel}>Height</Text>
                <View style={styles.bodyInput}>
                  <TextInput
                    style={styles.bodyInputText}
                    value={height}
                    onChangeText={setHeight}
                    keyboardType="decimal-pad"
                    placeholder="—"
                    placeholderTextColor="#ccc"
                    maxLength={5}
                  />
                  <Text style={styles.bodyInputUnit}>cm</Text>
                </View>
              </View>

              <View style={[styles.bodyField, styles.bodyFieldFull]}>
                <View style={styles.bodyFieldIcon}>
                  <Target size={18} color={Colors.primary.accent} />
                </View>
                <Text style={styles.bodyFieldLabel}>Target weight</Text>
                <View style={styles.bodyInput}>
                  <TextInput
                    style={styles.bodyInputText}
                    value={targetWeight}
                    onChangeText={setTargetWeight}
                    keyboardType="decimal-pad"
                    placeholder="—"
                    placeholderTextColor="#ccc"
                    maxLength={5}
                  />
                  <Text style={styles.bodyInputUnit}>kg</Text>
                </View>
              </View>
            </View>

            <View style={styles.skipNote}>
              <Text style={styles.skipNoteText}>All fields are optional — tap Continue to skip</Text>
            </View>
          </View>
        )}

        {/* ── Step 3: Diet ── */}
        {step === 3 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Salad size={20} color="#C0DD97" />
              <Text style={styles.sectionTitle}>Dietary preferences</Text>
            </View>
            <View style={styles.dietGrid}>
              {DIET_TYPES.map((d) => (
                <TouchableOpacity
                  key={d.key}
                  style={[styles.dietChip, dietType === d.key && styles.dietChipActive]}
                  onPress={() => { haptic.light(); setDietType(d.key); }}
                  activeOpacity={0.75}
                >
                  <Text style={styles.dietIcon}>{d.icon}</Text>
                  <Text style={[styles.dietLabel, dietType === d.key && styles.dietLabelActive]}>{d.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={[styles.sectionHeader, { marginTop: 28 }]}>
              <Text style={styles.sectionTitle}>Allergies or restrictions</Text>
            </View>
            <Text style={styles.sectionDesc}>Separate with commas — e.g. nuts, shellfish, dairy</Text>
            <View style={styles.allergyInput}>
              <TextInput
                style={styles.allergyInputText}
                value={allergies}
                onChangeText={setAllergies}
                placeholder="None"
                placeholderTextColor="#aaa"
                maxLength={200}
                multiline
              />
            </View>
          </View>
        )}

        {/* ── Step 4: Plan ── */}
        {step === 4 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Zap size={20} color="#C0DD97" />
              <Text style={styles.sectionTitle}>Choose your plan</Text>
            </View>
            <Text style={styles.sectionDesc}>Start free anytime. Upgrade whenever you're ready.</Text>

            {/* Premium card */}
            <View style={styles.premiumCard}>
              <View style={styles.premiumBadge}>
                <Star size={11} color="#1a3a1a" fill="#1a3a1a" />
                <Text style={styles.premiumBadgeText}>RECOMMENDED</Text>
              </View>
              <Text style={styles.planTitle}>Premium</Text>
              <Text style={styles.planPrice}>Coming soon</Text>
              <View style={styles.featureList}>
                {PREMIUM_FEATURES.map((f) => (
                  <View key={f} style={styles.featureRow}>
                    <View style={styles.featureCheck}>
                      <Check size={11} color="#fff" strokeWidth={3} />
                    </View>
                    <Text style={styles.featureTextPremium}>{f}</Text>
                  </View>
                ))}
              </View>
              <TouchableOpacity
                style={styles.premiumBtn}
                onPress={() => handleFinish(true)}
                disabled={saving}
                activeOpacity={0.85}
              >
                {saving ? <ActivityIndicator color="#1a3a1a" /> : (
                  <>
                    <Star size={15} color="#1a3a1a" fill="#1a3a1a" />
                    <Text style={styles.premiumBtnText}>Notify me when available</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            {/* Free card */}
            <View style={styles.freeCard}>
              <Text style={styles.planTitle}>Free</Text>
              <Text style={styles.planPriceFree}>Forever free</Text>
              <View style={styles.featureList}>
                {FREE_FEATURES.map((f) => (
                  <View key={f} style={styles.featureRow}>
                    <View style={[styles.featureCheck, styles.featureCheckFree]}>
                      <Check size={11} color={Colors.primary.accent} strokeWidth={3} />
                    </View>
                    <Text style={styles.featureTextFree}>{f}</Text>
                  </View>
                ))}
              </View>
              <TouchableOpacity
                style={styles.freeBtn}
                onPress={() => handleFinish(false)}
                disabled={saving}
                activeOpacity={0.85}
              >
                {saving ? <ActivityIndicator color="#666" /> : (
                  <Text style={styles.freeBtnText}>Continue with free</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Footer CTA (steps 1–3) */}
      {step < 4 && (
        <View style={styles.footer}>
          <TouchableOpacity style={styles.nextBtn} onPress={next} activeOpacity={0.85}>
            <Text style={styles.nextBtnText}>Continue</Text>
            <ArrowRight size={18} color="#1a3a1a" />
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.primary.dark },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center', alignItems: 'center',
  },
  headerCenter: { alignItems: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '700', color: '#fff' },
  headerSub: { fontSize: 11, color: '#9FE1CB', marginTop: 2 },

  scroll: { flex: 1, backgroundColor: '#F5F5F5' },
  scrollContent: { padding: 16, gap: 0 },

  section: { gap: 12 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.primary.dark },
  sectionDesc: { fontSize: 13, color: '#888', lineHeight: 20, marginTop: -4 },

  /* Goal cards */
  goalGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  goalCard: {
    width: '47%', backgroundColor: '#fff', borderRadius: 16, padding: 16,
    alignItems: 'center', gap: 4, borderWidth: 2, borderColor: 'transparent',
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 1,
    position: 'relative',
  },
  goalCardActive: { borderColor: Colors.primary.accent, backgroundColor: Colors.primary.light },
  goalEmoji: { fontSize: 28, marginBottom: 4 },
  goalLabel: { fontSize: 14, fontWeight: '700', color: '#333' },
  goalLabelActive: { color: Colors.primary.dark },
  goalDesc: { fontSize: 11, color: '#aaa', textAlign: 'center' },
  goalDescActive: { color: Colors.primary.accent },
  goalCheck: {
    position: 'absolute', top: 10, right: 10,
    width: 20, height: 20, borderRadius: 10,
    backgroundColor: Colors.primary.accent,
    justifyContent: 'center', alignItems: 'center',
  },

  /* Activity rows */
  activityRow: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: '#fff', borderRadius: 14, padding: 14,
    borderWidth: 2, borderColor: 'transparent',
  },
  activityRowActive: { borderColor: Colors.primary.accent, backgroundColor: Colors.primary.light },
  activityDot: {
    width: 20, height: 20, borderRadius: 10,
    borderWidth: 2, borderColor: '#ddd',
    justifyContent: 'center', alignItems: 'center',
  },
  activityDotFill: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.primary.accent },
  activityLabel: { fontSize: 14, fontWeight: '600', color: '#333' },
  activityLabelActive: { color: Colors.primary.dark },
  activityDesc: { fontSize: 12, color: '#aaa', marginTop: 2 },

  /* Body fields */
  bodyGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  bodyField: {
    width: '47%', backgroundColor: '#fff', borderRadius: 16, padding: 16, gap: 8,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 1,
  },
  bodyFieldFull: { width: '100%' },
  bodyFieldIcon: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: Colors.primary.light,
    justifyContent: 'center', alignItems: 'center',
  },
  bodyFieldLabel: { fontSize: 12, fontWeight: '600', color: '#888' },
  bodyInput: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  bodyInputText: { fontSize: 28, fontWeight: '700', color: Colors.primary.dark, flex: 1, padding: 0 },
  bodyInputUnit: { fontSize: 14, color: '#aaa', fontWeight: '500' },
  skipNote: { alignItems: 'center', paddingVertical: 4 },
  skipNoteText: { fontSize: 12, color: '#bbb', textAlign: 'center' },

  /* Diet */
  dietGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  dietChip: {
    paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14,
    backgroundColor: '#fff', borderWidth: 2, borderColor: 'transparent',
    alignItems: 'center', gap: 6, minWidth: '28%',
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 1,
  },
  dietChipActive: { borderColor: Colors.primary.accent, backgroundColor: Colors.primary.light },
  dietIcon: { fontSize: 22 },
  dietLabel: { fontSize: 13, fontWeight: '600', color: '#555' },
  dietLabelActive: { color: Colors.primary.dark },
  allergyInput: {
    backgroundColor: '#fff', borderRadius: 14, padding: 14,
    borderWidth: 1.5, borderColor: '#e5e5e5', minHeight: 80,
  },
  allergyInputText: { fontSize: 14, color: '#333', lineHeight: 22 },

  /* Plan cards */
  premiumCard: {
    backgroundColor: Colors.primary.dark, borderRadius: 20, padding: 20, gap: 12,
    borderWidth: 2, borderColor: '#C0DD97',
  },
  premiumBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: '#C0DD97', alignSelf: 'flex-start',
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99,
  },
  premiumBadgeText: { fontSize: 10, fontWeight: '800', color: '#1a3a1a', letterSpacing: 0.5 },
  planTitle: { fontSize: 22, fontWeight: '800', color: '#fff' },
  planPrice: { fontSize: 14, color: '#9FE1CB' },
  planPriceFree: { fontSize: 14, color: '#888' },
  featureList: { gap: 10 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  featureCheck: {
    width: 20, height: 20, borderRadius: 10,
    backgroundColor: Colors.primary.green,
    justifyContent: 'center', alignItems: 'center', flexShrink: 0,
  },
  featureCheckFree: { backgroundColor: Colors.primary.light },
  featureTextPremium: { fontSize: 13, color: '#fff', flex: 1 },
  featureTextFree: { fontSize: 13, color: '#555', flex: 1 },
  premiumBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, backgroundColor: '#C0DD97',
    borderRadius: 14, paddingVertical: 14, marginTop: 4,
  },
  premiumBtnText: { fontSize: 14, fontWeight: '700', color: '#1a3a1a' },

  freeCard: {
    backgroundColor: '#fff', borderRadius: 20, padding: 20, gap: 12, marginTop: 12,
    borderWidth: 1, borderColor: '#eee',
  },
  freeBtn: {
    alignItems: 'center', justifyContent: 'center',
    borderRadius: 14, paddingVertical: 14, marginTop: 4,
    borderWidth: 1.5, borderColor: '#ddd',
  },
  freeBtnText: { fontSize: 14, fontWeight: '600', color: '#555' },

  /* Footer */
  footer: {
    backgroundColor: '#F5F5F5', paddingHorizontal: 16, paddingVertical: 12,
    borderTopWidth: 0.5, borderTopColor: '#e5e5e5',
  },
  nextBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, backgroundColor: '#C0DD97',
    borderRadius: 14, paddingVertical: 16,
  },
  nextBtnText: { color: '#1a3a1a', fontSize: 16, fontWeight: '700' },
});
