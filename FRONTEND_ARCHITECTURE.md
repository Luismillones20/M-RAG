# Frontend Architecture

Next.js 15 + React 19 frontend for the Enterprise Knowledge Platform. Provides the user interface for chat-based search, document management, conversation history, and admin dashboard.

## Directory Structure

```
frontend/
├── app/
│   ├── (auth)/
│   │   └── login/
│   │       └── page.tsx              # Login form
│   ├── (dashboard)/
│   │   ├── layout.tsx                # Dashboard layout with sidebar
│   │   ├── search/
│   │   │   └── page.tsx              # Vector search interface
│   │   ├── documents/
│   │   │   └── page.tsx              # Document management
│   │   ├── history/
│   │   │   └── page.tsx              # Conversation history
│   │   └── admin/
│   │       └── page.tsx              # Admin dashboard
│   ├── layout.tsx                    # Root layout
│   ├── page.tsx                      # Index redirect
│   ├── providers.tsx                 # TanStack Query + Toaster
│   ├── globals.css                   # TailwindCSS + custom styles
│   └── theme-provider.tsx            # next-themes for dark mode
├── components/
│   ├── ui/                           # shadcn/ui components (27 files)
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── badge.tsx
│   │   ├── card.tsx
│   │   ├── dialog.tsx
│   │   ├── scroll-area.tsx
│   │   ├── select.tsx
│   │   ├── table.tsx
│   │   ├── progress.tsx
│   │   ├── label.tsx
│   │   ├── avatar.tsx
│   │   ├── skeleton.tsx
│   │   ├── toast.tsx
│   │   ├── toaster.tsx
│   │   ├── dropdown-menu.tsx
│   │   ├── alert-dialog.tsx
│   │   └── ... (more Radix UI wrappers)
│   ├── search/
│   │   ├── SearchView.tsx            # Main chat interface
│   │   ├── ChatBubble.tsx            # Message bubbles (user/assistant)
│   │   ├── SourcesIndicator.tsx      # Display retrieved chunks
│   │   ├── AgentTraceBadge.tsx       # Show agent decision trace
│   │   └── search.module.css         # Component styles
│   ├── documents/
│   │   ├── DocumentUploader.tsx      # File upload button + progress
│   │   ├── DocumentsTable.tsx        # List with status polling
│   │   ├── DocumentStatusBadge.tsx   # Status indicator (processing/indexed/failed)
│   │   └── documents.module.css
│   ├── history/
│   │   ├── ConversationList.tsx      # Chat session list
│   │   └── history.module.css
│   ├── admin/
│   │   ├── StatTile.tsx              # Metric card component
│   │   ├── TopDocumentsChart.tsx     # Bar chart (recharts)
│   │   └── admin.module.css
│   ├── DashboardSidebar.tsx          # Navigation + demo role switcher
│   ├── ThemeToggle.tsx               # Dark mode button
│   └── DemoRoleSwitcher.tsx          # Role selection dropdown (demo)
├── hooks/
│   ├── useAuth.ts                    # login, logout, currentUser
│   ├── useSearch.ts                  # Vector search mutation
│   ├── useDocuments.ts               # Document list, upload, delete
│   ├── useConversations.ts           # Chat CRUD operations
│   ├── useAuditLogs.ts               # Dashboard metrics queries
│   └── use-toast.ts                  # Toast notification helper
├── lib/
│   ├── api-client.ts                 # Fetch wrapper (credentials included)
│   ├── auth.ts                       # Cookie utilities (server-side only)
│   ├── types.ts                      # Shared TypeScript types
│   ├── format.ts                     # Date, number formatting
│   ├── utils.ts                      # Utility functions (cn for class names)
│   └── constants.ts                  # App constants (API endpoints, etc)
├── middleware.ts                     # Next.js middleware (auth checks)
├── .env.local                        # Local environment variables
├── .env.example                      # Template
├── next.config.js                    # Next.js configuration
├── tailwind.config.ts                # TailwindCSS theming
├── tsconfig.json                     # TypeScript config
├── package.json
└── README.md
```

## Page Structure

### Layout Hierarchy

