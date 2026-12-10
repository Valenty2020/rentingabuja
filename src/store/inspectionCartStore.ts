import { create } from 'zustand';

export interface CartItem {
  id: number;
  title: string;
  price: number;
  location: string;
  image: string;
  purpose: string;
  scheduleDate?: string; // MySQL format: YYYY-MM-DD HH:MM:SS
}

interface CartState {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (id: number) => void;
  updateScheduleDate: (id: number, date: string) => void;
  clearCart: () => void;
}

export const useInspectionCartStore = create<CartState>((set) => ({
  items: [],
  addItem: (item) =>
    set((state) => {
      const exists = state.items.some((i) => i.id === item.id);
      if (exists) return state;
      return { items: [...state.items, item] };
    }),
  removeItem: (id) =>
    set((state) => ({
      items: state.items.filter((i) => i.id !== id),
    })),
  updateScheduleDate: (id, date) =>
    set((state) => ({
      items: state.items.map((i) => (i.id === id ? { ...i, scheduleDate: date } : i)),
    })),
  clearCart: () => set({ items: [] }),
}));
