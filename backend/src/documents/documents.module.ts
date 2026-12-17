import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocumentsService } from './documents.service';
import { DocumentsController } from './documents.controller';
import { Document } from './entities/document.entity';
import { Chunk } from './entities/chunk.entity';
import { DocumentPermission } from './entities/document-permission.entity';
import { UserDocumentPreference } from './entities/user-document-preference.entity';
import { StorageModule } from '@common/storage/storage.module';
import { IngestionModule } from '@ingestion/ingestion.module';
import { User } from '@users/entities/user.entity';
import { Role } from '@users/entities/role.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Document, Chunk, DocumentPermission, UserDocumentPreference, User, Role]),
    StorageModule,
    IngestionModule,
  ],
  providers: [DocumentsService],
  controllers: [DocumentsController],
  exports: [DocumentsService],
})
export class DocumentsModule {}
