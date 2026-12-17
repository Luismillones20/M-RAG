import { Controller, Get, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { DashboardService } from './dashboard.service';

@Controller('dashboard')
@UseGuards(AuthGuard('jwt'))
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('overview')
  async getOverview(@Request() req: any) {
    const { companyId } = req.user;
    return this.dashboardService.getOverview(companyId);
  }

  @Get('users')
  async getUserStats(@Request() req: any) {
    const { companyId } = req.user;
    return this.dashboardService.getUserStats(companyId);
  }

  @Get('documents')
  async getDocumentStats(@Request() req: any) {
    const { companyId } = req.user;
    return this.dashboardService.getDocumentStats(companyId);
  }
}
