import type { ChatProvider } from './types.js';
import { openaiCompatible } from './openai.js';
import { anthropic } from './anthropic.js';

export function getProvider(kind: 'openai-compatible' | 'anthropic'): ChatProvider {
  switch (kind) {
    case 'openai-compatible':
      return openaiCompatible;
    case 'anthropic':
      return anthropic;
  }
}

export * from './types.js';
