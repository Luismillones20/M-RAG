import { Injectable, Logger } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { DataSource } from 'typeorm';
import { TextExtractionService } from '@common/extraction/text-extraction.service';
import { ChunkingService } from '@common/chunking/chunking.service';
import { EmbeddingsService } from '@common/embeddings/embeddings.service';

@Processor('document-ingestion')
@Injectable()
export class IngestionProcessor extends WorkerHost {
  private logger = new Logger(IngestionProcessor.name);

  constructor(
    private textExtraction: TextExtractionService,
    private chunking: ChunkingService,
    private embeddings: EmbeddingsService,
    private dataSource: DataSource,
  ) {
    super();
  }

  async process(job: Job): Promise<any> {
    const { documentId, filePath } = job.data;

    this.logger.log(`[INDEXING] 🔵 Starting indexation: Document=${documentId}`);

    try {
      // 1. Extract text from file
      this.logger.log(`[INDEXING] 📄 Step 1: Extracting text from ${filePath}...`);
      let text: string;
      try {
        text = await this.textExtraction.extractTextFromPdf(filePath);
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        this.logger.warn(`[INDEXING] ⚠️  Step 1 failed: ${msg}`);
        await this.updateDocumentError(documentId, msg);
        throw error;
      }

      if (!text || !text.trim()) {
        const errorMsg = 'PDF sin texto legible.';
        this.logger.warn(`[INDEXING] ⚠️  Step 1: ${errorMsg}`);
        await this.updateDocumentError(documentId, errorMsg);
        throw new Error(errorMsg);
      }

      this.logger.log(`[INDEXING] ✅ Step 1 OK: Extracted ${text.length} characters`);

      // 2. Chunk the text
      this.logger.log(`[INDEXING] ✂️  Step 2: Chunking text...`);
      const chunks = this.chunking.chunkText(text);
      this.logger.log(`[INDEXING] ✅ Step 2 OK: Created ${chunks.length} chunks`);

      // 3. Generate embeddings
      this.logger.log(`[INDEXING] 🧠 Step 3: Generating ${chunks.length} embeddings...`);
      const chunkContents = chunks.map((c) => c.content);
      let embeddings: number[][];
      try {
        embeddings = await this.embeddings.generateBatchEmbeddings(chunkContents);
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        throw new Error(detail || 'Error al generar embeddings.');
      }
      this.logger.log(`[INDEXING] ✅ Step 3 OK: Generated ${embeddings.length} embeddings`);

      // 4. Store embeddings in pgvector
      this.logger.log(`[INDEXING] 💾 Step 4: Storing in database...`);
      try {
        await this.storeChunks(documentId, chunks, embeddings);
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        throw new Error('Error al guardar indexación.');
      }
      this.logger.log(`[INDEXING] ✅ Step 4 OK: Stored ${chunks.length} chunks`);

      // 5. Update document indexed_at timestamp
      this.logger.log(`[INDEXING] 🔔 Step 5: Marking as indexed...`);
      try {
        await this.updateDocumentIndexed(documentId);
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        throw new Error('Error al actualizar estado.');
      }
      this.logger.log(`[INDEXING] ✅ Step 5 OK: Document marked as indexed`);

      this.logger.log(`[INDEXING] 🟢 INDEXATION COMPLETE: Document=${documentId}, Chunks=${chunks.length}`);
      return { success: true, documentId, chunkCount: chunks.length };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      const errorStack = error instanceof Error ? error.stack : '';
      this.logger.error(`[INDEXING] 🔴 FAILED: ${errorMessage}`);
      this.logger.error(`[INDEXING] Stack:\n${errorStack}`);
      await this.updateDocumentError(documentId, errorMessage);
      throw error;
    }
  }

  private async storeChunks(
    documentId: string,
    chunks: Array<{ content: string; chunkNumber: number }>,
    embeddings: number[][],
  ): Promise<void> {
    const query = `
      INSERT INTO chunks (id, document_id, content, chunk_number, embedding, created_at, updated_at)
      VALUES (gen_random_uuid(), $1, $2, $3, $4::vector, NOW(), NOW())
    `;

    for (let i = 0; i < chunks.length; i++) {
      await this.dataSource.query(query, [
        documentId,
        chunks[i].content,
        chunks[i].chunkNumber,
        JSON.stringify(embeddings[i]),
      ]);
    }
  }

  private async updateDocumentIndexed(documentId: string): Promise<void> {
    await this.dataSource.query(
      'UPDATE documents SET indexed_at = NOW() WHERE id = $1',
      [documentId],
    );
  }

  private async updateDocumentError(documentId: string, error: string): Promise<void> {
    await this.dataSource.query(
      'UPDATE documents SET indexing_error = $1 WHERE id = $2',
      [error, documentId],
    );
  }
}

