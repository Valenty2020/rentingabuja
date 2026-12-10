import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import * as SecureStore from 'expo-secure-store';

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

export interface BookingItem {
  id: number;
  type: 'service' | 'inspection';
  title: string;
  providerName: string;
  bookingDate: string;
  status: 'pending_payment' | 'confirmed' | 'completed' | 'cancelled';
  totalAmount: number;
  commission: number;
  details?: string;
  location?: string;
  image?: string;
}

interface BookingState {
  bookings: BookingItem[];
  addBooking: (booking: Omit<BookingItem, 'id'> & { id?: number }) => number;
  cancelBooking: (id: number) => void;
  payBooking: (id: number) => void;
}

export const useBookingStore = create<BookingState>()(
  persist(
    (set) => ({
      bookings: [],
      addBooking: (booking) => {
        const id = booking.id || Math.floor(100000 + Math.random() * 900000);
        set((state) => ({
          bookings: [
            {
              ...booking,
              id,
            },
            ...state.bookings,
          ],
        }));
        return id;
      },
      cancelBooking: (id) => {
        set((state) => ({
          bookings: state.bookings.map((booking) =>
            booking.id === id ? { ...booking, status: 'cancelled' } : booking,
          ),
        }));
      },
      payBooking: (id) => {
        set((state) => ({
          bookings: state.bookings.map((booking) =>
            booking.id === id ? { ...booking, status: 'confirmed' } : booking,
          ),
        }));
      },
    }),
    {
      name: 'rentingabuja-bookings',
      storage: createJSONStorage(() => secureStorage),
    },
  ),
);