```
RootLayout (app/layout.tsx)
  ├─ Providers (TanStackQuery, Toaster, ThemeProvider)
  └─ Children
      └─ AuthLayout (app/(auth)/layout.tsx) OR DashboardLayout (app/(dashboard)/layout.tsx)
          ├─ Sidebar (navigation, role switcher, theme toggle)
          └─ Page (search, documents, history, admin)
```

### Pages

#### `/login` (Public)
- **File:** `app/(auth)/login/page.tsx`
- **Component:** `LoginForm`
- **Functionality:**
  - Email input
  - Password input (6+ chars)
  - Company ID selector (multi-tenant)
  - Submit button + loading state
  - Error display
  - Success redirects to `/search`
- **Hooks:** `useLogin()`, `useRouter()`

#### `/search` (Protected)
- **File:** `app/(dashboard)/search/page.tsx`
- **Component:** `SearchView`
- **Functionality:**
  - Chat-like interface with turn history
  - Input field + send button
  - Displays user queries and assistant responses
  - Shows the assistant answer as a normal chat response (`synthesizedResponse`)
  - Error handling
- **Hooks:** `useChat()`, `useLatestConversation()`
- **Sub-components:**
  - `ChatBubble` - Message display

#### `/documents` (Protected)
- **File:** `app/(dashboard)/documents/page.tsx`
- **Component:** `DocumentsPage`
- **Functionality:**
  - Upload area (drag-drop enabled)
  - Documents table with columns: name, uploader, size, status, uploaded_at, actions
  - Auto-refetch every 3 seconds if any document is "processing"
  - Status indicators: processing (spinner), indexed (check), failed (error)
  - Delete button per row
- **Hooks:** `useDocuments()` with refetch on processing status
- **Sub-components:**
  - `DocumentUploader` - Upload input + progress
  - `DocumentsTable` - Sortable table
  - `DocumentStatusBadge` - Status with icon

#### `/history` (Protected)
- **File:** `app/(dashboard)/history/page.tsx`
- **Component:** `HistoryPage`
- **Functionality:**
  - List of past conversations
  - Click to view full conversation thread
  - Conversation metadata: title, date, message count
  - Delete conversation button
- **Hooks:** `useConversations()`
- **Sub-components:**
  - `ConversationList` - Conversations with pagination
  - Message thread view

#### `/admin` (Protected)
- **File:** `app/(dashboard)/admin/page.tsx`
- **Component:** `AdminPage`
- **Functionality:**
  - Overview stats: total docs, indexed docs, users, roles, queries, avg response time
  - Top documents chart (bar chart, recharts)
  - Recent queries table (limit 20)
  - Indexing status indicator
- **Hooks:** `useDashboardOverview()`, `useDashboardDocStats()`
- **Sub-components:**
  - `StatTile` - Metric card
  - `TopDocumentsChart` - Bar chart

## Core Components

### SearchView (`components/search/SearchView.tsx`)

**State:**
```typescript
type TurnEntry = {
  query: string;
  response?: SearchResponse;  // includes synthesizedResponse
  error?: string;
};

// State:
turns: TurnEntry[];   // Conversation history
input: string;        // Current user text
conversationId: string | null;
```

**Flow:**
1. User types a question in the input field
2. User presses Enter or clicks Send
3. `handleSubmit()` fires:
   - Validate input (trim, non-empty)
   - Add an optimistic turn with the query
   - Clear input field
   - Call `chat.mutateAsync({ query, conversationId })`
4. On response:
   - Update the turn with the assistant response (`synthesizedResponse`)
   - Persist conversation context via the backend
5. On error:
   - Update the last turn with a friendly error message

**Rendering:**
- ScrollArea for chat history
- ChatBubble for each turn (role: 'user' or 'assistant')
- Assistant answer rendered as normal chat text
- "Pensando…" while awaiting response

### DocumentsTable (`components/documents/DocumentsTable.tsx`)

**Features:**
- Server-side sorting by column click
- Status badge with icon (processing = spinner, indexed = check, failed = x)
- Delete confirmation dialog
- Auto-refetch on "processing" status (3-second interval)
- Pagination with Next/Prev buttons

