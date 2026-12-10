import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';

export interface Property {
  id: number;
  user_id: number;
  title: string;
  description: string;
  type:
    | 'duplex'
    | 'bungalow'
    | 'apartment'
    | 'land'
    | 'commercial'
    | 'warehouse'
    | 'shop'
    | 'office space'
    | 'terrace'
    | 'flat';
  purpose: 'sale' | 'rent' | 'shortlet';
  price: number;
  state: string;
  city: string;
  area: string;
  address: string;
  latitude: number;
  longitude: number;
  is_verified: boolean;
  is_featured: boolean;
  created_at: string;
  bedrooms?: number;
  bathrooms?: number;
  toilets?: number;
  features?: string[] | { id: number; feature: string }[];
  images?: string[];
  main_image?: string;
}

// Fetch all properties with optional query parameters (city, type, user_id)
export function useGetProperties(filters?: { city?: string; type?: string; user_id?: number }) {
  return useQuery<Property[]>({
    queryKey: ['properties', filters],
    queryFn: async () => {
      const response = await api.get('/properties', { params: filters });
      return Array.isArray(response.data) ? response.data : response.data?.properties || [];
    },
  });
}

// Fetch a single property detail
export function useGetSingleProperty(id: number) {
  return useQuery<Property>({
    queryKey: ['property', id],
    queryFn: async () => {
      const response = await api.get(`/properties/${id}`);
      return response.data;
    },
    enabled: !!id,
  });
}

// Create a new property listing (Agents / Developers)
export function useCreateProperty() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, Partial<Property>>({
    mutationFn: async (propertyData) => {
      const response = await api.post('/properties', propertyData);
      return response.data;
    },
    onSuccess: () => {
      // Invalidate properties feed to auto-trigger refetching
      queryClient.invalidateQueries({ queryKey: ['properties'] });
    },
  });
}

// Update an existing property listing
export function useUpdateProperty() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { id: number; data: Partial<Property> }>({
    mutationFn: async ({ id, data }) => {
      const response = await api.post(`/properties/${id}`, data);
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['property', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['properties'] });
    },
  });
}

// Delete an existing property listing
export function useDeleteProperty() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, number>({
    mutationFn: async (id) => {
      const response = await api.delete(`/properties/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['properties'] });
    },
  });
}

// Boost a property listing
export function useBoostProperty() {
  const queryClient = useQueryClient();

  return useMutation<
    any,
    Error,
    { propertyId: number; type: 'featured' | 'top_search' | 'homepage'; durationDays?: number }
  >({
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
    },
  });
}

// Verify a property (Admin)
export function useVerifyProperty() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { id: number; isVerified: boolean }>({
    mutationFn: async ({ id, isVerified }) => {
      const response = await api.post(`/properties/${id}/verify`, {
        is_verified: isVerified ? 1 : 0,
      });
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['property', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['properties'] });
    },
  });
}

// Fetch featured properties
export function useGetFeaturedProperties(limit: number = 10) {
  return useQuery<Property[]>({
    queryKey: ['properties', 'featured', limit],
    queryFn: async () => {
      const response = await api.get('/properties/featured', { params: { limit } });
      return response.data;
    },
  });
}

// Property Features Hooks
export function useGetPropertyFeatures(propertyId: number) {
  return useQuery<any[]>({
    queryKey: ['property-features', propertyId],
    queryFn: async () => {
      const response = await api.get(`/properties/${propertyId}/features`);
      return response.data;
    },
    enabled: !!propertyId,
  });
}

export function useAddPropertyFeature() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { propertyId: number; feature: string }>({
    mutationFn: async ({ propertyId, feature }) => {
      const response = await api.post('/property-features', {
        property_id: propertyId,
        feature,
      });
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['property-features', variables.propertyId] });
      queryClient.invalidateQueries({ queryKey: ['property', variables.propertyId] });
    },
  });
}

export function useDeletePropertyFeature(propertyId: number) {
  const queryClient = useQueryClient();

  return useMutation<any, Error, number>({
    mutationFn: async (id) => {
      const response = await api.delete(`/property-features/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['property-features', propertyId] });
      queryClient.invalidateQueries({ queryKey: ['property', propertyId] });
    },
  });
}

// Property Images Hooks
export function useGetPropertyImages(propertyId: number) {
  return useQuery<string[]>({
    queryKey: ['property-images', propertyId],
    queryFn: async () => {
      const response = await api.get(`/properties/${propertyId}/images`);
      return response.data;
    },
    enabled: !!propertyId,
  });
}

export function useAddPropertyImage() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { propertyId: number; imageUrl?: string; imageFile?: any }>({
    mutationFn: async ({ propertyId, imageUrl, imageFile }) => {
      if (imageFile) {
        const formData = new FormData();
        formData.append('property_id', String(propertyId));
        formData.append('image', imageFile);
        const response = await api.post('/property-images', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        return response.data;
      } else {
        const response = await api.post('/property-images', {
          property_id: propertyId,
          image_url: imageUrl,
        });
        return response.data;
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['property-images', variables.propertyId] });
      queryClient.invalidateQueries({ queryKey: ['property', variables.propertyId] });
    },
  });
}

export function useDeletePropertyImage(propertyId: number) {
  const queryClient = useQueryClient();

  return useMutation<any, Error, number>({
    mutationFn: async (id) => {
      const response = await api.delete(`/property-images/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['property-images', propertyId] });
      queryClient.invalidateQueries({ queryKey: ['property', propertyId] });
    },
  });
}

// Property Videos Hooks
export function useGetPropertyVideos(propertyId: number) {
  return useQuery<string[]>({
    queryKey: ['property-videos', propertyId],
    queryFn: async () => {
      const response = await api.get(`/properties/${propertyId}/videos`);
      return response.data;
    },
    enabled: !!propertyId,
  });
}

export function useAddPropertyVideo() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { propertyId: number; videoUrl: string }>({
    mutationFn: async ({ propertyId, videoUrl }) => {
      const response = await api.post('/property-videos', {
        property_id: propertyId,
        video_url: videoUrl,
      });
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['property-videos', variables.propertyId] });
      queryClient.invalidateQueries({ queryKey: ['property', variables.propertyId] });
    },
  });
}

export function useDeletePropertyVideo(propertyId: number) {
  const queryClient = useQueryClient();

  return useMutation<any, Error, number>({
    mutationFn: async (id) => {
      const response = await api.delete(`/property-videos/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['property-videos', propertyId] });
      queryClient.invalidateQueries({ queryKey: ['property', propertyId] });
    },
  });
}
