import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';

export interface ChatMessage {
  id: number;
  conversation_id: number;
  sender_id: number;
  message: string;
  created_at: string;
}

// Fetch all conversations for the logged in user
export interface ChatConversation {
  id: number;
  created_at: string;
  updated_at: string;
  participants?: {
    id: number;
    full_name: string;
    profile_image?: string;
    email?: string;
  }[];
}

export function useGetConversations() {
  return useQuery<ChatConversation[]>({
    queryKey: ['chat-conversations'],
    queryFn: async () => {
      const response = await api.get('/conversations');
      return response.data;
    },
  });
}

// Fetch a single conversation detail
export function useGetConversation(id: number) {
  return useQuery<ChatConversation>({
    queryKey: ['chat-conversation', id],
    queryFn: async () => {
      const response = await api.get(`/conversations/${id}`);
      return response.data;
    },
    enabled: !!id,
  });
}

// Create a new conversation
export function useCreateConversation() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { participantIds: number[] }>({
    mutationFn: async ({ participantIds }) => {
      const response = await api.post('/conversations', {
        participant_ids: participantIds,
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chat-conversations'] });
    },
  });
}

// Fetch all messages for a specific conversation
export function useGetChatMessages(conversationId: number) {
  return useQuery<ChatMessage[]>({
    queryKey: ['chat-messages', conversationId],
    queryFn: async () => {
      const response = await api.get(`/conversations/${conversationId}/messages`);
      return response.data;
    },
    enabled: !!conversationId,
    refetchInterval: 1000, // Poll every 1 second for near-instant message sync
  });
}

// Send a new message inside a conversation
export function useSendChatMessage() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { conversationId: number; message: string }>({
    mutationFn: async ({ conversationId, message }) => {
      const response = await api.post('/messages', {
        conversation_id: conversationId,
        message: message,
      });
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['chat-messages', variables.conversationId] });
      queryClient.invalidateQueries({ queryKey: ['chat-conversations'] });
    },
  });
}

// Delete a conversation
export function useDeleteConversation() {
  const queryClient = useQueryClient();

  return useMutation<any, Error, number>({
    mutationFn: async (conversationId) => {
      const response = await api.delete(`/conversations/${conversationId}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chat-conversations'] });
    },
  });
}
