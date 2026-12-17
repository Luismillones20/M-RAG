import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { Conversation, Message, MessageRole } from '@/lib/types';

export type ConversationPreview = Conversation & {
  lastMessage?: { role: MessageRole; content: string; created_at: string } | null;
  document?: { id: string; title: string } | null;
};

export type ConversationsPage = {
  items: ConversationPreview[];
  total: number;
  limit: number;
  offset: number;
};

export function useConversations() {
  return useQuery({
    queryKey: ['conversations'],
    queryFn: () => apiClient.get<Conversation[]>('/conversations'),
  });
}

export function useConversationHistory(documentId?: string | null, limit = 10, offset = 0) {
  return useQuery({
    queryKey: ['conversations', 'history', documentId || 'all', limit, offset],
    queryFn: () => {
      const params = new URLSearchParams();
      if (documentId) params.set('documentId', documentId);
      params.set('limit', String(limit));
      params.set('offset', String(offset));
      return apiClient.get<ConversationsPage>(`/conversations?${params.toString()}`);
    },
  });
}

export function useLatestConversation(documentId?: string | null) {
  return useQuery({
    queryKey: ['conversations', 'latest', documentId || 'none'],
    queryFn: () =>
      apiClient.get<{ conversation: Conversation; messages: Message[] }>(
        `/conversations/latest${documentId ? `?documentId=${encodeURIComponent(documentId)}` : ''}`,
      ),
    enabled: !!documentId,
  });
}

export function useConversationMessages(conversationId: string | null) {
  return useQuery({
    queryKey: ['conversations', conversationId, 'messages'],
    queryFn: () => apiClient.get<Message[]>(`/conversations/${conversationId}/messages`),
    enabled: !!conversationId,
  });
}

export function useCreateConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (title?: string) => apiClient.post<Conversation>('/conversations', { title }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}

export function useAddMessage(conversationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { role: MessageRole; content: string; usedChunkIds?: string[] }) =>
      apiClient.post<Message>(`/conversations/${conversationId}/messages`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations', conversationId, 'messages'] });
    },
  });
}
