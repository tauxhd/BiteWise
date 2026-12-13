import { supabase } from './supabase';
import { sanitiseInput } from '../security/sanitise';
import { FoodProduct } from './foodApi';

export function logToFoodProduct(log: FoodLog): FoodProduct {
  return {
    id: log.id,
    name: log.food_name,
    brand: log.brand ?? '',
    imageUrl: '',
    calories: log.calories,
    protein: log.protein,
    carbs: log.carbs,
    fat: log.fat,
    fibre: log.fibre,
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
}

export interface FoodLog {
  id: string;
  user_id: string;
  food_name: string;
  brand: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
  serving_size: number;
  serving_unit: string;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  logged_at: string;
}

export interface LogFoodInput {
  food_name: string;
  brand?: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
  serving_size?: number;
  serving_unit?: string;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
}

export async function logFood(input: LogFoodInput): Promise<FoodLog | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('food_logs')
    .insert({
      user_id: user.id,
      food_name: sanitiseInput(input.food_name),
      brand: sanitiseInput(input.brand ?? ''),
      calories: input.calories,
      protein: input.protein,
      carbs: input.carbs,
      fat: input.fat,
      fibre: input.fibre,
      serving_size: input.serving_size ?? 100,
      serving_unit: input.serving_unit ?? 'g',
      meal_type: input.meal_type,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getTodayLogs(): Promise<FoodLog[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const { data, error } = await supabase
    .from('food_logs')
    .select('*')
    .eq('user_id', user.id)
    .gte('logged_at', today.toISOString())
    .lt('logged_at', tomorrow.toISOString())
    .order('logged_at', { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function deleteFoodLog(id: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { error } = await supabase
    .from('food_logs')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) throw error;
}

export function getTodayTotals(logs: FoodLog[]) {
  return logs.reduce(
    (acc, log) => ({
      calories: acc.calories + log.calories,
      protein: acc.protein + log.protein,
      carbs: acc.carbs + log.carbs,
      fat: acc.fat + log.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );
}