import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import * as SecureStore from 'expo-secure-store';

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type:
    | 'booking_update'
    | 'payment_alert'
    | 'new_listing'
    | 'chat_message'
    | 'verification'
    | 'system';
  isRead: boolean;
  createdAt: string;
  data?: any;
}

interface NotificationState {
  notifications: NotificationItem[];
  addNotification: (item: Omit<NotificationItem, 'id' | 'createdAt' | 'isRead'>) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearAll: () => void;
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

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set) => ({
      notifications: [
        {
          id: '1',
          title: 'Welcome to RentingAbuja!',
          message: 'Explore beautiful verified properties and home services in Abuja.',
          type: 'system',
          isRead: false,
          createdAt: new Date().toISOString(),
        },
      ],
      addNotification: (item) => {
        const newItem: NotificationItem = {
          ...item,
          id: Math.random().toString(36).substring(7),
          isRead: false,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          notifications: [newItem, ...state.notifications],
        }));
      },
      markAsRead: (id) => {
        set((state) => ({
          notifications: state.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
        }));
      },
      markAllAsRead: () => {
        set((state) => ({
          notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
        }));
      },
      clearAll: () => {
        set({ notifications: [] });
      },
    }),
    {
      name: 'rentingabuja-notifications',
      storage: createJSONStorage(() => secureStorage),
    },
  ),
);
