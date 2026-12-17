import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { Document } from './document.entity';

@Entity('chunks')
@Index(['document_id'])
export class Chunk extends BaseEntity {
  @Column({ type: 'uuid' })
  document_id!: string;

  @Column({ type: 'text' })
  content!: string;

  @Column({ type: 'integer', nullable: true })
  page_number?: number;

  @Column({ type: 'integer', nullable: true })
  chunk_number?: number;

  @Column({ type: 'vector', length: 1536, nullable: true })
  embedding?: any;

  @ManyToOne(() => Document, (doc) => doc.chunks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'document_id' })
  document!: Document;
}
