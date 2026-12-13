import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Heart,
  Lightbulb,
  Plus,
  BarChart2,
  BookOpen,
  ChevronRight,
} from 'lucide-react-native';
import AdBanner from '../../components/shared/AdBanner';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Colors } from '../../constants/colors';
import { RootStackParamList } from '../../navigation';
import { FoodProduct } from '../../services/api/foodApi';
import LogFoodModal from '../Home/LogFoodModal';
import { useRecipeStore } from '../../store/recipeStore';
import { useProfile } from '../../hooks/useProfile';

type NutritionRouteProp = RouteProp<RootStackParamList, 'NutritionDetail'>;

const DEFAULT_GOALS = {
  calories: 2000,
  protein: 50,
  carbs: 250,
  fat: 65,
  fibre: 30,
  sugar: 50,
  sodium: 2.3,
};

const VITAMIN_RDA: Record<string, number> = {
  'Vitamin A': 0.0009,
  'Vitamin C': 0.09,
  'Vitamin D': 0.000015,
  'Vitamin E': 0.015,
  'Vitamin K': 0.00012,
};

function MacroBar({
  label, value, goal, unit, color,
}: {
  label: string; value: number; goal: number; unit: string; color: string;
}) {
  const pct = Math.min((value / goal) * 100, 100);
  return (
    <View style={styles.macroBarWrap}>
      <View style={styles.macroLabelRow}>
        <Text style={styles.macroLabel}>{label}</Text>
        <Text style={styles.macroValue}>{value.toFixed(1)}{unit} / {goal}{unit}</Text>
      </View>
      <View style={styles.barBg}>
        <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

function StatCard({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statVal}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const TABS = ['Macros', 'Vitamins', 'Minerals'];

const FALLBACK_FOOD: FoodProduct = {
  id: 'demo',
  name: 'Search a food to see nutrition',
  brand: '',
  imageUrl: '',
  calories: 0,
  protein: 0,
  carbs: 0,
  fat: 0,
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

export default function NutritionScreen() {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const route = useRoute<NutritionRouteProp>();
  const food: FoodProduct = route?.params?.food ?? FALLBACK_FOOD;
  const [activeTab, setActiveTab] = useState(0);
  const [liked, setLiked] = useState(false);
  const [showLogModal, setShowLogModal] = useState(false);
  const isDemo = food.id === 'demo';
  const setPendingSearch = useRecipeStore((s) => s.setPendingSearch);
  const { data: profile } = useProfile();

  const goals = {
    calories: profile?.daily_calorie_goal ?? DEFAULT_GOALS.calories,
    protein:  profile?.daily_protein_goal ?? DEFAULT_GOALS.protein,
    carbs:    profile?.daily_carbs_goal   ?? DEFAULT_GOALS.carbs,
    fat:      profile?.daily_fat_goal     ?? DEFAULT_GOALS.fat,
    fibre:    DEFAULT_GOALS.fibre,
    sugar:    DEFAULT_GOALS.sugar,
    sodium:   DEFAULT_GOALS.sodium,
  };

  const handleFindRecipes = () => {
    const searchTerm = food.name.split(' ').slice(0, 2).join(' ');
    setPendingSearch(searchTerm);
    navigation.navigate('MainTabs');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary.dark} />

      <View style={styles.header}>
        {navigation.canGoBack() ? (
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <ArrowLeft size={22} color="#9FE1CB" />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 22 }} />
        )}
        <View style={styles.headerTitle}>
          <Text style={styles.headerName} numberOfLines={1}>{food.name}</Text>
          {food.brand
            ? <Text style={styles.headerSub}>{food.brand} · per 100g</Text>
            : <Text style={styles.headerSub}>per 100g</Text>
          }
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={() => setLiked(!liked)}>
            <Heart
              size={22}
              color={liked ? '#ff6b6b' : Colors.primary.green}
              fill={liked ? '#ff6b6b' : 'none'}
            />
          </TouchableOpacity>
          {!isDemo && (
            <TouchableOpacity onPress={() => setShowLogModal(true)}>
              <Plus size={22} color={Colors.primary.green} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {isDemo ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyIcon}>
            <BarChart2 size={48} color={Colors.primary.light} />
          </View>
          <Text style={styles.emptyTitle}>No food selected</Text>
          <Text style={styles.emptySubtitle}>
            Search for a food on the Home screen or scan a barcode to see detailed nutrition info here.
          </Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.statRow}>
            <StatCard value={`${Math.round(food.calories)}`} label="Calories" />
            <StatCard value={`${food.protein.toFixed(1)}g`} label="Protein" />
            <StatCard value={`${food.fat.toFixed(1)}g`} label="Fat" />
            <StatCard value={`${food.carbs.toFixed(1)}g`} label="Carbs" />
          </View>

          <View style={styles.tabs}>
            {TABS.map((tab, i) => (
              <TouchableOpacity
                key={tab}
                style={[styles.tab, activeTab === i && styles.tabActive]}
                onPress={() => setActiveTab(i)}
              >
                <Text style={[styles.tabText, activeTab === i && styles.tabTextActive]}>
                  {tab}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {activeTab === 0 && (
            <View style={styles.tabContent}>
              <MacroBar label="Protein"       value={food.protein} goal={goals.protein} unit="g" color={Colors.nutrition.protein} />
              <MacroBar label="Carbohydrates" value={food.carbs}   goal={goals.carbs}   unit="g" color={Colors.nutrition.carbs} />
              <MacroBar label="Fat"           value={food.fat}     goal={goals.fat}     unit="g" color={Colors.nutrition.fat} />
              <MacroBar label="Fibre"         value={food.fibre}   goal={goals.fibre}   unit="g" color={Colors.nutrition.fibre} />
              <MacroBar label="Sugar"         value={food.sugar}   goal={goals.sugar}   unit="g" color="#e8b4b8" />
            </View>
          )}

          {activeTab === 1 && (
            <View style={styles.tabContent}>
              {Object.entries(food.vitamins).map(([name, value]) => {
                const rda = VITAMIN_RDA[name] ?? 1;
                const pct = Math.min(Math.round((value / rda) * 100), 100);
                return (
                  <MacroBar
                    key={name}
                    label={name}
                    value={pct}
                    goal={100}
                    unit="%"
                    color={Colors.primary.accent}
                  />
                );
              })}
            </View>
          )}

          {activeTab === 2 && (
            <View style={styles.tabContent}>
              <MacroBar label="Sodium" value={food.sodium} goal={goals.sodium} unit="g" color={Colors.primary.mid} />
              <View style={styles.emptyMinerals}>
                <Text style={styles.emptyText}>
                  Detailed mineral data depends on product availability in OpenFoodFacts.
                </Text>
              </View>
            </View>
          )}

          <View style={styles.insightCard}>
            <Lightbulb size={16} color={Colors.primary.accent} style={{ marginTop: 1 }} />
            <Text style={styles.insightText}>
              {food.protein < 10
                ? 'Low protein content. Consider pairing with a protein source to balance your meal.'
                : food.protein > 25
                ? 'Great protein source! This helps with muscle repair and keeping you full longer.'
                : `Moderate protein content. Good source of ${food.fibre > 3 ? 'fibre and ' : ''}energy.`}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.findRecipesBtn}
            onPress={handleFindRecipes}
            activeOpacity={0.8}
          >
            <BookOpen size={18} color="#fff" />
            <Text style={styles.findRecipesBtnText}>
              Find recipes with "{food.name.split(' ').slice(0, 2).join(' ')}"
            </Text>
            <ChevronRight size={16} color="#9FE1CB" />
          </TouchableOpacity>

          <AdBanner style={{ marginTop: 12 }} />
          <View style={{ height: 24 }} />
        </ScrollView>
      )}

      <LogFoodModal
        visible={showLogModal}
        food={food}
        onClose={() => setShowLogModal(false)}
        onSuccess={() => setShowLogModal(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.primary.dark },
  header: {
    backgroundColor: Colors.primary.dark,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTitle: { flex: 1 },
  headerName: { fontSize: 16, fontWeight: '600', color: '#fff' },
  headerSub: { fontSize: 11, color: '#9FE1CB', marginTop: 2 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  emptyState: {
    flex: 1,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    gap: 12,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary.light,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: Colors.primary.dark },
  emptySubtitle: { fontSize: 13, color: '#888', textAlign: 'center', lineHeight: 20 },
  statRow: { flexDirection: 'row', gap: 8, padding: 16, backgroundColor: '#fff' },
  statCard: {
    flex: 1,
    backgroundColor: '#f8f8f8',
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
  },
  statVal: { fontSize: 16, fontWeight: '600', color: Colors.primary.accent },
  statLabel: { fontSize: 10, color: '#888', marginTop: 2 },
  tabs: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginVertical: 12,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 0.5,
    borderColor: '#e5e5e5',
  },
  tab: { flex: 1, paddingVertical: 8, alignItems: 'center', backgroundColor: '#fff' },
  tabActive: { backgroundColor: Colors.primary.dark },
  tabText: { fontSize: 13, fontWeight: '500', color: '#888' },
  tabTextActive: { color: '#fff' },
  tabContent: { paddingHorizontal: 16, backgroundColor: '#fff', paddingBottom: 8 },
  macroBarWrap: { marginBottom: 14 },
  macroLabelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  macroLabel: { fontSize: 13, color: '#333' },
  macroValue: { fontSize: 12, color: '#888' },
  barBg: { height: 8, borderRadius: 99, backgroundColor: '#f0f0f0', overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 99 },
  insightCard: {
    flexDirection: 'row',
    gap: 10,
    margin: 16,
    marginBottom: 8,
    padding: 14,
    backgroundColor: '#eaf3de',
    borderRadius: 12,
    alignItems: 'flex-start',
  },
  insightText: { flex: 1, fontSize: 12, color: '#27500a', lineHeight: 18 },
  findRecipesBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    margin: 16,
    marginTop: 8,
    padding: 14,
    backgroundColor: Colors.primary.dark,
    borderRadius: 12,
  },
  findRecipesBtnText: { flex: 1, fontSize: 13, fontWeight: '500', color: '#fff' },
  emptyMinerals: { paddingVertical: 20 },
  emptyText: { fontSize: 12, color: '#aaa', textAlign: 'center', lineHeight: 18 },
});