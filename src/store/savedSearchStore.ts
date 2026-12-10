import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import * as SecureStore from 'expo-secure-store';

export interface SavedSearchItem {
  id: string;
  title: string;
  city?: string;
  type?: string;
  purpose?: string;
  maxPrice?: number;
  notificationsEnabled: boolean;
  createdAt: string;
}

interface SavedSearchState {
  savedSearches: SavedSearchItem[];
  addSavedSearch: (
    search: Omit<SavedSearchItem, 'id' | 'createdAt' | 'notificationsEnabled'>,
  ) => void;
  deleteSavedSearch: (id: string) => void;
  toggleNotifications: (id: string, enabled: boolean) => void;
}

// Secure Storage Adapter for Zustand persistence
const secureStorage = {
  getItem: async (name: string): Promise<string | null> => {
    try {
      return await SecureStore.getItemAsync(name);
    } catch {
      return null;
    }
  },
  setItem: async (name: string, value: string): Promise<void> => {
    try {
      await SecureStore.setItemAsync(name, value);
    } catch {}
  },
  removeItem: async (name: string): Promise<void> => {
    try {
      await SecureStore.deleteItemAsync(name);
    } catch {}
  },
};

export const useSavedSearchStore = create<SavedSearchState>()(
  persist(
    (set) => ({
      savedSearches: [
        {
          id: '1',
          title: 'Rent Duplex in Maitama',
          city: 'Maitama',
          type: 'duplex',
          purpose: 'rent',
          notificationsEnabled: true,
          createdAt: new Date().toISOString(),
        },
      ],
      addSavedSearch: (search) => {
        const newItem: SavedSearchItem = {
          ...search,
          id: Math.random().toString(36).substring(7),
          notificationsEnabled: true,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          savedSearches: [newItem, ...state.savedSearches],
        }));
      },
      deleteSavedSearch: (id) => {
        set((state) => ({
          savedSearches: state.savedSearches.filter((s) => s.id !== id),
        }));
      },
      toggleNotifications: (id, enabled) => {
        set((state) => ({
          savedSearches: state.savedSearches.map((s) =>
            s.id === id ? { ...s, notificationsEnabled: enabled } : s,
          ),
        }));
      },
    }),
    {
      name: 'rentingabuja-saved-searches',
      storage: createJSONStorage(() => secureStorage),
    },
  ),
);
