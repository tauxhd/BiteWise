import { supabase } from './supabase';

export interface MealItem {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  ingredients: string[];
  prep_time: string;
}

export interface DayPlan {
  day: string;
  date: string;
  breakfast: MealItem;
  lunch: MealItem;
  dinner: MealItem;
  snack: MealItem;
  total_calories: number;
  total_protein: number;
  total_carbs: number;
  total_fat: number;
}

export interface MealPlan {
  id: string;
  plan: DayPlan[];
  created_at: string;
}

export interface GroceryItem {
  name: string;
  quantity: string;
  category: string;
  checked: boolean;
  isHealthier?: boolean;
}

export interface GroceryList {
  id: string;
  items: GroceryItem[];
}

function getWeekStart(): string {
  const now = new Date();
  const day = now.getDay();
  // Build Monday in LOCAL time — avoids UTC offset shifting the date
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day + (day === 0 ? -6 : 1));
  const y = monday.getFullYear();
  const m = String(monday.getMonth() + 1).padStart(2, '0');
  const d = String(monday.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export async function fetchCurrentMealPlan(): Promise<{ mealPlan: MealPlan; groceryList: GroceryList | null } | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: plan } = await supabase
    .from('meal_plans')
    .select('id, plan, created_at')
    .eq('user_id', user.id)
    .eq('week_start', getWeekStart())
    .maybeSingle();

  if (!plan) return null;

  const { data: grocery } = await supabase
    .from('grocery_lists')
    .select('id, items')
    .eq('user_id', user.id)
    .eq('meal_plan_id', plan.id)
    .maybeSingle();

  return { mealPlan: plan, groceryList: grocery };
}

export async function generateMealPlan(regenerate = false): Promise<{ mealPlan: MealPlan; groceryList: GroceryList }> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Not authenticated');

  const PROXY_URL = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/generate-meal-plan`;

  const res = await fetch(PROXY_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({ regenerate, week_start: getWeekStart() }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data?.error ?? 'Failed to generate meal plan');
  return data;
}

export async function updateGroceryItem(listId: string, items: GroceryItem[]): Promise<void> {
  const { error } = await supabase
    .from('grocery_lists')
    .update({ items })
    .eq('id', listId);
  if (error) throw error;
}
