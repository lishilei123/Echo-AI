export interface ChatStreamHandlers {
  onDelta(delta: string): void;
  onDone(payload: { assistantMessageId: number | null; userMessageId: number | null }): void;
  onError(message: string): void;
}

function parseSSE(raw: string): Array<{ event: string; data: string }> {
  return raw
    .split(/\n\n+/)
    .map((block) => {
      let event = 'message';
      const data: string[] = [];
      for (const line of block.split('\n')) {
        if (line.startsWith('event:')) event = line.slice(6).trim();
        if (line.startsWith('data:')) data.push(line.slice(5).trimStart());
      }
      return { event, data: data.join('\n') };
    })
    .filter((item) => item.data.length > 0 || item.event !== 'message');
}

async function streamRequest(
  url: string,
  body: Record<string, unknown>,
  signal: AbortSignal,
  handlers: ChatStreamHandlers,
  method = 'POST',
): Promise<void> {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(body),
    signal,
  });

  if (!res.ok || !res.body) {
    const data = await res.json().catch(() => ({}));
    handlers.onError(data.error?.message ?? '发送失败');
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
    const boundary = buffer.lastIndexOf('\n\n');
    if (boundary === -1) continue;
    const ready = buffer.slice(0, boundary + 2);
    buffer = buffer.slice(boundary + 2);
    for (const item of parseSSE(ready)) {
      if (item.event === 'delta') handlers.onDelta(item.data);
      if (item.event === 'error') handlers.onError(item.data);
      if (item.event === 'done') handlers.onDone(JSON.parse(item.data));
    }
  }
}

export function streamChat(
  chatId: number,
  body: { modelId: number; content: string; attachments?: string[] },
  signal: AbortSignal,
  handlers: ChatStreamHandlers,
): Promise<void> {
  return streamRequest(`/api/chats/${chatId}/messages`, body, signal, handlers);
}

export function streamRegenerate(
  chatId: number,
  body: { modelId: number },
  signal: AbortSignal,
  handlers: ChatStreamHandlers,
): Promise<void> {
  return streamRequest(`/api/chats/${chatId}/regenerate`, body, signal, handlers);
}

export function streamEditMessage(
  chatId: number,
  messageId: number,
  body: { modelId: number; content: string },
  signal: AbortSignal,
  handlers: ChatStreamHandlers,
): Promise<void> {
  return streamRequest(`/api/chats/${chatId}/messages/${messageId}`, body, signal, handlers, 'PATCH');
}
