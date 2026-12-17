import { Entity, Column, OneToMany } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { Role } from '../../users/entities/role.entity';
import { User } from '../../users/entities/user.entity';
import { Document } from '../../documents/entities/document.entity';
import { Conversation } from '../../conversations/entities/conversation.entity';
import { AuditLog } from '../../audit/entities/audit-log.entity';

@Entity('companies')
export class Company extends BaseEntity {
  @Column({ type: 'varchar', length: 255, unique: true })
  name!: string;

  @OneToMany(() => Role, (role) => role.company)
  roles!: Role[];

  @OneToMany(() => User, (user) => user.company)
  users!: User[];

  @OneToMany(() => Document, (doc) => doc.company)
  documents!: Document[];

  @OneToMany(() => Conversation, (conv) => conv.company)
  conversations!: Conversation[];

  @OneToMany(() => AuditLog, (log) => log.company)
  audit_logs!: AuditLog[];
}
