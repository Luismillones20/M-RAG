# Backend Architecture

NestJS backend de la Enterprise Knowledge Platform. Implementa autenticación, gestión documental, indexación asíncrona, búsqueda vectorial con RBAC, y auditoría.

## Estructura de módulos

```
backend/src/
├── auth/                     # Autenticación JWT
│   ├── auth.service.ts
│   ├── auth.controller.ts
│   ├── strategies/jwt.strategy.ts
│   ├── dto/login.dto, register.dto
│   └── auth.module.ts
├── users/                    # Gestión de usuarios y roles
│   ├── users.service.ts
│   ├── users.controller.ts
│   ├── entities/
│   │   ├── user.entity.ts
│   │   └── role.entity.ts
│   └── users.module.ts
├── companies/                # Multi-tenant
│   ├── companies.service.ts
│   ├── companies.controller.ts
│   ├── entities/company.entity.ts
│   └── companies.module.ts
├── documents/                # Gestión de documentos
│   ├── documents.service.ts
│   ├── documents.controller.ts
│   ├── entities/
│   │   ├── document.entity.ts
│   │   ├── chunk.entity.ts
│   │   └── document-permission.entity.ts
│   └── documents.module.ts
├── ingestion/                # Pipeline de indexación (BullMQ)
│   ├── ingestion.service.ts
│   ├── ingestion.processor.ts
│   ├── ingestion.module.ts
│   └── ingestion.controller.ts
├── search/                   # Búsqueda vectorial + agente
│   ├── search.service.ts
│   ├── search.controller.ts
│   ├── agent.service.ts
│   └── search.module.ts
├── conversations/            # Historial de chat
│   ├── conversations.service.ts
│   ├── conversations.controller.ts
│   ├── entities/
│   │   ├── conversation.entity.ts
│   │   └── message.entity.ts
│   └── conversations.module.ts
├── audit/                    # Auditoría de consultas
│   ├── audit.service.ts
│   ├── audit.controller.ts
│   ├── entities/audit-log.entity.ts
│   └── audit.module.ts
├── dashboard/                # Admin stats
│   ├── dashboard.service.ts
│   ├── dashboard.controller.ts
│   └── dashboard.module.ts
├── common/
│   ├── extraction/
│   │   ├── text-extraction.service.ts   # Extracción PDF local (pdf-parse)
│   │   └── extraction.module.ts
│   ├── chunking/
│   │   ├── chunking.service.ts          # Overlap chunking
│   │   └── chunking.module.ts
│   ├── embeddings/
│   │   ├── embeddings.service.ts        # Google embeddings
│   │   └── embeddings.module.ts
│   ├── storage/
│   │   ├── storage.service.ts           # MinIO/S3
│   │   ├── minio.config.ts
│   │   └── storage.module.ts
│   └── entities/
│       └── base.entity.ts
├── app.module.ts             # Módulo raíz
├── main.ts                   # Entry point
└── types/                    # TypeScript definitions
```

## Flujos principales

### 1. Upload de documento

```
DocumentsController.upload(file)
  ↓
DocumentsService.upload()
  ├─ StorageService.uploadFile() → MinIO/S3
  ├─ Crear entry en DB (documento)
  ├─ Crear default permission para el rol del uploader
  └─ IngestionService.queueDocumentForIngestion()
      └─ Enqueue en BullMQ "document-ingestion"
```

**Archivos:**
- `documents/documents.service.ts` (líneas 28-88)
- `ingestion/ingestion.service.ts`

### 2. Indexación asíncrona (BullMQ worker)

```
IngestionProcessor.process(job)
  ├─ [1] TextExtractionService.extractTextFromPdf(filePath)
  │       └─ Descargar de MinIO → Parsear PDF con pdf-parse (local) → Retornar texto
  ├─ [2] ChunkingService.chunkText(text)
  │       └─ Split 500 chars / chunk, overlap 50
  ├─ [3] EmbeddingsService.generateBatchEmbeddings(chunks)
  │       └─ OpenAI text-embedding-3-small (1536 dims)
  ├─ [4] IngestionProcessor.storeChunks() → INSERT en DB
  └─ [5] Marcar documento como indexed_at
```

