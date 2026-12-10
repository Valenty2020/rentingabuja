import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';

export interface Notification {
  id: number;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  created_at: string;
}

// Fetch user notifications
export function useGetNotifications(filters?: {
  page?: number;
  limit?: number;
  unread_only?: number;
}) {
  return useQuery<{
    notifications: Notification[];
    total: number;
    unread_count: number;
    page: number;
    total_pages: number;
  }>({
    queryKey: ['notifications', filters],
    queryFn: async () => {
      const response = await api.get('/notifications', { params: filters });
      return response.data;
    },
  });
}

// Mark a single notification as read
export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, number>({
    mutationFn: async (id) => {
      const response = await api.post(`/notifications/${id}/read`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

// Mark all notifications as read
export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, void>({
    mutationFn: async () => {
      const response = await api.post('/notifications/read-all');
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

// Create notification (Admin only)
export function useCreateNotification() {
  const queryClient = useQueryClient();

  return useMutation<
    any,
    Error,
    { user_id: number; title: string; message: string; type?: string }
  >({
    mutationFn: async (payload) => {
      const response = await api.post('/notifications', payload);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}
