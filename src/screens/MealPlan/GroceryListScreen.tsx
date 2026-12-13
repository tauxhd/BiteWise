import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  StatusBar, RefreshControl, ActivityIndicator, Modal, Pressable,
  Alert, Animated, LayoutAnimation, UIManager, Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft, ShoppingBag, Sparkles, ChartBar, X, RotateCcw,
  TrendingUp, TrendingDown,
} from 'lucide-react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Colors } from '../../constants/colors';
import { useMealPlan, useUpdateGroceryItem } from '../../hooks/useMealPlan';
import { GroceryItem } from '../../services/api/mealPlanApi';
import { RootStackParamList } from '../../navigation';
import { haptic } from '../../utils/haptics';
import { sendMessage } from '../../services/api/aiApi';

if (Platform.OS === 'android') {
  UIManager.setLayoutAnimationEnabledExperimental?.(true);
}

type GroceryRoute = RouteProp<RootStackParamList, 'GroceryList'>;

// ─── Types ───────────────────────────────────────────────────────────────────

interface NutrientStat {
  calories: number; protein: number; carbs: number;
  fat: number; fiber: number; calcium: number; iron: number;
}
interface ComparisonData {
  before: NutrientStat; after: NutrientStat; improvements: string[];
}

// ─── Constants ───────────────────────────────────────────────────────────────

const FIXED_CATEGORIES = ['Protein', 'Vegetables', 'Grain & Carbs', 'Dairy', 'Fruits', 'Condiments'] as const;
type FixedCategory = typeof FIXED_CATEGORIES[number];

const CATEGORY_EMOJI: Record<FixedCategory, string> = {
  'Protein': '🥩',
  'Vegetables': '🥦',
  'Grain & Carbs': '🌾',
  'Dairy': '🥛',
  'Fruits': '🍎',
  'Condiments': '🫙',
};

const PROTEIN_RE = /chicken|beef|pork|lamb|mutton|duck|fish|prawn|shrimp|salmon|tuna|sardine|egg|tofu|tempeh|meat|seafood|crab|squid|scallop|mussel|oyster|anchovy|ikan|ayam|daging|udang|sotong|sausage|bacon|minced/i;
const VEG_RE = /spinach|carrot|onion|garlic|tomato|broccoli|cabbage|lettuce|cucumber|celery|capsicum|pepper|mushroom|corn|pumpkin|eggplant|zucchini|asparagus|kale|kangkung|bayam|sawi|bendi|petai|ulam|bawang|sayur|vegetable|leek|ginger|chilli|chili|lemongrass|pandan|galangal|daun|serai|kunyit|turmeric/i;
const GRAIN_RE = /rice|bread|pasta|spaghetti|noodle|flour|oat|cereal|biscuit|cracker|roti|chapati|tortilla|bagel|quinoa|barley|wheat|nasi|mee|bihun|vermicelli|wrap|pita|lasagne|macaroni|fettuccine/i;
const DAIRY_RE = /milk|cheese|yogurt|yoghurt|butter|cream|margarine|ghee|susu|keju/i;
const FRUIT_RE = /apple|banana|orange|mango|grape|strawberry|watermelon|papaya|pineapple|kiwi|lemon|lime|avocado|guava|durian|rambutan|longan|lychee|jackfruit|dragonfruit|berry|plum|peach|pear|buah|melon/i;

function getFixedCategory(name: string, original: string): FixedCategory {
  const text = `${name} ${original}`;
  if (PROTEIN_RE.test(text)) return 'Protein';
  if (VEG_RE.test(text)) return 'Vegetables';
  if (GRAIN_RE.test(text)) return 'Grain & Carbs';
  if (DAIRY_RE.test(text)) return 'Dairy';
  if (FRUIT_RE.test(text)) return 'Fruits';
  return 'Condiments';
}

const MACRO_COLORS = { protein: '#4A90D9', carbs: '#F5A623', fat: '#BD4444' };
const NUTRIENT_ROWS: { key: keyof NutrientStat; label: string; unit: string; higherIsBetter: boolean }[] = [
  { key: 'protein', label: 'Protein', unit: 'g', higherIsBetter: true },
  { key: 'fiber', label: 'Fiber', unit: 'g', higherIsBetter: true },
  { key: 'calories', label: 'Calories', unit: 'kcal', higherIsBetter: false },
  { key: 'carbs', label: 'Carbs', unit: 'g', higherIsBetter: false },
  { key: 'fat', label: 'Fat', unit: 'g', higherIsBetter: false },
  { key: 'calcium', label: 'Calcium', unit: 'mg', higherIsBetter: true },
  { key: 'iron', label: 'Iron', unit: 'mg', higherIsBetter: true },
];

// ─── DonutChart ──────────────────────────────────────────────────────────────

function DonutChart({ data, size = 88 }: { data: { value: number; color: string }[]; size?: number }) {
  const cx = size / 2, cy = size / 2;
  const r = size * 0.34, sw = size * 0.16;
  const circumference = 2 * Math.PI * r;
  const total = data.reduce((s, d) => s + d.value, 0);
  let cumulative = 0;
  return (
    <Svg width={size} height={size}>
      <G rotation="-90" origin={`${cx},${cy}`}>
        {total === 0
          ? <Circle cx={cx} cy={cy} r={r} fill="none" stroke="#f0f0f0" strokeWidth={sw} />
          : data.map((d, i) => {
              const len = (d.value / total) * circumference;
              const offset = cumulative;
              cumulative += len;
              return <Circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={d.color} strokeWidth={sw} strokeDasharray={`${len} ${circumference}`} strokeDashoffset={-offset} />;
            })
        }
      </G>
    </Svg>
  );
}

// ─── ComparisonBars ──────────────────────────────────────────────────────────

