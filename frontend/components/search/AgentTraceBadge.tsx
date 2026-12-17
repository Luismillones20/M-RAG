import { Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { AgentTrace } from '@/lib/types';

const DECISION_LABEL: Record<AgentTrace['decision'], string> = {
  search: 'Búsqueda directa',
  reformulate: 'Consulta reformulada',
  ask_clarification: 'Pidió aclaración',
};

export function AgentTraceBadge({ trace }: { trace: AgentTrace }) {
  return (
    <div className="mb-2 flex items-center gap-2">
      <Badge variant="secondary" className="gap-1">
        <Sparkles className="h-3 w-3" />
        {DECISION_LABEL[trace.decision]}
      </Badge>
      <span className="text-xs text-muted-foreground">{trace.reasoning}</span>
    </div>
  );
}
