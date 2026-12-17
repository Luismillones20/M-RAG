import { Entity, Column, ManyToOne, OneToMany, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { Company } from '../../companies/entities/company.entity';
import { Role } from './role.entity';
import { Document } from '../../documents/entities/document.entity';
import { Conversation } from '../../conversations/entities/conversation.entity';
import { AuditLog } from '../../audit/entities/audit-log.entity';

@Entity('users')
@Index(['company_id', 'email'], { unique: true })
export class User extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id!: string;

  @Column({ type: 'varchar', length: 255 })
  email!: string;

  @Column({ type: 'varchar', length: 255 })
  password_hash!: string;

  @Column({ type: 'uuid' })
  role_id!: string;

  @ManyToOne(() => Company, (company) => company.users, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'company_id' })
  company!: Company;

  @ManyToOne(() => Role, (role) => role.users, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'role_id' })
  role!: Role;

  @OneToMany(() => Document, (doc) => doc.uploaded_by)
  documents!: Document[];

  @OneToMany(() => Conversation, (conv) => conv.user)
  conversations!: Conversation[];

  @OneToMany(() => AuditLog, (log) => log.user)
  audit_logs!: AuditLog[];
}