function ComparisonBars({ before, after, compact }: { before: NutrientStat; after: NutrientStat; compact?: boolean }) {
  const rows = compact ? NUTRIENT_ROWS.slice(0, 5) : NUTRIENT_ROWS;
  return (
    <View style={barStyles.container}>
      {rows.map(({ key, label, unit, higherIsBetter }) => {
        const bVal = before[key], aVal = after[key];
        const max = Math.max(bVal, aVal) * 1.15 || 1;
        const improved = higherIsBetter ? aVal > bVal : aVal < bVal;
        const pct = bVal > 0 ? Math.round(((aVal - bVal) / bVal) * 100) : 0;
        const barColor = improved ? Colors.primary.green : '#97c459';
        return (
          <View key={key} style={barStyles.row}>
            <Text style={barStyles.label}>{label}</Text>
            <View style={barStyles.barsCol}>
              {/* Before row */}
              <View style={barStyles.barLine}>
                <View style={barStyles.trackBg}>
                  <View style={[barStyles.trackFill, { width: `${(bVal / max) * 100}%`, backgroundColor: '#ccc' }]} />
                </View>
                <Text style={barStyles.valText}>{bVal}{unit}</Text>
              </View>
              {/* After row */}
              <View style={barStyles.barLine}>
                <View style={barStyles.trackBg}>
                  <View style={[barStyles.trackFill, { width: `${(aVal / max) * 100}%`, backgroundColor: barColor }]} />
                </View>
                <Text style={[barStyles.valText, { color: barColor }]}>
                  {aVal}{unit}{pct !== 0 ? ` ${pct > 0 ? '+' : ''}${pct}%` : ''}
                </Text>
              </View>
            </View>
          </View>
        );
      })}
      <View style={barStyles.legend}>
        <View style={barStyles.legendItem}><View style={[barStyles.legendDot, { backgroundColor: '#ccc' }]} /><Text style={barStyles.legendText}>Original</Text></View>
        <View style={barStyles.legendItem}><View style={[barStyles.legendDot, { backgroundColor: Colors.primary.green }]} /><Text style={barStyles.legendText}>Healthier</Text></View>
      </View>
    </View>
  );
}

const barStyles = StyleSheet.create({
  container: { gap: 9 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { width: 50, fontSize: 10, fontWeight: '700', color: '#555' },
  barsCol: { flex: 1, gap: 3 },
  barLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  trackBg: { flex: 1, height: 7, borderRadius: 99, backgroundColor: '#f0f0f0', overflow: 'hidden' },
  trackFill: { height: '100%', borderRadius: 99 },
  valText: { width: 58, fontSize: 9, fontWeight: '600', color: '#999', textAlign: 'right' },
  legend: { flexDirection: 'row', gap: 16, justifyContent: 'flex-end', marginTop: 6 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 10, color: '#888' },
});

// ─── IngredientChip ──────────────────────────────────────────────────────────

function IngredientChip({
  item, onPress,
}: {
  item: GroceryItem;
  onPress: () => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePress = useCallback(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    scale.setValue(0.88);
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 22, bounciness: 12 }).start();
    haptic.light();
    onPress();
  }, [onPress, scale]);

  return (
    <TouchableOpacity onPress={handlePress} activeOpacity={0.85}>
      <Animated.View style={[
        chipStyles.chip,
        item.isHealthier && chipStyles.chipHealthier,
        item.checked && chipStyles.chipChecked,
        { transform: [{ scale }] },
      ]}>
        {item.checked && (
          <View style={chipStyles.checkDot} />
        )}
        <Text
          style={[
            chipStyles.name,
            item.isHealthier && chipStyles.nameHealthier,
            item.checked && chipStyles.nameChecked,
          ]}
          numberOfLines={2}
        >
          {item.name}
        </Text>
        {item.quantity ? (
          <Text style={[chipStyles.qty, item.checked && chipStyles.qtyChecked]}>
            {item.quantity}
          </Text>
        ) : null}
      </Animated.View>
    </TouchableOpacity>
  );
}

const chipStyles = StyleSheet.create({
  chip: {
    minWidth: 90, maxWidth: 150,
    backgroundColor: '#f3f4f6',
    borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10,
    borderWidth: 1.5, borderColor: '#e5e7eb',
    alignItems: 'center',
  },
  chipHealthier: {
    backgroundColor: '#edfaed',
    borderColor: Colors.primary.green,
  },
  chipChecked: {
    backgroundColor: '#efefef',
    borderColor: '#e0e0e0',
    opacity: 0.55,
  },
  checkDot: {
    width: 6, height: 6, borderRadius: 3,
    backgroundColor: Colors.primary.green,
    marginBottom: 4,
  },
  name: {
    fontSize: 13, fontWeight: '600', color: '#1a1a1a',
    textAlign: 'center', lineHeight: 17,
  },
  nameHealthier: { color: Colors.primary.accent },
  nameChecked: { textDecorationLine: 'line-through', color: '#999' },
  qty: { fontSize: 11, color: '#999', marginTop: 3, textAlign: 'center' },
  qtyChecked: { color: '#bbb' },
});

// ─── CategoryCard ─────────────────────────────────────────────────────────────

function CategoryCard({
  category,
  entries,
  onToggle,
}: {
  category: FixedCategory;
  entries: { item: GroceryItem; index: number }[];
  onToggle: (index: number) => void;
}) {
  if (entries.length === 0) return null;
  const healthierCount = entries.filter(({ item }) => item.isHealthier).length;
  const checkedCount = entries.filter(({ item }) => item.checked).length;

  return (
    <View style={catStyles.card}>
      <View style={catStyles.header}>
        <Text style={catStyles.emoji}>{CATEGORY_EMOJI[category]}</Text>
        <Text style={catStyles.title}>{category}</Text>
        <View style={catStyles.headerRight}>
          {healthierCount > 0 && (
            <View style={catStyles.healthierBadge}>
              <Text style={catStyles.healthierBadgeText}>{healthierCount} healthier</Text>
            </View>
          )}
          <Text style={catStyles.progressText}>{checkedCount}/{entries.length}</Text>
        </View>
      </View>
      <View style={catStyles.chipsWrap}>
        {entries.map(({ item, index }) => (
          <IngredientChip
            key={index}
            item={item}
            onPress={() => onToggle(index)}
          />
        ))}
      </View>
    </View>
  );
}

