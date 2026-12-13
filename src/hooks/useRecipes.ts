import { useQuery } from '@tanstack/react-query';
import {
  searchRecipes,
  getRecipeById,
  getRecipesByNutrient,
  getRandomRecipes,
} from '../services/api/recipeApi';
import { CacheKeys } from '../services/cache/cacheKeys';

export function useRecipeSearch(query: string, userId?: string) {
  return useQuery({
    queryKey: CacheKeys.recipes(query),
    queryFn: () => searchRecipes(query, userId),
    enabled: query.trim().length > 1,
    staleTime: 1000 * 60 * 10,
  });
}

export function useRecipeById(id: number, userId?: string) {
  return useQuery({
    queryKey: CacheKeys.recipe(String(id)),
    queryFn: () => getRecipeById(id, userId),
    enabled: id > 0,
    staleTime: 1000 * 60 * 30,
  });
}

export function useRecipesByFilter(filter: string, userId?: string) {
  return useQuery({
    queryKey: CacheKeys.recipes(filter),
    queryFn: () => getRecipesByNutrient(filter, userId),
    enabled: filter.length > 0,
    staleTime: 1000 * 60 * 10,
  });
}

export function useRandomRecipes(userId?: string) {
  return useQuery({
    queryKey: ['recipes', 'random'],
    queryFn: () => getRandomRecipes(userId),
    staleTime: 1000 * 60 * 10,
  });
}