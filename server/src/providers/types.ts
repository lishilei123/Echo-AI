export interface ImagePart {
  mime: string;
  dataBase64: string;
}

export interface ChatTurn {
  role: 'user' | 'assistant' | 'system';
  content: string;
  images?: ImagePart[];
}

export interface ChatRequest {
  messages: ChatTurn[];
  temperature?: number;
  maxTokens?: number;
  signal?: AbortSignal;
}

export interface ChatChunk {
  delta: string;
}

export interface ModelConfig {
  baseURL: string;
  apiKey: string;
  modelId: string;
  temperature: number;
  maxContext?: number | null;
}

export interface ChatProvider {
  chat(config: ModelConfig, req: ChatRequest): AsyncIterable<ChatChunk>;
}

export class ProviderError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly upstreamBody?: string,
  ) {
    super(message);
    this.name = 'ProviderError';
  }
}