**Archivos:**
- `ingestion/ingestion.processor.ts` (líneas 23-65)
- `common/extraction/text-extraction.service.ts`
- `common/chunking/chunking.service.ts`
- `common/embeddings/embeddings.service.ts`

### 3. Búsqueda vectorial con RBAC

```
SearchController.search(query, userId, roleId, companyId)
  ↓
SearchService.search()
  ├─ AgentService.decidePlainSearchStrategy()
  │  └─ OpenAI gpt-4o-mini (tool calling):
  │     ├─ search → Buscar directo
  │     ├─ reformulate → Reformular query (máx 3 iteraciones)
  │     └─ ask_clarification → Pedir aclaración
  ├─ SearchService.vectorSearch(query, roleId, companyId)
  │  ├─ EmbeddingsService.generateEmbedding(query)
  │  └─ SELECT * FROM chunks
  │     WHERE role_id autorizado
  │       AND company_id = user's company
  │       AND document.is_latest = true
  │     ORDER BY embedding <-> query_embedding
  │     LIMIT 10
  ├─ SearchService.rerankResults() [opcional]
  └─ AuditService.logQuery() [fire-and-forget]
```

**Archivos:**
- `search/search.service.ts` (líneas 23-86)
- `search/search.controller.ts` (líneas 16-37)
- `search/agent.service.ts`

### 4. Chat + Historial

```
SearchController.chat(query, conversationId?)
  ├─ Obtener o crear conversation
  ├─ SearchService.search() [igual que arriba]
  ├─ ConversationsService.addMessage('user', query)
  ├─ ConversationsService.addMessage('assistant', summary, usedChunkIds)
  └─ AuditService.logQuery() [fire-and-forget]
```

**Archivos:**
- `search/search.controller.ts` (líneas 39-85)
- `conversations/conversations.service.ts`

## Data Model

### Entities

```typescript
Company {
  id: UUID
  name: VARCHAR(255)
  created_at, updated_at
}

Role {
  id: UUID
  company_id: FK → Company
  name: VARCHAR(255)
  description: TEXT
  created_at, updated_at
  UNIQUE(company_id, name)
}

User {
  id: UUID
  company_id: FK → Company
  email: VARCHAR(255)
  password_hash: VARCHAR(255)
  role_id: FK → Role (nullable, SET NULL)
  created_at, updated_at
  UNIQUE(company_id, email)
}

Document {
  id: UUID
  company_id: FK → Company
  title: VARCHAR(255)
  file_path: VARCHAR(500)      # s3://bucket/key
  file_size: BIGINT
  mime_type: VARCHAR(100)
  is_latest: BOOLEAN           # Versionado
  version_number: INTEGER
  parent_document_id: FK       # Historial de versiones
  uploaded_by: FK → User
  indexed_at: TIMESTAMP (nullable)
  indexing_error: TEXT (nullable)
  created_at, updated_at
}

DocumentPermission {
  id: UUID
  document_id: FK → Document
  role_id: FK → Role
  created_at, updated_at
  UNIQUE(document_id, role_id)
}

Chunk {
  id: UUID
  document_id: FK → Document
  content: TEXT
  page_number: INTEGER
  chunk_number: INTEGER
  embedding: vector(1536)      # pgvector
  created_at, updated_at
  INDEX HNSW: (embedding vector_cosine_ops)
}

Conversation {
  id: UUID
  user_id: FK → User
  company_id: FK → Company
  title: VARCHAR(500)
  created_at, updated_at
}

Message {
  id: UUID
  conversation_id: FK → Conversation
  role: VARCHAR(50)            # 'user' | 'assistant'
  content: TEXT
  used_chunk_ids: UUID[]       # Trazabilidad
  created_at, updated_at
}

AuditLog {
  id: UUID
  user_id: FK → User (nullable)
  company_id: FK → Company
  action: VARCHAR(100)
  resource_type: VARCHAR(100)
  resource_id: UUID
  documents_accessed: UUID[]
  response_time_ms: INTEGER
  agent_trace: JSONB           # Decisiones del agente
  created_at, updated_at
}
```

