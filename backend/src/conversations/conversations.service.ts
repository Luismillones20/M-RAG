import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Conversation } from './entities/conversation.entity';
import { Message } from './entities/message.entity';

@Injectable()
export class ConversationsService {
  constructor(
    @InjectRepository(Conversation)
    private conversationsRepository: Repository<Conversation>,
    @InjectRepository(Message)
    private messagesRepository: Repository<Message>,
  ) {}

  async create(userId: string, companyId: string, title?: string, documentId?: string) {
    const conversation = this.conversationsRepository.create({
      user_id: userId,
      company_id: companyId,
      title,
      document_id: documentId ?? null,
    });
    return this.conversationsRepository.save(conversation);
  }

  async findByUser(userId: string, companyId: string) {
    return this.conversationsRepository.find({
      where: { user_id: userId, company_id: companyId },
      order: { created_at: 'DESC' },
      relations: ['messages'],
    });
  }

  async listForUser(
    userId: string,
    companyId: string,
    documentId?: string,
    limit = 10,
    offset = 0,
  ) {
    const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 50);
    const safeOffset = Math.max(Number(offset) || 0, 0);
    const where: any = { user_id: userId, company_id: companyId };
    if (documentId) where.document_id = documentId;

    const [items, total] = await this.conversationsRepository.findAndCount({
      where,
      order: { created_at: 'DESC' }, // LIFO: newest first
      take: safeLimit,
      skip: safeOffset,
      relations: ['document'],
    });

    // attach a lightweight preview (last message) for display
    const withPreview = await Promise.all(
      items.map(async (c) => {
        const last = await this.messagesRepository.findOne({
          where: { conversation_id: c.id },
          order: { created_at: 'DESC' },
        });
        return {
          ...c,
          lastMessage: last
            ? { role: last.role, content: last.content, created_at: last.created_at }
            : null,
        };
      }),
    );

    return { items: withPreview, total, limit: safeLimit, offset: safeOffset };
  }

  async addMessage(
    conversationId: string,
    role: 'user' | 'assistant',
    content: string,
    usedChunkIds: string[] = [],
  ) {
    const message = this.messagesRepository.create({
      conversation_id: conversationId,
      role,
      content,
      used_chunk_ids: usedChunkIds,
    });
    return this.messagesRepository.save(message);
  }

  async getMessages(conversationId: string) {
    return this.messagesRepository.find({
      where: { conversation_id: conversationId },
      order: { created_at: 'ASC' },
    });
  }

  async findLatest(userId: string, companyId: string, documentId?: string) {
    const where: any = { user_id: userId, company_id: companyId };
    if (documentId) where.document_id = documentId;
    return this.conversationsRepository.findOne({
      where,
      order: { created_at: 'DESC' },
    });
  }

  async getOrCreateLatest(userId: string, companyId: string, documentId?: string) {
    let conversation = await this.findLatest(userId, companyId, documentId);
    if (!conversation) {
      conversation = await this.create(userId, companyId, undefined, documentId);
    }
    return conversation;
  }

  async findByIdForUser(id: string, userId: string, companyId: string) {
    return this.conversationsRepository.findOne({
      where: { id, user_id: userId, company_id: companyId },
      relations: ['document'],
    });
  }
}
