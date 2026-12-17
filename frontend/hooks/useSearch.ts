import { useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { SearchResponse } from '@/lib/types';

export function useSearch() {
  return useMutation({
    mutationFn: (vars: { query: string; documentId: string }) =>
      apiClient.post<SearchResponse>('/search/query', vars),
  });
}
