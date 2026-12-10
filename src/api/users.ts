import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import { User } from '@/store/authStore';

// Fetch all users (Admin only)
export function useGetAllUsers(filters?: {
  role?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  return useQuery<{ users: User[]; total: number; page: number; total_pages: number }>({
    queryKey: ['users', filters],
    queryFn: async () => {
      const response = await api.get('/users', { params: filters });
      return response.data;
    },
  });
}

// Fetch a single user profile
export function useGetUser(id: number) {
  return useQuery<User>({
    queryKey: ['user', id],
    queryFn: async () => {
      const response = await api.get(`/users/${id}`);
      return response.data;
    },
    enabled: !!id,
    staleTime: 0,
    gcTime: 0, // Bypass caching so it always refetches fresh user data on mount
  });
}

// Update an existing user profile (self or admin)
export function useUpdateUser() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { id: number; data: Partial<User> & { password?: string } }>({
    mutationFn: async ({ id, data }) => {
      const localUri = (data as any).profile_image;
      const isLocalUri =
        localUri &&
        (localUri.startsWith('file://') ||
          localUri.startsWith('content://') ||
          localUri.startsWith('/'));

      if (isLocalUri) {
        const formData = new FormData();
        if (data.full_name !== undefined) formData.append('full_name', data.full_name);
        if ((data as any).first_name !== undefined)
          formData.append('first_name', (data as any).first_name);
        if ((data as any).last_name !== undefined)
          formData.append('last_name', (data as any).last_name);
        if (data.phone !== undefined) formData.append('phone', data.phone);
        if (data.email !== undefined) formData.append('email', data.email);
        if (data.password !== undefined) formData.append('password', data.password);
        if ((data as any).nin !== undefined) formData.append('nin', (data as any).nin);
        if ((data as any).cac_number !== undefined)
          formData.append('cac_number', (data as any).cac_number);
        if (data.role !== undefined) formData.append('role', data.role);

        let filename = localUri.split('/').pop() || 'profile.jpg';
        formData.append('profile_image', {
          uri: localUri,
          name: filename,
          type: 'image/jpeg',
        } as any);

        const response = await api.post(`/users/${id}`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        return response.data;
      } else {
        const payload: any = {};
        if (data.full_name !== undefined) payload.full_name = data.full_name;
        if ((data as any).first_name !== undefined) payload.first_name = (data as any).first_name;
        if ((data as any).last_name !== undefined) payload.last_name = (data as any).last_name;
        if (data.phone !== undefined) payload.phone = data.phone;
        if (data.email !== undefined) payload.email = data.email;
        if (data.password !== undefined) payload.password = data.password;
        if ((data as any).profile_image !== undefined)
          payload.profile_image = (data as any).profile_image;
        if ((data as any).nin !== undefined) payload.nin = (data as any).nin;
        if ((data as any).cac_number !== undefined) payload.cac_number = (data as any).cac_number;
        if (data.role !== undefined) payload.role = data.role;

        const response = await api.post(`/users/${id}`, payload);
        return response.data;
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['user', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
}

// Delete an existing user (Admin only)
export function useDeleteUser() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, number>({
    mutationFn: async (id) => {
      const response = await api.delete(`/users/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
}

// Verify a user profile (Admin only)
export function useVerifyUser() {
  const queryClient = useQueryClient();

  return useMutation<
    any,
    Error,
    { id: number; verificationLevel?: string; nin?: string; faceVerified?: boolean; role?: string }
  >({
    mutationFn: async ({ id, verificationLevel, nin, faceVerified, role }) => {
      const payload: any = {};
      if (verificationLevel !== undefined) payload.verification_level = verificationLevel;
      if (nin !== undefined) payload.nin = nin;
      if (faceVerified !== undefined) payload.face_verified = faceVerified ? 1 : 0;
      if (role !== undefined) payload.role = role;

      const response = await api.post(`/users/${id}/verify`, payload);
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['user', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
}
