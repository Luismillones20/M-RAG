import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';

export type SearchHistoryEntry = {
  id: string;
  created_at: string;
  agent_trace: {
    decision: 'search' | 'reformulate' | 'ask_clarification';
    query: string;
    reasoning: string;
  };
  documents_accessed: string[];
  response_time_ms: number;
};

export function useSearchHistory() {
  return useQuery<SearchHistoryEntry[]>({
    queryKey: ['search-history'],
    queryFn: () => apiClient.get('/audit/search-history'),
    staleTime: 1000 * 60, // 1 minuto
  });
}
