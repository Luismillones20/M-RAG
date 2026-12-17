import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { AuditLog, DashboardOverview } from '@/lib/types';

export type AuditMetrics = {
  avgResponseTime: number;
  totalQueries: number;
  topDocuments: { docId: string; title: string; count: number }[];
};

export function useAuditLogs() {
  return useQuery({
    queryKey: ['audit-logs'],
    queryFn: () => apiClient.get<AuditLog[]>('/audit/logs'),
  });
}

export function useAuditMetrics() {
  return useQuery({
    queryKey: ['audit-metrics'],
    queryFn: () => apiClient.get<AuditMetrics>('/audit/metrics'),
  });
}

export function useDashboardOverview() {
  return useQuery({
    queryKey: ['dashboard-overview'],
    queryFn: () => apiClient.get<DashboardOverview>('/dashboard/overview'),
    refetchInterval: 30_000,
  });
}
