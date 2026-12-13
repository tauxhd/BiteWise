import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  StatusBar, ActivityIndicator, Alert, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft, RefreshCw, ShoppingCart, Flame, Beef, Wheat,
  Droplets, Clock, Plus, Sunrise, Sun, Moon, Cookie,
  CalendarDays, ChevronRight,
} from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Colors } from '../../constants/colors';
import { useMealPlan, useGenerateMealPlan } from '../../hooks/useMealPlan';
import { DayPlan, MealItem } from '../../services/api/mealPlanApi';
import AdBanner from '../../components/shared/AdBanner';
import { useProfile } from '../../hooks/useProfile';
let useInterstitialAd: any = () => ({ isLoaded: false, load: () => {}, show: () => {} });
try { useInterstitialAd = require('react-native-google-mobile-ads').useInterstitialAd; } catch (_) {}
import { INTERSTITIAL_UNIT_ID } from '../../constants/ads';
import { RootStackParamList } from '../../navigation';
import { haptic } from '../../utils/haptics';
import { showToast } from '../../utils/toast';
import { useLogFood } from '../../hooks/useFoodLog';

const DAYS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'] as const;

const MEAL_CONFIG: Record<string, { label: string; icon: (size: number, color: string) => React.ReactElement; accent: string; bg: string }> = {
  breakfast: { label: 'Breakfast', icon: (s, c) => <Sunrise size={s} color={c} />, accent: '#F97316', bg: '#FFF3E0' },
  lunch:     { label: 'Lunch',     icon: (s, c) => <Sun     size={s} color={c} />, accent: '#16A34A', bg: '#F0FDF4' },
  dinner:    { label: 'Dinner',    icon: (s, c) => <Moon    size={s} color={c} />, accent: '#7C3AED', bg: '#F5F3FF' },
  snack:     { label: 'Snack',     icon: (s, c) => <Cookie  size={s} color={c} />, accent: '#DB2777', bg: '#FDF2F8' },
};

function formatDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-MY', { weekday: 'long', day: 'numeric', month: 'short' });
}

function isToday(dateStr: string): boolean {
  return dateStr === new Date().toISOString().split('T')[0];
}

