import { Entity, Column, ManyToOne, OneToMany, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { User } from '../../users/entities/user.entity';
import { Company } from '../../companies/entities/company.entity';
import { Document } from '../../documents/entities/document.entity';
import { Message } from './message.entity';

@Entity('conversations')
@Index(['user_id', 'company_id'])
export class Conversation extends BaseEntity {
  @Column({ type: 'uuid' })
  user_id!: string;

  @Column({ type: 'uuid' })
  company_id!: string;

  @Column({ type: 'uuid', nullable: true })
  document_id?: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  title?: string;

  @ManyToOne(() => User, (user) => user.conversations, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @ManyToOne(() => Company, (company) => company.conversations, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'company_id' })
  company!: Company;

  @ManyToOne(() => Document, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'document_id' })
  document?: Document;

  @OneToMany(() => Message, (msg) => msg.conversation)
  messages!: Message[];
}
