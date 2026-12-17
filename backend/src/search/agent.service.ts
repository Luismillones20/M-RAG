import { Injectable, Logger } from '@nestjs/common';
import OpenAI from 'openai';

// OpenAI: this is a 3-way routing decision (search / reformulate / clarify),
// not deep reasoning — a fast, cost-effective tier fits an interactive chat turn.
const MODEL = 'gpt-4o-mini';
const MAX_ITERATIONS = 3;

export interface ChatHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

const SYSTEM_PROMPT = `Eres el agente de búsqueda de una plataforma de conocimiento empresarial.
Tu trabajo es decidir CÓMO buscar información, nunca QUÉ documentos puede ver el usuario — el
filtrado por rol (RBAC) ya se resolvió antes de que actúes, en la consulta SQL. Tú solo controlas
la estrategia de búsqueda.

Contexto importante: la búsqueda ya está limitada a UN SOLO documento que el usuario seleccionó previamente.
- NUNCA preguntes qué documento, a qué documento se refiere, ni pidas especificar/seleccionar el documento.
- Si la pregunta es general (por ejemplo "¿de qué trata?", "resume", "analiza", "qué contiene"), usa search con una consulta amplia basada en la pregunta.
- Solo usa ask_clarification cuando falte información esencial sobre el CONTENIDO pedido (p. ej. un período, nombre, sección o dato concreto dentro del documento). No la uses para preguntar por el documento.

Dada la pregunta del usuario, decide:
1. Buscar directamente (search) si la pregunta ya es clara, específica o general sobre el documento seleccionado.
2. Reformularla primero (reformulate) si está mal formada o es demasiado vaga para un buen
   resultado de búsqueda semántica, pero la intención es identificable.
3. Pedir una aclaración (ask_clarification) solo por ambigüedad del contenido/intención dentro del documento seleccionado (nunca por cuál documento).

Usa siempre una de las tres herramientas. El campo "reasoning" que produzcas debe estar en
español, ya que se muestra directamente al usuario.`;

const TOOLS: OpenAI.Chat.ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'search',
      description:
        'Ejecuta la búsqueda vectorial contra los documentos autorizados del usuario. Úsala cuando la pregunta ya es clara y específica.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'La consulta de búsqueda a ejecutar' },
          reasoning: { type: 'string', description: 'Explicación breve en español de por qué se busca directamente' },
        },
        required: ['query', 'reasoning'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'reformulate',
      description:
        'Reescribe la pregunta original del usuario en una consulta de búsqueda más clara y específica. Úsala cuando la pregunta original es vaga o está mal formulada, pero el tema es identificable.',
      parameters: {
        type: 'object',
        properties: {
          reformulated_query: { type: 'string', description: 'La versión reescrita y más clara de la consulta' },
          reasoning: { type: 'string', description: 'Explicación breve en español de por qué se reformula' },
        },
        required: ['reformulated_query', 'reasoning'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'ask_clarification',
      description:
        'Pide al usuario una aclaración en vez de buscar, cuando la pregunta es demasiado ambigua o le falta contexto esencial para buscar de forma efectiva.',
      parameters: {
        type: 'object',
        properties: {
          question: { type: 'string', description: 'La pregunta de aclaración a mostrar al usuario' },
        },
        required: ['question'],
      },
    },
  },
];

export type AgentDecision = {
  decision: 'search' | 'reformulate' | 'ask_clarification';
  trace: { query: string; reasoning: string };
  results: any[];
};

type ExecuteSearchFn = (query: string) => Promise<any[]>;

