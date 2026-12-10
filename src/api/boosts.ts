import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';

export interface ListingBoost {
  id: number;
  property_id: number;
  type: 'featured' | 'top_search' | 'homepage';
  start_date: string;
  end_date: string;
  property_title?: string;
  owner_id?: number;
}

export interface Subscription {
  id: number;
  user_id: number;
  plan: string;
  price: number;
  start_date: string;
  end_date: string;
  status: 'active' | 'cancelled' | 'expired';
}

// Fetch all listing boosts (Admin only)
export function useGetListingBoosts() {
  return useQuery<ListingBoost[]>({
    queryKey: ['listing-boosts'],
    queryFn: async () => {
      const response = await api.get('/listing-boosts');
      return response.data;
    },
  });
}

// Boost a listing (relocated/redefined here for completeness, updates properties cache)
export function useBoostListing() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { propertyId: number; type: string; durationDays?: number }>({
    mutationFn: async ({ propertyId, type, durationDays = 7 }) => {
      const response = await api.post(`/properties/${propertyId}/boost`, {
        type,
        duration_days: durationDays,
      });
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['property', variables.propertyId] });
      queryClient.invalidateQueries({ queryKey: ['properties'] });
      queryClient.invalidateQueries({ queryKey: ['listing-boosts'] });
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
    },
  });
}

// Fetch subscriptions for current user
export function useGetSubscriptions(status?: string) {
  return useQuery<Subscription[]>({
    queryKey: ['subscriptions', status],
    queryFn: async () => {
      const response = await api.get('/subscriptions', { params: { status } });
      return response.data;
    },
  });
}

// Create a new plan subscription
export function useCreateSubscription() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { plan: string; price: number; durationMonths?: number }>({
    mutationFn: async (payload) => {
      const response = await api.post('/subscriptions', payload);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
    },
  });
}

// Cancel a subscription
export function useCancelSubscription() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, number>({
    mutationFn: async (id) => {
      const response = await api.post(`/subscriptions/${id}/cancel`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
    },
  });
}
