import { FileText } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { SearchResultChunk } from '@/lib/types';

// Surfaces exactly which chunks the RBAC-filtered query returned — this is the
// traceability the platform promises (used_chunk_ids in messages/audit_logs),
// not a generic "sources" footer.
export function SourcesIndicator({ chunks }: { chunks: SearchResultChunk[] }) {
  if (chunks.length === 0) return null;

  return (
    <div className="mt-3 space-y-2 border-t pt-3">
      <p className="text-xs font-medium text-muted-foreground">
        Fuentes usadas ({chunks.length}):
      </p>
      <div className="space-y-1.5">
        {chunks.map((chunk) => (
          <div key={chunk.id} className="flex items-start gap-2 rounded-md bg-background/60 p-2 text-xs">
            <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-foreground/80">{chunk.content}</p>
              <Badge variant="outline" className="mt-1">
                distancia: {chunk.distance.toFixed(3)}
              </Badge>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
