import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  TextInput,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  LogOut,
  Target,
  ChevronRight,
  Mail,
  Flame,
  Beef,
  Wheat,
  Droplets,
  Edit3,
  Check,
  X,
  ArrowLeft,
  Bell,
  BellOff,
  TrendingUp,
  User,
  Star,
  Sunrise,
  Sun,
  Moon,
} from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation';
import { Colors } from '../../constants/colors';
import { supabase } from '../../services/api/supabase';
import { sanitiseInput } from '../../services/security/sanitise';
import { showToast } from '../../utils/toast';
import { haptic } from '../../utils/haptics';
import {
  scheduleMealReminder,
  cancelAllNotifications,
} from '../../services/notifications';

interface Profile {
  full_name: string;
  username: string;
  daily_calorie_goal: number;
  daily_protein_goal: number;
  daily_carbs_goal: number;
  daily_fat_goal: number;
  is_premium: boolean;
  weight_kg: number | null;
  height_cm: number | null;
  target_weight_kg: number | null;
  fitness_goal: string;
  activity_level: string;
  diet_type: string;
  allergies: string[];
}

const FITNESS_GOALS = [
  { key: 'lose_weight', label: 'Lose weight' },
  { key: 'maintain', label: 'Maintain' },
  { key: 'gain_muscle', label: 'Gain muscle' },
  { key: 'improve_health', label: 'Improve health' },
];
const ACTIVITY_LEVELS = [
  { key: 'sedentary', label: 'Sedentary' },
  { key: 'light', label: 'Light' },
  { key: 'moderate', label: 'Moderate' },
  { key: 'active', label: 'Active' },
  { key: 'very_active', label: 'Very active' },
];
const DIET_TYPES = [
  { key: 'balanced', label: 'Balanced' },
  { key: 'halal', label: 'Halal' },
  { key: 'vegetarian', label: 'Vegetarian' },
  { key: 'vegan', label: 'Vegan' },
  { key: 'keto', label: 'Keto' },
];

