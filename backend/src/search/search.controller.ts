import { BadRequestException, Controller, Post, Body, UseGuards, Request, ForbiddenException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { SearchService, ChatHistoryMessage } from './search.service';
import { AuditService } from '../audit/audit.service';
import { ConversationsService } from '../conversations/conversations.service';

const MAX_HISTORY_MESSAGES = 6;

function isConsultorRole(roleName?: string) {
  const r = (roleName || '').toLowerCase();
  return ['ceo', 'executive', 'ejecutivo', 'hr', 'hr_manager', 'recursos humanos', 'rrhh', 'employee', 'empleado'].includes(r);
}

@Controller('search')
@UseGuards(AuthGuard('jwt'))
export class SearchController {
  constructor(
    private readonly searchService: SearchService,
    private readonly auditService: AuditService,
    private readonly conversationsService: ConversationsService,
  ) {}

  @Post('query')
  async search(@Body() body: { query: string; documentId?: string }, @Request() req: any) {
    const { query, documentId } = body;
    const { userId, roleId, companyId, roleName } = req.user;
    if (!isConsultorRole(roleName)) {
      throw new ForbiddenException('No autorizado para consultar.');
    }
    if (!documentId) {
      throw new BadRequestException('Selecciona un documento.');
    }
    const startedAt = Date.now();

    const result = await this.searchService.search(query, userId, roleId, companyId, documentId);

    // Synthesize a direct, user-facing answer (handles clarification/empty/results cases).
    const synthesizedResponse = await this.searchService.synthesizeResponse(
      query,
      result.results,
      [],
      result.agent_trace,
    );

    // Fire-and-forget: audit logging must never block the response to the user.
    this.auditService
      .logQuery(
        userId,
        companyId,
        'search_query',
        result.results.map((r) => r.document_id),
        Date.now() - startedAt,
        result.agent_trace,
        documentId,
        query,
      )
      .catch((err) => console.error('Failed to log audit entry:', err));

    return {
      ...result,
      synthesizedResponse,
    };
  }

  @Post('chat')
  async chat(
    @Body() body: { query: string; conversationId?: string; documentId?: string },
    @Request() req: any,
  ) {
    const { query, conversationId, documentId } = body;
    const { userId, roleId, companyId, roleName } = req.user;
    if (!isConsultorRole(roleName)) {
      throw new ForbiddenException('No autorizado para consultar.');
    }
    if (!documentId) {
      throw new BadRequestException('Selecciona un documento.');
    }
    const startedAt = Date.now();

    // Get or create conversation (scoped to selected document)
    let convId = conversationId;
    let conversation;
    if (!convId) {
      conversation = await this.conversationsService.getOrCreateLatest(userId, companyId, documentId);
      convId = conversation.id;
    } else {
      // Ensure conversation belongs to user+company+document
      conversation = await this.conversationsService.findByIdForUser(convId, userId, companyId);
      if (!conversation || (conversation.document_id && conversation.document_id !== documentId)) {
        conversation = await this.conversationsService.getOrCreateLatest(userId, companyId, documentId);
        convId = conversation.id;
      }
    }

    // Load prior messages and build history (limit to last MAX_HISTORY_MESSAGES)
    const priorMessages = await this.conversationsService.getMessages(convId);
    const history: ChatHistoryMessage[] = priorMessages
      .slice(-MAX_HISTORY_MESSAGES)
      .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

    // Search for relevant chunks, passing conversation history
    const searchResult = await this.searchService.search(query, userId, roleId, companyId, documentId, history);

    // Synthesize a direct, user-facing answer (handles clarification/empty/results cases).
    const synthesizedResponse = await this.searchService.synthesizeResponse(
      query,
      searchResult.results,
      history,
      searchResult.agent_trace,
    );

    // Save user message
    await this.conversationsService.addMessage(convId, 'user', query);

    // Save assistant message with chunk references
    const usedChunkIds = searchResult.results.map((r) => r.id);
    await this.conversationsService.addMessage(convId, 'assistant', synthesizedResponse, usedChunkIds);

    // Fire-and-forget: audit logging
    this.auditService
      .logQuery(
        userId,
        companyId,
        'search_chat',
        searchResult.results.map((r) => r.document_id),
        Date.now() - startedAt,
        searchResult.agent_trace,
        documentId,
        query,
      )
      .catch((err) => console.error('Failed to log audit entry:', err));

    return {
      conversationId: convId,
      query,
      results: searchResult.results,
      agent_trace: searchResult.agent_trace,
      synthesizedResponse,
    };
  }
}
