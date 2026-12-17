import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import OpenAI from 'openai';
import { AgentService } from './agent.service';
import { EmbeddingsService } from '@common/embeddings/embeddings.service';

export interface SearchResult {
  id: string;
  content: string;
  document_id: string;
  distance: number;
}

export interface ChatHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AgentTraceInfo {
  decision: 'search' | 'reformulate' | 'ask_clarification';
  query?: string;
  reasoning: string;
}

const MAX_HISTORY_MESSAGES = 6;

@Injectable()
export class SearchService {
  private logger = new Logger(SearchService.name);
  private openaiClient: OpenAI | null;

  constructor(
    private readonly agentService: AgentService,
    private readonly embeddingsService: EmbeddingsService,
    private readonly dataSource: DataSource,
  ) {
    const apiKey = process.env.OPENAI_API_KEY;
    this.openaiClient = apiKey ? new OpenAI({ apiKey }) : null;
    if (!this.openaiClient) {
      this.logger.warn('OPENAI_API_KEY no configurada — la síntesis de respuestas no estará disponible');
    }
  }

  async search(
    query: string,
    userId: string,
    roleId: string,
    companyId: string,
    documentId: string,
    history: ChatHistoryMessage[] = [],
  ) {
    // Step 1: RBAC filter is resolved in the base query (see CLAUDE.md) — bound
    // here so the agent can only trigger search, never construct or bypass the
    // SQL WHERE clause that enforces role_id/company_id/is_latest/document.
    const executeSearch = (q: string) => this.vectorSearch(q, roleId, companyId, documentId);

    // Step 2: Agent decides how to search (reformulate, clarify, or direct
    // search) and, if it decides to search, calls executeSearch itself — so a
    // reformulated query actually gets searched instead of the raw one.
    const agentDecision = await this.agentService.decidePlainSearchStrategy(
      query,
      history,
      executeSearch,
    );

    // Step 3: Re-rank results (if applicable)
    const rerankedResults = this.rerankResults(agentDecision.results);

    // Step 4: Return to controller (audit will log async)
    return {
      results: rerankedResults,
      agent_trace: { decision: agentDecision.decision, ...agentDecision.trace },
    };
  }

  private async vectorSearch(query: string, roleId: string, companyId: string, documentId: string): Promise<SearchResult[]> {
    try {
      // 1. Generate embedding for the query
      this.logger.debug(`Generating embedding for query: "${query}"`);
      const queryEmbedding = await this.embeddingsService.generateEmbedding(query);

      // 2. Convert array to pgvector format (comma-separated string within brackets)
      const embeddingStr = `[${queryEmbedding.join(',')}]`;

      // 3. Vector search with RBAC + multi-tenant + selected-document filter in WHERE clause
      //    (RBAC is enforced in SQL, never as post-filter; agent never decides access.)
      const results = await this.dataSource.query(
        `
        SELECT
          c.id,
          c.content,
          c.document_id,
          c.embedding <-> $1::vector AS distance
        FROM chunks c
        JOIN documents d ON d.id = c.document_id
        JOIN document_permissions dp ON dp.document_id = d.id
        WHERE dp.role_id = $2
          AND d.company_id = $3
          AND d.is_latest = true
          AND d.id = $4
          AND d.indexed_at IS NOT NULL
          AND d.indexing_error IS NULL
        ORDER BY distance ASC
        LIMIT 10
        `,
        [embeddingStr, roleId, companyId, documentId],
      );

      this.logger.debug(`Vector search returned ${results.length} results`);
      return results;
    } catch (error) {
      this.logger.error(`Error in vector search: ${error}`);
      throw error;
    }
  }

  private rerankResults(results: SearchResult[]): SearchResult[] {
    // For now, just return results as-is (already ordered by distance from pgvector)
    // In future, could use a cross-encoder or other re-ranking strategy
    return results;
  }

  async synthesizeResponse(
    query: string,
    chunks: SearchResult[],
    history: ChatHistoryMessage[] = [],
    agentTrace?: AgentTraceInfo,
  ): Promise<string> {
    // The agent asked for clarification: return its question directly.
    if (agentTrace?.decision === 'ask_clarification' && agentTrace.reasoning) {
      return agentTrace.reasoning.trim();
    }

    if (chunks.length === 0) {
      return 'No encuentro información sobre eso en el documento seleccionado. Prueba reformular la pregunta con un tema o dato presente en el documento.';
    }

    if (!this.openaiClient) {
      this.logger.warn('No se pudo sintetizar la respuesta porque OPENAI_API_KEY no está configurada.');
      return 'No pude generar una respuesta en este momento. Por favor, inténtalo nuevamente más tarde.';
    }

    try {
      // Context is passed to the model internally; never expose chunk counts/IDs to the user.
      const context = chunks
        .map((chunk) => chunk.content.trim())
        .filter(Boolean)
        .join('\n\n---\n\n');

      const trimmedHistory = history.slice(-MAX_HISTORY_MESSAGES);
      const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
        {
          role: 'system',
          content:
            'Eres un asistente interno de conocimiento empresarial. ' +
            'Respondes SOLO sobre el documento seleccionado por el usuario, usando únicamente el contexto proporcionado. ' +
            'Reglas: ' +
            '1) Usa solo la información del contexto; no inventes ni uses conocimiento externo. ' +
            '2) Si la pregunta pide comparar, recomendar u opinar sobre temas/entidades no presentes en el contexto (por ejemplo otras universidades), no lo hagas: aclara brevemente que solo puedes responder con lo que dice el documento y ofrece lo relevante que sí aparece en el contexto. ' +
            '3) Si el contexto no contiene información suficiente, dilo con transparencia y sugiere qué dato del documento consultar. ' +
            '4) Mantén la conversación centrada en el documento seleccionado, aunque el usuario cambie de tema. ' +
            '5) No menciones fragmentos, fuentes internas, identificadores, puntuaciones ni el proceso de recuperación; responde directamente, en español, de forma clara y profesional.',
        },
        ...trimmedHistory.map((h) => ({
          role: h.role as 'user' | 'assistant',
          content: h.content,
        })),
        {
          role: 'user',
          content:
            `Documento seleccionado (contexto interno, no lo menciones):\n${context}\n\n` +
            `Pregunta del usuario: ${query}`,
        },
      ];

      const response = await this.openaiClient.chat.completions.create({
        model: 'gpt-4o-mini',
        max_tokens: 1024,
        messages,
      });

      const synthesized = response.choices[0]?.message?.content?.trim() || '';
      return synthesized || 'No pude generar una respuesta en este momento. Por favor, inténtalo nuevamente.';
    } catch (error) {
      this.logger.error(`Error synthesizing response with OpenAI: ${error}`);
      return 'No pude generar una respuesta en este momento. Por favor, inténtalo nuevamente más tarde.';
    }
  }
}
