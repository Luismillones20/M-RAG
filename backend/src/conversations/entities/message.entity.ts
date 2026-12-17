import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { Conversation } from './conversation.entity';

@Entity('messages')
@Index(['conversation_id'])
export class Message extends BaseEntity {
  @Column({ type: 'uuid' })
  conversation_id!: string;

  @Column({ type: 'varchar', length: 50 })
  role!: 'user' | 'assistant';

  @Column({ type: 'text' })
  content!: string;

  @Column({ type: 'uuid', array: true, default: () => 'array[]::uuid[]' })
  used_chunk_ids!: string[];

  @ManyToOne(() => Conversation, (conv) => conv.messages, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'conversation_id' })
  conversation!: Conversation;
}
