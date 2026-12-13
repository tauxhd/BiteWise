import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getTodayLogs, logFood, deleteFoodLog, LogFoodInput } from '../services/api/foodLogApi';

export function useTodayLogs() {
  return useQuery({
    queryKey: ['food_logs', 'today'],
    queryFn: getTodayLogs,
    staleTime: 1000 * 60 * 2,
  });
}

export function useLogFood() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LogFoodInput) => logFood(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['food_logs', 'today'] });
    },
  });
}

export function useDeleteFoodLog() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteFoodLog(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['food_logs', 'today'] });
    },
  });
}