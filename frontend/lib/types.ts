// Shared types mirroring backend entities.
// TODO: generate these from the NestJS backend (OpenAPI) instead of hand-maintaining.

export type Role = {
  id: string;
  company_id: string;
  name: string;
  description?: string;
};

export type User = {
  id: string;
  company_id: string;
  email: string;
  role_id: string;
  role?: Role;
};

export type Company = {
  id: string;
  name: string;
};

export type DocumentStatus = 'processing' | 'indexed' | 'failed';

export type DocumentPermission = {
  id?: string;
  document_id: string;
  role_id: string;
  role?: Role;
};

export type DocumentPreference = {
  is_pinned: boolean;
  is_hidden: boolean;
};

export type Document = {
  id: string;
  company_id: string;
  title: string;
  file_path: string;
  file_size: number;
  mime_type?: string;
  content_hash?: string | null;
  is_latest: boolean;
  version_number: number;
  parent_document_id?: string;
  uploaded_by_id: string;
  indexed_at?: string;
  indexing_error?: string | null;
  status: DocumentStatus;
  created_at: string;
  permissions?: DocumentPermission[];
  preference?: DocumentPreference;
};

export type SearchResultChunk = {
  id: string;
  content: string;
  document_id: string;
  distance: number;
};

export type AgentTrace = {
  decision: 'search' | 'reformulate' | 'ask_clarification';
  reasoning: string;
};

export type SearchResponse = {
  results: SearchResultChunk[];
  agent_trace: AgentTrace;
  synthesizedResponse?: string;
  conversationId?: string;
  query?: string;
};

export type MessageRole = 'user' | 'assistant';

export type Message = {
  id: string;
  conversation_id: string;
  role: MessageRole;
  content: string;
  used_chunk_ids: string[];
  created_at: string;
};

export type Conversation = {
  id: string;
  user_id: string;
  company_id: string;
  document_id?: string | null;
  title?: string;
  created_at: string;
  messages?: Message[];
  document?: { id: string; title: string } | null;
};

export type AuditLog = {
  id: string;
  user_id?: string;
  company_id: string;
  action: string;
  documents_accessed: string[];
  response_time_ms?: number;
  agent_trace?: AgentTrace;
  created_at: string;
};

export type DashboardOverview = {
  documentsIndexed: number;
  totalUsers: number;
  totalRoles: number;
  totalQueries: number;
  avgResponseTime: number;
  indexingStatus: string;
};

export type LoginRequest = {
  email: string;
  password: string;
  company_id?: string;
};

export type RegisterRequest = LoginRequest & {
  role_id: string;
};

export type AuthResponse = {
  user: {
    id: string;
    email: string;
    company_id: string;
  };
};
