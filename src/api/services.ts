import { api } from '@/services/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export interface Service {
  id: number;
  user_id: number;
  category_id: number;
  title: string;
  description: string;
  price_range: string;
  location: string;
  is_verified: boolean;
  created_at: string;
  category_name?: string;
  provider_name?: string;
  image_url?: string;
  provider_image?: string;
}

export interface Booking {
  id: number;
  user_id: number;
  service_id: number;
  booking_date: string;
  status: 'pending' | 'accepted' | 'completed' | 'cancelled' | 'quote_requested';
  total_amount: number;
  commission: number;
  service_title?: string;
  price_range?: string;
  provider_id?: number;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  provider_name?: string;
  provider_image?: string;
}

// Fetch all services with optional query filters (user_id, category_id)
export function useGetServices(filters?: { user_id?: number; category_id?: number }) {
  return useQuery<Service[]>({
    queryKey: ['services', filters],
    queryFn: async () => {
      const response = await api.get('/services', { params: filters });
      return Array.isArray(response.data) ? response.data : response.data?.services || [];
    },
  });
}

// Fetch trending/published services for home screen
export function useGetTrendingServices() {
  return useQuery<Service[]>({
    queryKey: ['trending-services'],
    queryFn: async () => {
      const response = await api.get('/services', { params: { limit: 10 } });
      return Array.isArray(response.data) ? response.data : response.data?.services || [];
    },
  });
}

// Create service booking (Tenant / Client)
export function useBookService() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, Partial<Booking>>({
    mutationFn: async (bookingData) => {
      const response = await api.post('/service-bookings', bookingData);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['service-bookings'] });
    },
  });
}

// Create a new service listing (Service Providers)
export function useCreateService() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, Partial<Service> & { imageFiles?: any[] }>({
    mutationFn: async (serviceData) => {
      const { imageFiles, ...rest } = serviceData;
      if (imageFiles && imageFiles.length > 0) {
        const formData = new FormData();
        Object.entries(rest).forEach(([key, val]) => {
          if (val !== undefined && val !== null) {
            formData.append(key, String(val));
          }
        });
        imageFiles.forEach((file) => {
          formData.append('images[]', file);
        });
        const response = await api.post('/services', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        return response.data;
      } else {
        const response = await api.post('/services', rest);
        return response.data;
      }
    },
    onSuccess: () => {
      // Invalidate services query to refresh list feed
      queryClient.invalidateQueries({ queryKey: ['services'] });
    },
  });
}

// Update an existing service provider listing
export function useUpdateService() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { id: number; data: Partial<Service>; imageFiles?: any[] }>({
    mutationFn: async ({ id, data, imageFiles }) => {
      if (imageFiles && imageFiles.length > 0) {
        const formData = new FormData();
        Object.entries(data).forEach(([key, val]) => {
          if (val !== undefined && val !== null) {
            formData.append(key, String(val));
          }
        });
        imageFiles.forEach((file) => {
          formData.append('images[]', file);
        });
        const response = await api.post(`/services/${id}`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        return response.data;
      } else {
        const response = await api.post(`/services/${id}`, data);
        return response.data;
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['service', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['services'] });
    },
  });
}

// Delete an existing service provider listing
export function useDeleteService() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, number>({
    mutationFn: async (id) => {
      const response = await api.delete(`/services/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
    },
  });
}

// Get details of a single service provider listing
export function useGetServiceDetails(id: number) {
  return useQuery<Service>({
    queryKey: ['service', id],
    queryFn: async () => {
      const response = await api.get(`/services/${id}`);
      return response.data;
    },
    enabled: !!id,
  });
}

// Verify a service listing (Admin)
export function useVerifyService() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { id: number; isVerified: boolean }>({
    mutationFn: async ({ id, isVerified }) => {
      const response = await api.post(`/services/${id}/verify`, {
        is_verified: isVerified ? 1 : 0,
      });
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['service', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['services'] });
    },
  });
}

// Service Categories Hooks
export interface ServiceCategory {
  id: number;
  name: string;
  created_at: string;
}

export function useGetServiceCategories() {
  return useQuery<ServiceCategory[]>({
    queryKey: ['service-categories'],
    queryFn: async () => {
      const response = await api.get('/service-categories');
      return response.data;
    },
  });
}

export function useCreateServiceCategory() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { name: string }>({
    mutationFn: async (categoryData) => {
      const response = await api.post('/service-categories', categoryData);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['service-categories'] });
    },
  });
}

export function useUpdateServiceCategory() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { id: number; name: string }>({
    mutationFn: async ({ id, name }) => {
      const response = await api.post(`/service-categories/${id}`, { name });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['service-categories'] });
    },
  });
}

export function useDeleteServiceCategory() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, number>({
    mutationFn: async (id) => {
      const response = await api.delete(`/service-categories/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['service-categories'] });
    },
  });
}

// Service Bookings Hooks
export function useGetServiceBookings(status?: string) {
  return useQuery<Booking[]>({
    queryKey: ['service-bookings', status],
    queryFn: async () => {
      const response = await api.get('/service-bookings', { params: { status } });
      return response.data;
    },
  });
}

export function useGetServiceBookingDetails(id: number) {
  return useQuery<Booking>({
    queryKey: ['service-booking', id],
    queryFn: async () => {
      const response = await api.get(`/service-bookings/${id}`);
      return response.data;
    },
    enabled: !!id,
  });
}

export function useUpdateServiceBooking() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { id: number; status: string }>({
    mutationFn: async ({ id, status }) => {
      const response = await api.post(`/service-bookings/${id}`, { status });
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['service-booking', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['service-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
  });
}

export function useCancelServiceBooking() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { id: number; reason?: string }>({
    mutationFn: async ({ id, reason }) => {
      const response = await api.post(`/service-bookings/${id}/cancel`, { reason });
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['service-booking', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['service-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
  });
}
