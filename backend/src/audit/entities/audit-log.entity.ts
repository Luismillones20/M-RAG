import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { User } from '../../users/entities/user.entity';
import { Company } from '../../companies/entities/company.entity';

@Entity('audit_logs')
@Index((auditLog: AuditLog) => [auditLog.company_id, auditLog.user_id, auditLog.created_at])
@Index((auditLog: AuditLog) => [auditLog.created_at])
export class AuditLog extends BaseEntity {
  @Column({ type: 'uuid', nullable: true })
  user_id?: string;

  @Column({ type: 'uuid' })
  company_id!: string;

  @Column({ type: 'varchar', length: 100 })
  action!: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  resource_type?: string;

  @Column({ type: 'uuid', nullable: true })
  resource_id?: string;

  @Column({ type: 'uuid', array: true, default: () => 'array[]::uuid[]' })
  documents_accessed!: string[];

  @Column({ type: 'integer', nullable: true })
  response_time_ms?: number;

  @Column({ type: 'jsonb', nullable: true })
  agent_trace?: Record<string, any>;

  @ManyToOne(() => User, (user) => user.audit_logs, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @ManyToOne(() => Company, (company) => company.audit_logs, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'company_id' })
  company!: Company;
}
