import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { Document } from '../documents/entities/document.entity';
import { User } from '../users/entities/user.entity';
import { Role } from '../users/entities/role.entity';
import { AuditLog } from '../audit/entities/audit-log.entity';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Document)
    private documentsRepository: Repository<Document>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    @InjectRepository(Role)
    private rolesRepository: Repository<Role>,
    @InjectRepository(AuditLog)
    private auditLogsRepository: Repository<AuditLog>,
  ) {}

  async getOverview(companyId: string) {
    const [documentsIndexed, totalUsers, totalRoles, totalQueries, avgResponseTime, processingCount] =
      await Promise.all([
        this.documentsRepository.count({ where: { company_id: companyId, is_latest: true } }),
        this.usersRepository.count({ where: { company_id: companyId } }),
        this.rolesRepository.count({ where: { company_id: companyId } }),
        this.auditLogsRepository.count({ where: { company_id: companyId } }),
        this.averageResponseTime(companyId),
        this.documentsRepository.count({
          where: { company_id: companyId, is_latest: true, indexed_at: IsNull() },
        }),
      ]);

    return {
      documentsIndexed,
      totalUsers,
      totalRoles,
      totalQueries,
      avgResponseTime,
      indexingStatus: processingCount > 0 ? 'processing' : 'idle',
    };
  }

  async getUserStats(companyId: string) {
    return this.usersRepository.find({ where: { company_id: companyId }, relations: ['role'] });
  }

  async getDocumentStats(companyId: string) {
    return this.documentsRepository.find({ where: { company_id: companyId, is_latest: true } });
  }

  private async averageResponseTime(companyId: string): Promise<number> {
    const result = await this.auditLogsRepository
      .createQueryBuilder('log')
      .select('AVG(log.response_time_ms)', 'avg')
      .where('log.company_id = :companyId', { companyId })
      .getRawOne<{ avg: string | null }>();
    return result?.avg ? Math.round(Number(result.avg)) : 0;
  }
}
