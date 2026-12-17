'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { MessageSquare } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { useConversations, useConversationMessages } from '@/hooks/useConversations';
import { ChatBubble } from '@/components/search/ChatBubble';

export function ConversationList() {
  const { data: conversations, isLoading } = useConversations();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { data: messages, isLoading: messagesLoading } = useConversationMessages(selectedId);

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  if (!conversations || conversations.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        Aún no tienes conversaciones. Empieza una en la vista de Búsqueda.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-4">
      <div className="col-span-1 space-y-2">
        {conversations.map((conv) => (
          <Card
            key={conv.id}
            className={cn(
              'cursor-pointer transition-colors hover:bg-accent',
              selectedId === conv.id && 'border-primary bg-accent',
            )}
            onClick={() => setSelectedId(conv.id)}
          >
            <CardContent className="flex items-start gap-2 p-3">
              <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{conv.title || 'Sin título'}</p>
                <p className="text-xs text-muted-foreground">
                  {format(new Date(conv.created_at), 'dd MMM yyyy, HH:mm')}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="col-span-2">
        {!selectedId && (
          <p className="pt-8 text-center text-sm text-muted-foreground">
            Selecciona una conversación para ver el detalle.
          </p>
        )}
        {selectedId && messagesLoading && <Skeleton className="h-64 w-full" />}
        {selectedId && messages && (
          <ScrollArea className="h-[calc(100vh-14rem)]">
            <div className="space-y-4 pr-4">
              {messages.map((msg) => (
                <ChatBubble key={msg.id} role={msg.role}>
                  {msg.content}
                  {msg.used_chunk_ids.length > 0 && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      {msg.used_chunk_ids.length} fuente(s) usada(s)
                    </p>
                  )}
                </ChatBubble>
              ))}
            </div>
          </ScrollArea>
        )}
      </div>
    </div>
  );
}
