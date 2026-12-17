# Graph Report - project3  (2026-09-14)

## Corpus Check
- 126 files · ~28,020 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 969 nodes · 1534 edges · 115 communities (41 shown, 74 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 40 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `29524a2f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Auth Controller (login/logout/cookie)
- Search Page & Documents Table (Frontend)
- Audit Controller & Module
- Backend TypeScript Config
- Root Layout, Providers & Toast System
- AuditLog Entity & TypeORM Relations
- Frontend Dev Tooling (ESLint/PostCSS)
- Documents Service & Chunk Entity
- Frontend TypeScript Config
- Agent Tools & Module Map (RAG)
- Conversations Controller
- Dashboard Layout & DemoRoleSwitcher
- Conversation Entity & Base Entity
- Documents Controller Endpoints
- Companies Controller & Module
- Ingestion Worker (BullMQ Stub)
- Adaptive RAG Architecture (Rationale)
- Conversation History UI & Dialog
- Frontend Pages & Card Component
- Dashboard Controller & Service
- Backend Dev Dependencies
- Backend NPM Scripts
- MinIO Storage Service
- Admin Page & Audit Hooks
- Chat UI Primitives (Avatar/Input/Progress)
- App Bootstrap & Root Module
- Sidebar Nav & Button Component
- Select Component (shadcn)
- Backend Runtime Dependencies
- Frontend Utility Dependencies
- Frontend Architecture Decisions (Rationale)
- package.json Metadata
- Embeddings Service Stub
- Project Overview & Stack Decisions
- Backend README & Env Setup Docs
- Docker Compose Services
- Tabs Component (shadcn)
- Monolithic Worker Rationale
- Label Component (shadcn)
- bcryptjs
- class-transformer
- class-validator
- cookie-parser
- dotenv
- minio
- multer
- @nestjs/bullmq
- @nestjs/common
- @nestjs/config
- @nestjs/core
- @nestjs/jwt
- @nestjs/passport
- @nestjs/platform-express
- @nestjs/typeorm
- passport-jwt
- middleware.ts
- bullmq
- redis
- @google/generative-ai
- rxjs
- typeorm
- eslint
- @nestjs/schematics
- ts-jest
- openai
- @types/jest
- passport
- typescript
- @typescript-eslint/eslint-plugin
- @typescript-eslint/parser
- bcryptjs.d.ts
- date-fns
- next.config.mjs
- next-env.d.ts
- @hookform/resolvers
- pdf-parse
- next
- @radix-ui/react-avatar
- @radix-ui/react-dialog
- @radix-ui/react-dropdown-menu
- @radix-ui/react-label
- @radix-ui/react-progress
- @radix-ui/react-scroll-area
- @radix-ui/react-select
- @radix-ui/react-slot
- @radix-ui/react-tabs
- @radix-ui/react-toast
- react
- react-hook-form
- recharts
- tailwind-merge
- tailwindcss-animate
- @tanstack/react-query
- @tanstack/react-query-devtools
- zod
- postcss.config.mjs
- tailwind.config.ts
- Key Endpoints (Quickstart)
- Graphify Knowledge Graph Workflow Instructions
- Key Architecture Decisions (backend/README.md summary)
- companies (entity)
- conversations (entity)
- Docker Compose (frontend, backend, postgres, redis, minio)
- Claude/GPT via native tool calling (no LangChain/LangGraph)
- users (entity)
- Pending frontend decisions (shared types gen, error handling, dark mode)
- Quick Start Guide
- Database Schema Documentation (README)
- Vector Search Performance Tuning (HNSW)
- Portfolio Selling Points
- @nestjs/cli
- @types/passport-jwt
- clsx

## God Nodes (most connected - your core abstractions)
1. `User` - 29 edges
2. `cn()` - 29 edges
3. `Document` - 27 edges
4. `BaseEntity` - 22 edges
5. `compilerOptions` - 20 edges
6. `Company` - 19 edges
7. `AuditLog` - 18 edges
8. `Conversation` - 18 edges
9. `Role` - 18 edges
10. `compilerOptions` - 16 edges

## Surprising Connections (you probably didn't know these)
- `No LangChain (README rationale + tool-calling flow example)` --semantically_similar_to--> `No Agent Framework — Native LLM Tool Calling`  [INFERRED] [semantically similar]
  README.md → BACKEND_ARCHITECTURE.md
- `Worker Runs in Same Process (README pros/cons)` --semantically_similar_to--> `Ingestion Worker Runs in Same Process as API`  [INFERRED] [semantically similar]
  README.md → BACKEND_ARCHITECTURE.md
- `RBAC is in SQL, Not in the Agent (README)` --semantically_similar_to--> `RBAC Filter Lives in search/ Service, Not a Global Guard`  [INFERRED] [semantically similar]
  README.md → BACKEND_ARCHITECTURE.md
- `search(query) tool (README)` --semantically_similar_to--> `buscar(query) tool`  [INFERRED] [semantically similar]
  README.md → BACKEND_ARCHITECTURE.md
- `reformulate(query) tool (README)` --semantically_similar_to--> `reformular(query_original) tool`  [INFERRED] [semantically similar]
  README.md → BACKEND_ARCHITECTURE.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Agent Native Tool-Calling Interface (search/reformulate/clarify, ES+EN)** — backend_architecture_agent_tool_buscar, backend_architecture_agent_tool_reformular, backend_architecture_agent_tool_pedir_aclaracion, readme_agent_tool_search, readme_agent_tool_reformulate, readme_agent_tool_ask_clarification [INFERRED 0.85]
- **NestJS Modular Monolith — 9 Domain Modules** — backend_architecture_module_auth, backend_architecture_module_companies, backend_architecture_module_users, backend_architecture_module_documents, backend_architecture_module_ingestion, backend_architecture_module_search, backend_architecture_module_conversations, backend_architecture_module_audit, backend_architecture_module_dashboard [EXTRACTED 1.00]
- **Deterministic security enforced in one SQL query (RBAC + multi-tenant + latest version)** — claude_rbac_where_filter, claude_multi_tenant_isolation, claude_document_versioning, claude_reference_query [EXTRACTED 1.00]
- **Adaptive agent search bounded by permissions, with full decision audit trail** — claude_agent_rag_design, claude_audit_logs, claude_agent_scope_boundary [INFERRED 0.85]
- **Asynchronous document indexing pipeline (storage, queue, vector store)** — claude_indexing_pipeline, claude_minio_s3_storage, claude_bullmq_redis, claude_pgvector_stack [EXTRACTED 1.00]

## Communities (115 total, 74 thin omitted)

### Community 0 - "Auth Controller (login/logout/cookie)"
Cohesion: 0.05
Nodes (33): AuthController, Body, Controller, Get, Post, UseGuards, AuthModule, Module (+25 more)

### Community 1 - "Search Page & Documents Table (Frontend)"
Cohesion: 0.06
Nodes (36): DocumentStatusBadge(), STATUS_CONFIG, AgentTraceBadge(), DECISION_LABEL, SearchView(), TurnEntry, SourcesIndicator(), Badge() (+28 more)

### Community 2 - "Audit Controller & Module"
Cohesion: 0.06
Nodes (30): EmbeddingsService, Injectable, ConversationsController, Body, Controller, Get, Param, Post (+22 more)

### Community 3 - "Backend TypeScript Config"
Cohesion: 0.04
Nodes (48): compilerOptions, allowSyntheticDefaultImports, baseUrl, declaration, declarationMap, emitDecoratorMetadata, esModuleInterop, experimentalDecorators (+40 more)

### Community 4 - "Root Layout, Providers & Toast System"
Cohesion: 0.17
Nodes (15): ToastActionElement, ToastProps, Action, ActionType, actionTypes, addToRemoveQueue(), dispatch(), genId() (+7 more)

### Community 5 - "AuditLog Entity & TypeORM Relations"
Cohesion: 0.20
Nodes (14): BaseEntity, Company, Column, Entity, OneToMany, Role, Column, Entity (+6 more)

### Community 6 - "Frontend Dev Tooling (ESLint/PostCSS)"
Cohesion: 0.07
Nodes (28): autoprefixer, eslint-config-next, devDependencies, autoprefixer, eslint, eslint-config-next, postcss, tailwindcss (+20 more)

### Community 7 - "Documents Service & Chunk Entity"
Cohesion: 0.13
Nodes (20): InjectRepository, Chunk, Column, Entity, Index, JoinColumn, ManyToOne, Document (+12 more)

### Community 8 - "Frontend TypeScript Config"
Cohesion: 0.07
Nodes (26): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+18 more)

### Community 9 - "Agent Tools & Module Map (RAG)"
Cohesion: 0.06
Nodes (45): agent.service.ts, buscar(query) tool, pedir_aclaracion() tool, reformular(query_original) tool, audit module (query & agent trace logging), auth module (JWT, refresh tokens, guards), companies module (multi-tenancy), conversations module (chat history) (+37 more)

### Community 10 - "Conversations Controller"
Cohesion: 0.10
Nodes (19): Architecture, Backend (5 files, ~150 LOC added), Commit, Design Decisions & Tradeoffs, End-to-End Test (Python script, 100% pass), Files Modified, Frontend (4 files, ~60 LOC added/modified), Key Changes (+11 more)

### Community 11 - "Dashboard Layout & DemoRoleSwitcher"
Cohesion: 0.18
Nodes (13): DEMO_ACCOUNTS, DemoRoleSwitcher(), LABEL_BY_EMAIL, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioItem (+5 more)

### Community 12 - "Conversation Entity & Base Entity"
Cohesion: 0.16
Nodes (14): InjectRepository, Conversation, Column, Entity, Index, JoinColumn, ManyToOne, OneToMany (+6 more)

### Community 13 - "Documents Controller Endpoints"
Cohesion: 0.12
Nodes (12): DocumentsController, Controller, Get, Param, Post, Request, UseGuards, DocumentsService (+4 more)

### Community 14 - "Companies Controller & Module"
Cohesion: 0.14
Nodes (10): CompaniesController, Body, Controller, Get, Post, CompaniesModule, Module, CompaniesService (+2 more)

### Community 15 - "Ingestion Worker (BullMQ Stub)"
Cohesion: 0.12
Nodes (16): 1. Local PDF Extraction (Cost reduction: ~100% extraction API cost for native PDFs), 2. Paragraph-Aware Chunking (Cost reduction: ~10% embedding + improved synthesis quality), 3. Explicit Empty Extraction Handling, API Changes, Cost Impact, Document Indexing Optimization: Local Extraction + Paragraph-Aware Chunking, Files Modified, Follow-Up Opportunities (+8 more)

### Community 16 - "Adaptive RAG Architecture (Rationale)"
Cohesion: 0.18
Nodes (11): AuditModule, Module, AuditService, Injectable, InjectRepository, AuditLog, Column, Entity (+3 more)

### Community 17 - "Conversation History UI & Dialog"
Cohesion: 0.05
Nodes (56): LoginPage(), NOTE: All inputs below are React controlled components (value + onChange)., AdminPage(), StatTile(), TopDocumentsChart(), DocumentsTable(), ConversationList(), ChatBubble() (+48 more)

### Community 18 - "Frontend Pages & Card Component"
Cohesion: 0.16
Nodes (10): InjectRepository, Column, Entity, Index, JoinColumn, ManyToOne, OneToMany, User (+2 more)

### Community 19 - "Dashboard Controller & Service"
Cohesion: 0.21
Nodes (7): DashboardController, Controller, Get, Request, UseGuards, DashboardService, Injectable

### Community 20 - "Backend Dev Dependencies"
Cohesion: 0.15
Nodes (13): devDependencies, jest, ts-loader, @types/cookie-parser, @types/express, @types/multer, @types/node, @types/node (+5 more)

### Community 21 - "Backend NPM Scripts"
Cohesion: 0.15
Nodes (13): scripts, build, lint, migration:generate, migration:revert, migration:run, start, start:debug (+5 more)

### Community 22 - "MinIO Storage Service"
Cohesion: 0.06
Nodes (20): ChunkingModule, Module, Chunk, ChunkingService, Injectable, ExtractionModule, Module, TextExtractionService (+12 more)

### Community 23 - "Admin Page & Audit Hooks"
Cohesion: 0.23
Nodes (5): AuditController, Controller, Get, Request, UseGuards

### Community 24 - "Chat UI Primitives (Avatar/Input/Progress)"
Cohesion: 0.17
Nodes (11): 1. Levantar servicios de infraestructura (Docker), 2. Instalar dependencias (solo si es necesario), 3. Iniciar Backend (Puerto 3001), 4. Iniciar Frontend (Puerto 3000), 5. Acceder a la aplicación, Atajo rápido (ejecutar en background), Comandos para levantar la aplicación completa, Detener la aplicación (+3 more)

### Community 25 - "App Bootstrap & Root Module"
Cohesion: 0.18
Nodes (11): AppModule, Module, ConversationsModule, Module, DashboardModule, Module, DocumentsModule, Module (+3 more)

### Community 26 - "Sidebar Nav & Button Component"
Cohesion: 0.32
Nodes (6): DashboardSidebar(), NAV_ITEMS, Button, ButtonProps, buttonVariants, useLogout()

### Community 27 - "Select Component (shadcn)"
Cohesion: 0.36
Nodes (7): Toast, ToastAction, ToastClose, ToastDescription, ToastTitle, toastVariants, ToastViewport

### Community 28 - "Backend Runtime Dependencies"
Cohesion: 0.22
Nodes (9): @anthropic-ai/sdk, dependencies, @anthropic-ai/sdk, pg, pgvector, reflect-metadata, pg, pgvector (+1 more)

### Community 29 - "Frontend Utility Dependencies"
Cohesion: 0.29
Nodes (7): class-variance-authority, dependencies, class-variance-authority, lucide-react, react-dom, lucide-react, react-dom

### Community 30 - "Frontend Architecture Decisions (Rationale)"
Cohesion: 0.29
Nodes (7): Agent decides HOW to search, never WHAT it can see, roles (entity, per company), Decision: Next.js App Router over Pages Router, DemoRoleSwitcher: simulated role selector for demo purposes, Next.js folder structure (app/, components/, lib/, hooks/), Decision: shadcn/ui + TailwindCSS over Material UI/Chakra, Decision: TanStack Query for server state

### Community 31 - "package.json Metadata"
Cohesion: 0.33
Nodes (5): author, description, license, name, version

### Community 32 - "Embeddings Service Stub"
Cohesion: 0.43
Nodes (5): DashboardLayout(), RootPage(), getAuthCookie(), isAuthenticated(), SessionUser

### Community 33 - "Project Overview & Stack Decisions"
Cohesion: 0.33
Nodes (6): BACKEND_ARCHITECTURE.md (related doc, not read in this chunk), Context7 MCP for up-to-date library docs, Enterprise Knowledge Platform (project overview), Next.js / React / TailwindCSS frontend stack, FRONTEND_ARCHITECTURE.md (frontend deep-dive doc), Decision: JWT stored in httpOnly cookie, not localStorage

### Community 34 - "Backend README & Env Setup Docs"
Cohesion: 0.40
Nodes (5): Backend Architecture (NestJS) Deep-Dive Document, backend/.env.example (referenced, not yet read), Backend README Overview, Environment Variables Setup, Enterprise Knowledge Platform - README Overview

### Community 35 - "Docker Compose Services"
Cohesion: 0.60
Nodes (5): minio service (minio/minio:latest), postgres service (pgvector/pgvector:pg16), redis service (redis:7-alpine), Services Table (ports & credentials), Stack Table (README)

### Community 36 - "Tabs Component (shadcn)"
Cohesion: 0.40
Nodes (3): metadata, Providers(), Toaster()

### Community 37 - "Monolithic Worker Rationale"
Cohesion: 0.67
Nodes (3): Modules Map 1:1 to Domain Entities (Modular Monolith), Ingestion Worker Runs in Same Process as API, Worker Runs in Same Process (README pros/cons)

### Community 38 - "Label Component (shadcn)"
Cohesion: 0.83
Nodes (3): DocumentUploader(), useToast(), useUploadDocument()

## Ambiguous Edges - Review These
- `Explicitly out of scope: Kubernetes, multi-region, HA, microservices` → `MVP views: Login, Search/Chat, Documents, History, Admin dashboard`  [AMBIGUOUS]
  FRONTEND_ARCHITECTURE.md · relation: cites

## Knowledge Gaps
- **286 isolated node(s):** `name`, `version`, `description`, `author`, `license` (+281 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **74 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **What is the exact relationship between `Explicitly out of scope: Kubernetes, multi-region, HA, microservices` and `MVP views: Login, Search/Chat, Documents, History, Admin dashboard`?**
  _Edge tagged AMBIGUOUS (relation: cites) - confidence is low._
- **Why does `dependencies` connect `Frontend Utility Dependencies` to `Frontend Dev Tooling (ESLint/PostCSS)`, `date-fns`, `@hookform/resolvers`, `next`, `@radix-ui/react-avatar`, `@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-label`, `@radix-ui/react-progress`, `@radix-ui/react-scroll-area`, `@radix-ui/react-select`, `@radix-ui/react-slot`, `@radix-ui/react-tabs`, `@radix-ui/react-toast`, `react`, `react-hook-form`, `recharts`, `tailwind-merge`, `tailwindcss-animate`, `@tanstack/react-query`, `@tanstack/react-query-devtools`, `zod`, `clsx`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **Why does `useToast()` connect `Label Component (shadcn)` to `Tabs Component (shadcn)`, `Root Layout, Providers & Toast System`, `Dashboard Layout & DemoRoleSwitcher`, `react`, `Select Component (shadcn)`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Why does `react` connect `react` to `Frontend Utility Dependencies`, `Label Component (shadcn)`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **What connects `name`, `version`, `description` to the rest of the system?**
  _286 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Auth Controller (login/logout/cookie)` be split into smaller, more focused modules?**
  _Cohesion score 0.05451127819548872 - nodes in this community are weakly interconnected._
- **Should `Search Page & Documents Table (Frontend)` be split into smaller, more focused modules?**
  _Cohesion score 0.05819209039548023 - nodes in this community are weakly interconnected._