export default function ProfileScreen() {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editCalories, setEditCalories] = useState('');
  const [editProtein, setEditProtein] = useState('');
  const [editCarbs, setEditCarbs] = useState('');
  const [editFat, setEditFat] = useState('');
  const [editWeight, setEditWeight] = useState('');
  const [editHeight, setEditHeight] = useState('');
  const [editTargetWeight, setEditTargetWeight] = useState('');
  const [editFitnessGoal, setEditFitnessGoal] = useState('maintain');
  const [editActivityLevel, setEditActivityLevel] = useState('moderate');
  const [editDietType, setEditDietType] = useState('balanced');
  const [editAllergies, setEditAllergies] = useState('');

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    setEmail(user.email ?? '');

    const { data } = await supabase
      .from('profiles')
      .select('full_name, username, daily_calorie_goal, daily_protein_goal, daily_carbs_goal, daily_fat_goal, is_premium, weight_kg, height_cm, target_weight_kg, fitness_goal, activity_level, diet_type, allergies')
      .eq('id', user.id)
      .single();

    if (data) {
      setProfile(data);
      setEditName(data.full_name ?? '');
      setEditCalories(String(data.daily_calorie_goal ?? 2000));
      setEditProtein(String(data.daily_protein_goal ?? 50));
      setEditCarbs(String(data.daily_carbs_goal ?? 250));
      setEditFat(String(data.daily_fat_goal ?? 65));
      setEditWeight(data.weight_kg != null ? String(data.weight_kg) : '');
      setEditHeight(data.height_cm != null ? String(data.height_cm) : '');
      setEditTargetWeight(data.target_weight_kg != null ? String(data.target_weight_kg) : '');
      setEditFitnessGoal(data.fitness_goal ?? 'maintain');
      setEditActivityLevel(data.activity_level ?? 'moderate');
      setEditDietType(data.diet_type ?? 'balanced');
      setEditAllergies((data.allergies ?? []).join(', '));
    }
    setLoading(false);
  };

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const allergiesArray = editAllergies
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean);

    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: sanitiseInput(editName),
        daily_calorie_goal: parseInt(editCalories) || 2000,
        daily_protein_goal: parseInt(editProtein) || 50,
        daily_carbs_goal: parseInt(editCarbs) || 250,
        daily_fat_goal: parseInt(editFat) || 65,
        weight_kg: editWeight ? parseFloat(editWeight) : null,
        height_cm: editHeight ? parseFloat(editHeight) : null,
        target_weight_kg: editTargetWeight ? parseFloat(editTargetWeight) : null,
        fitness_goal: editFitnessGoal,
        activity_level: editActivityLevel,
        diet_type: editDietType,
        allergies: allergiesArray,
      })
      .eq('id', user.id);

    if (!error) {
      await loadProfile();
      setEditing(false);
      showToast.success('Profile updated!');
      haptic.success();
    } else {
      showToast.error('Failed to update', 'Please try again');
      haptic.error();
    }
    setSaving(false);
  };

  const handleSignOut = async () => {
    Alert.alert(
      'Sign out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign out',
          style: 'destructive',
          onPress: async () => {
            await supabase.auth.signOut();
            showToast.info('Signed out successfully');
          },
        },
      ]
    );
  };

  const handleSetReminder = async (meal: string, hour: number, minute: number, timeLabel: string) => {
    try {
      await scheduleMealReminder(meal, hour, minute);
      showToast.success('Reminder set!', `Daily ${meal.toLowerCase()} reminder at ${timeLabel}`);
      haptic.success();
    } catch (e) {
      showToast.error('Failed to set reminder');
      haptic.error();
    }
  };

  const handleCancelReminders = async () => {
    Alert.alert(
      'Cancel reminders',
      'Are you sure you want to cancel all meal reminders?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes',
          style: 'destructive',
          onPress: async () => {
            await cancelAllNotifications();
            showToast.info('All reminders cancelled');
            haptic.warning();
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary.accent} />
      </View>
    );
  }

  const initials = profile?.full_name
    ? profile.full_name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary.dark} />

      <View style={styles.header}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
          <ArrowLeft size={22} color="#9FE1CB" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => editing ? handleSave() : setEditing(true)}
        >
          {saving
            ? <ActivityIndicator size="small" color="#9FE1CB" />
            : editing
            ? <Check size={20} color="#9FE1CB" />
            : <Edit3 size={20} color="#9FE1CB" />
          }
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={loadProfile} tintColor="#5cb85c" colors={['#5cb85c']} />
        }
      >

        {/* Avatar + name */}
        <View style={styles.avatarSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          {editing ? (
            <TextInput
              style={styles.nameInput}
              value={editName}
              onChangeText={setEditName}
              placeholder="Full name"
              placeholderTextColor="#9FE1CB"
              maxLength={100}
            />
          ) : (
            <Text style={styles.name}>{profile?.full_name ?? 'User'}</Text>
          )}
          <View style={styles.emailRow}>
            <Mail size={13} color="#9FE1CB" />
            <Text style={styles.emailText}>{email}</Text>
          </View>
          {profile?.is_premium && (
            <View style={styles.premiumBadge}>
              <Star size={12} color="#C0DD97" fill="#C0DD97" />
              <Text style={styles.premiumText}>Premium</Text>
            </View>
          )}
        </View>

        {/* Daily goals */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Target size={16} color={Colors.primary.accent} />
            <Text style={styles.sectionTitle}>Daily Goals</Text>
          </View>

          <View style={styles.goalsGrid}>
            <View style={styles.goalCard}>
              <Flame size={18} color={Colors.primary.accent} />
              {editing ? (
                <TextInput
                  style={styles.goalInput}
                  value={editCalories}
                  onChangeText={setEditCalories}
                  keyboardType="numeric"
                  maxLength={5}
                />
              ) : (
                <Text style={styles.goalVal}>{profile?.daily_calorie_goal ?? 2000}</Text>
              )}
              <Text style={styles.goalLabel}>Calories</Text>
            </View>

            <View style={styles.goalCard}>
              <Beef size={18} color={Colors.primary.accent} />
              {editing ? (
                <TextInput
                  style={styles.goalInput}
                  value={editProtein}
                  onChangeText={setEditProtein}
                  keyboardType="numeric"
                  maxLength={4}
                />
              ) : (
                <Text style={styles.goalVal}>{profile?.daily_protein_goal ?? 50}g</Text>
              )}
              <Text style={styles.goalLabel}>Protein</Text>
            </View>

            <View style={styles.goalCard}>
              <Wheat size={18} color={Colors.primary.accent} />
              {editing ? (
                <TextInput
                  style={styles.goalInput}
                  value={editCarbs}
                  onChangeText={setEditCarbs}
                  keyboardType="numeric"
                  maxLength={4}
                />
              ) : (
                <Text style={styles.goalVal}>{profile?.daily_carbs_goal ?? 250}g</Text>
              )}
              <Text style={styles.goalLabel}>Carbs</Text>
            </View>

            <View style={styles.goalCard}>
              <Droplets size={18} color={Colors.primary.accent} />
              {editing ? (
                <TextInput
                  style={styles.goalInput}
                  value={editFat}
                  onChangeText={setEditFat}
                  keyboardType="numeric"
                  maxLength={4}
                />
              ) : (
                <Text style={styles.goalVal}>{profile?.daily_fat_goal ?? 65}g</Text>
              )}
              <Text style={styles.goalLabel}>Fat</Text>
            </View>
          </View>

          {editing && (
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => setEditing(false)}
            >
              <X size={16} color={Colors.ui.danger} />
              <Text style={styles.cancelText}>Cancel editing</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Health profile */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <User size={16} color={Colors.primary.accent} />
            <Text style={styles.sectionTitle}>Health Profile</Text>
          </View>

          {/* Physical stats */}
          <View style={styles.statsRow}>
            <View style={styles.statInput}>
              <Text style={styles.statLabel}>Weight (kg)</Text>
              {editing ? (
                <TextInput style={styles.goalInput} value={editWeight} onChangeText={setEditWeight} keyboardType="decimal-pad" maxLength={5} placeholder="—" placeholderTextColor="#ccc" />
              ) : (
                <Text style={styles.goalVal}>{profile?.weight_kg ?? '—'}</Text>
              )}
            </View>
            <View style={styles.statInput}>
              <Text style={styles.statLabel}>Height (cm)</Text>
              {editing ? (
                <TextInput style={styles.goalInput} value={editHeight} onChangeText={setEditHeight} keyboardType="decimal-pad" maxLength={5} placeholder="—" placeholderTextColor="#ccc" />
              ) : (
                <Text style={styles.goalVal}>{profile?.height_cm ?? '—'}</Text>
              )}
            </View>
            <View style={styles.statInput}>
              <Text style={styles.statLabel}>Target (kg)</Text>
              {editing ? (
                <TextInput style={styles.goalInput} value={editTargetWeight} onChangeText={setEditTargetWeight} keyboardType="decimal-pad" maxLength={5} placeholder="—" placeholderTextColor="#ccc" />
              ) : (
                <Text style={styles.goalVal}>{profile?.target_weight_kg ?? '—'}</Text>
              )}
            </View>
          </View>

          {/* Fitness goal chips */}
          <Text style={styles.chipLabel}>Fitness goal</Text>
          <View style={styles.chipRow}>
            {FITNESS_GOALS.map((g) => (
              <TouchableOpacity
                key={g.key}
                style={[styles.chip, (editing ? editFitnessGoal : profile?.fitness_goal) === g.key && styles.chipActive]}
                onPress={() => editing && setEditFitnessGoal(g.key)}
                activeOpacity={editing ? 0.7 : 1}
              >
                <Text style={[(editing ? editFitnessGoal : profile?.fitness_goal) === g.key ? styles.chipTextActive : styles.chipText]}>{g.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Activity level chips */}
          <Text style={styles.chipLabel}>Activity level</Text>
          <View style={styles.chipRow}>
            {ACTIVITY_LEVELS.map((a) => (
              <TouchableOpacity
                key={a.key}
                style={[styles.chip, (editing ? editActivityLevel : profile?.activity_level) === a.key && styles.chipActive]}
                onPress={() => editing && setEditActivityLevel(a.key)}
                activeOpacity={editing ? 0.7 : 1}
              >
                <Text style={[(editing ? editActivityLevel : profile?.activity_level) === a.key ? styles.chipTextActive : styles.chipText]}>{a.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Diet type chips */}
          <Text style={styles.chipLabel}>Diet type</Text>
          <View style={styles.chipRow}>
            {DIET_TYPES.map((d) => (
              <TouchableOpacity
                key={d.key}
                style={[styles.chip, (editing ? editDietType : profile?.diet_type) === d.key && styles.chipActive]}
                onPress={() => editing && setEditDietType(d.key)}
                activeOpacity={editing ? 0.7 : 1}
              >
                <Text style={[(editing ? editDietType : profile?.diet_type) === d.key ? styles.chipTextActive : styles.chipText]}>{d.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Allergies */}
          <Text style={styles.chipLabel}>Allergies / restrictions</Text>
          {editing ? (
            <TextInput
              style={styles.allergiesInput}
              value={editAllergies}
              onChangeText={setEditAllergies}
              placeholder="e.g. nuts, shellfish, dairy"
              placeholderTextColor="#aaa"
              maxLength={200}
            />
          ) : (
            <Text style={styles.allergiesText}>
              {profile?.allergies?.length ? profile.allergies.join(', ') : 'None'}
            </Text>
          )}
        </View>

        {/* Progress */}
        <View style={styles.section}>
          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => { haptic.light(); navigation.navigate('Progress' as any); }}
          >
            <View style={styles.menuLeft}>
              <TrendingUp size={16} color={Colors.primary.accent} />
              <Text style={styles.menuText}>My Progress</Text>
            </View>
            <ChevronRight size={16} color="#ccc" />
          </TouchableOpacity>
        </View>

        {/* Meal reminders */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Bell size={16} color={Colors.primary.accent} />
            <Text style={styles.sectionTitle}>Meal Reminders</Text>
          </View>

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => handleSetReminder('Breakfast', 8, 0, '8:00 AM')}
          >
            <View style={styles.menuLeft}>
              <Sunrise size={16} color={Colors.primary.accent} />
              <Text style={styles.menuText}>Breakfast reminder</Text>
            </View>
            <Text style={styles.menuMeta}>8:00 AM daily</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => handleSetReminder('Lunch', 13, 0, '1:00 PM')}
          >
            <View style={styles.menuLeft}>
              <Sun size={16} color={Colors.primary.accent} />
              <Text style={styles.menuText}>Lunch reminder</Text>
            </View>
            <Text style={styles.menuMeta}>1:00 PM daily</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => handleSetReminder('Dinner', 19, 0, '7:00 PM')}
          >
            <View style={styles.menuLeft}>
              <Moon size={16} color={Colors.primary.accent} />
              <Text style={styles.menuText}>Dinner reminder</Text>
            </View>
            <Text style={styles.menuMeta}>7:00 PM daily</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuRow}
            onPress={handleCancelReminders}
          >
            <View style={styles.menuLeft}>
              <BellOff size={16} color={Colors.ui.danger} />
              <Text style={[styles.menuText, { color: Colors.ui.danger }]}>
                Cancel all reminders
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Account section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Account</Text>
          </View>

          {!profile?.is_premium && (
            <TouchableOpacity style={styles.upgradeCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.upgradeTitle}>Upgrade to Premium</Text>
                <Text style={styles.upgradeSub}>Unlimited AI, advanced stats & meal planning</Text>
              </View>
              <ChevronRight size={18} color={Colors.primary.accent} />
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.signOutRow} onPress={handleSignOut}>
            <LogOut size={18} color={Colors.ui.danger} />
            <Text style={styles.signOutText}>Sign out</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.primary.dark },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  header: {
    backgroundColor: Colors.primary.dark,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarSection: {
    backgroundColor: Colors.primary.dark,
    alignItems: 'center',
    paddingBottom: 28,
    paddingTop: 8,
    gap: 8,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary.accent,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  avatarText: { fontSize: 28, fontWeight: '700', color: '#C0DD97' },
  name: { fontSize: 20, fontWeight: '700', color: '#fff' },
  nameInput: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#9FE1CB',
    paddingBottom: 4,
    minWidth: 150,
    textAlign: 'center',
  },
  emailRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  emailText: { fontSize: 13, color: '#9FE1CB' },
  premiumBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary.accent,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 99,
    marginTop: 4,
  },
  premiumText: { fontSize: 12, fontWeight: '600', color: '#C0DD97' },
  section: { backgroundColor: '#fff', marginTop: 8, padding: 16, gap: 14 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: Colors.primary.dark },
  goalsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  goalCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#f8f8f8',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    gap: 6,
    borderWidth: 0.5,
    borderColor: '#e5e5e5',
  },
  goalVal: { fontSize: 20, fontWeight: '700', color: Colors.primary.dark },
  goalInput: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.primary.dark,
    borderBottomWidth: 1,
    borderBottomColor: Colors.primary.accent,
    minWidth: 60,
    textAlign: 'center',
  },
  goalLabel: { fontSize: 12, color: '#888' },
  cancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  cancelText: { fontSize: 13, color: Colors.ui.danger, fontWeight: '500' },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: '#f0f0f0',
  },
  menuLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  menuText: { fontSize: 14, color: '#333', fontWeight: '500' },
  menuMeta: { fontSize: 12, color: '#888' },
  upgradeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#eaf3de',
    borderRadius: 12,
    padding: 14,
    borderWidth: 0.5,
    borderColor: '#c0dd97',
  },
  upgradeTitle: { fontSize: 14, fontWeight: '600', color: Colors.primary.dark },
  upgradeSub: { fontSize: 12, color: '#3b6d11', marginTop: 2 },
  signOutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderTopWidth: 0.5,
    borderTopColor: '#f0f0f0',
  },
  signOutText: { fontSize: 15, color: Colors.ui.danger, fontWeight: '500' },
  statsRow: { flexDirection: 'row', gap: 10 },
  statInput: { flex: 1, alignItems: 'center', gap: 4 },
  statLabel: { fontSize: 11, color: '#888' },
  chipLabel: { fontSize: 12, fontWeight: '600', color: '#666', marginTop: 12, marginBottom: 6 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99,
    backgroundColor: '#f0f0f0', borderWidth: 1, borderColor: '#e0e0e0',
  },
  chipActive: { backgroundColor: Colors.primary.dark, borderColor: Colors.primary.dark },
  chipText: { fontSize: 12, color: '#555', fontWeight: '500' },
  chipTextActive: { fontSize: 12, color: '#fff', fontWeight: '600' },
  allergiesInput: {
    borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8,
    padding: 10, fontSize: 13, color: '#333', backgroundColor: '#f8f8f8',
  },
  allergiesText: { fontSize: 13, color: '#555' },
});