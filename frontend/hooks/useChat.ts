import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { SearchResponse } from '@/lib/types';

export function useChat() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: { query: string; conversationId?: string | null; documentId: string }) =>
      apiClient.post<SearchResponse & { conversationId: string }>('/search/chat', vars),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['conversations', 'latest'] });
      queryClient.invalidateQueries({ queryKey: ['conversations', 'latest', vars.documentId] });
      queryClient.invalidateQueries({ queryKey: ['conversations', 'history'] });
    },
  });
}
