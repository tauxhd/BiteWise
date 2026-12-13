import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchCurrentMealPlan, generateMealPlan, updateGroceryItem, GroceryItem } from '../services/api/mealPlanApi';

export function useMealPlan() {
  return useQuery({
    queryKey: ['mealPlan'],
    queryFn: fetchCurrentMealPlan,
    staleTime: 1000 * 60 * 5, // 5 minutes — prevents background refetch wiping fresh data
    retry: false,
  });
}

export function useGenerateMealPlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (regenerate: boolean) => generateMealPlan(regenerate),
    onSuccess: (data) => {
      // Immediately write the fresh plan into cache so the UI updates without a loading flash
      queryClient.setQueryData(['mealPlan'], data);
    },
    onError: () => {
      // On failure, force a fresh fetch so the UI shows whatever is in the DB
      queryClient.invalidateQueries({ queryKey: ['mealPlan'] });
    },
  });
}

export function useUpdateGroceryItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ listId, items }: { listId: string; items: GroceryItem[] }) =>
      updateGroceryItem(listId, items),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mealPlan'] });
    },
  });
}
