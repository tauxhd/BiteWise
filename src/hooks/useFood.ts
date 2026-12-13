import { useQuery } from '@tanstack/react-query';
import { searchFood, getFoodByBarcode } from '../services/api/foodApi';
import { CacheKeys } from '../services/cache/cacheKeys';

export function useFoodSearch(query: string, userId?: string) {
  return useQuery({
    queryKey: CacheKeys.food(query),
    queryFn: () => searchFood(query, userId),
    enabled: query.trim().length > 1,
    staleTime: 1000 * 60 * 5,
  });
}

export function useFoodBarcode(barcode: string, userId?: string) {
  return useQuery({
    queryKey: CacheKeys.barcode(barcode),
    queryFn: () => getFoodByBarcode(barcode, userId),
    enabled: barcode.length > 0,
    staleTime: 1000 * 60 * 60,
  });
}