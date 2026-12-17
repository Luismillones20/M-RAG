# Enterprise Knowledge Platform

Una plataforma de conocimiento empresarial segura, multi-tenant, con **control de acceso determinista (RBAC)** y **recuperación adaptativa de información (RAG)**.

**Tagline:** *El acceso a la información es determinista; la recuperación de información es adaptativa.*

## ¿Qué es?

Un sistema que permite a los empleados de una empresa consultar documentación interna en **lenguaje natural**, pero **garantiza que solo ven información autorizada según su rol**. El filtrado de permisos sucede en la capa SQL (determinista, seguro), mientras que el agente decide **cómo** buscar de forma inteligente (reformular, pedir aclaración o buscar directo) y responde como un asistente conversacional.

### Flujo de búsqueda

```
Pregunta en lenguaje natural
    ↓
[Agente de búsqueda - OpenAI gpt-4o-mini]
  ├─ ¿Reformular la pregunta?
  ├─ ¿Pedir aclaración?
  └─ ¿Buscar directamente?
    ↓
[Vector Search con pgvector]
  ├─ Generar embedding (OpenAI text-embedding-3-small, 1536 dims)
  ├─ Buscar en pgvector
  └─ Filtro RBAC en SQL WHERE (rol + company_id + is_latest)
    ↓
[Respuesta + Auditoría]
  ├─ Respuesta en lenguaje natural (solo el contenido autorizado)
  └─ Registro de acceso + trazabilidad (used_chunk_ids, agent_trace)
    ↓
Respuesta al usuario
```

## Stack técnico

| Componente | Tecnología | Versión |
|------------|-----------|---------|
| **Frontend** | Next.js | 15 |
| **Backend** | NestJS | 10 |
| **Base de datos** | PostgreSQL + pgvector | 16 |
| **Cache/Colas** | Redis + BullMQ | 7 / 5.x |
| **Storage** | MinIO (dev) / AWS S3 (prod) | S3 compatible |
| **Extracción de texto** | `pdf-parse` v2 (local) | 2.x |
| **Embeddings** | OpenAI `text-embedding-3-small` | 1536 dims |
| **Agente / síntesis** | OpenAI `gpt-4o-mini` (tool calling) | - |
| **Auth** | JWT + Passport | - |

## Requisitos previos

- Docker & Docker Compose
- Node.js 18+
- npm
- Clave de API:
  - `OPENAI_API_KEY` (embeddings, agente y síntesis de respuestas)

## Instalación y setup

### 1. Clonar y instalar dependencias

```bash
git clone <repo>
cd project3

# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configurar variables de entorno

#### Backend (`.env`)

```bash
# Database
DATABASE_HOST=localhost
DATABASE_PORT=5433
DATABASE_USER=project3user
DATABASE_PASSWORD=project3password
DATABASE_NAME=project3_db

# Redis (BullMQ)
REDIS_HOST=localhost
REDIS_PORT=6379

# MinIO (S3 compatible)
MINIO_ENDPOINT=localhost
MINIO_PORT=9000
MINIO_USE_SSL=false
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin123
MINIO_BUCKET=project3

# OpenAI (embeddings + agente + síntesis)
OPENAI_API_KEY=<tu-clave-de-openai>

# Auth
JWT_SECRET=your-super-secret-key-change-this

# Environment
NODE_ENV=development
PORT=3001
```

#### Frontend (`.env.local`)

```bash
NEXT_PUBLIC_API_URL=http://localhost:3001
```

### 3. Levantar infraestructura

```bash
docker compose up -d