**Columns:**
- Document name
- Uploader email
- File size (formatted: KB, MB)
- Status badge
- Uploaded date (formatted: "2 days ago")
- Actions (delete button)

### AdminPage (`app/(dashboard)/admin/page.tsx`)

**Layout:**
```
┌──────────────────────────────────────────┐
│ Dashboard                                │
├──────────┬──────────┬──────────┬─────────┤
│ Indexed  │ Users    │ Roles    │ Queries │
│ 7 docs   │ 5 users  │ 3 roles  │ 42 q    │
├──────────┴──────────┴──────────┴─────────┤
│ Avg Response Time:  234 ms               │
├──────────────────────────────────────────┤
│ Top Documents (Bar Chart)                │
│ [████████] Handbook                      │
│ [██████  ] Salary Bands                  │
│ [████    ] Board Minutes                 │
├──────────────────────────────────────────┤
│ Recent Queries                           │
│ User | Query | Results | Time  | Status │
├──────────────────────────────────────────┤
```

**Data Refresh:** Every 30 seconds (or manual)

### DashboardSidebar (`components/DashboardSidebar.tsx`)

**Components:**
- Logo/title
- Navigation links with active state
- Demo role switcher (dropdown)
- Dark mode toggle
- Logout button

**Navigation:**
- Search (message square icon)
- Documents (file text icon)
- History (history icon)
- Admin (layout dashboard icon)

## Custom Hooks

### useAuth

```typescript
// Get current authenticated user
const { data: user, isLoading, error } = useCurrentUser();
// Returns: { id, email, company_id, role_id }

// Login
const { mutate: login, isPending } = useLogin();
await login({ email, password, company_id });
// On success: redirects to /search

// Logout
const { mutate: logout } = useLogout();
await logout();
// On success: redirects to /login
```

**Implementation:**
- `useCurrentUser()` - Query `GET /auth/me` with `staleTime: Infinity`
- `useLogin()` - Mutation `POST /auth/login`, invalidates `auth-me`
- `useLogout()` - Mutation `POST /auth/logout`

### useSearch / useChat

```typescript
const chat = useChat();

// Call chat
const response = await chat.mutateAsync({ query, conversationId });
// Returns: { conversationId, results, agent_trace, synthesizedResponse }
```

**Implementation:**
- `useSearch()` -> mutation for `POST /search/query`
- `useChat()` -> mutation for `POST /search/chat` (used by the chat UI)
- Uses `apiClient.post()`

### useDocuments

```typescript
// List documents with auto-refetch
const documents = useDocuments();
// Returns: Document[] with status

// Upload document
const upload = useUploadDocument();
await upload.mutateAsync(file);
// Returns: Document (with status: 'processing')

// Delete document
const delete_ = useDeleteDocument();
await delete_.mutateAsync(documentId);
```

**Implementation:**
- Query `GET /documents` with refetch interval (3s if any processing)
- Upload mutation `POST /documents/upload` (FormData)
- Delete mutation `DELETE /documents/:id`
- Auto-invalidate on upload/delete success

### useConversations

```typescript
// List conversations
const conversations = useConversations();
// Returns: Conversation[]

// Get messages for conversation
const { data: messages } = useConversationMessages(conversationId);
// Returns: Message[]

// Create new conversation
const create = useCreateConversation();
const conv = await create.mutateAsync();
// Returns: Conversation

// Add message
const addMsg = useAddMessage();
await addMsg.mutateAsync({ conversationId, role, content, used_chunk_ids });
```

**Implementation:**
- List: Query `GET /conversations`
- Get messages: Query `GET /conversations/:id/messages` (enabled if convId set)
- Create: Mutation `POST /conversations`
- Add message: Mutation `POST /conversations/:id/messages`

### useAuditLogs

```typescript
// Dashboard overview
const { data: overview } = useDashboardOverview();
// Returns: { documentsIndexed, totalUsers, totalRoles, totalQueries, avgResponseTime, indexingStatus }

// User stats
const { data: userStats } = useDashboardUserStats();
// Returns: User[]

// Document stats
const { data: docStats } = useDashboardDocStats();
// Returns: Document[]

// Recent queries
const { data: queries } = useDashboardRecentQueries();
// Returns: AuditLog[]
```