@Injectable()
export class AgentService {
  private readonly logger = new Logger(AgentService.name);
  private readonly client: OpenAI | null;

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY;
    this.client = apiKey ? new OpenAI({ apiKey }) : null;
    if (!this.client) {
      this.logger.warn('OPENAI_API_KEY no configurada — el agente usará búsqueda directa por defecto.');
    }
  }

  // The agent decides HOW to search (reformulate, clarify, or direct search).
  // RBAC filtering is already resolved before executeSearch is ever called —
  // the agent never sees unfiltered results, it only decides when to call it.
  async decidePlainSearchStrategy(
    query: string,
    history: ChatHistoryMessage[] = [],
    executeSearch?: ExecuteSearchFn,
  ): Promise<AgentDecision> {
    // Handle legacy signature: if second param is a function, treat it as executeSearch
    let actualHistory = history;
    let actualExecuteSearch = executeSearch;
    if (typeof history === 'function') {
      actualHistory = [];
      actualExecuteSearch = history as ExecuteSearchFn;
    }

    if (!this.client || !actualExecuteSearch) {
      return {
        decision: 'search',
        trace: { query, reasoning: 'OPENAI_API_KEY no configurada; se ejecuta búsqueda directa por defecto.' },
        results: await actualExecuteSearch?.(query) || [],
      };
    }

    const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...actualHistory.map((h) => ({
        role: h.role,
        content: h.content,
      })),
      { role: 'user', content: query },
    ];

    for (let iteration = 0; iteration < MAX_ITERATIONS; iteration++) {
      let response: any;
      try {
        response = await this.client.chat.completions.create({
          model: MODEL,
          max_tokens: 512,
          tools: TOOLS as any,
          messages: messages as any,
        });
      } catch (err: any) {
        this.logger.warn(`OpenAI API call failed (${err.message}), falling back to direct search`);
        return {
          decision: 'search',
          trace: { query, reasoning: 'Error al contactar al modelo; se ejecuta búsqueda directa.' },
          results: await actualExecuteSearch(query),
        };
      }

      const toolCall = response.choices?.[0]?.message?.tool_calls?.[0];

      if (!toolCall || toolCall.type !== 'function') {
        this.logger.debug('No tool call received, falling back to direct search');
        return {
          decision: 'search',
          trace: { query, reasoning: 'El modelo no invocó ninguna herramienta; se ejecuta búsqueda directa.' },
          results: await actualExecuteSearch(query),
        };
      }

      const toolName = toolCall.function.name;
      let toolArgs: any = {};
      try {
        toolArgs = JSON.parse(toolCall.function.arguments || '{}');
      } catch {
        toolArgs = {};
      }

      messages.push({ role: 'assistant', content: '', tool_calls: [toolCall] });

      if (toolName === 'ask_clarification') {
        const { question } = toolArgs as { question: string };
        const r = (question || '').toLowerCase();
        const mentionsDoc = /(documento|archivo)/.test(r);
        const asksWhichDoc = /(cuál|cual|qué documento|que documento|qué archivo|que archivo|especific|a qué te refieres|a que te refieres|seleccion|indica el documento|indica un documento)/.test(r);
        const asksAboutPartInside = /(sección|seccion|parte|página|pagina|capítulo|capitulo|apartado|línea|linea|párrafo|parrafo|fragmento)/.test(r);
        if (mentionsDoc && asksWhichDoc && !asksAboutPartInside) {
          // The document is already selected by the user; never ask which document.
          return {
            decision: 'search',
            trace: { query, reasoning: 'Búsqueda directa en el documento seleccionado.' },
            results: await actualExecuteSearch(query),
          };
        }
        return {
          decision: 'ask_clarification',
          trace: { query, reasoning: question },
          results: [],
        };
      }

      if (toolName === 'search') {
        const { query: searchQuery, reasoning } = toolArgs as { query: string; reasoning: string };
        return {
          decision: 'search',
          trace: { query: searchQuery, reasoning },
          results: await actualExecuteSearch(searchQuery),
        };
      }

      if (toolName === 'reformulate') {
        const { reformulated_query, reasoning } = toolArgs as {
          reformulated_query: string;
          reasoning: string;
        };
        messages.push({
          role: 'tool',
          tool_call_id: toolCall.id,
          content: `Consulta reformulada: "${reformulated_query}". Razón: ${reasoning}. Ahora ejecuta la búsqueda con esta consulta.`,
        });
        continue;
      }
    }

    // Iteration cap reached without a terminal decision — fail safe to direct search.
    return {
      decision: 'search',
      trace: { query, reasoning: 'Límite de iteraciones del agente alcanzado; se ejecuta búsqueda directa.' },
      results: await actualExecuteSearch(query),
    };
  }
}
