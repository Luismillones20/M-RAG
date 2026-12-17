import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { IngestionService } from './ingestion.service';
import { IngestionProcessor } from './ingestion.processor';
import { EmbeddingsService } from '@common/embeddings/embeddings.service';
import { ExtractionModule } from '@common/extraction/extraction.module';
import { ChunkingModule } from '@common/chunking/chunking.module';
import { StorageModule } from '@common/storage/storage.module';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'document-ingestion',
    }),
    StorageModule,
    ExtractionModule,
    ChunkingModule,
  ],
  providers: [
    IngestionService,
    IngestionProcessor,
    EmbeddingsService,
  ],
  exports: [IngestionService],
})
export class IngestionModule {}
