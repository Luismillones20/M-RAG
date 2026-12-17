import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { AuditLog } from './entities/audit-log.entity';
import { Document } from '../documents/entities/document.entity';

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private auditLogsRepository: Repository<AuditLog>,
    @InjectRepository(Document)
    private documentsRepository: Repository<Document>,
  ) {}

  async logQuery(
    userId: string,
    companyId: string,
    action: string,
    documentsAccessed: string[],
    responseTimeMs: number,
    agentTrace?: any,
    resourceId?: string,
    resourceType?: string,
  ) {
    const log = this.auditLogsRepository.create({
      user_id: userId,
      company_id: companyId,
      action,
      documents_accessed: documentsAccessed,
      response_time_ms: responseTimeMs,
      agent_trace: agentTrace,
      resource_id: resourceId,
      resource_type: resourceType,
    } as any);
    await this.auditLogsRepository.save(log);
  }

  async getLogs(companyId: string, limit: number = 50) {
    return this.auditLogsRepository.find({
      where: { company_id: companyId },
      order: { created_at: 'DESC' },
      take: limit,
      relations: ['user'],
    });
  }

  async getSearchHistory(userId: string, limit: number = 50) {
    return this.auditLogsRepository.find({
      where: { user_id: userId, action: 'search_query' },
      order: { created_at: 'DESC' },
      take: limit,
      select: ['id', 'created_at', 'agent_trace', 'documents_accessed', 'response_time_ms'],
    });
  }

  async getMetrics(companyId: string) {
    const logs = await this.auditLogsRepository.find({
      where: { company_id: companyId },
    });

    const avgResponseTime = logs.length
      ? logs.reduce((sum, log) => sum + (log.response_time_ms || 0), 0) / logs.length
      : 0;

    const docCounts = new Map<string, number>();
    logs.forEach((log) => {
      log.documents_accessed?.forEach((docId) => {
        docCounts.set(docId, (docCounts.get(docId) || 0) + 1);
      });
    });

    const topDocIds = Array.from(docCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    const docs = topDocIds.length
      ? await this.documentsRepository.find({ where: { id: In(topDocIds.map(([id]) => id)) } })
      : [];
    const titleById = new Map(docs.map((d) => [d.id, d.title]));

    const topDocuments = topDocIds.map(([docId, count]) => ({
      docId,
      title: titleById.get(docId) || 'Documento eliminado',
      count,
    }));

    return {
      avgResponseTime: Math.round(avgResponseTime),
      totalQueries: logs.length,
      topDocuments,
    };
  }
}