const catStyles = StyleSheet.create({
  card: {
    backgroundColor: '#fff', borderRadius: 16, marginBottom: 12,
    borderWidth: 0.5, borderColor: Colors.ui.border, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07, shadowRadius: 6, elevation: 3,
  },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 14, paddingVertical: 11,
    backgroundColor: Colors.primary.dark,
  },
  emoji: { fontSize: 16 },
  title: { flex: 1, fontSize: 13, fontWeight: '700', color: '#fff' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  healthierBadge: {
    backgroundColor: Colors.primary.green + '33',
    paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99,
    borderWidth: 1, borderColor: Colors.primary.green + '55',
  },
  healthierBadgeText: { fontSize: 9, fontWeight: '700', color: '#9FE1CB' },
  progressText: { fontSize: 11, fontWeight: '600', color: '#9FE1CB' },
  chipsWrap: {
    flexDirection: 'row', flexWrap: 'wrap',
    padding: 12, gap: 8,
  },
});

// ─── JSON parser ─────────────────────────────────────────────────────────────

function parseGroqJSON(raw: string): Record<string, unknown> {
  // 1. Strip markdown code fences  ```json ... ``` or ``` ... ```
  const fenceMatch = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  const text = fenceMatch ? fenceMatch[1].trim() : raw.trim();

  // 2. Find the outermost {...} block (greedy last } catches nested objects)
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1 || end < start) {
    throw new Error('AI returned an unexpected format. Please try again.');
  }
  const jsonStr = text.slice(start, end + 1);

  try {
    return JSON.parse(jsonStr);
  } catch {
    // Last resort: try the raw text directly
    try {
      return JSON.parse(text);
    } catch (e: any) {
      throw new Error('AI response could not be parsed. Please try again.');
    }
  }
}

// ─── Nutrition lookup (per 100g) ─────────────────────────────────────────────

const NUTRITION_DB: Record<string, NutrientStat> = {
  // Rice
  'jasmine rice':       { calories: 130, protein: 2.7, carbs: 28,   fat: 0.3, fiber: 0.4, calcium: 10,  iron: 0.2 },
  'white rice':         { calories: 130, protein: 2.7, carbs: 28,   fat: 0.3, fiber: 0.4, calcium: 10,  iron: 0.2 },
  'basmati rice':       { calories: 130, protein: 2.7, carbs: 28,   fat: 0.3, fiber: 0.4, calcium: 10,  iron: 0.2 },
  'rice':               { calories: 130, protein: 2.7, carbs: 28,   fat: 0.3, fiber: 0.4, calcium: 10,  iron: 0.2 },
  'brown rice':         { calories: 111, protein: 2.6, carbs: 23,   fat: 0.9, fiber: 1.8, calcium: 33,  iron: 1.0 },
  // Bread
  'white bread':        { calories: 265, protein: 9,   carbs: 49,   fat: 3.2, fiber: 2.7, calcium: 151, iron: 3.6 },
  'wholegrain bread':   { calories: 247, protein: 13,  carbs: 41,   fat: 3.4, fiber: 6,   calcium: 107, iron: 2.5 },
  // Pasta / noodles
  'pasta':              { calories: 131, protein: 5,   carbs: 25,   fat: 1.1, fiber: 1.8, calcium: 7,   iron: 1.3 },
  'whole wheat pasta':  { calories: 124, protein: 5.3, carbs: 26,   fat: 0.5, fiber: 3.2, calcium: 21,  iron: 1.3 },
  'instant noodles':    { calories: 436, protein: 8.9, carbs: 63,   fat: 17,  fiber: 2,   calcium: 17,  iron: 3.5 },
  'soba noodles':       { calories:  99, protein: 5.1, carbs: 21,   fat: 0.1, fiber: 2.2, calcium: 9,   iron: 1.0 },
  // Flour
  'white flour':        { calories: 364, protein: 10,  carbs: 76,   fat: 1,   fiber: 2.7, calcium: 15,  iron: 1.2 },
  'wholemeal flour':    { calories: 340, protein: 13,  carbs: 71,   fat: 1.9, fiber: 10,  calcium: 38,  iron: 3.9 },
  // Oils
  'vegetable oil':      { calories: 884, protein: 0,   carbs: 0,    fat: 100, fiber: 0,   calcium: 0,   iron: 0   },
  'palm oil':           { calories: 884, protein: 0,   carbs: 0,    fat: 100, fiber: 0,   calcium: 0,   iron: 0   },
  'cooking oil':        { calories: 884, protein: 0,   carbs: 0,    fat: 100, fiber: 0,   calcium: 0,   iron: 0   },
  'olive oil':          { calories: 884, protein: 0,   carbs: 0,    fat: 100, fiber: 0,   calcium: 1,   iron: 0.6 },
  // Dairy
  'full cream milk':    { calories:  61, protein: 3.2, carbs: 4.8,  fat: 3.3, fiber: 0,   calcium: 113, iron: 0.1 },
  'low fat milk':       { calories:  42, protein: 3.4, carbs: 5,    fat: 1,   fiber: 0,   calcium: 125, iron: 0   },
  'regular yogurt':     { calories:  59, protein: 3.5, carbs: 4.7,  fat: 3.3, fiber: 0,   calcium: 121, iron: 0.1 },
  'greek yogurt':       { calories:  59, protein: 10,  carbs: 3.6,  fat: 0.4, fiber: 0,   calcium: 110, iron: 0   },
  'low fat greek yogurt': { calories: 59, protein: 10, carbs: 3.6,  fat: 0.4, fiber: 0,   calcium: 110, iron: 0   },
  'butter':             { calories: 717, protein: 0.9, carbs: 0.1,  fat: 81,  fiber: 0,   calcium: 24,  iron: 0   },
  'margarine':          { calories: 717, protein: 0.9, carbs: 0.1,  fat: 81,  fiber: 0,   calcium: 24,  iron: 0   },
  'condensed milk':     { calories: 321, protein: 7.9, carbs: 54,   fat: 8.7, fiber: 0,   calcium: 284, iron: 0.2 },
  'honey':              { calories: 304, protein: 0.3, carbs: 82,   fat: 0,   fiber: 0.2, calcium: 6,   iron: 0.4 },
  // Sugar
  'white sugar':        { calories: 387, protein: 0,   carbs: 99.8, fat: 0,   fiber: 0,   calcium: 1,   iron: 0   },
  'sugar':              { calories: 387, protein: 0,   carbs: 99.8, fat: 0,   fiber: 0,   calcium: 1,   iron: 0   },
  // Processed meats
  'sausage':            { calories: 289, protein: 11,  carbs: 2.9,  fat: 26,  fiber: 0,   calcium: 14,  iron: 0.8 },
  'bacon':              { calories: 541, protein: 37,  carbs: 1.4,  fat: 42,  fiber: 0,   calcium: 11,  iron: 1.0 },
  'hot dog':            { calories: 290, protein: 11,  carbs: 3.5,  fat: 26,  fiber: 0,   calcium: 35,  iron: 1.2 },
  'fresh chicken breast': { calories: 165, protein: 31, carbs: 0,   fat: 3.6, fiber: 0,   calcium: 15,  iron: 1.0 },
  // Condiments
  'soy sauce':          { calories:  53, protein: 8.1, carbs: 4.9,  fat: 0.1, fiber: 0,   calcium: 18,  iron: 2.4 },
  'reduced-sodium soy sauce': { calories: 53, protein: 7.7, carbs: 6.7, fat: 0.1, fiber: 0, calcium: 18, iron: 2.4 },
  'mayonnaise':         { calories: 680, protein: 1,   carbs: 0.6,  fat: 74,  fiber: 0,   calcium: 8,   iron: 0.6 },
};

