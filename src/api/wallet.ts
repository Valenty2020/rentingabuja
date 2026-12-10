import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';

export interface Wallet {
  id: number;
  user_id: number;
  balance: number;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: number;
  amount: number;
  type: 'credit' | 'debit';
  description: string;
  created_at: string;
}

export interface Payment {
  id: number;
  amount: number;
  type: string;
  status: 'pending' | 'completed' | 'failed';
  reference: string;
  created_at: string;
}

export interface Withdrawal {
  id: number;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  updated_at: string;
}

export interface BankAccount {
  id: number;
  bank_name: string;
  account_number: string;
  account_name: string;
  created_at: string;
}

// Fetch wallet balance
export function useGetWallet() {
  return useQuery<Wallet>({
    queryKey: ['wallet'],
    queryFn: async () => {
      const response = await api.get('/wallet');
      return response.data;
    },
    staleTime: 0,
    gcTime: 0, // Bypass caching so it always refetches fresh wallet balance on mount
  });
}

// Fund wallet directly
export function useFundWallet() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { amount: number; payment_reference?: string }>({
    mutationFn: async (payload) => {
      const response = await api.post('/wallet/fund', payload);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
    },
  });
}

// Fetch transaction history
export function useGetTransactions(filters?: { type?: string; page?: number; limit?: number }) {
  return useQuery<{
    transactions: Transaction[];
    total: number;
    page: number;
    total_pages: number;
  }>({
    queryKey: ['transactions', filters],
    queryFn: async () => {
      const response = await api.get('/transactions', { params: filters });
      return response.data;
    },
  });
}

// Fetch payments list
export function useGetPayments() {
  return useQuery<{ payments: Payment[]; total: number }>({
    queryKey: ['payments'],
    queryFn: async () => {
      const response = await api.get('/payments');
      return response.data;
    },
  });
}

// Create a payment record
export function useCreatePayment() {
  return useMutation<any, Error, { amount: number; type: string; reference?: string }>({
    mutationFn: async (payload) => {
      const response = await api.post('/payments', payload);
      return response.data;
    },
  });
}

// Verify a payment status
export function useVerifyPayment() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { reference: string; status: 'completed' | 'failed' }>({
    mutationFn: async ({ reference, status }) => {
      const response = await api.post(`/payments/${reference}/verify`, { status });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['payments'] });
    },
  });
}

// Fetch withdrawals list
export function useGetWithdrawals(status?: string) {
  return useQuery<Withdrawal[]>({
    queryKey: ['withdrawals', status],
    queryFn: async () => {
      const response = await api.get('/withdrawals', { params: { status } });
      return response.data;
    },
  });
}

// Request withdrawal
export function useRequestWithdrawal() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { amount: number; bank_account_id?: number }>({
    mutationFn: async (payload) => {
      const response = await api.post('/withdrawals', payload);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['withdrawals'] });
    },
  });
}

// Process withdrawal (Admin)
export function useProcessWithdrawal() {
  const queryClient = useQueryClient();

  return useMutation<
    any,
    Error,
    { id: number; status: 'approved' | 'rejected'; admin_notes?: string }
  >({
    mutationFn: async ({ id, status, admin_notes }) => {
      const response = await api.post(`/withdrawals/${id}/process`, { status, admin_notes });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['withdrawals'] });
    },
  });
}

// Bank Accounts Hooks
export function useGetUserBankAccounts(userId: number) {
  return useQuery<BankAccount[]>({
    queryKey: ['bank-accounts', userId],
    queryFn: async () => {
      const response = await api.get(`/users/${userId}/bank-accounts`);
      return response.data;
    },
    enabled: !!userId,
  });
}

export function useCreateBankAccount(userId: number) {
  const queryClient = useQueryClient();

  return useMutation<
    any,
    Error,
    { bank_name: string; account_number: string; account_name: string }
  >({
    mutationFn: async (payload) => {
      const response = await api.post('/bank-accounts', payload);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bank-accounts', userId] });
    },
  });
}

export function useUpdateBankAccount(userId: number) {
  const queryClient = useQueryClient();

  return useMutation<
    any,
    Error,
    { id: number; data: { bank_name?: string; account_number?: string; account_name?: string } }
  >({
    mutationFn: async ({ id, data }) => {
      const response = await api.post(`/bank-accounts/${id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bank-accounts', userId] });
    },
  });
}

export function useDeleteBankAccount(userId: number) {
  const queryClient = useQueryClient();

  return useMutation<any, Error, number>({
    mutationFn: async (id) => {
      const response = await api.delete(`/bank-accounts/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bank-accounts', userId] });
    },
  });
}