### Índices clave

```sql
-- Búsqueda vectorial eficiente
CREATE INDEX idx_chunks_embedding ON chunks 
  USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 200);

-- Queries RBAC
CREATE INDEX idx_document_permissions_role_id ON document_permissions(role_id);
CREATE INDEX idx_documents_company_is_latest ON documents(company_id, is_latest);

-- Auditoría rápida
CREATE INDEX idx_audit_logs_company_user ON audit_logs(company_id, user_id, created_at DESC);
```

## API Endpoints

### Auth

| Método | Ruta | Descripción |
|--------|------|-------------|
| `POST` | `/auth/login` | Login con email/password, retorna JWT |
| `POST` | `/auth/refresh` | Refresh token expirado |
| `POST` | `/auth/logout` | Logout (invalidar refresh token) |
| `POST` | `/auth/register` | Registrar usuario (admin only) |

### Documentos

| Método | Ruta | Descripción | Auth |
|--------|------|-------------|------|
| `GET` | `/documents` | Listar documentos de la empresa | JWT |
| `POST` | `/documents/upload` | Subir documento (encolador para indexación) | JWT |
| `GET` | `/documents/:id` | Obtener detalles documento + chunks | JWT |
| `DELETE` | `/documents/:id` | Eliminar documento y sus chunks | JWT |
| `PATCH` | `/documents/:id` | Actualizar versión de documento | JWT |

### Búsqueda

| Método | Ruta | Body | Descripción | Auth |
|--------|------|------|-------------|------|
| `POST` | `/search/query` | `{ query: string }` | Búsqueda vectorial + agente | JWT |
| `POST` | `/search/chat` | `{ query, conversationId? }` | Chat con historial | JWT |

### Conversaciones

| Método | Ruta | Descripción | Auth |
|--------|------|-------------|------|
| `GET` | `/conversations` | Listar conversaciones del usuario | JWT |
| `GET` | `/conversations/:id` | Obtener mensajes de conversación | JWT |
| `DELETE` | `/conversations/:id` | Eliminar conversación | JWT |

### Dashboard (Admin)

| Método | Ruta | Descripción | Auth |
|--------|------|-------------|------|
| `GET` | `/dashboard/stats` | Stats: documentos, tiempo medio, etc | JWT |
| `GET` | `/dashboard/top-documents` | Documentos más accedidos | JWT |
| `GET` | `/dashboard/recent-queries` | Historial de búsquedas recientes | JWT |
| `GET` | `/dashboard/indexation-status` | Estado de indexación de documentos | JWT |

### Usuarios (Admin)

| Método | Ruta | Descripción | Auth |
|--------|------|-------------|------|
| `GET` | `/users` | Listar usuarios de la empresa | JWT |
| `POST` | `/users` | Crear usuario | JWT |
| `PATCH` | `/users/:id` | Actualizar usuario | JWT |
| `DELETE` | `/users/:id` | Eliminar usuario | JWT |

## Servicios principales

### AuthService

```typescript
login(email, password): { access_token, refresh_token }
register(dto): User
refresh(refresh_token): { access_token }
validateJWT(token): PayloadDTO
```

**Archivos:** `auth/auth.service.ts`

### DocumentsService

```typescript
upload(file, company_id, uploaded_by_id): Document
findByCompany(company_id): Document[]
findById(id): Document
delete(id, company_id): { deleted: boolean }
```

