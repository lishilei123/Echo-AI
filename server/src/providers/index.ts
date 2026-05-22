import type { ChatProvider } from './types.js';
import { openaiCompatible } from './openai.js';

export function getProvider(kind: 'openai-compatible' | 'anthropic'): ChatProvider {
  switch (kind) {
    case 'openai-compatible':
      return openaiCompatible;
    case 'anthropic':
      throw new Error('Anthropic provider 尚未在 M1 中实现');
  }
}

export * from './types.js';
