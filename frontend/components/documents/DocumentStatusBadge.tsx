import { Badge } from '@/components/ui/badge';
import type { DocumentStatus } from '@/lib/types';

const STATUS_CONFIG: Record<DocumentStatus, { label: string; variant: 'warning' | 'success' | 'destructive' }> = {
  processing: { label: 'Procesando', variant: 'warning' },
  indexed: { label: 'Indexado', variant: 'success' },
  failed: { label: 'Falló', variant: 'destructive' },
};

export function DocumentStatusBadge({
  status,
  error,
}: {
  status: DocumentStatus;
  error?: string | null;
}) {
  const config = STATUS_CONFIG[status];

  return (
    <Badge variant={config.variant} title={error ?? undefined}>
      {config.label}
    </Badge>
  );
}