**Implementation:**
- Queries to `/dashboard/*` endpoints
- Refetch on window focus
- Cache for 5 minutes (staleTime: 5 * 60 * 1000)

## API Client

### apiClient (`lib/api-client.ts`)

```typescript
// GET request
const data = await apiClient.get('/documents');

// POST request
const result = await apiClient.post('/search/query', { query: 'hello' });

// PATCH/PUT
await apiClient.patch('/documents/:id', { title: 'New Title' });

// DELETE
await apiClient.delete('/documents/:id');

// File upload (multipart/form-data)
const data = await apiClient.upload('/documents/upload', file);

// Error handling
try {
  await apiClient.get('/auth/me');
} catch (error) {
  if (error instanceof ApiError) {
    console.log(error.status);        // 401
    console.log(error.message);       // "Unauthorized"
    console.log(error.body);          // Parsed JSON response
  }
}
```

**Features:**
- Base URL: `process.env.NEXT_PUBLIC_API_URL` || `/api/backend`
- `credentials: 'include'` (sends httpOnly cookies)
- Auto JSON parsing
- Error handling with custom `ApiError` class
- `Authorization: Bearer <token>` header (if token available)

## Styling

### TailwindCSS Configuration

- Color palette: Slate (dark mode aware)
- Dark mode: Class-based (`dark:` prefix)
- Font: Inter (via next/font)
- Responsive breakpoints: sm, md, lg, xl, 2xl

### Component Library (shadcn/ui)

- 27 pre-built components
- Radix UI + Tailwind
- Fully customizable
- Components: Button, Input, Card, Badge, Table, Dialog, Select, etc.

### Dark Mode (next-themes)

- Provider: `ThemeProvider` in `app/providers.tsx`
- Configuration: `darkMode: ['class']` in tailwind.config.ts
- Toggle button: `ThemeToggle` component in sidebar
- Persists to localStorage

### Global Styles (`app/globals.css`)

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    /* CSS variables for light mode */
  }
  .dark {
    /* CSS variables for dark mode */
  }
}
```

## Shared Types (`lib/types.ts`)

```typescript
// User
export type User = {
  id: string;
  email: string;
  company_id: string;
  role_id: string;
  role?: Role;
};

// Role
export type Role = {
  id: string;
  company_id: string;
  name: string;
  description?: string;
};

// Document
export type Document = {
  id: string;
  company_id: string;
  title: string;
  file_path: string;
  file_size: number;
  mime_type?: string;
  is_latest: boolean;
  version_number: number;
  parent_document_id?: string;
  uploaded_by_id: string;
  uploaded_by?: User;
  indexed_at?: string;  // ISO date
  indexing_error?: string;
  status?: 'processing' | 'indexed' | 'failed';
  created_at: string;
  updated_at: string;
};

// Chunk (search result)
export type SearchResultChunk = {
  id: string;
  content: string;
  document_id: string;
  distance: number;
};

// Agent trace
export type AgentTrace = {
  decision: 'search' | 'reformulate' | 'ask_clarification';
  query?: string;
  reasoning: string;
};

// Search/chat response
export type SearchResponse = {
  results: SearchResultChunk[];
  agent_trace: AgentTrace;
  synthesizedResponse?: string;
  conversationId?: string;
};

// Message
export type Message = {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant';
  content: string;
  used_chunk_ids: string[];
  created_at: string;
};

// Conversation
export type Conversation = {
  id: string;
  user_id: string;
  company_id: string;
  title?: string;
  created_at: string;
  updated_at: string;
  messages?: Message[];
};

// Audit log
export type AuditLog = {
  id: string;
  user_id?: string;
  company_id: string;
  action: string;
  resource_type?: string;
  resource_id?: string;
  documents_accessed: string[];
  response_time_ms?: number;
  agent_trace?: AgentTrace;
  created_at: string;
};

