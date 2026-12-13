import { supabase } from './supabase';
import { sanitiseSearchQuery } from '../security/sanitise';

// ─── Public types (same shape as before — screens unchanged) ─────────────────

export interface Recipe {
  id: number;
  title: string;
  image: string;
  readyInMinutes: number;
  servings: number;
  calories: number;
  protein: string;
  fat: string;
  carbs: string;
  summary: string;
  instructions: string;
  ingredients: RecipeIngredient[];
  dishTypes: string[];
  diets: string[];
}

export interface RecipeIngredient {
  id: number;
  name: string;
  amount: number;
  unit: string;
  image: string;
}

// ─── Internal DB type ─────────────────────────────────────────────────────────

interface DBMeal {
  id: number;
  name: string;
  description: string;
  category: string;
  ingredients: { name: string; quantity: string; unit: string }[];
  instructions: string[];
  image_url: string;
  nutrition: { calories: number; protein: number; carbs: number; fat: number; fiber: number; sugar: number };
  dietary_tags: string[];
  difficulty: string;
  prep_time: number;
  servings: number;
  cuisine: string;
}

// ─── Category fallback images (TheMealDB category thumbnails, always stable) ──

const CATEGORY_FALLBACK_IMAGES: [RegExp, string][] = [
  [/chicken|ayam/i,                          'https://www.themealdb.com/images/category/chicken.png'],
  [/beef|rendang|bulgogi/i,                  'https://www.themealdb.com/images/category/beef.png'],
  [/lamb/i,                                  'https://www.themealdb.com/images/category/lamb.png'],
  [/pork|char siu|bak kut/i,                 'https://www.themealdb.com/images/category/pork.png'],
  [/fish|salmon|tuna|prawn|seafood|udang/i,  'https://www.themealdb.com/images/category/seafood.png'],
  [/pasta|spaghetti|noodle|mee|laksa|ramen/i,'https://www.themealdb.com/images/category/pasta.png'],
  [/vegan/i,                                 'https://www.themealdb.com/images/category/vegan.png'],
  [/vegetarian|tofu|tempeh/i,                'https://www.themealdb.com/images/category/vegetarian.png'],
  [/oat|egg|pancake|waffle|toast|breakfast/i,'https://www.themealdb.com/images/category/breakfast.png'],
  [/dessert|cake|sweet|chocolate/i,          'https://www.themealdb.com/images/category/dessert.png'],
];

function getFallbackImage(name: string, category: string): string {
  for (const [re, url] of CATEGORY_FALLBACK_IMAGES) {
    if (re.test(name)) return url;
  }
  if (category === 'breakfast') return 'https://www.themealdb.com/images/category/breakfast.png';
  return 'https://www.themealdb.com/images/category/miscellaneous.png';
}

// ─── Mapper ───────────────────────────────────────────────────────────────────

function mealToRecipe(meal: DBMeal): Recipe {
  return {
    id:             meal.id,
    title:          meal.name,
    image:          meal.image_url || getFallbackImage(meal.name, meal.category),
    readyInMinutes: meal.prep_time ?? 30,
    servings:       meal.servings ?? 2,
    calories:       meal.nutrition?.calories ?? 0,
    protein:        `${meal.nutrition?.protein ?? 0}g`,
    fat:            `${meal.nutrition?.fat ?? 0}g`,
    carbs:          `${meal.nutrition?.carbs ?? 0}g`,
    summary:        meal.description ?? '',
    instructions:   Array.isArray(meal.instructions)
                      ? meal.instructions.join('\n\n')
                      : (meal.instructions ?? ''),
    ingredients: (meal.ingredients ?? []).map((ing, i) => ({
      id:     i,
      name:   ing.name,
      amount: parseFloat(ing.quantity) || 1,
      unit:   ing.unit ?? '',
      image:  '',
    })),
    dishTypes: [meal.category],
    diets:     meal.dietary_tags ?? [],
  };
}

// ─── Public API ───────────────────────────────────────────────────────────────

export async function searchRecipes(query: string, _userId?: string): Promise<Recipe[]> {
  const clean = sanitiseSearchQuery(query);
  if (!clean) return [];

  const { data, error } = await supabase
    .from('meals')
    .select('*')
    .eq('is_active', true)
    .ilike('name', `%${clean}%`)
    .order('name')
    .limit(20);

  if (error) throw new Error(error.message);
  return (data ?? []).map(mealToRecipe);
}

export async function getRecipeById(id: number, _userId?: string): Promise<Recipe | null> {
  const { data, error } = await supabase
    .from('meals')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !data) return null;
  return mealToRecipe(data as DBMeal);
}

export async function getRecipesByNutrient(filter: string, _userId?: string): Promise<Recipe[]> {
  const tagMap: Record<string, string> = {
    'high-protein': 'high-protein',
    'low-carb':     'low-carb',
    'vegan':        'vegan',
    'vegetarian':   'vegetarian',
    'gluten-free':  'gluten-free',
    'weight-loss':  'weight-loss',
  };

  let q = supabase.from('meals').select('*').eq('is_active', true);
  const tag = tagMap[filter];
  if (tag) q = q.contains('dietary_tags', [tag]);

  const { data, error } = await q.limit(20);
  if (error) throw new Error(error.message);
  return (data ?? []).map(mealToRecipe);
}

export async function getRandomRecipes(_userId?: string): Promise<Recipe[]> {
  const { data, error } = await supabase
    .from('meals')
    .select('*')
    .eq('is_active', true);

  if (error) throw new Error(error.message);

  return (data ?? [])
    .sort(() => Math.random() - 0.5)
    .slice(0, 20)
    .map(mealToRecipe);
}
