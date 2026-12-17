'use client';

import { StatTile } from '@/components/admin/StatTile';
import { TopDocumentsChart } from '@/components/admin/TopDocumentsChart';
import { Skeleton } from '@/components/ui/skeleton';
import { useDashboardOverview } from '@/hooks/useAuditLogs';

export default function AdminPage() {
  const { data: overview, isLoading } = useDashboardOverview();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold">Dashboard administrativo</h1>
        <p className="text-sm text-muted-foreground">Métricas de uso y estado de indexación.</p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
          <StatTile label="Documentos indexados" value={overview?.documentsIndexed ?? 0} />
          <StatTile label="Usuarios" value={overview?.totalUsers ?? 0} />
          <StatTile label="Roles" value={overview?.totalRoles ?? 0} />
          <StatTile label="Consultas totales" value={overview?.totalQueries ?? 0} />
          <StatTile label="Tiempo prom. respuesta" value={`${overview?.avgResponseTime ?? 0} ms`} />
        </div>
      )}

      <TopDocumentsChart />
    </div>
  );
}
