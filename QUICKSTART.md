# Enterprise Knowledge Platform - Quick Start

## Prerequisites
- Docker & Docker Compose
- Node.js 20+
- npm

## Setup

### 1. Database & Services
```bash
# From project root
docker compose up -d

# Verify schema loaded
docker compose exec postgres psql -U project3user -d project3_db -c "\dt"
```

### 2. Backend
```bash
cd backend

# Install deps
npm install

# Configure env
cp .env.example .env
# Edit .env and set OPENAI_API_KEY=...

# Development
npm run start:dev
```

### 3. Frontend (Next.js)
```bash
cd frontend
npm install
npm run dev
```

## Architecture

**Deterministic Security**: RBAC filter lives in SQL WHERE clause, never as post-filter.

**Adaptive Search**: The agent (OpenAI gpt-4o-mini) decides HOW to search, not WHAT the user can see.

**Multi-tenant**: Every query filters by `company_id`.

**Versionable**: Only `is_latest=true` documents are searched unless history is requested.

## Key Endpoints

- `POST /auth/register` - Register user
- `POST /auth/login` - Login
- `POST /documents/upload` - Upload document
- `POST /search/query` - Semantic search (returns synthesizedResponse)
- `POST /search/chat` - Conversational search with history
- `POST /conversations` - Create conversation
- `GET /audit/logs` - Query audit trail

## Services

| Service | Port | Credentials |
|---------|------|-------------|
| PostgreSQL (+pgvector) | 5433 (host) -> 5432 | user/pass in `.env` |
| Redis | 6379 | No auth (dev) |
| MinIO | 9000 | minioadmin/minioadmin123 |
| Backend API | 3001 | JWT auth |
| Frontend | 3002 | - |
| MinIO Console | 9001 | minioadmin/minioadmin123 |

## Development

- Hot reload (backend): `npm run start:dev`
- Backend tests: `npm test`
- Backend build: `npm run build`
- Frontend dev: `npm run dev`

## Environment Variables

Copy `backend/.env.example` -> `backend/.env` and fill in:
- Database/Redis/MinIO credentials
- JWT secrets
- `OPENAI_API_KEY` (required for embeddings + agent + response generation)

See `backend/.env.example` for all options.
