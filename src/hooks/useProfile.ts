import { useQuery } from '@tanstack/react-query';
import { supabase } from '../services/api/supabase';

export function useProfile() {
  return useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;
      const { data } = await supabase
        .from('profiles')
        .select('full_name, is_premium, daily_calorie_goal, daily_protein_goal, daily_carbs_goal, daily_fat_goal, fitness_goal, activity_level, diet_type, allergies, weight_kg, height_cm, target_weight_kg')
        .eq('id', user.id)
        .single();
      return data;
    },
    staleTime: 1000 * 60 * 5,
  });
}
