import { Body, Controller, Get, Param, Post, Query, Request, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ConversationsService } from './conversations.service';

@Controller('conversations')
@UseGuards(AuthGuard('jwt'))
export class ConversationsController {
  constructor(private readonly conversationsService: ConversationsService) {}

  @Get()
  async list(
    @Request() req: any,
    @Query('documentId') documentId?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const { userId, companyId } = req.user;
    return this.conversationsService.listForUser(
      userId,
      companyId,
      documentId,
      limit ? Number(limit) : 10,
      offset ? Number(offset) : 0,
    );
  }

  @Post()
  async create(@Request() req: any, @Body() body: { documentId?: string; title?: string }) {
    const { userId, companyId } = req.user;
    return this.conversationsService.create(userId, companyId, body?.title, body?.documentId);
  }

  @Get('latest')
  async latest(@Request() req: any, @Query('documentId') documentId?: string) {
    const { userId, companyId } = req.user;
    const conversation = await this.conversationsService.getOrCreateLatest(userId, companyId, documentId);
    const messages = await this.conversationsService.getMessages(conversation.id);
    return { conversation, messages };
  }

  @Get(':id/messages')
  async messages(@Param('id') id: string, @Request() req: any) {
    const { userId, companyId } = req.user;
    const conv = await this.conversationsService.findByIdForUser(id, userId, companyId);
    if (!conv) return [];
    return this.conversationsService.getMessages(id);
  }
}
