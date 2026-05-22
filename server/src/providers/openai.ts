import {
  type ChatProvider,
  type ChatRequest,
  type ModelConfig,
  ProviderError,
} from './types.js';

function joinUrl(baseURL: string, path: string): string {
  const b = baseURL.replace(/\/+$/, '');
  const p = path.replace(/^\/+/, '');
  return `${b}/${p}`;
}

export const openaiCompatible: ChatProvider = {
  async *chat(config: ModelConfig, req: ChatRequest) {
    const url = joinUrl(config.baseURL, 'chat/completions');

    const body = {
      model: config.modelId,
      messages: req.messages.map(({ role, content, images }) => {
        if (images && images.length > 0) {
          return {
            role,
            content: [
              { type: 'text', text: content },
              ...images.map((img) => ({
                type: 'image_url',
                image_url: { url: `data:${img.mime};base64,${img.dataBase64}` },
              })),
            ],
          };
        }
        return { role, content };
      }),
      temperature: req.temperature ?? config.temperature,
      stream: true,
      ...(req.maxTokens ? { max_tokens: req.maxTokens } : {}),
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify(body),
      signal: req.signal,
    });

    if (!res.ok || !res.body) {
      const text = await res.text().catch(() => '');
      throw new ProviderError(`上游返回 ${res.status}`, res.status, text);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buf = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });

        let lineEnd: number;
        while ((lineEnd = buf.indexOf('\n')) >= 0) {
          const rawLine = buf.slice(0, lineEnd).trim();
          buf = buf.slice(lineEnd + 1);
          if (!rawLine || !rawLine.startsWith('data:')) continue;

          const payload = rawLine.slice(5).trim();
          if (payload === '[DONE]') return;

          try {
            const obj = JSON.parse(payload) as {
              choices?: { delta?: { content?: string } }[];
            };
            const delta = obj.choices?.[0]?.delta?.content;
            if (typeof delta === 'string' && delta.length > 0) {
              yield { delta };
            }
          } catch {
            /* 部分 chunk 可能跨包,容忍 */
          }
        }
      }
    } finally {
      try {
        reader.releaseLock();
      } catch {
        /* noop */
      }
    }
  },
};