# Espera a que los servicios estén listos
docker compose exec postgres psql -U project3user -d project3_db -c "\dt"
```

**Servicios disponibles:**
- PostgreSQL (+ pgvector): `localhost:5433`
- Redis: `localhost:6379`
- MinIO: `localhost:9001` (console) / `localhost:9000` (API)

### 4. Cargar datos de prueba (opcional)

```bash
docker compose exec -T postgres psql -U project3user -d project3_db < db/seed_demo.sql
```

## Correr la aplicación

### Backend

```bash
cd backend
npm run start:dev
# Escucha en http://localhost:3001
```

### Frontend

```bash
cd frontend
npm run dev
# Escucha en http://localhost:3002
```

### Ambos simultáneamente

Levanta backend y frontend en terminales separadas (`npm run start:dev` en `backend/` y `npm run dev` en `frontend/`).

## Usuarios de prueba

**Contraseña para todos: `demo1234`**

| Email | Rol | Empresa | Acceso |
|-------|-----|---------|--------|
| `demo-ceo@acme.test` | CEO | Acme Demo Corp | Todos los documentos |
| `demo-hr@acme.test` | HR Manager | Acme Demo Corp | Handbook + Salary Bands |
| `demo-employee@acme.test` | Employee | Acme Demo Corp | Solo Handbook |

### Documentos de prueba

1. **Company Handbook** - Visible para: CEO, HR, Employee
2. **Salary Bands 2026** - Visible para: CEO, HR Manager
3. **Board Meeting Minutes Q2** - Visible para: CEO solo

Prueba cambiar de rol con el **DemoRoleSwitcher** en el sidebar para ver cómo cambian los resultados.

## Estructura del proyecto

```
project3/
├── backend/
│   ├── src/
│   │   ├── auth/              # Autenticación JWT
│   │   ├── documents/         # Gestión de documentos
│   │   ├── ingestion/         # Pipeline de indexación (BullMQ)
│   │   ├── search/            # Vector search + agente
│   │   ├── conversations/     # Historial de chat
│   │   ├── audit/             # Auditoría y logging
│   │   ├── dashboard/         # Admin dashboard
│   │   ├── common/            # Servicios compartidos
│   │   │   ├── extraction/    # Extracción de texto
│   │   │   ├── chunking/      # Chunking de documentos
│   │   │   ├── embeddings/    # Generación de embeddings
│   │   │   └── storage/       # MinIO/S3
│   │   └── users/             # Gestión de usuarios
│   └── package.json
├── frontend/
│   ├── app/
│   │   ├── (auth)/            # Login
│   │   ├── (dashboard)/       # Búsqueda, documentos, historial, admin
│   │   └── layout.tsx
│   ├── components/
│   │   ├── search/            # Componentes de búsqueda
│   │   ├── documents/         # Gestión de documentos
│   │   ├── admin/             # Dashboard admin
│   │   └── ui/                # Componentes reutilizables
│   ├── hooks/                 # React hooks (useSearch, useAuth, etc)
│   ├── lib/                   # Utilidades y tipos
│   └── package.json
├── db/
│   ├── schema.sql             # Modelo de datos
│   └── seed_demo.sql          # Datos de prueba
├── docker-compose.yml
└── README.md
```

Ver [BACKEND_ARCHITECTURE.md](./BACKEND_ARCHITECTURE.md) para detalles del backend.
Ver [FRONTEND_ARCHITECTURE.md](./FRONTEND_ARCHITECTURE.md) para detalles del frontend.

## API Endpoints

### Autenticación

```
POST /auth/register
  Body: { email, password, company_id, role_id }

POST /auth/login
  Body: { email, password }
  Response: { user, access_token, refresh_token }

POST /auth/refresh
  Body: { refresh_token }
  Response: { access_token, refresh_token }
```

### Búsqueda

```
POST /search/query
  Headers: Authorization: Bearer <token>
  Body: { query: string }
  Response: { results, agent_trace, synthesizedResponse }

POST /search/chat
  Headers: Authorization: Bearer <token>
  Body: { query: string, conversationId?: string }
  Response: { conversationId, query, results, agent_trace, synthesizedResponse }
```

> `synthesizedResponse` es la respuesta en lenguaje natural que se muestra al usuario (chat normal). `results` y `agent_trace` se conservan para trazabilidad/auditoría.

### Documentos

```
GET /documents
  Headers: Authorization: Bearer <token>
  Response: [{ id, title, status, uploaded_by, created_at, ... }]

POST /documents/upload
  Headers: Authorization: Bearer <token>
  Body: FormData { file }
  Response: { id, title, file_path, status }

DELETE /documents/:id
  Headers: Authorization: Bearer <token>
  Response: { deleted: boolean }
```

### Dashboard

```
GET /dashboard/stats
  Headers: Authorization: Bearer <token>
  Response: { total_documents, indexed_documents, avg_response_time, ... }

GET /dashboard/top-documents
  Headers: Authorization: Bearer <token>
  Response: [{ title, access_count, ... }]

GET /dashboard/recent-queries
  Headers: Authorization: Bearer <token>
  Response: [{ query, results_count, response_time, agent_decision, ... }]
