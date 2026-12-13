import { create } from 'zustand';

interface RecipeStore {
  pendingSearch: string;
  setPendingSearch: (query: string) => void;
  clearPendingSearch: () => void;
}

export const useRecipeStore = create<RecipeStore>((set) => ({
  pendingSearch: '',
  setPendingSearch: (query) => set({ pendingSearch: query }),
  clearPendingSearch: () => set({ pendingSearch: '' }),
}));