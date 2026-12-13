import { useQuery } from '@tanstack/react-query';
import { getDailyTotals } from '../services/api/progressApi';

export function useProgress(days: 7 | 30 = 7) {
  return useQuery({
    queryKey: ['progress', days],
    queryFn: () => getDailyTotals(days),
    staleTime: 1000 * 60 * 5,
  });
}