```

Ver [BACKEND_ARCHITECTURE.md](./BACKEND_ARCHITECTURE.md) para la lista completa de endpoints.

## Pipeline de indexación

Cuando se sube un documento:

1. **Upload a MinIO** → Almacenamiento seguro (S3 compatible)
2. **Encolear en BullMQ** → Procesamiento asíncrono (Redis)
3. **Extracción de texto** → `pdf-parse` v2 local (PDF con capa de texto)
4. **Chunking** → ~1200 caracteres por bloque (párrafos), con división de bloques sobredimensionados (500/50)
5. **Embeddings** → OpenAI `text-embedding-3-small` (1536 dimensiones)
6. **Almacenamiento en pgvector** → Inserción en `chunks` + índice HNSW
7. **Estado** → `documents.indexed_at` / `indexing_error`

El estado se puede monitorear en el dashboard.

## Características de seguridad

### RBAC (Role-Based Access Control)

El filtrado de permisos ocurre **en SQL**, nunca en la aplicación:

```sql
SELECT c.id, c.content, c.document_id, c.embedding <-> $1::vector AS distance
FROM chunks c
JOIN documents d ON d.id = c.document_id
JOIN document_permissions dp ON dp.document_id = d.id
WHERE dp.role_id = $2          -- Rol del usuario
  AND d.company_id = $3        -- Aislamiento multi-tenant
  AND d.is_latest = true       -- Solo última versión
ORDER BY distance ASC
LIMIT 10;
```

### Multi-tenant isolation

Cada consulta filtra por `company_id`, garantizando que usuarios de diferentes empresas nunca ven datos de otras.

### Auditoría y trazabilidad

Todas las búsquedas se registran en `audit_logs` con:
- Usuario, empresa, timestamp
- Documentos accedidos
- Decisión del agente (`agent_trace` JSONB)
- Tiempo de respuesta

Además, los mensajes del asistente guardan `used_chunk_ids` para trazabilidad interna (sin exponer detalles de recuperación al usuario final).

## Desarrollo

### Tests

```bash
cd backend
npm run test          # Jest
npm run test:watch
npm run test:cov
npm run build         # type-check/build
```

### Linting

```bash
cd backend
npm run lint

cd ../frontend
npm run lint
```

### Build

```bash
cd backend
npm run build

cd ../frontend
npm run build
```

## Troubleshooting

### "Connection refused" en PostgreSQL

```bash
# Verificar que el contenedor está corriendo
docker compose ps

# Ver logs
docker compose logs postgres

# Esperar y reintentar
docker compose down
docker compose up -d
sleep 10
```

### BullMQ jobs no se procesan

```bash
# Verificar Redis
docker compose exec redis redis-cli ping

# Reiniciar backend (el worker corre dentro del backend)
# (Ctrl+C y volver a levantar npm run start:dev)
```

### Sin `OPENAI_API_KEY`

Sin `OPENAI_API_KEY` el sistema no puede generar embeddings/síntesis reales. Para desarrollo, los embeddings pueden usar un fallback determinista, pero la respuesta conversacional requiere OpenAI.

### MinIO accesible pero S3 no

En producción, reemplaza la configuración de MinIO por credenciales de AWS S3. Ver [BACKEND_ARCHITECTURE.md](./BACKEND_ARCHITECTURE.md#storage).

## Performance

### Búsqueda vectorial

- Índice HNSW en `chunks.embedding` (`vector_cosine_ops`) para búsqueda eficiente
- pgvector retorna Top-10 resultados ordenados por distancia
- Filtro RBAC + multi-tenant aplicado en la misma query SQL

### Indexación asíncrona

- BullMQ + Redis → el upload no bloquea la respuesta
- Worker de ingestión procesa extracción, chunking, embeddings e inserción
- Estado visible vía `indexed_at` / `indexing_error`

### Caching

- React Query para estado de datos en frontend
- Índices PostgreSQL en `company_id`, `role_id`, `is_latest`

## Escalabilidad

### Horizontal

- Frontend: deploy a Vercel/Netlify (sin estado)
- Backend: múltiples instancias con load balancer (stateless)
- PostgreSQL: read replicas para queries de lectura
- Redis: Redis Cluster para BullMQ a escala

### Vertical

- Aumentar `m` y `ef_construction` en índice HNSW si volumen de chunks > 10M
- Usar chunks más pequeños si latencia es crítica
- Batch embeddings si throughput es limitante

## Roadmap

- [ ] LLM chat (generar respuestas, no solo traer chunks)
- [ ] Múltiples idiomas (extracción y búsqueda multilingual)
- [ ] Fine-tuning de embeddings con feedback del usuario
- [ ] Export de auditoría (PDF/CSV)
- [ ] Notificaciones en tiempo real (WebSocket)
- [ ] Integración con SSO (Okta, Azure AD)

## Licencia

MIT

## Contacto

Luis Millones - [@luismillonesutc](https://github.com/luismillonesutc)

---

**Última actualización:** 2026-12-14
