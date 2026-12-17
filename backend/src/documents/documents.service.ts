import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { createHash } from 'crypto';
import { Document } from './entities/document.entity';
import { Chunk } from './entities/chunk.entity';
import { DocumentPermission } from './entities/document-permission.entity';
import { UserDocumentPreference } from './entities/user-document-preference.entity';
import { User } from '../users/entities/user.entity';
import { Role } from '../users/entities/role.entity';
import { StorageService } from '@common/storage/storage.service';
import { IngestionService } from '@ingestion/ingestion.service';

@Injectable()
export class DocumentsService {
  private logger = new Logger(DocumentsService.name);

  constructor(
    @InjectRepository(Document)
    private documentsRepository: Repository<Document>,
    @InjectRepository(Chunk)
    private chunksRepository: Repository<Chunk>,
    @InjectRepository(DocumentPermission)
    private permissionsRepository: Repository<DocumentPermission>,
    @InjectRepository(UserDocumentPreference)
    private preferencesRepository: Repository<UserDocumentPreference>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    @InjectRepository(Role)
    private rolesRepository: Repository<Role>,
    private storageService: StorageService,
    private ingestionService: IngestionService,
  ) {}

  async upload(file: any, company_id: string, uploaded_by_id: string) {
    try {
      if (!file) {
        throw new BadRequestException('No se recibió ningún archivo.');
      }

      const allowedMimeTypes = new Set(['application/pdf']);
      const maxSizeBytes = 20 * 1024 * 1024; // 20 MB
      if (file.mimetype && !allowedMimeTypes.has(file.mimetype)) {
        throw new BadRequestException(
          'Solo se permiten archivos PDF.',
        );
      }
      if (typeof file.size === 'number' && file.size > maxSizeBytes) {
        throw new BadRequestException('El archivo supera 20 MB.');
      }
      if (!file.buffer || file.size === 0) {
        throw new BadRequestException('Archivo vacío o ilegible.');
      }

      const contentHash = createHash('sha256').update(file.buffer).digest('hex');
      const existing = await this.documentsRepository.findOne({
        where: { company_id, content_hash: contentHash, is_latest: true },
        select: { id: true, title: true },
      });
      if (existing) {
        throw new ConflictException(
          'Documento duplicado en esta empresa.',
        );
      }

      this.logger.log(`[UPLOAD] 🔵 Starting upload: ${file.originalname} (${file.size} bytes)`);

      // 1. Upload file to MinIO
      this.logger.log(`[UPLOAD] 📤 Step 1: Uploading to MinIO...`);
      let filePath: string;
      const { Readable } = await import('stream');
      const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
      const objectName = `${Date.now()}-${contentHash.slice(0, 12)}-${safeName}`;
      try {
        const stream = Readable.from(file.buffer);
        filePath = await this.storageService.uploadFile(
          company_id,
          objectName,
          stream,
          file.size,
        );
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        throw new BadRequestException(
          'Almacenamiento no disponible.',
        );
      }
      this.logger.log(`[UPLOAD] ✅ Step 1 OK: ${filePath}`);

      // 2. Create document entry in database
      this.logger.log(`[UPLOAD] 💾 Step 2: Creating DB entry...`);
      const document = this.documentsRepository.create({
        title: file.originalname,
        file_path: filePath,
        file_size: file.size,
        mime_type: file.mimetype,
        content_hash: contentHash,
        company_id,
        uploaded_by_id,
      });
      const savedDocument = await this.documentsRepository.save(document);
      this.logger.log(`[UPLOAD] ✅ Step 2 OK: Document ID = ${savedDocument.id}`);

      // Permissions are assigned by the administrator (not auto-granted on upload).

      // 3. Queue document for ingestion
      this.logger.log(`[UPLOAD] ⏳ Step 3: Queueing for indexation...`);
      try {
        await this.ingestionService.queueDocumentForIngestion(
          savedDocument.id,
          filePath,
        );
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        await this.documentsRepository.update(savedDocument.id, {
          indexing_error: `No se pudo encolar la indexación: ${detail}`,
        });
        throw new BadRequestException(
          'No se pudo iniciar indexación.',
        );
      }
      this.logger.log(`[UPLOAD] ✅ Step 3 OK: Queued`);
      this.logger.log(`[UPLOAD] 🟢 UPLOAD COMPLETE - Check indexation status...`);

      return savedDocument;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      this.logger.error(`[UPLOAD] 🔴 FAILED: ${msg}`);
      if (error instanceof Error) {
        this.logger.error(`[UPLOAD] Stack trace:\n${error.stack}`);
      }
      if (error instanceof BadRequestException || error instanceof ConflictException) throw error;
      // DB unique-index safety net (race condition)
      const code = (error as any)?.code;
      if (code === '23505') {
        throw new ConflictException(
          'Documento duplicado en esta empresa.',
        );
      }
      throw new BadRequestException(
        'No se pudo subir el documento.',
      );
    }
  }

  async findByCompany(company_id: string) {
    const documents = await this.documentsRepository.find({
      where: { company_id, is_latest: true },
      relations: { uploaded_by: true, permissions: { role: true } },
      // Never return password_hash to the client, even transitively via the relation.
      select: { uploaded_by: { id: true, email: true } },
      order: { created_at: 'DESC' },
    });
    return documents.map((doc) => ({ ...doc, status: this.computeStatus(doc) }));
  }

