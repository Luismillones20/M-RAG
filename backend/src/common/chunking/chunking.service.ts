import { Injectable, Logger } from '@nestjs/common';

export interface Chunk {
  content: string;
  pageNumber?: number;
  chunkNumber: number;
}

@Injectable()
export class ChunkingService {
  private logger = new Logger(ChunkingService.name);
  private readonly MAX_CHUNK_SIZE = 1200;
  private readonly OVERSIZED_CHUNK_SIZE = 500;
  private readonly OVERSIZED_OVERLAP = 50;

  chunkText(text: string, pageNumber?: number): Chunk[] {
    if (!text || text.length === 0) {
      return [];
    }

    const paragraphs = this.splitIntoParagraphs(text);
    const chunks = this.packParagraphsIntoChunks(paragraphs);

    this.logger.debug(
      `Chunked text into ${chunks.length} chunks from ${paragraphs.length} paragraphs (page ${pageNumber || 'unknown'})`,
    );
    return chunks.map((content, idx) => ({
      content,
      pageNumber,
      chunkNumber: idx,
    }));
  }

  private splitIntoParagraphs(text: string): string[] {
    return text
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter((p) => p.length > 0);
  }

  private packParagraphsIntoChunks(paragraphs: string[]): string[] {
    const chunks: string[] = [];
    let currentChunk = '';

    for (const paragraph of paragraphs) {
      if (paragraph.length > this.MAX_CHUNK_SIZE) {
        if (currentChunk) {
          chunks.push(currentChunk.trim());
          currentChunk = '';
        }
        const oversizedChunks = this.splitOversized(paragraph);
        chunks.push(...oversizedChunks);
      } else if ((currentChunk + '\n\n' + paragraph).length > this.MAX_CHUNK_SIZE) {
        if (currentChunk) {
          chunks.push(currentChunk.trim());
        }
        currentChunk = paragraph;
      } else {
        currentChunk += (currentChunk ? '\n\n' : '') + paragraph;
      }
    }

    if (currentChunk) {
      chunks.push(currentChunk.trim());
    }

    return chunks;
  }

  private splitOversized(text: string): string[] {
    if (text.length <= this.MAX_CHUNK_SIZE) {
      return [text];
    }

    const chunks: string[] = [];
    for (let i = 0; i < text.length; i += this.OVERSIZED_CHUNK_SIZE - this.OVERSIZED_OVERLAP) {
      const end = Math.min(i + this.OVERSIZED_CHUNK_SIZE, text.length);
      const chunk = text.substring(i, end).trim();
      if (chunk.length > 0) {
        chunks.push(chunk);
      }
      if (end === text.length) break;
    }
    return chunks;
  }

  chunkMultiplePages(
    pages: Array<{ text: string; pageNumber: number }>,
  ): Chunk[] {
    const allChunks: Chunk[] = [];

    for (const page of pages) {
      const pageChunks = this.chunkText(page.text, page.pageNumber);
      allChunks.push(...pageChunks);
    }

    return allChunks;
  }
}
