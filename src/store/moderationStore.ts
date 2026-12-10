import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import * as SecureStore from 'expo-secure-store';

export interface ReportItem {
  id: string;
  itemId: number;
  itemType: 'property' | 'user' | 'service_provider';
  reason: string;
  comments: string;
  createdAt: string;
}

interface ModerationState {
  reportedIds: { [key: string]: boolean }; // Format: "type_id": true
  reportsList: ReportItem[];
  reportItem: (item: Omit<ReportItem, 'id' | 'createdAt'>) => Promise<void>;
  isReported: (itemId: number, itemType: 'property' | 'user' | 'service_provider') => boolean;
}

// Secure Storage Adapter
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

export const useModerationStore = create<ModerationState>()(
  persist(
    (set, get) => ({
      reportedIds: {},
      reportsList: [],
      reportItem: async (item) => {
        // Simulate minor API latency matching wordpress_rest_api_endpoint_register_full_markdown.md rate limits
        await new Promise((resolve) => setTimeout(resolve, 800));

        const reportKey = `${item.itemType}_${item.itemId}`;
        const newReport: ReportItem = {
          ...item,
          id: Math.random().toString(36).substring(7),
          createdAt: new Date().toISOString(),
        };

        set((state) => ({
          reportedIds: {
            ...state.reportedIds,
            [reportKey]: true,
          },
          reportsList: [newReport, ...state.reportsList],
        }));
      },
      isReported: (itemId, itemType) => {
        const reportKey = `${itemType}_${itemId}`;
        return !!get().reportedIds[reportKey];
      },
    }),
    {
      name: 'rentingabuja-moderation',
      storage: createJSONStorage(() => secureStorage),
    },
  ),
);
