# Enterprise Knowledge Platform - Backend

NestJS backend for the Enterprise Knowledge Platform RAG system.

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Setup environment:**
   ```bash
   cp .env.example .env
   ```

3. **Run in development mode:**
   ```bash
   npm run start:dev
   ```

The API will be available at `http://localhost:3000`

## Project Structure

```
src/
├── auth/            → JWT authentication and guards
├── companies/       → Multi-tenancy management
├── users/           → User and role management
├── documents/       → Document upload and versioning
├── ingestion/       → BullMQ worker for document processing
├── search/          → RAG module with agent and RBAC filter
├── conversations/   → Chat history and messages
├── audit/           → Query logging and agent traces
└── dashboard/       → Admin panel endpoints
```

## Key Architecture Decisions

- **RBAC Filter**: Applied in SQL WHERE clause, not as post-filter
- **Agent**: Uses native tool calling (Claude/GPT), no LangChain
- **Worker**: Ingestion processor runs in same process (monolithic)
- **Database**: TypeORM with PostgreSQL + pgvector

See `BACKEND_ARCHITECTURE.md` for detailed architecture documentation.

## Available Scripts

- `npm run build` - Build for production
- `npm run start` - Start server
- `npm run start:dev` - Start with hot reload
- `npm run lint` - Run ESLint
- `npm test` - Run tests
- `npm test:watch` - Run tests in watch mode
- `npm test:cov` - Run tests with coverage
