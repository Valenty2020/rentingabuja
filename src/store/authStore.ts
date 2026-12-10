import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import * as SecureStore from 'expo-secure-store';

export interface User {
  id: number;
  username: string;
  email: string;
  full_name: string;
  first_name?: string;
  last_name?: string;
  phone: string;
  role: 'buyer' | 'agent' | 'developer' | 'owner' | 'service_provider';
  wallet_balance: number;
  verification_status: 'unverified' | 'pending' | 'verified';
  profile_image?: string;
  review_count?: number;
  average_rating?: number;
  is_verified?: boolean | number;
  verification_level?: string;
  nin?: string;
  cac_number?: string;
}

interface AuthState {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  login: (user: User, token: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (fields: Partial<User>) => void;
  setHydrated: (state: boolean) => void;
}

// Secure Storage Adapter for Zustand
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
    } catch {
      // Fail silently
    }
  },
  removeItem: async (name: string): Promise<void> => {
    try {
      await SecureStore.deleteItemAsync(name);
    } catch {
      // Fail silently
    }
  },
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      isAuthenticated: false,
      isHydrated: false,
      login: async (user, token) => {
        set({ user, token, isAuthenticated: true });
      },
      logout: async () => {
        set({ user: null, token: null, isAuthenticated: false });
      },
      updateUser: (fields) => {
        set((state) => ({
          user: state.user ? { ...state.user, ...fields } : null,
        }));
      },
      setHydrated: (state) => {
        set({ isHydrated: state });
      },
    }),
    {
      name: 'rentingabuja-auth-secure',
      storage: createJSONStorage(() => secureStorage),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);