export default function MealPlanScreen() {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const { data, isLoading, error, refetch } = useMealPlan();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refetch({ cancelRefetch: false });
    setRefreshing(false);
  };
  const { mutate: generate, isPending: generating } = useGenerateMealPlan();
  const { mutate: logFood } = useLogFood();
  const [selectedDay, setSelectedDay] = useState(0);
  const { isLoaded: adLoaded, load: loadAd, show: showAd } = useInterstitialAd(INTERSTITIAL_UNIT_ID, {
    requestNonPersonalizedAdsOnly: true,
  });

  React.useEffect(() => { loadAd(); }, [loadAd]);
  const { data: profile } = useProfile();
  const calorieGoal = profile?.daily_calorie_goal ?? 2000;

  const mealPlan = data?.mealPlan;
  const groceryList = data?.groceryList;
  const currentDay: DayPlan | undefined = mealPlan?.plan?.[selectedDay];
  const uncheckedCount = groceryList?.items?.filter((i: any) => !i.checked).length ?? 0;

  const handleGenerate = (regenerate: boolean) => {
    haptic.medium();
    generate(regenerate, {
      onSuccess: () => { if (adLoaded) { showAd(); loadAd(); } },
      onError: (err: any) => showToast.error('Generation failed', err?.message ?? 'Unknown error'),
    });
  };

  const handleLogMeal = (meal: MealItem, mealType: string) => {
    haptic.success();
    logFood({
      food_name: meal.name,
      calories: meal.calories,
      protein: meal.protein,
      carbs: meal.carbs,
      fat: meal.fat,
      fibre: 0,
      serving_size: 1,
      serving_unit: 'serving',
      meal_type: mealType as any,
    }, {
      onSuccess: () => showToast.success('Logged!', meal.name),
      onError: () => showToast.error('Failed to log meal'),
    });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary.dark} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
          <ArrowLeft size={22} color="#9FE1CB" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Meal Plan</Text>
          <Text style={styles.headerSub}>This week</Text>
        </View>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => handleGenerate(true)}
          disabled={generating}
        >
          <RefreshCw size={20} color="#9FE1CB" />
        </TouchableOpacity>
      </View>

      {/* Loading */}
      {(isLoading || generating) ? (
        <View style={styles.center}>
          <View style={styles.loadingIcon}>
            <CalendarDays size={36} color={Colors.primary.accent} />
          </View>
          <Text style={styles.loadingText}>
            {generating ? 'Crafting your personalised meal plan…' : 'Loading your plan…'}
          </Text>
          {generating && <Text style={styles.loadingSubText}>This usually takes 15–30 seconds</Text>}
          {generating && <ActivityIndicator color={Colors.primary.accent} style={{ marginTop: 8 }} />}
        </View>

      ) : !mealPlan ? (
        /* Empty state */
        <View style={styles.center}>
          <View style={styles.emptyIllustration}>
            <View style={styles.emptyIconRow}>
              {[{ icon: <Sunrise size={22} color="#F97316" />, bg: '#FFF3E0' },
                { icon: <Sun     size={22} color="#16A34A" />, bg: '#F0FDF4' },
                { icon: <Moon    size={22} color="#7C3AED" />, bg: '#F5F3FF' },
                { icon: <Cookie  size={22} color="#DB2777" />, bg: '#FDF2F8' }].map((item, i) => (
                <View key={i} style={[styles.emptyIconBubble, { backgroundColor: item.bg }]}>
                  {item.icon}
                </View>
              ))}
            </View>
          </View>
          <Text style={styles.emptyTitle}>No meal plan yet</Text>
          <Text style={styles.emptySubtitle}>
            Get a personalised 7-day meal plan built around your goals, diet type, and allergies.
          </Text>
          <TouchableOpacity style={styles.generateBtn} onPress={() => handleGenerate(false)} activeOpacity={0.85}>
            <Text style={styles.generateBtnText}>Generate My Plan</Text>
          </TouchableOpacity>
        </View>

      ) : mealPlan ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          style={styles.scroll}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#5cb85c" colors={['#5cb85c']} />
          }
        >

          {/* Grocery list card */}
          {groceryList && (
            <TouchableOpacity
              style={styles.groceryCard}
              activeOpacity={0.85}
              onPress={() => { haptic.light(); navigation.navigate('GroceryList', { groceryListId: groceryList.id }); }}
            >
              <View style={styles.groceryIcon}>
                <ShoppingCart size={18} color={Colors.primary.accent} />
              </View>
              <View style={styles.groceryText}>
                <Text style={styles.groceryTitle}>Grocery List</Text>
                <Text style={styles.grocerySub}>{uncheckedCount} items remaining</Text>
              </View>
              <ChevronRight size={18} color={Colors.primary.accent} />
            </TouchableOpacity>
          )}

          {/* Day selector */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.dayRow}
            style={styles.dayScroll}
          >
            {mealPlan.plan.map((day, i) => {
              const active = selectedDay === i;
              const today = isToday(day.date);
              const pct = Math.min(day.total_calories / calorieGoal, 1);
              return (
                <TouchableOpacity
                  key={day.day}
                  style={[styles.dayPill, active && styles.dayPillActive]}
                  onPress={() => { haptic.light(); setSelectedDay(i); }}
                  activeOpacity={0.7}
                >
                  {today && <View style={styles.todayDot} />}
                  <Text style={[styles.dayPillLabel, active && styles.dayPillLabelActive]}>
                    {DAYS_SHORT[i]}
                  </Text>
                  <Text style={[styles.dayPillCal, active && styles.dayPillCalActive]}>
                    {Math.round(day.total_calories)}
                  </Text>
                  {/* Mini calorie bar */}
                  <View style={styles.dayBarBg}>
                    <View style={[
                      styles.dayBarFill,
                      { width: `${pct * 100}%` as any },
                      active && styles.dayBarFillActive,
                    ]} />
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Day banner */}
          {currentDay && (
            <>
              <View style={styles.dayBanner}>
                <View style={styles.dayBannerLeft}>
                  <Text style={styles.dayBannerTitle}>{formatDate(currentDay.date)}</Text>
                  <View style={styles.dayBannerMacros}>
                    <View style={styles.macroPill}>
                      <Beef size={11} color={Colors.nutrition.protein} />
                      <Text style={styles.macroPillText}>{Math.round(currentDay.total_protein)}g</Text>
                    </View>
                    <View style={styles.macroPill}>
                      <Wheat size={11} color={Colors.nutrition.carbs} />
                      <Text style={styles.macroPillText}>{Math.round(currentDay.total_carbs)}g</Text>
                    </View>
                    <View style={styles.macroPill}>
                      <Droplets size={11} color={Colors.nutrition.fat} />
                      <Text style={styles.macroPillText}>{Math.round(currentDay.total_fat)}g</Text>
                    </View>
                  </View>
                </View>
                <View style={styles.dayBannerCalories}>
                  <Flame size={14} color={Colors.primary.green} />
                  <Text style={styles.dayBannerCal}>{Math.round(currentDay.total_calories)}</Text>
                  <Text style={styles.dayBannerCalLabel}>kcal</Text>
                </View>
              </View>

              {/* Calorie progress bar */}
              <View style={styles.calorieBarWrap}>
                <View style={styles.calorieBarBg}>
                  <View style={[
                    styles.calorieBarFill,
                    { width: `${Math.min(currentDay.total_calories / calorieGoal, 1) * 100}%` as any },
                    currentDay.total_calories > calorieGoal && styles.calorieBarOver,
                  ]} />
                </View>
                <Text style={styles.calorieBarLabel}>
                  Goal: {calorieGoal} kcal
                </Text>
              </View>

              {/* Meal cards */}
              <View style={styles.mealsSection}>
                {MEAL_TYPES.map((type) => {
                  const meal = currentDay[type];
                  const config = MEAL_CONFIG[type];
                  if (!meal) return null;
                  const visibleIngredients = meal.ingredients.slice(0, 4);
                  const extraCount = meal.ingredients.length - visibleIngredients.length;
                  return (
                    <View key={type} style={[styles.mealCard, { borderLeftColor: config.accent }]}>
                      {/* Meal type header */}
                      <View style={styles.mealHeader}>
                        <View style={[styles.mealIconBubble, { backgroundColor: config.bg }]}>
                          {config.icon(16, config.accent)}
                        </View>
                        <Text style={[styles.mealTypeLabel, { color: config.accent }]}>
                          {config.label}
                        </Text>
                        <View style={styles.mealCalBadge}>
                          <Flame size={11} color="#999" />
                          <Text style={styles.mealCalText}>{meal.calories} kcal</Text>
                        </View>
                      </View>

                      {/* Meal name */}
                      <Text style={styles.mealName}>{meal.name}</Text>

                      {/* Meta row */}
                      <View style={styles.mealMeta}>
                        <Clock size={11} color="#bbb" />
                        <Text style={styles.mealMetaText}>{meal.prep_time}</Text>
                        <View style={styles.metaDot} />
                        <Beef size={11} color={Colors.nutrition.protein} />
                        <Text style={styles.mealMetaText}>{meal.protein}g protein</Text>
                        <View style={styles.metaDot} />
                        <Wheat size={11} color={Colors.nutrition.carbs} />
                        <Text style={styles.mealMetaText}>{meal.carbs}g carbs</Text>
                      </View>

                      {/* Ingredient pills */}
                      <View style={styles.ingredientRow}>
                        {visibleIngredients.map((ing, idx) => (
                          <View key={idx} style={styles.ingredientPill}>
                            <Text style={styles.ingredientPillText}>{ing}</Text>
                          </View>
                        ))}
                        {extraCount > 0 && (
                          <View style={[styles.ingredientPill, styles.ingredientPillMore]}>
                            <Text style={styles.ingredientPillMoreText}>+{extraCount}</Text>
                          </View>
                        )}
                      </View>

                      {/* Log button */}
                      <TouchableOpacity
                        style={[styles.logBtn, { backgroundColor: config.accent }]}
                        onPress={() => handleLogMeal(meal, type)}
                        activeOpacity={0.8}
                      >
                        <Plus size={14} color="#fff" />
                        <Text style={styles.logBtnText}>Log meal</Text>
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </View>
            </>
          )}

          <View style={{ height: 100 }} />
        </ScrollView>
      ) : null}

      <AdBanner />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.primary.dark },
  scroll: { flex: 1, backgroundColor: '#F5F5F5' },

  /* Header */
  header: {
    backgroundColor: Colors.primary.dark,
    paddingHorizontal: 16, paddingVertical: 12,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  headerCenter: { alignItems: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '700', color: '#fff' },
  headerSub: { fontSize: 11, color: '#9FE1CB', marginTop: 1 },
  iconBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center', alignItems: 'center',
  },

  /* Loading / empty */
  center: {
    flex: 1, backgroundColor: '#F5F5F5',
    justifyContent: 'center', alignItems: 'center',
    padding: 32, gap: 14,
  },
  loadingIcon: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: Colors.primary.light,
    justifyContent: 'center', alignItems: 'center', marginBottom: 4,
  },
  loadingText: { fontSize: 16, fontWeight: '600', color: Colors.primary.dark, textAlign: 'center' },
  loadingSubText: { fontSize: 13, color: '#888', textAlign: 'center' },
  emptyIllustration: { marginBottom: 8 },
  emptyIconRow: { flexDirection: 'row', gap: 10 },
  emptyIconBubble: {
    width: 52, height: 52, borderRadius: 16,
    justifyContent: 'center', alignItems: 'center',
  },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: Colors.primary.dark, textAlign: 'center' },
  emptySubtitle: { fontSize: 14, color: '#777', textAlign: 'center', lineHeight: 22, maxWidth: 280 },
  generateBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    marginTop: 4, backgroundColor: '#C0DD97',
    paddingVertical: 14, paddingHorizontal: 32, borderRadius: 99,
  },
  generateBtnText: { color: Colors.primary.dark, fontSize: 15, fontWeight: '700' },

  /* Grocery card */
  groceryCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    margin: 16, marginBottom: 8,
    backgroundColor: '#fff', borderRadius: 16, padding: 14,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  groceryIcon: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: Colors.primary.light,
    justifyContent: 'center', alignItems: 'center',
  },
  groceryText: { flex: 1 },
  groceryTitle: { fontSize: 14, fontWeight: '700', color: Colors.primary.dark },
  grocerySub: { fontSize: 12, color: '#888', marginTop: 2 },

  /* Day selector */
  dayScroll: { backgroundColor: 'transparent' },
  dayRow: { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  dayPill: {
    width: 58, paddingVertical: 10, paddingHorizontal: 4,
    borderRadius: 14, alignItems: 'center', gap: 3,
    backgroundColor: '#fff',
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  dayPillActive: { backgroundColor: Colors.primary.dark },
  todayDot: {
    width: 5, height: 5, borderRadius: 3,
    backgroundColor: '#F97316',
    position: 'absolute', top: 6, right: 8,
  },
  dayPillLabel: { fontSize: 12, fontWeight: '700', color: '#555' },
  dayPillLabelActive: { color: '#fff' },
  dayPillCal: { fontSize: 10, color: '#aaa', fontWeight: '500' },
  dayPillCalActive: { color: '#9FE1CB' },
  dayBarBg: { width: 36, height: 3, borderRadius: 99, backgroundColor: '#eee', overflow: 'hidden' },
  dayBarFill: { height: '100%', borderRadius: 99, backgroundColor: Colors.primary.green },
  dayBarFillActive: { backgroundColor: '#9FE1CB' },

  /* Day banner */
  dayBanner: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: Colors.primary.dark,
    marginHorizontal: 16, marginTop: 4, marginBottom: 0,
    borderRadius: 16, padding: 16,
  },
  dayBannerLeft: { gap: 8 },
  dayBannerTitle: { fontSize: 15, fontWeight: '700', color: '#fff' },
  dayBannerMacros: { flexDirection: 'row', gap: 8 },
  macroPill: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99,
  },
  macroPillText: { fontSize: 11, color: '#fff', fontWeight: '600' },
  dayBannerCalories: { alignItems: 'center', gap: 2 },
  dayBannerCal: { fontSize: 28, fontWeight: '800', color: '#C0DD97', lineHeight: 32 },
  dayBannerCalLabel: { fontSize: 11, color: '#9FE1CB', fontWeight: '500' },

  /* Calorie bar */
  calorieBarWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    marginHorizontal: 16, marginTop: 8, marginBottom: 4,
  },
  calorieBarBg: {
    flex: 1, height: 6, borderRadius: 99,
    backgroundColor: '#E5E5E5', overflow: 'hidden',
  },
  calorieBarFill: { height: '100%', borderRadius: 99, backgroundColor: Colors.primary.green },
  calorieBarOver: { backgroundColor: Colors.ui.danger },
  calorieBarLabel: { fontSize: 11, color: '#999', fontWeight: '500' },

  /* Meals */
  mealsSection: { padding: 16, gap: 12 },
  mealCard: {
    backgroundColor: '#fff', borderRadius: 16,
    borderLeftWidth: 4, padding: 16,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
    elevation: 2, gap: 10,
  },
  mealHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mealIconBubble: {
    width: 32, height: 32, borderRadius: 10,
    justifyContent: 'center', alignItems: 'center',
  },
  mealTypeLabel: { fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.8, flex: 1 },
  mealCalBadge: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  mealCalText: { fontSize: 12, color: '#999', fontWeight: '600' },
  mealName: { fontSize: 16, fontWeight: '700', color: '#1a1a1a', lineHeight: 22 },
  mealMeta: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  mealMetaText: { fontSize: 11, color: '#888' },
  metaDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: '#ddd' },
  ingredientRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  ingredientPill: {
    backgroundColor: '#F5F5F5', borderRadius: 99,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  ingredientPillText: { fontSize: 11, color: '#555', fontWeight: '500' },
  ingredientPillMore: { backgroundColor: '#EBEBEB' },
  ingredientPillMoreText: { fontSize: 11, color: '#888', fontWeight: '600' },
  logBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 10, borderRadius: 10,
  },
  logBtnText: { fontSize: 13, color: '#fff', fontWeight: '700' },
});
