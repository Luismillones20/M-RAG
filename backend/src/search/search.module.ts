import { Module } from '@nestjs/common';
import { SearchService } from './search.service';
import { SearchController } from './search.controller';
import { AgentService } from './agent.service';
import { AuditModule } from '../audit/audit.module';
import { ConversationsModule } from '../conversations/conversations.module';
import { EmbeddingsService } from '@common/embeddings/embeddings.service';

@Module({
  imports: [AuditModule, ConversationsModule],
  controllers: [SearchController],
  providers: [SearchService, AgentService, EmbeddingsService],
  exports: [SearchService],
})
export class SearchModule {}
