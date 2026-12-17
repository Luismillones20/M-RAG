import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { AuthModule } from './auth/auth.module';
import { CompaniesModule } from './companies/companies.module';
import { UsersModule } from './users/users.module';
import { DocumentsModule } from './documents/documents.module';
import { IngestionModule } from './ingestion/ingestion.module';
import { SearchModule } from './search/search.module';
import { ConversationsModule } from './conversations/conversations.module';
import { AuditModule } from './audit/audit.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { StorageModule } from './common/storage/storage.module';

// Entities
import { Company } from './companies/entities/company.entity';
import { User } from './users/entities/user.entity';
import { Role } from './users/entities/role.entity';
import { Document } from './documents/entities/document.entity';
import { Chunk } from './documents/entities/chunk.entity';
import { DocumentPermission } from './documents/entities/document-permission.entity';
import { UserDocumentPreference } from './documents/entities/user-document-preference.entity';
import { Conversation } from './conversations/entities/conversation.entity';
import { Message } from './conversations/entities/message.entity';
import { AuditLog } from './audit/entities/audit-log.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DATABASE_HOST || 'localhost',
      port: parseInt(process.env.DATABASE_PORT || '5432'),
      username: process.env.DATABASE_USER || 'project3user',
      password: process.env.DATABASE_PASSWORD || 'project3password',
      database: process.env.DATABASE_NAME || 'project3_db',
      entities: [
        Company,
        User,
        Role,
        Document,
        Chunk,
        DocumentPermission,
        UserDocumentPreference,
        Conversation,
        Message,
        AuditLog,
      ],
      synchronize: false,
      logging: process.env.NODE_ENV === 'development',
    }),
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
      },
    }),
    StorageModule,
    AuthModule,
    CompaniesModule,
    UsersModule,
    DocumentsModule,
    IngestionModule,
    SearchModule,
    ConversationsModule,
    AuditModule,
    DashboardModule,
  ],
})
export class AppModule {}
