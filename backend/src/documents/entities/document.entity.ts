import {
  Entity,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { Company } from '../../companies/entities/company.entity';
import { User } from '../../users/entities/user.entity';
import { Chunk } from './chunk.entity';
import { DocumentPermission } from './document-permission.entity';

@Entity('documents')
@Index(['company_id', 'is_latest'])
export class Document extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id!: string;

  @Column({ type: 'varchar', length: 255 })
  title!: string;

  @Column({ type: 'varchar', length: 500 })
  file_path!: string;

  @Column({ type: 'bigint' })
  file_size!: number;

  @Column({ type: 'varchar', length: 100, nullable: true })
  mime_type?: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  content_hash?: string | null;

  @Column({ type: 'boolean', default: true })
  is_latest!: boolean;

  @Column({ type: 'integer', default: 1 })
  version_number!: number;

  @Column({ type: 'uuid', nullable: true })
  parent_document_id?: string;

  @Column({ name: 'uploaded_by', type: 'uuid' })
  uploaded_by_id!: string;

  @Column({ type: 'timestamp', nullable: true })
  indexed_at?: Date;

  @Column({ type: 'text', nullable: true })
  indexing_error?: string;

  @ManyToOne(() => Company, (company) => company.documents, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'company_id' })
  company!: Company;

  @ManyToOne(() => User, (user) => user.documents, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'uploaded_by' })
  uploaded_by!: User;

  @ManyToOne(() => Document, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'parent_document_id' })
  parent_document?: Document;

  @OneToMany(() => Chunk, (chunk) => chunk.document)
  chunks!: Chunk[];

  @OneToMany(() => DocumentPermission, (perm) => perm.document)
  permissions!: DocumentPermission[];
}
