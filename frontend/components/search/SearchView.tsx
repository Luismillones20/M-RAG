'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { Send } from 'lucide-react';
import { format } from 'date-fns';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChatBubble } from './ChatBubble';
import { useChat } from '@/hooks/useChat';
import { useConsultableDocuments } from '@/hooks/useDocuments';
import { useConversationHistory } from '@/hooks/useConversations';
import { useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { SearchResponse, Message, Conversation } from '@/lib/types';

type TurnEntry = { query: string; response?: SearchResponse; error?: string };

function renderSimpleMarkdown(text: string) {
  // Safe, minimal markdown: **bold**, newlines, and bullet/numbered lines.
  const escape = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const escaped = escape(text);
  const withBold = escaped.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  const lines = withBold.split(/\n/);
  const html = lines
    .map((line) => {
      const m = line.match(/^(\d+\.\s+)(.*)$/);
      if (m) return `<div><span>${m[1]}</span>${m[2]}</div>`;
      const b = line.match(/^[-•]\s+(.*)$/);
      if (b) return `<div>• ${b[1]}</div>`;
      return line;
    })
    .join('<br/>');
  return html;
}

function turnsFromMessages(messages: Message[]): TurnEntry[] {
  const turns: TurnEntry[] = [];
  for (const msg of messages) {
    if (msg.role === 'user') {
      turns.push({ query: msg.content });
    } else if (msg.role === 'assistant') {
      const last = turns[turns.length - 1];
      if (last && !last.response) {
        last.response = { results: [], agent_trace: { decision: 'search', reasoning: '' }, synthesizedResponse: msg.content } as SearchResponse;
      } else {
        turns.push({ query: '', response: { results: [], agent_trace: { decision: 'search', reasoning: '' }, synthesizedResponse: msg.content } as SearchResponse });
      }
    }
  }
  return turns;
}

const PAGE_SIZE = 10;

export function SearchView() {
  const [input, setInput] = useState('');
  const [turns, setTurns] = useState<TurnEntry[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [selectedDocId, setSelectedDocId] = useState<string>('');
  const [historyOffset, setHistoryOffset] = useState(0);
  const [historyItems, setHistoryItems] = useState<any[]>([]);
  const [historyTotal, setHistoryTotal] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const isFirstLoad = useRef(true);
  const selectingHistoryRef = useRef(false);
  const chat = useChat();
  const queryClient = useQueryClient();
  const { data: documents, isLoading: docsLoading } = useConsultableDocuments();

  const visibleDocs = useMemo(() => {
    const list = (documents || []).filter((d) => !d.preference?.is_hidden);
    return list.sort((a, b) => {
      const ap = a.preference?.is_pinned ? 1 : 0;
      const bp = b.preference?.is_pinned ? 1 : 0;
      if (ap !== bp) return bp - ap;
      return (a.title || '').localeCompare(b.title || '');
    });
  }, [documents]);

  const selectedDoc = visibleDocs.find((d) => d.id === selectedDocId) || null;
  const canChat = !!selectedDoc; // only consult documents currently assigned/consultable

  // General history for the user (all documents), LIFO.
  const { data: historyPage, isFetching: historyFetching } = useConversationHistory(
    null,
    PAGE_SIZE,
    historyOffset,
  );

  // accumulate history pages (LIFO already from server: DESC). Reset when offset goes back to 0.
  useEffect(() => {
    if (!historyPage) return;
    setHistoryTotal(historyPage.total || 0);
    setHistoryItems((prev) => {
      if (historyOffset === 0) return historyPage.items || [];
      const seen = new Set(prev.map((p) => p.id));
      const merged = [...prev];
      for (const it of historyPage.items || []) {
        if (!seen.has(it.id)) merged.push(it);
      }
      return merged;
    });
  }, [historyPage, historyOffset]);

  useEffect(() => {
    // When user manually changes document selector (not from history click),
    // start a fresh chat context for that document.
    if (selectingHistoryRef.current) {
      selectingHistoryRef.current = false;
      return;
    }
    setTurns([]);
    setConversationId(null);
    setInput('');
  }, [selectedDocId]);

  useEffect(() => {
    if (scrollRef.current) {
      const behavior = isFirstLoad.current ? 'auto' : 'smooth';
      setTimeout(() => {
        scrollRef.current?.scrollIntoView({ behavior: behavior as ScrollBehavior, block: 'end' });
      }, 0);
    }
  }, [turns]);

  async function ensureConversation(): Promise<string> {
    if (conversationId) return conversationId;
    // create a fresh conversation for this document (preserves history as separate items)
    const conv = await apiClient.post<Conversation>('/conversations', { documentId: selectedDocId });
    setConversationId(conv.id);
    // prepend to history list (LIFO)
    setHistoryItems((prev) => [{ ...conv, lastMessage: null, document: selectedDoc ? { id: selectedDoc.id, title: selectedDoc.title } : null }, ...prev.filter((p) => p.id !== conv.id)]);
    setHistoryTotal((t) => t + 1);
    return conv.id;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const query = input.trim();
    if (!query || chat.isPending || !selectedDocId) return;

    setInput('');
    setTurns((prev) => [...prev, { query }]);

    try {
      const convId = await ensureConversation();
      const response = await chat.mutateAsync({
        query,
        conversationId: convId,
        documentId: selectedDocId,
      });

      selectingHistoryRef.current = false;
      setConversationId(response.conversationId);
      setTurns((prev) => {
        const updated = [...prev];
        updated[updated.length - 1] = { query, response };
        return updated;
      });
      // refresh history head so preview updates (simple: reset to first page)
      await queryClient.invalidateQueries({ queryKey: ['conversations', 'history'] });
      setHistoryOffset(0);
    } catch (err: any) {
      console.error('[SearchView] Chat error:', err);
      const message = err?.message || 'No se pudo obtener respuesta.';
      setTurns((prev) => {
        const updated = [...prev];
        updated[updated.length - 1] = {
          query,
          error: message,
        };
        return updated;
      });
    }
  }

  async function handleSelectConversation(item: any) {
    if (item.id === conversationId) return;
    try {
      const messages = await apiClient.get<Message[]>(`/conversations/${item.id}/messages`);
      // Bind chat to the document this conversation belongs to.
      const docId = item.document_id || item.document?.id || '';
      selectingHistoryRef.current = true;
      setSelectedDocId(docId);
      setConversationId(item.id);
      setTurns(turnsFromMessages(messages));
    } catch (err) {
      console.error('[SearchView] load history error', err);
    }
  }

  function handleNewChat() {
    selectingHistoryRef.current = false;
    setConversationId(null);
    setTurns([]);
    setInput('');
  }

  const hasMoreHistory = historyItems.length < historyTotal;

  return (
    <div className="mx-auto flex h-full max-w-6xl gap-6">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="mb-4 space-y-2 border-b pb-4">
          <label className="text-sm font-medium">Documento a consultar</label>
          <Select value={selectedDocId} onValueChange={setSelectedDocId} disabled={docsLoading || visibleDocs.length === 0}>
            <SelectTrigger>
              <SelectValue placeholder={docsLoading ? 'Cargando documentos...' : 'Selecciona un documento'} />
            </SelectTrigger>
            <SelectContent>
              {visibleDocs.map((d) => (
                <SelectItem key={d.id} value={d.id}>
                  {d.preference?.is_pinned ? '★ ' : ''}{d.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {!docsLoading && visibleDocs.length === 0 && (
            <p className="text-xs text-muted-foreground">No tienes documentos asignados.</p>
          )}
          {selectedDoc && (
            <p className="text-xs text-muted-foreground">Consultando: <span className="font-medium">{selectedDoc.title}</span></p>
          )}
          {!selectedDoc && selectedDocId && (
            <p className="text-xs text-muted-foreground">Documento del chat no disponible para consultar.</p>
          )}
        </div>

        <ScrollArea className="flex-1 pr-4">
          {!selectedDocId && (
            <p className="mt-12 text-center text-sm text-muted-foreground">
              Selecciona un documento para consultar.
            </p>
          )}
          {selectedDocId && turns.length === 0 && (
            <p className="mt-12 text-center text-sm text-muted-foreground">
              Escribe tu consulta sobre el documento seleccionado.
            </p>
          )}
          <div className="space-y-6 pb-4">
            {turns.map((turn, i) => (
              <div key={i} className="space-y-4" ref={i === turns.length - 1 ? scrollRef : null}>
                {turn.query ? <ChatBubble role="user">{turn.query}</ChatBubble> : null}
                <ChatBubble role="assistant">
                  {turn.error && <p className="text-destructive">{turn.error}</p>}
                  {turn.response && (
                    <div
                      className="whitespace-pre-wrap text-sm leading-relaxed"
                      dangerouslySetInnerHTML={{
                        __html: renderSimpleMarkdown(
                          turn.response.synthesizedResponse || 'No pude generar una respuesta.',
                        ),
                      }}
                    />
                  )}
                  {!turn.response && !turn.error && (
                    <span className="text-muted-foreground">Pensando…</span>
                  )}
                </ChatBubble>
              </div>
            ))}
          </div>
        </ScrollArea>
        <form onSubmit={handleSubmit} className="flex gap-2 border-t pt-4">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={canChat ? 'Escribe tu pregunta aquí...' : 'Selecciona un documento para consultar'}
            disabled={chat.isPending || !canChat}
          />
          <Button type="submit" size="icon" disabled={chat.isPending || !input.trim() || !canChat}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>

      <aside className="flex w-72 shrink-0 flex-col border-l pl-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Historial</h2>
          {selectedDocId && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={handleNewChat}
            >
              Nuevo chat
            </Button>
          )}
        </div>
        {historyItems.length === 0 && !historyFetching && (
          <p className="text-xs text-muted-foreground">Aún no hay chats en tu historial.</p>
        )}
        <div className="flex-1 space-y-2 overflow-y-auto pr-1">
          {historyItems.map((c) => {
            const active = c.id === conversationId;
            const preview = c.lastMessage?.content?.trim() || 'Conversación';
            const when = c.created_at ? format(new Date(c.created_at), 'dd MMM, HH:mm') : '';
            const docTitle = c.document?.title || 'Documento';
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => handleSelectConversation(c)}
                className={`w-full rounded-md border px-3 py-2 text-left text-xs transition-colors ${active ? 'bg-secondary' : 'bg-background hover:bg-accent'}`}
              >
                <div className="mb-1 truncate text-[11px] text-muted-foreground">{docTitle}</div>
                <div className="line-clamp-2 font-medium text-foreground">{preview}</div>
                <div className="mt-1 text-muted-foreground">{when}</div>
              </button>
            );
          })}
        </div>
        {hasMoreHistory && (
          <Button
            variant="outline"
            size="sm"
            className="mt-3 w-full"
            onClick={() => setHistoryOffset((o) => o + PAGE_SIZE)}
            disabled={historyFetching}
          >
            {historyFetching ? 'Cargando...' : 'Ver más'}
          </Button>
        )}
      </aside>
    </div>
  );
}
