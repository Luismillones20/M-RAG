import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, Param, Patch, Post, Put, Request, Res, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthGuard } from '@nestjs/passport';
import type { Response } from 'express';
import { DocumentsService } from './documents.service';

function isAdmin(roleName?: string) {
  const r = (roleName || '').toLowerCase();
  return r === 'admin' || r === 'administrador' || r === 'administrator';
}

@Controller('documents')
@UseGuards(AuthGuard('jwt'))
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async upload(@UploadedFile() file: Express.Multer.File, @Request() req: any) {
    const { companyId, userId, roleName } = req.user;
    if (!isAdmin(roleName)) throw new ForbiddenException('Solo el administrador puede subir documentos.');
    return this.documentsService.upload(file, companyId, userId);
  }

  @Get()
  async findByCompany(@Request() req: any) {
    const { companyId, roleName, roleId, userId } = req.user;
    if (isAdmin(roleName)) {
      return this.documentsService.findByCompany(companyId);
    }
    // consultors: only assigned + indexed + latest
    return this.documentsService.findConsultableForRole(companyId, roleId, userId);
  }

  @Get('consultable')
  async findConsultable(@Request() req: any) {
    const { companyId, roleId, userId } = req.user;
    return this.documentsService.findConsultableForRole(companyId, roleId, userId);
  }

  @Get('roles')
  async listRoles(@Request() req: any) {
    const { companyId, roleName } = req.user;
    if (!isAdmin(roleName)) throw new ForbiddenException('No autorizado.');
    return this.documentsService.listCompanyRoles(companyId);
  }

  @Get(':id/file')
  async getFile(@Param('id') id: string, @Request() req: any, @Res() res: Response) {
    const { companyId, roleId, roleName } = req.user;
    const { stream, document } = await this.documentsService.getFileForUser(id, companyId, roleId, roleName);
    const filename = (document.title || 'documento.pdf').replace(/"/g, '');
    res.setHeader('Content-Type', document.mime_type || 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(filename)}"`);
    if (document.file_size) res.setHeader('Content-Length', String(document.file_size));
    stream.on('error', () => {
      if (!res.headersSent) res.status(404);
      res.end();
    });
    stream.pipe(res);
  }

  @Put(':id/permissions')
  async setPermissions(@Param('id') id: string, @Body() body: { roleIds: string[] }, @Request() req: any) {
    const { companyId, roleName } = req.user;
    if (!isAdmin(roleName)) throw new ForbiddenException('Solo el administrador gestiona permisos.');
    const roleIds = Array.isArray(body?.roleIds) ? body.roleIds : [];
    return this.documentsService.setDocumentPermissions(id, companyId, roleIds);
  }

  @Patch(':id')
  async rename(@Param('id') id: string, @Body() body: { title?: string }, @Request() req: any) {
    const { companyId, roleName } = req.user;
    if (!isAdmin(roleName)) throw new ForbiddenException('Solo el administrador edita documentos.');
    if (!body?.title) throw new BadRequestException('Título vacío.');
    return this.documentsService.rename(id, companyId, body.title);
  }

  @Patch(':id/preference')
  async setPreference(
    @Param('id') id: string,
    @Body() body: { isPinned?: boolean; isHidden?: boolean },
    @Request() req: any,
  ) {
    const { companyId, userId } = req.user;
    return this.documentsService.setPreference(id, companyId, userId, body || {});
  }

  @Delete(':id')
  async delete(@Param('id') id: string, @Request() req: any) {
    const { companyId, roleName } = req.user;
    if (!isAdmin(roleName)) throw new ForbiddenException('Solo el administrador elimina documentos.');
    return this.documentsService.delete(id, companyId);
  }
}
