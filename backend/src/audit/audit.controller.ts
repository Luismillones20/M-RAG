import { Controller, ForbiddenException, Get, Request, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AuditService } from './audit.service';

function isAdmin(roleName?: string) {
  const r = (roleName || '').toLowerCase();
  return r === 'admin' || r === 'administrador' || r === 'administrator';
}

@Controller('audit')
@UseGuards(AuthGuard('jwt'))
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get('logs')
  async getLogs(@Request() req: any) {
    const { companyId, roleName } = req.user;
    if (!isAdmin(roleName)) throw new ForbiddenException('No autorizado.');
    return this.auditService.getLogs(companyId);
  }

  @Get('metrics')
  async getMetrics(@Request() req: any) {
    const { companyId, roleName } = req.user;
    if (!isAdmin(roleName)) throw new ForbiddenException('No autorizado.');
    return this.auditService.getMetrics(companyId);
  }

  @Get('search-history')
  async getSearchHistory(@Request() req: any) {
    const { userId } = req.user;
    return this.auditService.getSearchHistory(userId);
  }
}
