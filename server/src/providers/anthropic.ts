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

const DEFAULT_MAX_TOKENS = 4096;

export const anthropic: ChatProvider = {
  async *chat(config: ModelConfig, req: ChatRequest) {
    const url = joinUrl(config.baseURL, 'messages');

    // Anthropic 不接受 system 角色的消息,需要抽取为顶层 system 参数。
    const systemText = req.messages
      .filter((m) => m.role === 'system')
      .map((m) => m.content)
      .join('\n\n')
      .trim();

    const conversation = req.messages
      .filter((m) => m.role !== 'system')
      .map((m) => {
        if (m.images && m.images.length > 0) {
          return {
            role: m.role,
            content: [
              ...m.images.map((img) => ({
                type: 'image',
                source: { type: 'base64', media_type: img.mime, data: img.dataBase64 },
              })),
              { type: 'text', text: m.content },
            ],
          };
        }
        return { role: m.role, content: m.content };
      });

    const body: Record<string, unknown> = {
      model: config.modelId,
      max_tokens: req.maxTokens ?? DEFAULT_MAX_TOKENS,
      messages: conversation,
      stream: true,
    };
    // 在 system 上放置 cache_control 断点以启用提示词缓存(短提示不满足最小长度时静默不缓存,无副作用)。
    if (systemText) {
      body.system = [{ type: 'text', text: systemText, cache_control: { type: 'ephemeral' } }];
    }

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': config.apiKey,
        'anthropic-version': '2023-06-01',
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
          if (!payload) continue;

          try {
            const obj = JSON.parse(payload) as {
              type?: string;
              delta?: { type?: string; text?: string };
              error?: { message?: string };
            };
            if (obj.type === 'message_stop') return;
            if (obj.type === 'error') {
              throw new ProviderError(obj.error?.message ?? '上游流式错误', res.status);
            }
            if (obj.type === 'content_block_delta' && obj.delta?.type === 'text_delta') {
              const text = obj.delta.text;
              if (typeof text === 'string' && text.length > 0) {
                yield { delta: text };
              }
            }
          } catch (err) {
            if (err instanceof ProviderError) throw err;
            /* 部分 chunk 可能跨包,容忍解析失败 */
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
