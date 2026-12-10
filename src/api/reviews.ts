import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';

export interface Review {
  id: number;
  reviewer_id: number;
  target_user_id: number;
  rating: number;
  comment: string;
  created_at: string;
  reviewer_name?: string;
  reviewer_image?: string;
  target_name?: string;
}

// Fetch all reviews with optional parameters (rating, page, limit)
export function useGetReviews(filters?: { rating?: number; page?: number; limit?: number }) {
  return useQuery<{ reviews: Review[]; total: number; page: number; total_pages: number }>({
    queryKey: ['reviews', filters],
    queryFn: async () => {
      const response = await api.get('/reviews', { params: filters });
      return response.data;
    },
  });
}

// Fetch reviews for a specific user
export function useGetUserReviews(userId: number) {
  return useQuery<{ reviews: Review[]; average_rating: number; total_reviews: number }>({
    queryKey: ['user-reviews', userId],
    queryFn: async () => {
      const response = await api.get(`/users/${userId}/reviews`);
      return response.data;
    },
    enabled: !!userId,
  });
}

// Create a new review
export function useCreateReview() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { target_user_id: number; rating: number; comment: string }>({
    mutationFn: async (reviewData) => {
      const response = await api.post('/reviews', reviewData);
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      queryClient.invalidateQueries({ queryKey: ['user-reviews', variables.target_user_id] });
    },
  });
}

// Update an existing review
export function useUpdateReview() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { id: number; data: { rating?: number; comment?: string } }>({
    mutationFn: async ({ id, data }) => {
      const response = await api.post(`/reviews/${id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      queryClient.invalidateQueries({ queryKey: ['user-reviews'] });
    },
  });
}

// Delete an existing review
export function useDeleteReview() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { id: number; targetUserId?: number }>({
    mutationFn: async ({ id }) => {
      const response = await api.delete(`/reviews/${id}`);
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      if (variables.targetUserId) {
        queryClient.invalidateQueries({ queryKey: ['user-reviews', variables.targetUserId] });
      }
    },
  });
}