  async findConsultableForRole(company_id: string, role_id: string, user_id: string) {
    // Only documents the role is allowed to see (RBAC) and that are indexed/latest.
    const documents = await this.documentsRepository
      .createQueryBuilder('d')
      .innerJoin('d.permissions', 'dp', 'dp.role_id = :role_id', { role_id })
      .leftJoinAndSelect('d.permissions', 'perm')
      .leftJoinAndSelect('perm.role', 'permRole')
      .where('d.company_id = :company_id', { company_id })
      .andWhere('d.is_latest = true')
      .andWhere('d.indexed_at IS NOT NULL')
      .andWhere('d.indexing_error IS NULL')
      .orderBy('d.created_at', 'DESC')
      .getMany();

    const ids = documents.map((d) => d.id);
    const prefs = ids.length
      ? await this.preferencesRepository.find({ where: { user_id, document_id: In(ids) } })
      : [];
    const prefByDoc = new Map(prefs.map((p) => [p.document_id, p]));

    return documents.map((doc) => ({
      ...doc,
      status: this.computeStatus(doc),
      preference: {
        is_pinned: !!prefByDoc.get(doc.id)?.is_pinned,
        is_hidden: !!prefByDoc.get(doc.id)?.is_hidden,
      },
    }));
  }

  async listCompanyRoles(company_id: string) {
    return this.rolesRepository.find({
      where: { company_id },
      order: { name: 'ASC' },
      select: { id: true, name: true, description: true, company_id: true },
    });
  }

  async setDocumentPermissions(documentId: string, company_id: string, roleIds: string[]) {
    const document = await this.documentsRepository.findOne({ where: { id: documentId, company_id, is_latest: true } });
    if (!document) throw new NotFoundException('Documento no encontrado.');

    // Validate roles belong to same company
    const roles = await this.rolesRepository.find({ where: { company_id } });
    const companyRoleIds = new Set(roles.map((r) => r.id));
    const invalid = roleIds.filter((id) => !companyRoleIds.has(id));
    if (invalid.length) throw new BadRequestException('Rol no válido.');

    // Ensure admin role keeps access? no, admin doesn't consult; consultor roles get access.
    // Deduplicate
    const unique = Array.from(new Set(roleIds));

    await this.permissionsRepository.delete({ document_id: documentId });
    if (unique.length) {
      await this.permissionsRepository.save(
        unique.map((role_id) => ({ document_id: documentId, role_id })),
      );
    }
    return { id: documentId, roleIds: unique };
  }

  async setPreference(documentId: string, company_id: string, user_id: string, body: { isPinned?: boolean; isHidden?: boolean }) {
    const document = await this.documentsRepository.findOne({ where: { id: documentId, company_id, is_latest: true } });
    if (!document) throw new NotFoundException('Documento no encontrado.');

    let pref = await this.preferencesRepository.findOne({ where: { user_id, document_id: documentId } });
    if (!pref) {
      pref = this.preferencesRepository.create({ user_id, document_id: documentId, is_pinned: false, is_hidden: false });
    }
    if (typeof body.isPinned === 'boolean') pref.is_pinned = body.isPinned;
    if (typeof body.isHidden === 'boolean') pref.is_hidden = body.isHidden;
    // hidden and pinned are mutually sensible; if pinned, unhide
    if (pref.is_pinned) pref.is_hidden = false;
    await this.preferencesRepository.save(pref);
    return { documentId, isPinned: pref.is_pinned, isHidden: pref.is_hidden };
  }

  private computeStatus(doc: Document): 'processing' | 'indexed' | 'failed' {
    if (doc.indexing_error) return 'failed';
    if (doc.indexed_at) return 'indexed';
    return 'processing';
  }

  async delete(id: string, company_id: string) {
    const document = await this.documentsRepository.findOne({
      where: { id, company_id },
    });
    if (document) {
      await this.documentsRepository.remove(document);
    }
    return { deleted: !!document };
  }

  async findById(id: string) {
    return this.documentsRepository.findOne({
      where: { id },
      relations: ['chunks', 'permissions', 'company'],
    });
  }

  async getFileForUser(
    documentId: string,
    companyId: string,
    roleId: string,
    roleName: string,
  ): Promise<{ stream: import('stream').Readable; document: Document }> {
    const document = await this.documentsRepository.findOne({ where: { id: documentId, company_id: companyId, is_latest: true } });
    if (!document) throw new NotFoundException('Documento no encontrado.');

    const isAdmin = ['admin', 'administrador', 'administrator'].includes((roleName || '').toLowerCase());
    if (!isAdmin) {
      // Consultor: must have explicit role permission (RBAC)
      const perm = await this.permissionsRepository.findOne({ where: { document_id: documentId, role_id: roleId } });
      if (!perm) throw new ForbiddenException('No autorizado para ver este documento.');
    }

    // parse s3://bucket/object
    const match = /^s3:\/\/([^/]+)\/(.+)$/.exec(document.file_path || '');
    if (!match) throw new NotFoundException('Archivo no disponible.');
    const [, bucket, objectName] = match;
    const stream = await this.storageService.getFileStream(bucket, objectName);
    return { stream, document };
  }

  async rename(documentId: string, companyId: string, title: string) {
    const document = await this.documentsRepository.findOne({ where: { id: documentId, company_id: companyId, is_latest: true } });
    if (!document) throw new NotFoundException('Documento no encontrado.');
    const safe = (title || '').trim();
    if (!safe) throw new BadRequestException('Título vacío.');
    document.title = safe.slice(0, 500);
    await this.documentsRepository.save(document);
    return { id: document.id, title: document.title };
  }
}