// Dashboard overview
export type DashboardOverview = {
  documentsIndexed: number;
  totalUsers: number;
  totalRoles: number;
  totalQueries: number;
  avgResponseTime: number;  // milliseconds
  indexingStatus: 'processing' | 'idle';
};
```

## Authentication Flow

### Login Flow

```
1. User lands on /login
2. Fills form: email, password, company_id
3. Clicks "Sign In"
4. LoginForm calls useLogin().mutate()
5. Frontend: POST /auth/login
6. Backend:
   - Validates credentials
   - Generates JWT
   - Sets httpOnly cookie with JWT
   - Returns { user: { id, email, company_id } }
7. Frontend: React Query invalidates 'auth-me' cache
8. useRouter().push('/search')
9. User lands on /search, authenticated
```

### Protected Route Access

```
1. User navigates to /search
2. Layout renders (server-side)
3. Checks useCurrentUser() query
4. If 401 error: redirect to /login (middleware or layout effect)
5. If success: render page
6. If loading: show skeleton
```

### Logout Flow

```
1. User clicks "Logout" button
2. LogoutButton calls useLogout().mutate()
3. Frontend: POST /auth/logout
4. Backend: Clears httpOnly cookie
5. Frontend: React Query invalidates all queries
6. useRouter().push('/login')
7. httpOnly cookie automatically cleared by browser
```

## State Management

**State Philosophy:**
- Minimal local component state (form inputs, UI toggles)
- Server state via TanStack Query (documents, search results, conversations)
- No Redux/Zustand (unnecessary complexity for this app)

**Patterns:**
- Form state: `useState()` (input fields, loading flags)
- Server state: TanStack Query (auto-caching, refetch, invalidation)
- Global state: Context API (auth user, theme - if needed)
- URL state: search params (conversation ID, document ID, etc)

## Performance Optimizations

### React Query Caching

- **Search results:** No cache (fresh on each query)
- **Document list:** Cache 5 minutes, auto-refetch if any processing
- **Conversations:** Cache indefinitely, invalidate on add/delete
- **User:** Cache indefinitely (logout clears)

### Code Splitting

- Layout routes: auto-split via Next.js
- Heavy components: lazy load if below fold (recharts for charts)

### Image Optimization

- Use Next.js `Image` component (via shadcn)
- Auto WebP conversion
- Responsive srcset

### Bundle Size

- Tree-shaking enabled in tsconfig
- Dynamic imports for large dependencies (recharts)

## Testing

```bash
# Unit tests (Jest)
npm run test

# Watch mode
npm run test:watch

# Coverage
npm run test:cov

# E2E tests (Playwright) - TODO
npm run test:e2e
```

## Deployment

### Vercel (Recommended)

```bash
# Push to GitHub, connect to Vercel
# Environment variables in Vercel dashboard:
NEXT_PUBLIC_API_URL=https://api.yourdomain.com

# Auto-deploy on push to main
```

### Self-hosted

```dockerfile
# Docker multi-stage build
FROM node:18 AS builder
WORKDIR /app
COPY . .
RUN npm ci && npm run build

FROM node:18-alpine
WORKDIR /app
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/public ./public
CMD ["npx", "next", "start"]
```

```bash
docker build -t frontend:latest .
docker run -e NEXT_PUBLIC_API_URL=http://api:3001 -p 3002:3002 frontend:latest
```

## Troubleshooting

### "Failed to fetch" errors

- Check `NEXT_PUBLIC_API_URL` env var
- Verify backend is running
- Check CORS headers (backend should allow frontend origin)
- Check httpOnly cookie is being sent (`credentials: 'include'`)

### Search results disappear

- Check React Query cache settings
- Verify API response status
- Check browser console for errors
- Check `SearchView` state management

### Auto-refetch not working for documents

- Verify `useDocuments()` is called with refetch interval
- Check that `status === 'processing'` for at least one document
- Verify backend is updating `indexed_at` timestamp

### Dark mode not persisting

- Check `next-themes` provider in `providers.tsx`
- Check `darkMode: ['class']` in `tailwind.config.ts`
- Verify localStorage is enabled

## References

- [Next.js 15 Docs](https://nextjs.org/docs)
- [React 19 Docs](https://react.dev)
- [TanStack Query](https://tanstack.com/query)
- [shadcn/ui](https://ui.shadcn.com)
- [Tailwind CSS](https://tailwindcss.com)
- [TypeScript](https://www.typescriptlang.org)
