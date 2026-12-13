import { supabase } from './supabase';

export interface DailyTotal {
  date: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  logCount: number;
}

export async function getDailyTotals(days: number): Promise<DailyTotal[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const from = new Date();
  from.setDate(from.getDate() - (days - 1));
  from.setHours(0, 0, 0, 0);

  const { data, error } = await supabase
    .from('food_logs')
    .select('logged_at, calories, protein, carbs, fat')
    .eq('user_id', user.id)
    .gte('logged_at', from.toISOString())
    .order('logged_at', { ascending: true });

  if (error) throw error;

  // Group by date
  const byDate: Record<string, DailyTotal> = {};

  // Pre-fill all days with zeros so missing days still appear
  for (let i = 0; i < days; i++) {
    const d = new Date(from);
    d.setDate(from.getDate() + i);
    const key = d.toISOString().split('T')[0];
    byDate[key] = { date: key, calories: 0, protein: 0, carbs: 0, fat: 0, logCount: 0 };
  }

  for (const row of data ?? []) {
    const key = row.logged_at.split('T')[0];
    if (byDate[key]) {
      byDate[key].calories += row.calories;
      byDate[key].protein += row.protein;
      byDate[key].carbs += row.carbs;
      byDate[key].fat += row.fat;
      byDate[key].logCount += 1;
    }
  }

  return Object.values(byDate);
}
