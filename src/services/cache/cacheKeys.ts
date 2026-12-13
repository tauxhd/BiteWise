export const CacheKeys = {
  food:        (query: string) => ['food', 'search', query]    as const,
  barcode:     (code: string)  => ['food', 'barcode', code]    as const,
  recipe:      (id: string)    => ['recipe', id]               as const,
  recipes:     (query: string) => ['recipes', 'search', query] as const,
  userProfile: (userId: string) => ['user', userId]            as const,
  dailyLog:    (userId: string, date: string) => ['log', userId, date] as const,
} as const;