**Archivos:** `documents/documents.service.ts`

### SearchService

```typescript
search(query, userId, roleId, companyId): { results, agent_trace }
vectorSearch(query, roleId, companyId): SearchResult[]
rerankResults(results): SearchResult[]
```

**Archivos:** `search/search.service.ts`

### AgentService

Usa OpenAI (`gpt-4o-mini`) con tool calling nativo:

```typescript
decidePlainSearchStrategy(query, executeSearch): AgentDecision
  // Retorna: { decision: 'search' | 'reformulate' | 'ask_clarification', results, trace }
```

**Archivos:** `search/agent.service.ts`

Herramientas disponibles para el agente:
- `search` → Ejecutar búsqueda vectorial
- `reformulate` → Reescribir query (iterativo)
- `ask_clarification` → Pedir al usuario más detalles

### IngestionProcessor (BullMQ)

```typescript
async process(job: Job): Promise<{ success, documentId, chunkCount }>
  // 1. Extract text (pdf-parse)
  // 2. Chunk text
  // 3. Generate embeddings (OpenAI)
  // 4. Store in pgvector
  // 5. Update document indexed_at
```

**Archivos:** `ingestion/ingestion.processor.ts`

### TextExtractionService

```typescript
extractTextFromPdf(filePath): string       // pdf-parse v2 (local)
extractTextFromImage(filePath): string
```

**Archivos:** `common/extraction/text-extraction.service.ts`

- Lee archivo de MinIO
- Extrae texto localmente con `pdf-parse` v2 (`PDFParse` + `getText()`)
- Si el parser falla, solo acepta fallback legible; si detecta basura binaria/PDF interno, retorna vacío para evitar indexar contenido corrupto

### ChunkingService

```typescript
chunkText(text, pageNumber?): Chunk[]
chunkMultiplePages(pages): Chunk[]
```

**Archivos:** `common/chunking/chunking.service.ts`

- Chunk size: 500 caracteres
- Overlap: 50 caracteres
- Preserva número de chunk

### EmbeddingsService

```typescript
generateEmbedding(text): number[]          // 1536D
generateBatchEmbeddings(texts): number[][]
```

**Archivos:** `common/embeddings/embeddings.service.ts`

- Modelo: OpenAI `text-embedding-3-small`
- Dimensiones: 1536
- Fallback: Dummy embeddings deterministas basados en hash de texto

### StorageService

```typescript
uploadFile(company_id, objectName, stream, size): filePath
getFileStream(bucket, objectKey): AsyncIterable<Buffer>
```

**Archivos:** `common/storage/storage.service.ts`

Soporta:
- **Desarrollo:** MinIO (S3-compatible)
- **Producción:** AWS S3

### AuditService

```typescript
logQuery(userId, companyId, action, documents_accessed, response_time, agent_trace)
```

**Archivos:** `audit/audit.service.ts`

- Fire-and-forget (no bloquea response)
- Registra: usuario, empresa, documentos accedidos, decisión del agente
- Storage: `audit_logs` table con JSONB `agent_trace`

### ConversationsService

```typescript
create(userId, companyId): Conversation
addMessage(conversationId, role, content, used_chunk_ids): Message
findByUser(userId, companyId): Conversation[]
```

**Archivos:** `conversations/conversations.service.ts`

## Configuración

### Environment Variables

```bash
# Database
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USER=project3user
DATABASE_PASSWORD=project3password
DATABASE_NAME=project3_db

# Redis (BullMQ)
REDIS_HOST=localhost
REDIS_PORT=6379

# Storage
MINIO_ENDPOINT=http://localhost:9000
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin123
# O para S3:
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=xxx
AWS_SECRET_ACCESS_KEY=xxx

# APIs
OPENAI_API_KEY=xxx          # Embeddings + agente + síntesis

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRATION=3600         # 1 hora

# App
NODE_ENV=development
PORT=3001
```

### TypeORM Configuration

