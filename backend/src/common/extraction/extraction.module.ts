import { Module } from '@nestjs/common';
import { TextExtractionService } from './text-extraction.service';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [StorageModule],
  providers: [TextExtractionService],
  exports: [TextExtractionService, StorageModule],
})
export class ExtractionModule {}