const DEFAULT_NUTR: NutrientStat = { calories: 50, protein: 2, carbs: 8, fat: 1.5, fiber: 0.5, calcium: 20, iron: 0.5 };

function lookupNutrition(name: string): NutrientStat {
  const key = name.toLowerCase().trim();
  if (NUTRITION_DB[key]) return NUTRITION_DB[key];
  // Partial match
  for (const [k, v] of Object.entries(NUTRITION_DB)) {
    if (key.includes(k) || k.includes(key)) return v;
  }
  return DEFAULT_NUTR;
}

const MAX_INGREDIENT_GRAMS = 500; // cap per ingredient — avoids oil/butter distorting weekly totals

function parseGrams(quantity: string): number {
  if (!quantity) return 100;
  const q = quantity.toLowerCase().trim();
  const num = parseFloat(q) || 1;
  if (q.includes('kg'))                               return Math.min(num * 1000, MAX_INGREDIENT_GRAMS * 4);
  if (/\d\s*g\b/.test(q) || q.endsWith('g'))         return num;   // "200g", "200 g" — not "serving"
  if (q.includes('litre') || q.includes('liter'))     return Math.min(num * 1000, MAX_INGREDIENT_GRAMS * 4);
  if (q.includes('ml'))                               return num;
  if (q.includes('cup'))                              return num * 240;
  if (q.includes('tbsp') || q.includes('tablespoon')) return num * 15;
  if (q.includes('tsp')  || q.includes('teaspoon'))   return num * 5;
  if (q.includes('bottle') || q.includes('pack') || q.includes('loaf')) return MAX_INGREDIENT_GRAMS;
  if (q.includes('slice'))                            return num * 30;
  // Bare number or unknown unit — treat as grams
  return Math.min(num, MAX_INGREDIENT_GRAMS);
}

