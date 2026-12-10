import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';

export interface AdminStats {
  users: {
    total: number;
    verified: number;
    agents: number;
  };
  properties: {
    total: number;
    verified: number;
    featured: number;
    for_rent: number;
    for_sale: number;
  };
  services: {
    total: number;
    verified: number;
  };
  bookings: {
    service_total: number;
    service_pending: number;
    service_completed: number;
    inspection_total: number;
    inspection_pending: number;
  };
  financial: {
    total_commission: number;
    total_wallet_balance: number;
    pending_withdrawals: number;
  };
  recent_activity: {
    users: any[];
    properties: any[];
    bookings: any[];
  };
}

export function useGetAdminStats() {
  return useQuery<AdminStats>({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const response = await api.get('/admin/stats');
      return response.data;
    },
  });
}
