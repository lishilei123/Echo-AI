export type Role = 'user' | 'admin';
export type UserStatus = 'active' | 'disabled';
export type MessageRole = 'user' | 'assistant' | 'system';
export type ProviderKind = 'openai-compatible' | 'anthropic';

export interface PublicUser {
  id: number;
  email: string;
  role: Role;
  status: UserStatus;
  createdAt: number;
  lastActiveAt: number | null;
}

export interface PublicModel {
  id: number;
  name: string;
  provider: ProviderKind;
  enabled: boolean;
  sortOrder: number;
  vision: boolean;
}

export interface AdminModel extends PublicModel {
  baseURL: string;
  modelId: string;
  apiKeyMasked: string;
  temperature: number;
  maxContext: number | null;
}

export interface ModelInput {
  name: string;
  provider: ProviderKind;
  baseURL: string;
  modelId: string;
  apiKey?: string;
  temperature?: number;
  maxContext?: number | null;
  enabled?: boolean;
  sortOrder?: number;
  vision?: boolean;
}

export type AttachmentKind = 'image' | 'document';

export interface AttachmentMeta {
  id: number;
  filename: string;
  mime: string;
  size: number;
  kind: AttachmentKind;
}

export interface UploadedAttachment {
  token: string;
  filename: string;
  mime: string;
  size: number;
  kind: AttachmentKind;
}

export interface ChatSummary {
  id: number;
  title: string;
  createdAt: number;
  updatedAt: number;
}

export interface ChatDetail extends ChatSummary {
  systemPrompt: string | null;
  messages: ChatMessage[];
}

export interface ChatMessage {
  id: number;
  role: MessageRole;
  content: string;
  modelId: number | null;
  createdAt: number;
  attachments?: AttachmentMeta[];
}

export interface InviteSummary {
  id: number;
  token: string;
  createdBy: number;
  maxUses: number;
  usedCount: number;
  expiresAt: number;
  revokedAt: number | null;
  createdAt: number;
}

export interface AuditLogEntry {
  id: number;
  event: string;
  actorId: number | null;
  actorEmail: string | null;
  targetId: number | null;
  meta: string | null;
  createdAt: number;
}

export interface ApiError {
  code: string;
  message: string;
  field?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  remember?: boolean;
}

export interface RegisterRequest {
  email: string;
  password: string;
  token?: string;
  bootstrap?: boolean;
}

export interface SendMessageRequest {
  modelId: number;
  content: string;
  attachments?: string[];
}

export type StreamEvent =
  | { type: 'delta'; content: string }
  | { type: 'done'; messageId: number }
  | { type: 'error'; message: string };
