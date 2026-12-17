# Enterprise Knowledge Platform

## Resumen del proyecto

Plataforma de conocimiento empresarial (RAG seguro multi-tenant). Los empleados
consultan documentación interna en lenguaje natural, pero solo pueden recuperar
información autorizada según su rol. La seguridad es determinista (se aplica en
SQL, nunca depende del LLM); la búsqueda es adaptativa (un agente decide cómo
buscar, nunca si tiene permiso).

Frase de venta para portafolio: "El acceso a la información es determinista, la
recuperación de información es adaptativa."

## Stack técnico

- **Frontend**: Next.js, React, TailwindCSS
- **Backend**: NestJS, TypeScript
- **Base de datos**: PostgreSQL + pgvector (imagen `pgvector/pgvector:pg16`, NO
  la imagen oficial `postgres` — no trae la extensión)
- **Almacenamiento de archivos**: MinIO en desarrollo, AWS S3 en producción
- **Colas**: BullMQ + Redis (procesamiento asíncrono de documentos)
- **Embeddings**: OpenAI `text-embedding-3-small` (1536 dimensiones)
- **LLM**: OpenAI `gpt-4o-mini` vía tool calling nativo (sin LangChain/LangGraph)
- **Contenedores**: Docker Compose (servicios: postgres, redis, minio)

## Reglas de arquitectura NO NEGOCIABLES

1. **El filtro RBAC siempre va dentro del WHERE de la consulta SQL vectorial.**
   Nunca como post-filtro en la capa de aplicación después de traer resultados
   de la base de datos. Ver query de referencia abajo.
2. **El agente decide CÓMO buscar, nunca QUÉ puede ver.** El filtrado de
   permisos ocurre antes de que el agente actúe, no es una decisión suya.
3. **Aislamiento multi-tenant en cada query**: toda consulta a `documents` o
   `chunks` debe filtrar también por `company_id`, no solo por rol.
4. **Solo se consulta la última versión de un documento** (`is_latest = true`)
   salvo que se pida explícitamente el historial.
5. Antes de crear las tablas en una sesión nueva, correr siempre
   `CREATE EXTENSION IF NOT EXISTS vector;`

## Reglas de negocio (RAG / documentos)

- **No se permiten documentos duplicados por empresa.** Antes de indexar, se
  calcula un hash SHA-256 del contenido del archivo (`documents.content_hash`).
  Si ya existe un documento con el mismo hash para la misma `company_id` y
  `is_latest = true`, se rechaza la subida (409) con un mensaje claro y no se
  vuelve a indexar. (Índice único en BD como red de seguridad ante carreras.)
- Un documento solo se considera consultable cuando termina la indexación
  (`indexed_at` no nulo) y su estado no es de error (`indexing_error` nulo).
- La respuesta al usuario es conversacional (el asistente responde la pregunta);
  los detalles de recuperación (fragmentos/IDs/scores) no se exponen en la UI.

### Query de referencia (RBAC + multi-tenant + versión, en una sola query)

```sql
SELECT c.id, c.content, c.document_id,
       c.embedding <-> $1 AS distance
FROM chunks c
JOIN documents d ON d.id = c.document_id
JOIN document_permissions dp ON dp.document_id = d.id
WHERE dp.role_id = $2          -- rol del usuario autenticado
  AND d.company_id = $3        -- aislamiento multi-tenant
  AND d.is_latest = true       -- solo la última versión
ORDER BY distance
LIMIT 10;
```

## Modelo de datos

Entidades: `companies`, `roles` (por empresa), `users`, `documents`,
`document_permissions`, `chunks` (con columna `embedding vector(1536)` e índice
HNSW), `conversations`, `messages` (con `used_chunk_ids UUID[]` para
trazabilidad), `audit_logs` (con `agent_trace JSONB` para loguear decisiones
del agente).

El esquema SQL completo vive en `/db/schema.sql` (crear este archivo al
iniciar el proyecto).

## Diseño del agente (RAG module)

En vez de un pipeline fijo `pregunta → vector search → LLM`, el flujo es:

```
Pregunta → filtrado por permisos (determinista, ya resuelto) → Agente decide:
   - ¿Descompone la pregunta en sub-preguntas?
   - ¿Busca directo o pide aclaración?
   - ¿Los resultados alcanzan o reformula la query?
→ Re-rank de resultados → LLM → respuesta
```

Cada decisión del agente se loguea en `audit_logs.agent_trace` (JSONB, sin
esquema rígido).

## Funcionalidades del MVP

1. Autenticación (JWT + refresh tokens), multi-tenant
2. Gestión documental (subir, versionar, eliminar PDFs/imágenes)
3. Pipeline de indexación asíncrono: upload → S3/MinIO → extracción de texto
   (pdf-parse, local) → chunking → embeddings (OpenAI) → pgvector, todo vía
   workers BullMQ
