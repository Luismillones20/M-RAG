import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class IngestionService {
  constructor(
    @InjectQueue('document-ingestion') private queue: Queue,
  ) {}

  async queueDocumentForIngestion(documentId: string, filePath: string) {
    await this.queue.add('process-document', {
      documentId,
      filePath,
    });
  }
}
