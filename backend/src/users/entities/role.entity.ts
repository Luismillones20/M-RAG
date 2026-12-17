import { Entity, Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { Company } from '../../companies/entities/company.entity';
import { User } from './user.entity';
import { DocumentPermission } from '../../documents/entities/document-permission.entity';

@Entity('roles')
export class Role extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @ManyToOne(() => Company, (company) => company.roles, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'company_id' })
  company!: Company;

  @OneToMany(() => User, (user) => user.role)
  users!: User[];

  @OneToMany(() => DocumentPermission, (perm) => perm.role)
  permissions!: DocumentPermission[];
}
