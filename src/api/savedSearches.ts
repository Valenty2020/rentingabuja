import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';

export interface SavedSearch {
  id: number;
  user_id: number;
  location?: string;
  min_price?: number;
  max_price?: number;
  property_type?: string;
  property_id?: number;
  service_id?: number;
  created_at: string;
  // Detail fields
  property_title?: string;
  property_price?: number;
  property_address?: string;
  property_city?: string;
  property_area?: string;
  property_image?: string;
  property_raw_type?: string;
  property_purpose?: string;
  property_bedrooms?: number;
  property_bathrooms?: number;
  property_toilets?: number;
  property_is_featured?: number | boolean;
  property_owner_name?: string;
  property_owner_image?: string;
  service_title?: string;
  service_price_range?: string;
  service_location?: string;
  service_image?: string;
  service_category_name?: string;
  service_provider_name?: string;
  service_provider_image?: string;
}

// Fetch all saved searches for the current user
export function useGetSavedSearches() {
  return useQuery<SavedSearch[]>({
    queryKey: ['saved-searches'],
    queryFn: async () => {
      const response = await api.get('/saved-searches');
      return response.data;
    },
    staleTime: 0,
    gcTime: 0, // Bypass caching so it always refetches saved searches on mount
  });
}

// Save a new search
export function useSaveSearch() {
  const queryClient = useQueryClient();

  return useMutation<
    any,
    Error,
    {
      location?: string;
      min_price?: number;
      max_price?: number;
      property_type?: string;
      property_id?: number;
      service_id?: number;
    }
  >({
    mutationFn: async (searchData) => {
      const response = await api.post('/saved-searches', searchData);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-searches'] });
    },
  });
}

// Delete a saved search
export function useDeleteSavedSearch() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, number>({
    mutationFn: async (id) => {
      const response = await api.delete(`/saved-searches/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-searches'] });
    },
  });
}