function addNutrients(target: NutrientStat, src: NutrientStat, scale: number) {
  target.calories += src.calories * scale;
  target.protein  += src.protein  * scale;
  target.carbs    += src.carbs    * scale;
  target.fat      += src.fat      * scale;
  target.fiber    += src.fiber    * scale;
  target.calcium  += src.calcium  * scale;
  target.iron     += src.iron     * scale;
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function GroceryListScreen() {
  const navigation = useNavigation();
  const route = useRoute<GroceryRoute>();
  const { groceryListId } = route.params;

  const { data, refetch } = useMealPlan();
  const { mutate: updateItems } = useUpdateGroceryItem();

  const [items, setItems] = useState<GroceryItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  // Healthier toggle
  const [isHealthierActive, setIsHealthierActive] = useState(false);
  const [healthierLoading, setHealthierLoading] = useState(false);
  const [originalItems, setOriginalItems] = useState<GroceryItem[] | null>(null);
  const [healthierItems, setHealthierItems] = useState<GroceryItem[] | null>(null);
  const [comparison, setComparison] = useState<ComparisonData | null>(null);
  const [hasShownPopup, setHasShownPopup] = useState(false);

  // Modals
  const [showHealthierPopup, setShowHealthierPopup] = useState(false);
  const [showNutrientsModal, setShowNutrientsModal] = useState(false);

  // Prevent overwriting healthier state on background refetch
  const isHealthierRef = useRef(false);

  // Key off item names — changes when plan is regenerated, stable when only checked state changes
  const itemNamesKey = data?.groceryList?.items?.map(i => i.name).join('|') ?? '';

  useEffect(() => {
    if (!data?.groceryList?.items?.length) return;
    const seen = new Set<string>();
    const deduped = data.groceryList.items.filter(item => {
      const key = item.name.toLowerCase().trim();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    setItems(deduped);
    // Reset healthier state so new plan's items are shown clean
    isHealthierRef.current = false;
    setIsHealthierActive(false);
    setOriginalItems(null);
    setHealthierItems(null);
  }, [itemNamesKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Refetch fresh data every time the screen comes into focus
  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  const handleRefresh = async () => {
    haptic.light();
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const toggleItem = useCallback((index: number) => {
    setItems(prev => {
      const updated = prev.map((item, i) =>
        i === index ? { ...item, checked: !item.checked } : item
      );
      updateItems({ listId: groceryListId, items: updated });
      return updated;
    });
  }, [groceryListId, updateItems]);

  const handleMakeHealthier = async () => {
    if (items.length === 0 || healthierLoading) return;

    // Toggle OFF — revert to original
    if (isHealthierActive && originalItems) {
      haptic.medium();
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setItems(originalItems);
      updateItems({ listId: groceryListId, items: originalItems });
      setIsHealthierActive(false);
      isHealthierRef.current = false;
      return;
    }

    // Toggle ON — use cached data if available
    if (healthierItems && originalItems) {
      haptic.success();
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      // Re-apply checked state from current items
      const reapplied = healthierItems.map((item, i) => ({
        ...item, checked: items[i]?.checked ?? false,
      }));
      setItems(reapplied);
      updateItems({ listId: groceryListId, items: reapplied });
      setIsHealthierActive(true);
      isHealthierRef.current = true;
      return;
    }

    // First run — ask AI only for what to swap, then merge back into full list
    haptic.medium();
    setHealthierLoading(true);
    const snapshot = items.map(i => ({ ...i }));

    try {
      // Numbered list — AI returns index so no name-matching needed
      const nameList = snapshot.map((item, i) => `${i}: ${item.name}`).join('\n');

      // ── Call 1: get substitution pairs by index ───────────────────────────────
      const itemsResult = await sendMessage([{
        role: 'user',
        content: `You are a nutrition expert for a Malaysian family. Below is a numbered grocery list. Return substitutions for items that can be made healthier.

Swap rules:
- Any rice (jasmine, basmati, white rice) → Brown Rice
- White bread → Wholegrain Bread
- Regular pasta / instant noodles → Whole Wheat Pasta
- White flour → Wholemeal Flour
- Vegetable oil / palm oil / cooking oil → Olive Oil
- Butter / margarine → Olive Oil
- Full-cream milk → Low Fat Milk
- Condensed milk → Honey
- Regular yogurt → Low Fat Greek Yogurt
- Sausage / bacon / hot dog → Fresh Chicken Breast
- White sugar → Honey
- Regular soy sauce → Reduced-Sodium Soy Sauce
- Mayonnaise → Greek Yogurt

Do NOT substitute: fresh vegetables, fresh fruits, eggs, chicken, fish, beef, pork, tofu, tempeh, lemongrass, pandan, ginger, garlic, onion, chilli, or any fresh protein/aromatic.

Return ONLY a JSON array using the item's NUMBER as "index". Empty array [] if nothing to substitute.
[{"index":0,"replacement":"Brown Rice"},{"index":3,"replacement":"Olive Oil"}]

Grocery list:
${nameList}`,
      }]);

      // Parse the substitution pairs
      let cleaned = itemsResult.trim();
      const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (fenceMatch) cleaned = fenceMatch[1].trim();
      const arrStart = cleaned.indexOf('[');
      const arrEnd   = cleaned.lastIndexOf(']');
      if (arrStart === -1 || arrEnd === -1) throw new Error('No response from AI. Please try again.');
      const swaps: { index: number; replacement: string }[] = JSON.parse(cleaned.slice(arrStart, arrEnd + 1));
      if (!Array.isArray(swaps)) throw new Error('Invalid response format. Please try again.');

      // Build lookup: index → replacement
      const swapMap = new Map(swaps.map(s => [s.index, s.replacement]));

      // Merge swaps by index — all items are kept, only matched ones get new name
      const displayItems: GroceryItem[] = snapshot.map((item, i) => {
        const replacement = swapMap.get(i);
        if (replacement) {
          return { ...item, name: replacement, isHealthier: true };
        }
        return { ...item, isHealthier: false };
      });

      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setOriginalItems(snapshot);
      setHealthierItems(displayItems);
      setItems(displayItems);
      setIsHealthierActive(true);
      isHealthierRef.current = true;
      updateItems({ listId: groceryListId, items: displayItems });
      haptic.success();

      // ── Call 2: get nutrient comparison (separate, non-blocking) ──
      if (!hasShownPopup) {
        setHasShownPopup(true);
        const comp = calculateComparison(snapshot, displayItems);
        if (comp) {
          setComparison(comp);
          setShowHealthierPopup(true);
        }
      }
    } catch (err: any) {
      haptic.error();
      Alert.alert('Oops', err.message ?? 'Failed to get healthier alternatives. Please try again.');
    } finally {
      setHealthierLoading(false);
    }
  };

  const calculateComparison = (
    original: GroceryItem[],
    healthier: GroceryItem[],
  ): ComparisonData | null => {
    const swaps = healthier
      .map((h, i) => h.isHealthier ? { orig: original[i], healthy: h } : null)
      .filter(Boolean) as { orig: GroceryItem; healthy: GroceryItem }[];

    if (swaps.length === 0) return null;

    const zero = (): NutrientStat => ({ calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, calcium: 0, iron: 0 });
    const before = zero();
    const after  = zero();

    for (const { orig, healthy } of swaps) {
      const origNutr  = lookupNutrition(orig.name);
      const healthNutr = lookupNutrition(healthy.name);
      const grams = parseGrams(orig.quantity);

      const scale = grams / 100;
      addNutrients(before, origNutr,   scale);
      addNutrients(after,  healthNutr, scale);
    }

    // Round all values to 1 decimal place
    const round1 = (n: number) => Math.round(n * 10) / 10;
    const roundStat = (s: NutrientStat): NutrientStat => ({
      calories: round1(s.calories),
      protein:  round1(s.protein),
      carbs:    round1(s.carbs),
      fat:      round1(s.fat),
      fiber:    round1(s.fiber),
      calcium:  round1(s.calcium),
      iron:     round1(s.iron),
    });

    const rb = roundStat(before);
    const ra = roundStat(after);

    const improvements: string[] = [];
    if (ra.fiber    > rb.fiber)    improvements.push(`+${round1(ra.fiber - rb.fiber)}g more fibre`);
    if (ra.protein  > rb.protein)  improvements.push(`+${round1(ra.protein - rb.protein)}g more protein`);
    if (ra.calories < rb.calories) improvements.push(`${round1(rb.calories - ra.calories)} fewer calories`);
    if (ra.fat      < rb.fat)      improvements.push(`${round1(rb.fat - ra.fat)}g less fat`);
    if (ra.carbs    < rb.carbs)    improvements.push(`${round1(rb.carbs - ra.carbs)}g fewer carbs`);
    if (ra.calcium  > rb.calcium)  improvements.push(`+${round1(ra.calcium - rb.calcium)}mg more calcium`);

    return { before: rb, after: ra, improvements: improvements.slice(0, 4) };
  };

  // Group items into fixed 6 categories
  const grouped = FIXED_CATEGORIES.reduce<Record<FixedCategory, { item: GroceryItem; index: number }[]>>(
    (acc, cat) => { acc[cat] = []; return acc; },
    {} as Record<FixedCategory, { item: GroceryItem; index: number }[]>
  );
  items.forEach((item, index) => {
    const cat = getFixedCategory(item.name, item.category);
    grouped[cat].push({ item, index });
  });

  const checkedCount = items.filter(i => i.checked).length;
  const total = items.length;
  const allDone = checkedCount === total && total > 0;

  const macroBefore = comparison ? [
    { value: comparison.before.protein, color: MACRO_COLORS.protein },
    { value: comparison.before.carbs, color: MACRO_COLORS.carbs },
    { value: comparison.before.fat, color: MACRO_COLORS.fat },
  ] : [];
  const macroAfter = comparison ? [
    { value: comparison.after.protein, color: MACRO_COLORS.protein },
    { value: comparison.after.carbs, color: MACRO_COLORS.carbs },
    { value: comparison.after.fat, color: MACRO_COLORS.fat },
  ] : [];
  const swapCount = items.filter(i => i.isHealthier).length;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary.dark} />

      <View style={styles.header}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => { haptic.light(); navigation.goBack(); }}>
          <ArrowLeft size={22} color="#9FE1CB" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Grocery List</Text>
        <View style={styles.countBadge}>
          <Text style={styles.countText}>{checkedCount}/{total}</Text>
        </View>
      </View>

      {allDone ? (
        <View style={styles.doneState}>
          <ShoppingBag size={48} color={Colors.primary.green} />
          <Text style={styles.doneTitle}>All done!</Text>
          <Text style={styles.doneSub}>You have everything you need for this week's meals.</Text>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scroll}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#5cb85c" colors={['#5cb85c']} />
          }
        >
          {/* Progress bar */}
          <View style={styles.progressRow}>
            <View style={styles.progressBg}>
              <View style={[styles.progressFill, { width: `${total > 0 ? (checkedCount / total) * 100 : 0}%` }]} />
            </View>
            <Text style={styles.progressLabel}>{total - checkedCount} left</Text>
          </View>

          {/* Make Healthier + Chart buttons */}
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={[styles.healthierBtn, isHealthierActive && styles.healthierBtnActive, healthierLoading && styles.btnDisabled]}
              onPress={handleMakeHealthier}
              disabled={healthierLoading}
              activeOpacity={0.85}
            >
              {healthierLoading
                ? <ActivityIndicator size="small" color="#fff" />
                : isHealthierActive
                  ? <RotateCcw size={15} color="#fff" />
                  : <Sparkles size={15} color="#fff" />
              }
              <Text style={styles.healthierBtnText}>
                {healthierLoading ? 'Analyzing…' : isHealthierActive ? 'Revert' : 'Make it Healthier'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.chartIconBtn, !comparison && styles.chartIconBtnDisabled]}
              onPress={() => { if (comparison) { haptic.light(); setShowNutrientsModal(true); } }}
              activeOpacity={comparison ? 0.8 : 1}
            >
              <ChartBar size={20} color={comparison ? Colors.primary.accent : '#ccc'} />
            </TouchableOpacity>
          </View>

          {/* Category cards */}
          {FIXED_CATEGORIES.map(cat => (
            <CategoryCard
              key={cat}
              category={cat}
              entries={grouped[cat]}
              onToggle={toggleItem}
            />
          ))}

          {/* Bottom comparison section */}
          {comparison && (
            <View style={styles.comparisonCard}>
              <View style={styles.comparisonHeader}>
                <TrendingUp size={15} color={Colors.primary.accent} />
                <Text style={styles.comparisonTitle}>Weekly Nutrition Comparison</Text>
              </View>
              <Text style={styles.comparisonSub}>
                {swapCount} ingredient{swapCount !== 1 ? 's' : ''} upgraded to healthier options
              </Text>
              <ComparisonBars before={comparison.before} after={comparison.after} compact />
            </View>
          )}

          <View style={{ height: 100 }} />
        </ScrollView>
      )}

      {/* ── "It's Healthier!" popup ── */}
      <Modal visible={showHealthierPopup} transparent animationType="slide" onRequestClose={() => setShowHealthierPopup(false)}>
        <Pressable style={styles.overlay} onPress={() => setShowHealthierPopup(false)}>
          <Pressable style={styles.popupSheet} onPress={() => {}}>
            <View style={styles.dragHandle} />
            <ScrollView style={styles.popupScroll} showsVerticalScrollIndicator={false} contentContainerStyle={styles.popupContent}>

              <View style={styles.popupHeaderRow}>
                <Text style={styles.popupEmoji}>🥗</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.popupTitle}>It's Healthier!</Text>
                  <Text style={styles.popupSubtitle}>{swapCount} swap{swapCount !== 1 ? 's' : ''} · your list just got upgraded</Text>
                </View>
              </View>

              {comparison && (
                <>
                  <View style={styles.sectionCard}>
                    <Text style={styles.sectionLabel}>MACRO SPLIT</Text>
                    <View style={styles.donutRow}>
                      <View style={styles.donutWrap}>
                        <DonutChart data={macroBefore} size={88} />
                        <Text style={styles.donutLabel}>Original</Text>
                      </View>
                      <View style={styles.donutLegend}>
                        {[{ label: 'Protein', color: MACRO_COLORS.protein }, { label: 'Carbs', color: MACRO_COLORS.carbs }, { label: 'Fat', color: MACRO_COLORS.fat }].map(({ label, color }) => (
                          <View key={label} style={styles.legendRow}>
                            <View style={[styles.legendDot, { backgroundColor: color }]} />
                            <Text style={styles.legendLabel}>{label}</Text>
                          </View>
                        ))}
                      </View>
                      <View style={styles.donutWrap}>
                        <DonutChart data={macroAfter} size={88} />
                        <Text style={[styles.donutLabel, { color: Colors.primary.green }]}>Healthier</Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.sectionCard}>
                    <Text style={styles.sectionLabel}>NUTRIENTS (WEEKLY)</Text>
                    <ComparisonBars before={comparison.before} after={comparison.after} />
                  </View>

                  {comparison.improvements?.length > 0 && (
                    <View style={styles.sectionCard}>
                      <Text style={styles.sectionLabel}>KEY IMPROVEMENTS</Text>
                      {comparison.improvements.map((tip, i) => (
                        <View key={i} style={styles.improvRow}>
                          <TrendingUp size={13} color={Colors.primary.green} />
                          <Text style={styles.improvText}>{tip}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </>
              )}

              <TouchableOpacity style={styles.okBtn} onPress={() => { haptic.light(); setShowHealthierPopup(false); }} activeOpacity={0.85}>
                <Text style={styles.okBtnText}>Got it!</Text>
              </TouchableOpacity>
              <View style={{ height: 24 }} />
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* ── Nutrients modal ── */}
      <Modal visible={showNutrientsModal} transparent animationType="slide" onRequestClose={() => setShowNutrientsModal(false)}>
        <Pressable style={styles.overlay} onPress={() => setShowNutrientsModal(false)}>
          <Pressable style={styles.popupSheet} onPress={() => {}}>
            <View style={styles.dragHandle} />
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <ChartBar size={17} color={Colors.primary.accent} />
                <Text style={styles.modalTitle}>Nutrient Insights</Text>
              </View>
              <TouchableOpacity style={styles.closeBtn} onPress={() => { haptic.light(); setShowNutrientsModal(false); }}>
                <X size={17} color="#888" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.popupScroll} showsVerticalScrollIndicator={false} contentContainerStyle={styles.popupContent}>
              {comparison && (
                <>
                  <View style={styles.sectionCard}>
                    <Text style={styles.sectionLabel}>MACRO SPLIT</Text>
                    <View style={styles.donutRow}>
                      <View style={styles.donutWrap}>
                        <DonutChart data={macroBefore} size={88} />
                        <Text style={styles.donutLabel}>Original</Text>
                      </View>
                      <View style={styles.donutLegend}>
                        {[
                          { label: 'Protein', color: MACRO_COLORS.protein, key: 'protein' as keyof NutrientStat },
                          { label: 'Carbs', color: MACRO_COLORS.carbs, key: 'carbs' as keyof NutrientStat },
                          { label: 'Fat', color: MACRO_COLORS.fat, key: 'fat' as keyof NutrientStat },
                        ].map(({ label, color, key }) => (
                          <View key={label} style={styles.legendRow}>
                            <View style={[styles.legendDot, { backgroundColor: color }]} />
                            <View>
                              <Text style={styles.legendLabel}>{label}</Text>
                              <Text style={styles.legendSub}>{comparison.before[key]}g → {comparison.after[key]}g</Text>
                            </View>
                          </View>
                        ))}
                      </View>
                      <View style={styles.donutWrap}>
                        <DonutChart data={macroAfter} size={88} />
                        <Text style={[styles.donutLabel, { color: Colors.primary.green }]}>Healthier</Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.sectionCard}>
                    <Text style={styles.sectionLabel}>FULL BREAKDOWN (WEEKLY)</Text>
                    <ComparisonBars before={comparison.before} after={comparison.after} />
                  </View>

                  <View style={styles.statsGrid}>
                    {[
                      { label: 'Calorie reduction', value: comparison.before.calories - comparison.after.calories, unit: 'kcal' },
                      { label: 'Extra fiber', value: comparison.after.fiber - comparison.before.fiber, unit: 'g' },
                      { label: 'Extra protein', value: comparison.after.protein - comparison.before.protein, unit: 'g' },
                      { label: 'Fat reduced', value: comparison.before.fat - comparison.after.fat, unit: 'g' },
                    ].map(stat => (
                      <View key={stat.label} style={styles.statCell}>
                        {stat.value > 0
                          ? <TrendingUp size={14} color={Colors.primary.green} />
                          : <TrendingDown size={14} color={Colors.ui.warning} />
                        }
                        <Text style={styles.statValue}>{stat.value > 0 ? '+' : ''}{stat.value}{stat.unit}</Text>
                        <Text style={styles.statLabel}>{stat.label}</Text>
                      </View>
                    ))}
                  </View>

                  {comparison.improvements?.length > 0 && (
                    <View style={styles.sectionCard}>
                      <Text style={styles.sectionLabel}>IMPROVEMENTS</Text>
                      {comparison.improvements.map((tip, i) => (
                        <View key={i} style={styles.improvRow}>
                          <TrendingUp size={13} color={Colors.primary.green} />
                          <Text style={styles.improvText}>{tip}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </>
              )}
              <View style={{ height: 40 }} />
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.primary.dark },
  header: {
    backgroundColor: Colors.primary.dark, paddingHorizontal: 16, paddingVertical: 12,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  iconBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.1)', justifyContent: 'center', alignItems: 'center',
  },
  countBadge: { backgroundColor: Colors.primary.accent, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 },
  countText: { fontSize: 12, fontWeight: '700', color: '#c0dd97' },
  scroll: { padding: 16, backgroundColor: '#f5f7f5' },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  progressBg: { flex: 1, height: 8, borderRadius: 99, backgroundColor: '#e5e5e5', overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: Colors.primary.green, borderRadius: 99 },
  progressLabel: { fontSize: 12, color: '#888', fontWeight: '500', minWidth: 40 },
  actionsRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  healthierBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 7, backgroundColor: Colors.primary.accent, borderRadius: 13, paddingVertical: 13,
    shadowColor: Colors.primary.accent, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.35, shadowRadius: 6, elevation: 4,
  },
  healthierBtnActive: { backgroundColor: '#2d5c2d' },
  healthierBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  chartIconBtn: {
    width: 50, borderRadius: 13, backgroundColor: '#fff',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: Colors.ui.border,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  chartIconBtnDisabled: { backgroundColor: '#f5f5f5' },
  btnDisabled: { opacity: 0.6 },
  doneState: { flex: 1, backgroundColor: '#f8f8f8', justifyContent: 'center', alignItems: 'center', gap: 12, padding: 32 },
  doneTitle: { fontSize: 24, fontWeight: '700', color: Colors.primary.dark },
  doneSub: { fontSize: 14, color: '#666', textAlign: 'center', lineHeight: 21 },
  comparisonCard: {
    backgroundColor: '#fff', borderRadius: 16, padding: 16,
    borderWidth: 0.5, borderColor: Colors.ui.border, marginBottom: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  comparisonHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 3 },
  comparisonTitle: { fontSize: 13, fontWeight: '700', color: Colors.primary.dark },
  comparisonSub: { fontSize: 11, color: '#888', marginBottom: 14, lineHeight: 16 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  popupSheet: {
    backgroundColor: '#f5f7f5', borderTopLeftRadius: 26, borderTopRightRadius: 26,
    maxHeight: '90%', flex: 1,
  },
  dragHandle: { width: 36, height: 4, borderRadius: 99, backgroundColor: '#d8d8d8', alignSelf: 'center', marginTop: 12, marginBottom: 2 },
  popupScroll: { flex: 1 },
  popupContent: { paddingHorizontal: 16, paddingTop: 8 },
  popupHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16, paddingTop: 8 },
  popupEmoji: { fontSize: 44 },
  popupTitle: { fontSize: 22, fontWeight: '800', color: Colors.primary.dark },
  popupSubtitle: { fontSize: 13, color: '#777', marginTop: 3 },
  sectionCard: {
    backgroundColor: '#fff', borderRadius: 14, padding: 14,
    marginBottom: 12, borderWidth: 0.5, borderColor: Colors.ui.border,
  },
  sectionLabel: { fontSize: 10, fontWeight: '800', color: Colors.primary.accent, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 12 },
  donutRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  donutWrap: { alignItems: 'center', gap: 6 },
  donutLabel: { fontSize: 11, fontWeight: '600', color: '#888' },
  donutLegend: { gap: 8, flex: 1, paddingHorizontal: 12 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendLabel: { fontSize: 12, fontWeight: '600', color: '#444' },
  legendSub: { fontSize: 10, color: '#aaa', marginTop: 1 },
  improvRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 8 },
  improvText: { flex: 1, fontSize: 13, color: '#333', lineHeight: 18 },
  okBtn: {
    backgroundColor: Colors.primary.accent, borderRadius: 14, paddingVertical: 15,
    alignItems: 'center', marginTop: 4,
    shadowColor: Colors.primary.accent, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.35, shadowRadius: 6, elevation: 4,
  },
  okBtnText: { fontSize: 15, fontWeight: '800', color: '#fff' },
  modalHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 18, paddingVertical: 14,
    borderBottomWidth: 0.5, borderBottomColor: '#e5e5e5',
    backgroundColor: '#fff', borderTopLeftRadius: 26, borderTopRightRadius: 26,
  },
  modalTitle: { fontSize: 16, fontWeight: '700', color: Colors.primary.dark },
  closeBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#f0f0f0', justifyContent: 'center', alignItems: 'center' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
  statCell: {
    flex: 1, minWidth: '45%', backgroundColor: '#fff', borderRadius: 12,
    padding: 12, alignItems: 'center', gap: 4,
    borderWidth: 0.5, borderColor: Colors.ui.border,
  },
  statValue: { fontSize: 16, fontWeight: '800', color: Colors.primary.dark },
  statLabel: { fontSize: 10, color: '#888', textAlign: 'center', lineHeight: 14 },
});