Ver `app.module.ts` líneas 33-53:
- Synchronize: `false` (usar migrations)
- Logging: habilitado en desarrollo
- Entities: auto-cargadas

## Pipeline de indexación detallado

### 1. Upload

```
POST /documents/upload
  ├─ Multer parsea multipart/form-data
  ├─ DocumentsService.upload()
  │  ├─ StreamUpload a MinIO → filePath (s3://bucket/timestamp-filename)
  │  ├─ INSERT documento en DB
  │  ├─ INSERT default permission (uploader's role)
  │  └─ IngestationService.queueDocumentForIngestion()
  │     └─ BullMQ Queue.add('process-document', { documentId, filePath })
  └─ Retornar { id, title, status: 'processing', ... }
```

**Duración:** < 1 seg (upload bloqueante, queueing async)

### 2. Worker (BullMQ)

```
IngestionProcessor.process(job)
  ├─ Log: "[INDEXING] 🔵 Starting indexation"
  │
  ├─ [1] Text Extraction (pdf-parse)
  │   ├─ StorageService.getFileStream(minIO path)
  │   ├─ Conversión a base64
  │   ├─ Parseo local con pdf-parse
  │   ├─ Response: texto extraído
  │   └─ Log: "[INDEXING] ✅ Step 1 OK: X characters extracted"
  │
  ├─ [2] Chunking
  │   ├─ ChunkingService.chunkText(text)
  │   ├─ Response: [{ content, chunkNumber }, ...]
  │   └─ Log: "[INDEXING] ✅ Step 2 OK: X chunks"
  │
  ├─ [3] Embeddings
  │   ├─ EmbeddingsService.generateBatchEmbeddings(chunk_contents)
  │   ├─ Response: [[1, 0.5, ..., -0.2], ...]  // 1536D vectors
  │   └─ Log: "[INDEXING] ✅ Step 3 OK: X embeddings"
  │
  ├─ [4] Store in pgvector
  │   ├─ FOR EACH chunk:
  │   │   INSERT INTO chunks (id, document_id, content, embedding)
  │   │   VALUES (gen_random_uuid(), $1, $2, $3::vector)
  │   └─ Log: "[INDEXING] ✅ Step 4 OK: X chunks stored"
  │
  ├─ [5] Mark as indexed
  │   ├─ UPDATE documents SET indexed_at = NOW()
  │   └─ Log: "[INDEXING] ✅ Step 5 OK: Marked as indexed"
  │
  └─ Retornar { success: true, documentId, chunkCount }

On Error:
  ├─ UPDATE documents SET indexing_error = error_message
  └─ Throw error (BullMQ reintentará)
```

**Duración esperada:**
- Pequeño (< 100 chunks): 5-30 seg
- Mediano (100-1000 chunks): 30-120 seg
- Grande (> 1000 chunks): > 120 seg

### 3. Status & Monitoring

El estado se puede consultar:

```bash
# En DB
SELECT id, title, indexed_at, indexing_error FROM documents 
WHERE id = 'xxx';

# En dashboard
GET /dashboard/indexation-status
```

## Seguridad

### RBAC (Role-Based Access Control)

**Principio:** El filtrado de permisos ocurre **siempre** en SQL, nunca en la aplicación.

```sql
-- Verificación en cada búsqueda
SELECT c.id, c.content, c.embedding <-> $1 AS distance
FROM chunks c
JOIN documents d ON d.id = c.document_id
JOIN document_permissions dp ON dp.document_id = d.id
WHERE dp.role_id = $2          -- ← Rol del usuario
  AND d.company_id = $3        -- ← Aislamiento multi-tenant
  AND d.is_latest = true       -- ← Solo última versión
ORDER BY distance ASC
LIMIT 10;
```

**Garantías:**
- Si el usuario no tiene `document_permissions` para un rol, nunca ve ese documento
- Si el usuario pertenece a una empresa diferente, nunca accede a datos de otra
- La query falla si faltan permisos (no retorna 0 resultados, error)

