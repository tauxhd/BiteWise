import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, StatusBar, ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Flame, TrendingUp, Award, Target } from 'lucide-react-native';
import AdBanner from '../../components/shared/AdBanner';
import { useNavigation } from '@react-navigation/native';
import { Colors } from '../../constants/colors';
import { useProgress } from '../../hooks/useProgress';
import { DailyTotal } from '../../services/api/progressApi';
import { supabase } from '../../services/api/supabase';
import { useQuery } from '@tanstack/react-query';

const DAY_LABELS_SHORT = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function getGoals() {
  return useQuery({
    queryKey: ['profileGoals'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;
      const { data } = await supabase
        .from('profiles')
        .select('daily_calorie_goal, daily_protein_goal, daily_carbs_goal, daily_fat_goal')
        .eq('id', user.id)
        .single();
      return data;
    },
    staleTime: 1000 * 60 * 10,
  });
}

function CalorieChart({ data, calorieGoal }: { data: DailyTotal[]; calorieGoal: number }) {
  const maxCal = Math.max(...data.map((d) => d.calories), calorieGoal * 1.2);
  const CHART_HEIGHT = 120;

  return (
    <View style={chartStyles.container}>
      {/* Goal line label */}
      <View style={[chartStyles.goalLine, { bottom: (calorieGoal / maxCal) * CHART_HEIGHT }]}>
        <View style={chartStyles.goalDash} />
        <Text style={chartStyles.goalLabel}>Goal</Text>
      </View>

      {/* Bars */}
      <View style={chartStyles.barsRow}>
        {data.map((day, i) => {
          const barH = day.calories > 0 ? Math.max(4, (day.calories / maxCal) * CHART_HEIGHT) : 4;
          const isToday = day.date === new Date().toISOString().split('T')[0];
          const onTrack = Math.abs(day.calories - calorieGoal) / calorieGoal < 0.15;
          const over = day.calories > calorieGoal * 1.15;
          const barColor = day.calories === 0 ? '#e5e5e5' : over ? Colors.ui.danger : onTrack ? Colors.primary.green : Colors.ui.warning;
          const dayDate = new Date(day.date + 'T00:00:00');
          const label = DAY_LABELS_SHORT[dayDate.getDay()];

          return (
            <View key={day.date} style={chartStyles.barWrap}>
              <Text style={chartStyles.calLabel}>
                {day.calories > 0 ? Math.round(day.calories / 100) * 100 : ''}
              </Text>
              <View style={[chartStyles.bar, { height: barH, backgroundColor: barColor, opacity: isToday ? 1 : 0.75 }]} />
              <Text style={[chartStyles.dayLabel, isToday && chartStyles.dayLabelToday]}>{label}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const chartStyles = StyleSheet.create({
  container: { height: 180, position: 'relative', justifyContent: 'flex-end', paddingBottom: 24 },
  barsRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 120 },
  barWrap: { flex: 1, alignItems: 'center', gap: 4 },
  bar: { width: '100%', borderRadius: 6, minHeight: 4 },
  calLabel: { fontSize: 8, color: '#aaa', fontWeight: '500' },
  dayLabel: { fontSize: 11, color: '#888', fontWeight: '500' },
  dayLabelToday: { color: Colors.primary.accent, fontWeight: '700' },
  goalLine: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', alignItems: 'center', gap: 4 },
  goalDash: { flex: 1, height: 1, borderWidth: 1, borderColor: Colors.ui.warning, borderStyle: 'dashed' },
  goalLabel: { fontSize: 10, color: Colors.ui.warning, fontWeight: '600' },
});

export default function ProgressScreen() {
  const navigation = useNavigation();
  const [period, setPeriod] = useState<7 | 30>(7);
  const { data: days = [], isLoading, refetch: refetchProgress } = useProgress(period);
  const { data: goals, refetch: refetchGoals } = getGoals();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetchProgress(), refetchGoals()]);
    setRefreshing(false);
  };

  const calorieGoal = goals?.daily_calorie_goal ?? 2000;
  const proteinGoal = goals?.daily_protein_goal ?? 50;
  const carbsGoal = goals?.daily_carbs_goal ?? 250;
  const fatGoal = goals?.daily_fat_goal ?? 65;

  const activeDays = days.filter((d) => d.calories > 0);
  const avgCalories = activeDays.length > 0
    ? activeDays.reduce((s, d) => s + d.calories, 0) / activeDays.length
    : 0;

  const totalProtein = days.reduce((s, d) => s + d.protein, 0);
  const totalCarbs = days.reduce((s, d) => s + d.carbs, 0);
  const totalFat = days.reduce((s, d) => s + d.fat, 0);

  const daysOnTrack = activeDays.filter(
    (d) => Math.abs(d.calories - calorieGoal) / calorieGoal < 0.15
  ).length;

  const streak = (() => {
    let count = 0;
    const today = new Date().toISOString().split('T')[0];
    for (let i = days.length - 1; i >= 0; i--) {
      if (days[i].date > today) continue;
      if (days[i].logCount > 0) count++;
      else break;
    }
    return count;
  })();

  const macroTotal = totalProtein * 4 + totalCarbs * 4 + totalFat * 9;
  const macroData = macroTotal > 0 ? [
    { label: 'Protein', value: totalProtein, kcal: totalProtein * 4, color: Colors.nutrition.protein },
    { label: 'Carbs', value: totalCarbs, kcal: totalCarbs * 4, color: Colors.nutrition.carbs },
    { label: 'Fat', value: totalFat, kcal: totalFat * 9, color: Colors.nutrition.fat },
  ] : [];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary.dark} />

      <View style={styles.header}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
          <ArrowLeft size={22} color="#9FE1CB" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Progress</Text>
        <View style={{ width: 36 }} />
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary.accent} />
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          style={styles.scroll}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#5cb85c" colors={['#5cb85c']} />
          }
        >
          {/* Period selector */}
          <View style={styles.periodRow}>
            {([7, 30] as const).map((p) => (
              <TouchableOpacity
                key={p}
                style={[styles.periodBtn, period === p && styles.periodBtnActive]}
                onPress={() => setPeriod(p)}
              >
                <Text style={[styles.periodText, period === p && styles.periodTextActive]}>
                  {p === 7 ? '7 days' : '30 days'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Calorie chart */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Flame size={16} color={Colors.primary.accent} />
              <Text style={styles.cardTitle}>Calorie Intake</Text>
            </View>
            {days.length > 0 ? (
              <CalorieChart data={days.slice(-7)} calorieGoal={calorieGoal} />
            ) : (
              <Text style={styles.noData}>No data yet — start logging food!</Text>
            )}
          </View>

          {/* Stats row */}
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Target size={18} color={Colors.primary.accent} />
              <Text style={styles.statVal}>{Math.round(avgCalories)}</Text>
              <Text style={styles.statLabel}>Avg. kcal/day</Text>
            </View>
            <View style={styles.statCard}>
              <TrendingUp size={18} color={Colors.primary.green} />
              <Text style={styles.statVal}>{daysOnTrack}/{activeDays.length}</Text>
              <Text style={styles.statLabel}>Days on track</Text>
            </View>
            <View style={styles.statCard}>
              <Award size={18} color={Colors.ui.warning} />
              <Text style={styles.statVal}>{streak}</Text>
              <Text style={styles.statLabel}>Day streak</Text>
            </View>
          </View>

          {/* Macro breakdown */}
          {macroData.length > 0 && (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Macros this period</Text>
              </View>
              {macroData.map((m) => {
                const pct = macroTotal > 0 ? m.kcal / macroTotal : 0;
                return (
                  <View key={m.label} style={styles.macroRow}>
                    <Text style={styles.macroName}>{m.label}</Text>
                    <View style={styles.macroBarBg}>
                      <View style={[styles.macroBarFill, { width: `${pct * 100}%`, backgroundColor: m.color }]} />
                    </View>
                    <Text style={styles.macroVal}>{Math.round(m.value)}g</Text>
                    <Text style={styles.macroPct}>{Math.round(pct * 100)}%</Text>
                  </View>
                );
              })}
            </View>
          )}

          <AdBanner style={{ marginTop: 8 }} />
          <View style={{ height: 24 }} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.primary.dark },
  scroll: { backgroundColor: '#f8f8f8' },
  header: {
    backgroundColor: Colors.primary.dark,
    paddingHorizontal: 16, paddingVertical: 12,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  iconBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center', alignItems: 'center',
  },
  center: { flex: 1, backgroundColor: '#f8f8f8', justifyContent: 'center', alignItems: 'center' },
  periodRow: {
    flexDirection: 'row', gap: 8,
    margin: 16, backgroundColor: Colors.ui.surface,
    borderRadius: 10, padding: 4,
  },
  periodBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  periodBtnActive: { backgroundColor: Colors.primary.dark },
  periodText: { fontSize: 13, fontWeight: '600', color: '#888' },
  periodTextActive: { color: '#fff' },
  card: {
    backgroundColor: '#fff', marginHorizontal: 16, marginBottom: 12,
    borderRadius: 14, padding: 16,
    borderWidth: 0.5, borderColor: Colors.ui.border,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: Colors.primary.dark },
  noData: { fontSize: 13, color: '#aaa', textAlign: 'center', paddingVertical: 24 },
  statsRow: { flexDirection: 'row', gap: 10, marginHorizontal: 16, marginBottom: 12 },
  statCard: {
    flex: 1, backgroundColor: '#fff', borderRadius: 14, padding: 14,
    alignItems: 'center', gap: 6,
    borderWidth: 0.5, borderColor: Colors.ui.border,
  },
  statVal: { fontSize: 20, fontWeight: '700', color: Colors.primary.dark },
  statLabel: { fontSize: 11, color: '#888', textAlign: 'center' },
  macroRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  macroName: { fontSize: 13, fontWeight: '600', color: '#333', width: 54 },
  macroBarBg: { flex: 1, height: 8, borderRadius: 99, backgroundColor: '#f0f0f0', overflow: 'hidden' },
  macroBarFill: { height: '100%', borderRadius: 99 },
  macroVal: { fontSize: 12, color: '#555', width: 44, textAlign: 'right' },
  macroPct: { fontSize: 11, color: '#aaa', width: 32, textAlign: 'right' },
});
