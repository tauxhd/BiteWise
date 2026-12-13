import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Flame,
  ChevronRight,
  Droplets,
  Beef,
  Wheat,
  Trash2,
  Plus,
  RefreshCw,
  Clock,
  CalendarDays,
  Utensils,
  ChefHat,
} from 'lucide-react-native';
import AdBanner from '../../components/shared/AdBanner';
import { Colors } from '../../constants/colors';
import SearchBar from './SearchBar';
import { FoodProduct } from '../../services/api/foodApi';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation';
import { useTodayLogs, useDeleteFoodLog } from '../../hooks/useFoodLog';
import { getTodayTotals, logToFoodProduct } from '../../services/api/foodLogApi';
import { useRandomRecipes } from '../../hooks/useRecipes';
import LogFoodModal from './LogFoodModal';
import { Recipe } from '../../services/api/recipeApi';
import { supabase } from '../../services/api/supabase';
import { HomeScreenSkeleton } from '../../components/shared/SkeletonLoader';
import { haptic } from '../../utils/haptics';

export default function HomeScreen() {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const { data: todayLogs = [], isLoading: logsLoading, refetch: refetchLogs } = useTodayLogs();
  const { mutate: deleteLog } = useDeleteFoodLog();
  const [refreshing, setRefreshing] = useState(false);
  const totals = getTodayTotals(todayLogs);
  const { data: randomRecipes = [], isLoading: recipesLoading, refetch: refetchRecipes } = useRandomRecipes();
  const suggested = randomRecipes.slice(0, 3);
  const [logModalFood, setLogModalFood] = useState<FoodProduct | null>(null);
  const [showLogModal, setShowLogModal] = useState(false);
  const [userName, setUserName] = useState('');
  const [userGoal, setUserGoal] = useState(2000);

  const progress = Math.min(totals.calories / userGoal, 1);

  useEffect(() => {
    const loadUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from('profiles')
        .select('full_name, daily_calorie_goal')
        .eq('id', user.id)
        .single();
      if (data?.full_name) {
        setUserName(data.full_name.split(' ')[0]);
      }
      if (data?.daily_calorie_goal) {
        setUserGoal(data.daily_calorie_goal);
      }
    };
    loadUser();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetchLogs(), refetchRecipes()]);
    setRefreshing(false);
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const handleLogRecipe = (recipe: Recipe) => {
    const food: FoodProduct = {
      id: String(recipe.id),
      name: recipe.title,
      brand: '',
      imageUrl: recipe.image,
      calories: recipe.calories,
      protein: parseFloat(recipe.protein),
      carbs: parseFloat(recipe.carbs),
      fat: parseFloat(recipe.fat),
      fibre: 0,
      sugar: 0,
      sodium: 0,
      vitamins: {
        'Vitamin A': 0,
        'Vitamin C': 0,
        'Vitamin D': 0,
        'Vitamin E': 0,
        'Vitamin K': 0,
      },
    };
    haptic.medium();
    setLogModalFood(food);
    setShowLogModal(true);
  };

  if (logsLoading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <StatusBar barStyle="light-content" backgroundColor={Colors.primary.dark} />
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>{getGreeting()}</Text>
            <Text style={styles.username}>Welcome 👋</Text>
          </View>
          <TouchableOpacity
            style={styles.avatar}
            onPress={() => navigation.navigate('Profile')}
          >
            <Text style={styles.avatarText}>👤</Text>
          </TouchableOpacity>
        </View>
        <HomeScreenSkeleton />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary.dark} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={Colors.primary.green}
            colors={[Colors.primary.green]}
          />
        }
      >

        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>{getGreeting()}</Text>
            <Text style={styles.username}>
              {userName ? `Hey ${userName} 👋` : 'Welcome 👋'}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.avatar}
            onPress={() => {
              haptic.light();
              navigation.navigate('Profile');
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.avatarText}>
              {userName ? userName.slice(0, 2).toUpperCase() : '👤'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Calorie card */}
        <View style={styles.calorieCard}>
          <View style={styles.calorieRow}>
            <Flame size={18} color={Colors.primary.green} />
            <Text style={styles.calorieConsumed}>
              {Math.round(totals.calories).toLocaleString()}
            </Text>
            <Text style={styles.calorieGoal}>/ {userGoal.toLocaleString()} kcal today</Text>
          </View>
          <View style={styles.progressBg}>
            <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
          </View>
          <View style={styles.macroRow}>
            <View style={styles.macroItem}>
              <Beef size={13} color={Colors.primary.green} />
              <Text style={styles.macroText}>{totals.protein.toFixed(1)}g protein</Text>
            </View>
            <View style={styles.macroItem}>
              <Wheat size={13} color={Colors.primary.green} />
              <Text style={styles.macroText}>{totals.carbs.toFixed(1)}g carbs</Text>
            </View>
            <View style={styles.macroItem}>
              <Droplets size={13} color={Colors.primary.green} />
              <Text style={styles.macroText}>{totals.fat.toFixed(1)}g fat</Text>
            </View>
          </View>
        </View>

        {/* Search bar */}
        <SearchBar onSelectFood={(food: FoodProduct) => {
          navigation.navigate('NutritionDetail', { food });
        }} />

        {/* Meal plan banner */}
        <TouchableOpacity
          style={styles.mealPlanBanner}
          activeOpacity={0.8}
          onPress={() => { haptic.light(); navigation.navigate('MealPlan'); }}
        >
          <CalendarDays size={20} color={Colors.primary.accent} />
          <View style={styles.mealPlanBannerText}>
            <Text style={styles.mealPlanBannerTitle}>This week's meal plan</Text>
            <Text style={styles.mealPlanBannerSub}>Personalised to your goals & diet</Text>
          </View>
          <ChevronRight size={18} color={Colors.primary.accent} />
        </TouchableOpacity>

        {/* Today's log */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Today's log</Text>
        </View>

        {todayLogs.length === 0 ? (
          <View style={styles.emptyLog}>
            <Text style={styles.emptyLogText}>
              No food logged today. Search for a food to get started!
            </Text>
          </View>
        ) : (
          todayLogs.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.foodRow}
              activeOpacity={0.7}
              onPress={() => {
                haptic.light();
                navigation.navigate('NutritionDetail', { food: logToFoodProduct(item) });
              }}
            >
              <View style={styles.foodIcon}>
                <Utensils size={18} color={Colors.primary.accent} />
              </View>
              <View style={styles.foodInfo}>
                <Text style={styles.foodName} numberOfLines={1}>{item.food_name}</Text>
                <Text style={styles.foodSub}>
                  {item.meal_type.charAt(0).toUpperCase() + item.meal_type.slice(1)} · {item.serving_size}{item.serving_unit}
                </Text>
              </View>
              <Text style={styles.foodCal}>{Math.round(item.calories)} kcal</Text>
              <TouchableOpacity
                onPress={(e) => {
                  e.stopPropagation();
                  haptic.warning();
                  deleteLog(item.id);
                }}
                style={styles.deleteBtn}
              >
                <Trash2 size={15} color="#ffaaaa" />
              </TouchableOpacity>
            </TouchableOpacity>
          ))
        )}

        {/* Suggested — same white block as the log section */}
        <View style={styles.suggestedDivider}>
          <View style={styles.suggestedHeaderLeft}>
            <ChefHat size={14} color={Colors.primary.accent} />
            <Text style={styles.sectionLabel}>Suggested for you</Text>
          </View>
          <TouchableOpacity
            style={styles.refreshPill}
            onPress={() => { haptic.light(); refetchRecipes(); }}
            disabled={recipesLoading}
          >
            <RefreshCw size={11} color={Colors.primary.accent} />
            <Text style={styles.refreshPillText}>Refresh</Text>
          </TouchableOpacity>
        </View>

        {recipesLoading ? (
          <View style={styles.foodRow}>
            <ActivityIndicator color={Colors.primary.accent} size="small" />
            <Text style={styles.foodSub}>Finding recipes for you…</Text>
          </View>
        ) : suggested.length === 0 ? (
          <View style={styles.suggestionsEmpty}>
            <View style={styles.suggestionsEmptyIcon}>
              <ChefHat size={22} color={Colors.primary.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.foodName}>No suggestions right now</Text>
              <Text style={styles.foodSub}>Tap refresh to load recipe ideas</Text>
            </View>
            <TouchableOpacity
              style={styles.refreshPill}
              onPress={() => { haptic.light(); refetchRecipes(); }}
            >
              <RefreshCw size={11} color={Colors.primary.accent} />
              <Text style={styles.refreshPillText}>Try again</Text>
            </TouchableOpacity>
          </View>
        ) : (
          suggested.map((recipe) => (
            <TouchableOpacity
              key={recipe.id}
              style={styles.foodRow}
              activeOpacity={0.7}
              onPress={() => { haptic.light(); navigation.navigate('RecipeDetail', { recipeId: recipe.id }); }}
            >
              {recipe.image ? (
                <Image source={{ uri: recipe.image }} style={styles.recipeImage} />
              ) : (
                <View style={[styles.recipeImage, styles.recipeImagePlaceholder]}>
                  <Utensils size={18} color="#ccc" />
                </View>
              )}
              <View style={styles.foodInfo}>
                <Text style={styles.foodName} numberOfLines={1}>{recipe.title}</Text>
                <View style={styles.recipeMeta}>
                  <Clock size={11} color="#bbb" />
                  <Text style={styles.recipeMetaText}>{recipe.readyInMinutes} min</Text>
                  <View style={styles.recipeMetaDot} />
                  <Flame size={11} color="#bbb" />
                  <Text style={styles.recipeMetaText}>{recipe.calories} kcal</Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.addBtn}
                onPress={() => handleLogRecipe(recipe)}
                activeOpacity={0.8}
              >
                <Plus size={16} color="#fff" />
              </TouchableOpacity>
            </TouchableOpacity>
          ))
        )}

        <AdBanner style={{ marginTop: 16 }} />
        <View style={{ height: 24 }} />
      </ScrollView>

      <LogFoodModal
        visible={showLogModal}
        food={logModalFood}
        onClose={() => {
          setShowLogModal(false);
          setLogModalFood(null);
        }}
        onSuccess={() => {
          setShowLogModal(false);
          setLogModalFood(null);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.primary.dark },
  header: {
    backgroundColor: Colors.primary.dark,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greeting: { fontSize: 12, color: '#9FE1CB' },
  username: { fontSize: 18, fontWeight: '600', color: '#fff' },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primary.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { color: '#C0DD97', fontSize: 13, fontWeight: '600' },
  calorieCard: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 14,
    padding: 14,
  },
  calorieRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  calorieConsumed: { fontSize: 15, fontWeight: '600', color: '#9FE1CB', marginLeft: 4 },
  calorieGoal: { fontSize: 13, color: '#5f8f5f' },
  progressBg: {
    height: 7,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressFill: { height: '100%', backgroundColor: Colors.primary.green, borderRadius: 99 },
  macroRow: { flexDirection: 'row', justifyContent: 'space-between' },
  macroItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  macroText: { fontSize: 11, color: '#9FE1CB' },
  section: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    paddingTop: 4,
    backgroundColor: '#fff',
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#aaa',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  emptyLog: {
    padding: 20,
    backgroundColor: '#fff',
    alignItems: 'center',
  },
  emptyLogText: {
    fontSize: 13,
    color: '#aaa',
    textAlign: 'center',
    lineHeight: 20,
  },
  foodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: '#f0f0f0',
    backgroundColor: '#fff',
  },
  foodIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#eaf3de',
    justifyContent: 'center',
    alignItems: 'center',
  },
  foodEmoji: { fontSize: 20 },
  foodInfo: { flex: 1 },
  foodName: { fontSize: 13, fontWeight: '500', color: '#1a1a1a' },
  foodSub: { fontSize: 11, color: '#888', marginTop: 2 },
  foodCal: { fontSize: 12, fontWeight: '500', color: Colors.primary.accent },
  deleteBtn: { padding: 4 },
  suggestedDivider: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 10,
    backgroundColor: '#fff',
    borderTopWidth: 2, borderTopColor: '#f0f0f0',
  },
  suggestedHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  refreshPill: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: Colors.primary.light, paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 99,
  },
  refreshPillText: { fontSize: 11, color: Colors.primary.accent, fontWeight: '600' },
  suggestionsEmpty: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingVertical: 14,
    backgroundColor: '#fff',
    borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0',
  },
  suggestionsEmptyIcon: {
    width: 40, height: 40, borderRadius: 10,
    backgroundColor: Colors.primary.light,
    justifyContent: 'center', alignItems: 'center', flexShrink: 0,
  },
  recipeImage: { width: 44, height: 44, borderRadius: 10, flexShrink: 0 },
  recipeImagePlaceholder: {
    backgroundColor: '#f5f5f5', justifyContent: 'center', alignItems: 'center',
  },
  recipeMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  recipeMetaText: { fontSize: 11, color: '#aaa' },
  recipeMetaDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: '#ddd' },
  addBtn: {
    width: 32, height: 32, borderRadius: 8,
    backgroundColor: Colors.primary.dark,
    justifyContent: 'center', alignItems: 'center', flexShrink: 0,
  },
  mealPlanBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    marginHorizontal: 16, marginBottom: 12,
    backgroundColor: Colors.primary.light,
    borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: '#c0dd97',
  },
  mealPlanBannerText: { flex: 1 },
  mealPlanBannerTitle: { fontSize: 14, fontWeight: '700', color: Colors.primary.dark },
  mealPlanBannerSub: { fontSize: 12, color: Colors.primary.accent, marginTop: 2 },
});