### Multi-tenant

Cada tabla tiene `company_id`:
- `users.company_id`
- `documents.company_id`
- `conversations.company_id`
- `audit_logs.company_id`

Cada query filtra por `company_id` del usuario autenticado.

### Authentication

- JWT con RS256 (o HS256 si solo un servicio)
- Refresh tokens con TTL más largo
- Cookies HttpOnly en desarrollo (si aplica)
- Passport.js + passport-jwt

### Password Hashing

```typescript
const hashed = await bcrypt.hash(password, 10);  // Cost factor 10
const valid = await bcrypt.compare(password, hashed);
```

## Performance Considerations

### Búsqueda Vectorial

- **HNSW Index**: O(log n) search en lugar de O(n)
- **Cosine distance**: <-> operador nativo de pgvector
- **Top-10**: Limite hard (mitigar latencia extrema)
- **Batch**: Procesar múltiples queries paralelas si throughput es crítico

### Indexación

- **BullMQ Workers**: Procesar documentos en paralelo (configurar concurrency)
- **Batch embeddings**: Procesar múltiples chunks en paralelo si API lo permite
- **Async storage**: Stream-based upload (no cargar todo en memoria)

### Database

```sql
-- Índices críticos ya creados:
CREATE INDEX idx_chunks_embedding ON chunks USING hnsw (...);
CREATE INDEX idx_documents_company_is_latest ON documents(company_id, is_latest);
CREATE INDEX idx_document_permissions_role_id ON document_permissions(role_id);

-- Considerar para grandes volúmenes:
-- PARTITIONING por company_id en chunks
-- READ REPLICAS para queries de auditoría
```

### Caché

- Redis para sesiones JWT (RateLimiter)
- Query caching con Redis si búsquedas idénticas son frecuentes
- Índices en compound queries

## Deployment

### Docker

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist ./dist
EXPOSE 3001
CMD ["node", "dist/main.js"]
```

### Environment Setup

```yaml
# docker-compose.yml
services:
  backend:
    build: ./backend
    environment:
      DATABASE_HOST: postgres
      REDIS_HOST: redis
      # ... ver .env
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
```

### Scaling

**Horizontal:**
- Backend stateless → múltiples instancias con load balancer
- Redis Cluster para BullMQ distribuido
- PostgreSQL read replicas

**Vertical:**
- Aumentar chunk size para embeddings más rápidos
- Worker concurrency en BullMQ
- Pool size en TypeORM

## Testing

```bash
# Unit tests (Jest)
npm run test
npm run test:watch
npm run test:cov

# Integration tests (si existen)
npm run test:e2e
```

## Troubleshooting

### BullMQ jobs quedan en "pending"

```bash
# Verificar redis
docker-compose exec redis redis-cli ping

# Ver estado de jobs
docker-compose logs backend | grep INDEXING

# Reiniciar worker
docker-compose restart backend
```

### Embeddings API timeout

- Reducir batch size en `generateBatchEmbeddings()`
- Aumentar timeout en `embeddings.service.ts`
- Para testing sin `OPENAI_API_KEY`, los embeddings usan un fallback determinista (la síntesis de respuesta requiere OpenAI)

### RBAC query retorna 0 resultados inesperadamente

```bash
# Debug: ver permisos del usuario
SELECT * FROM document_permissions 
WHERE role_id = 'user-role-id';

# Ver documentos de la empresa
SELECT * FROM documents 
WHERE company_id = 'user-company-id' AND is_latest = true;
```

## Referencias

- [NestJS Docs](https://docs.nestjs.com)
- [BullMQ Docs](https://docs.bullmq.io)
- [TypeORM Docs](https://typeorm.io)
- [pgvector](https://github.com/pgvector/pgvector)
- [Passport.js](http://www.passportjs.org/)
