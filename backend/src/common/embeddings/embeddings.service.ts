import { Injectable, Logger } from '@nestjs/common';
import OpenAI from 'openai';

// text-embedding-3-small defaults to 1536 dimensions, matching the existing
// pgvector column (chunks.embedding vector(1536)) — no DB migration needed.
const MODEL = 'text-embedding-3-small';

@Injectable()
export class EmbeddingsService {
  private client: OpenAI | null;
  private logger = new Logger(EmbeddingsService.name);

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY;
    this.client = apiKey ? new OpenAI({ apiKey }) : null;
    if (!this.client) {
      this.logger.warn('OPENAI_API_KEY no configurada — no se podrán generar embeddings reales.');
    }
  }

  async generateEmbedding(text: string): Promise<number[]> {
    if (!this.client) {
      throw new Error('Clave de OpenAI no configurada.');
    }
    try {
      const result = await this.client.embeddings.create({ model: MODEL, input: text });
      return result.data[0].embedding;
    } catch (error: any) {
      const detail = error?.message || String(error);
      this.logger.error(`OpenAI Embeddings failed: ${detail}`);
      throw new Error(this.humanizeOpenAiError(detail));
    }
  }

  async generateBatchEmbeddings(texts: string[]): Promise<number[][]> {
    if (!this.client) {
      throw new Error('Clave de OpenAI no configurada.');
    }
    try {
      // OpenAI accepts an array in a single call and returns embeddings in the same order.
      const result = await this.client.embeddings.create({ model: MODEL, input: texts });
      return result.data.map((d) => d.embedding);
    } catch (error: any) {
      const detail = error?.message || String(error);
      this.logger.error(`OpenAI Embeddings failed: ${detail}`);
      throw new Error(this.humanizeOpenAiError(detail));
    }
  }

  private humanizeOpenAiError(detail: string): string {
    const lower = detail.toLowerCase();
    if (lower.includes('incorrect api key') || lower.includes('invalid api key') || lower.includes('401')) {
      return 'Clave de OpenAI inválida.';
    }
    if (lower.includes('insufficient_quota') || lower.includes('quota') || lower.includes('billing')) {
      return 'Sin cuota de OpenAI.';
    }
    if (lower.includes('rate limit') || lower.includes('429')) {
      return 'Límite de OpenAI excedido.';
    }
    if (lower.includes('timeout') || lower.includes('timed out') || lower.includes('econn') || lower.includes('enotfound') || lower.includes('network')) {
      return 'Sin conexión con OpenAI.';
    }
    return 'Error al generar embeddings.';
  }
}
