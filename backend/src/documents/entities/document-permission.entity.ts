import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { Document } from './document.entity';
import { Role } from '../../users/entities/role.entity';

@Entity('document_permissions')
@Index(['document_id', 'role_id'], { unique: true })
export class DocumentPermission extends BaseEntity {
  @Column({ type: 'uuid' })
  document_id!: string;

  @Column({ type: 'uuid' })
  role_id!: string;

  @ManyToOne(() => Document, (doc) => doc.permissions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'document_id' })
  document!: Document;

  @ManyToOne(() => Role, (role) => role.permissions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'role_id' })
  role!: Role;
}
