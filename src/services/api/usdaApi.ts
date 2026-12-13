import { supabase } from './supabase';

const USDA_BASE = 'https://api.nal.usda.gov/fdc/v1';
const API_KEY = process.env.EXPO_PUBLIC_USDA_API_KEY ?? 'DEMO_KEY';

export interface NutritionData {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  per100g: boolean;
  source: 'cache' | 'usda';
}

// ─── Nutrient IDs in USDA FoodData Central ───────────────────────────────────
const NUTRIENT_MAP: Record<string, keyof Omit<NutritionData, 'per100g' | 'source'>> = {
  'Energy':                              'calories',
  'Protein':                             'protein',
  'Carbohydrate, by difference':         'carbs',
  'Total lipid (fat)':                   'fat',
  'Fiber, total dietary':                'fiber',
  'Sugars, total including NLEA':        'sugar',
  'Sugars, total':                       'sugar',
};

function parseUSDAFood(food: any): NutritionData {
  const result: NutritionData = { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, per100g: true, source: 'usda' };
  const nutrients: any[] = food.foodNutrients ?? [];
  for (const n of nutrients) {
    const key = NUTRIENT_MAP[n.nutrientName ?? n.name];
    if (key && n.value != null) {
      result[key] = Math.round(n.value * 10) / 10;
    }
  }
  return result;
}

// ─── Cache helpers ────────────────────────────────────────────────────────────

async function getCached(foodName: string): Promise<NutritionData | null> {
  const { data } = await supabase
    .from('nutrition_cache')
    .select('calories,protein,carbs,fat,fiber,sugar,per_100g')
    .ilike('food_name', foodName)
    .single();

  if (!data) return null;
  return {
    calories: data.calories,
    protein: data.protein,
    carbs: data.carbs,
    fat: data.fat,
    fiber: data.fiber,
    sugar: data.sugar,
    per100g: data.per_100g,
    source: 'cache',
  };
}

async function saveToCache(foodName: string, data: NutritionData, fdcId?: string): Promise<void> {
  await supabase
    .from('nutrition_cache')
    .upsert({
      food_name: foodName.toLowerCase(),
      calories: data.calories,
      protein: data.protein,
      carbs: data.carbs,
      fat: data.fat,
      fiber: data.fiber,
      sugar: data.sugar,
      per_100g: data.per100g,
      usda_fdc_id: fdcId ?? null,
      cached_at: new Date().toISOString(),
    }, { onConflict: 'food_name' });
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Look up nutrition data for a food name.
 * Checks local cache first; falls back to USDA FoodData Central.
 * Caches the result for future requests.
 */
export async function getNutritionForFood(foodName: string): Promise<NutritionData | null> {
  if (!foodName?.trim()) return null;

  // 1. Check cache
  const cached = await getCached(foodName);
  if (cached) return cached;

  // 2. Query USDA
  try {
    const url = `${USDA_BASE}/foods/search?query=${encodeURIComponent(foodName)}&dataType=Foundation,SR%20Legacy&pageSize=3&api_key=${API_KEY}`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) return null;

    const json = await res.json();
    const foods: any[] = json.foods ?? [];
    if (foods.length === 0) return null;

    // Pick the first result (usually best match)
    const best = foods[0];
    const nutrition = parseUSDAFood(best);

    // 3. Save to cache
    await saveToCache(foodName.toLowerCase(), nutrition, String(best.fdcId ?? ''));
    return nutrition;
  } catch {
    return null;
  }
}

/**
 * Calculate combined nutrition from a list of ingredients.
 * Quantities are treated as grams for simplicity.
 */
export async function calculateRecipeNutrition(
  ingredients: { name: string; quantityGrams: number }[]
): Promise<NutritionData> {
  const results = await Promise.allSettled(
    ingredients.map(async ({ name, quantityGrams }) => {
      const data = await getNutritionForFood(name);
      if (!data) return null;
      const factor = quantityGrams / 100;
      return {
        calories: data.calories * factor,
        protein: data.protein * factor,
        carbs: data.carbs * factor,
        fat: data.fat * factor,
        fiber: data.fiber * factor,
        sugar: data.sugar * factor,
      };
    })
  );

  const totals = { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0 };
  for (const r of results) {
    if (r.status === 'fulfilled' && r.value) {
      totals.calories += r.value.calories;
      totals.protein  += r.value.protein;
      totals.carbs    += r.value.carbs;
      totals.fat      += r.value.fat;
      totals.fiber    += r.value.fiber;
      totals.sugar    += r.value.sugar;
    }
  }

  return {
    ...totals,
    calories: Math.round(totals.calories),
    protein:  Math.round(totals.protein * 10) / 10,
    carbs:    Math.round(totals.carbs * 10) / 10,
    fat:      Math.round(totals.fat * 10) / 10,
    fiber:    Math.round(totals.fiber * 10) / 10,
    sugar:    Math.round(totals.sugar * 10) / 10,
    per100g: false,
    source: 'usda',
  };
}
