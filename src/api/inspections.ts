import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';

export interface InspectionBooking {
  id: number;
  user_id: number;
  total_properties: number;
  total_amount: number;
  commission: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  created_at: string;
  properties?: any[];
}

// Fetch all inspections bookings for the current user
export function useGetInspectionBookings(status?: string, role?: string) {
  return useQuery<InspectionBooking[]>({
    queryKey: ['inspection-bookings', status, role],
    queryFn: async () => {
      const response = await api.get('/inspection-bookings', { params: { status, role } });
      return response.data;
    },
  });
}

// Fetch details of a single inspection booking
export function useGetInspectionBookingDetails(id: number) {
  return useQuery<InspectionBooking>({
    queryKey: ['inspection-booking', id],
    queryFn: async () => {
      const response = await api.get(`/inspection-bookings/${id}`);
      return response.data;
    },
    enabled: !!id,
  });
}

// Create a new inspection booking
export function useCreateInspectionBooking() {
  const queryClient = useQueryClient();

  return useMutation<
    any,
    Error,
    { property_ids: number[]; total_amount: number; property_dates?: Record<number, string> }
  >({
    mutationFn: async (bookingData) => {
      const response = await api.post('/inspection-bookings', bookingData);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inspection-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
  });
}

// Update an existing inspection booking status (e.g. confirm, complete, cancel)
export function useUpdateInspectionBooking() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { id: number; status?: string; property_dates?: Record<number, string> }>({
    mutationFn: async ({ id, status, property_dates }) => {
      const response = await api.post(`/inspection-bookings/${id}`, { status, property_dates });
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['inspection-booking', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['inspection-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
  });
}

// Get properties in an inspection
export function useGetInspectionProperties(id: number) {
  return useQuery<any[]>({
    queryKey: ['inspection-properties', id],
    queryFn: async () => {
      const response = await api.get(`/inspection-bookings/${id}/properties`);
      return response.data;
    },
    enabled: !!id,
  });
}

// Add a property to an existing inspection booking
export function useAddInspectionProperty() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { inspection_id: number; property_id: number }>({
    mutationFn: async (payload) => {
      const response = await api.post('/inspection-properties', payload);
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['inspection-booking', variables.inspection_id] });
      queryClient.invalidateQueries({
        queryKey: ['inspection-properties', variables.inspection_id],
      });
    },
  });
}

// Remove a property from an inspection booking
export function useRemoveInspectionProperty(inspectionId: number) {
  const queryClient = useQueryClient();

  return useMutation<any, Error, number>({
    mutationFn: async (id) => {
      const response = await api.delete(`/inspection-properties/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inspection-booking', inspectionId] });
      queryClient.invalidateQueries({ queryKey: ['inspection-properties', inspectionId] });
    },
  });
}