4. Búsqueda semántica con agente (ver arriba) respetando RBAC
5. Historial de conversaciones
6. Auditoría de consultas (usuario, documentos accedidos, tiempo de respuesta,
   trace del agente)
7. Versionado de documentos
8. Dashboard administrativo (documentos indexados, usuarios, roles, consultas,
   tiempo promedio de respuesta, estado de indexación)

## Explícitamente fuera de alcance

Kubernetes, multi-región, alta disponibilidad, microservicios. No aportan
señal en un portafolio individual y consumen tiempo que rinde más en otras
partes del proyecto.

## Comandos útiles

```bash
# Levantar el stack
docker compose up -d

# Entrar a psql dentro del contenedor de Postgres
docker compose exec postgres psql -U <usuario> -d <basededatos>

# Ejecutar un archivo .sql sin entrar interactivo
docker compose exec -T postgres psql -U <usuario> -d <basededatos> < db/schema.sql

# Correr migraciones (ajustar según ORM elegido: TypeORM / Prisma)
# npm run migration:run
```

## Estado actual

Fase de diseño completada: arquitectura, modelo de datos y diseño del agente
definidos. Próximo paso: levantar `docker-compose.yml` inicial y crear el
esquema de base de datos.

## Alcance: qué NO leer ni tocar

- `node_modules/`, `dist/`, `coverage/`, `.env` — deben estar en `.gitignore`;
  no son parte del código fuente relevante.
- No usamos LangChain, LangGraph, ni frameworks de agentes — si aparece
  cualquier referencia residual a estas librerías (ej. de un scaffold
  inicial), ignorarla o eliminarla, no asumir que se van a usar.
- Módulos aún no implementados (ver "Estado actual" abajo) no deben leerse
  como si ya tuvieran lógica — confirmar primero si existen antes de asumir
  su contenido.

## Documentación actualizada de librerías

Este proyecto usa el MCP de Context7. Antes de escribir código que dependa de
la sintaxis específica de una librería con cambios frecuentes (Next.js,
NestJS, TanStack Query, Prisma/TypeORM, etc.), consultar Context7 para
obtener la documentación y sintaxis actuales en vez de asumir conocimiento de
entrenamiento, que puede estar desactualizado.

Las decisiones de arquitectura de este documento (ej. "usar App Router") son
independientes de esto y no cambian — Context7 se usa para la sintaxis de
implementación, no para las decisiones de diseño.

## Exploración eficiente de código con graphify

**Regla: graphify para descubrir, `Read` solo para código exacto.**
graphify devuelve **nodos y relaciones** (qué existe, dónde vive, qué toca
qué) — no el cuerpo textual del código. Sirve para el "¿qué toca qué?", no
para el "¿qué hace exactamente esta función?".

**Flujo recomendado:**
1. **Primera exploración de un módulo/pipeline:** `/graphify update .` crea o
   actualiza el grafo.
2. **Para entender arquitectura, dependencias o alcance:** `/graphify query
   "pregunta"`, `/graphify path "ModuloA" "ModuloB"`, `/graphify explain
   "Concepto"`. Usar esto primero, siempre.
3. **Usar `Read` solo cuando la tarea necesita el código textual exacto**:
   - Vas a citar o transcribir código real (una query SQL, el cuerpo de una
     función, un mensaje de error literal).
   - Vas a editar el archivo (`Edit`/`Write` exige haber leído el archivo).
   - graphify señaló el nodo relevante pero no alcanza el detalle (no expande
     cuerpos de función completos) — en ese caso, leer *solo* ese archivo o
     rango de líneas, no el módulo entero "por si acaso".
4. **No releer** un archivo cuando la pregunta ya quedó respondida a nivel
   estructural por graphify — eso es el caso que hay que evitar.

**Módulos ya con grafo generado:**
- Pipeline de indexación (extracción → chunking → embeddings → pgvector)
- Search/agent pipeline (búsqueda semántica con IA)
- Conversations (historial persistente)

## Documentos relacionados

- **`BACKEND_ARCHITECTURE.md`** — estructura de módulos NestJS, dónde vive el
  filtro RBAC, diseño del agente, y el razonamiento detrás de cada decisión.
  Leer antes de tocar código del backend.
- **`FRONTEND_ARCHITECTURE.md`** — estructura de carpetas Next.js, manejo de
  estado, autenticación, y el selector de rol simulado para demo. Leer antes
  de tocar código del frontend.

## Convenciones de código

(Completar a medida que se decidan: ORM elegido, estilo de commits, linting.)

## README

Debes realizar un readme.md para que más desarrolladores puedan saber cómo funciona todo el código por dentro y no tengan problemas.