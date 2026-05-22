import type { ChatDetail, ChatMessage, ChatSummary, UploadedAttachment } from '@echo/shared';
import { create } from 'zustand';
import { chatApi } from '../lib/api';
import { streamChat, streamEditMessage, streamRegenerate } from '../lib/stream';

type LocalMessage = ChatMessage & { streaming?: boolean; error?: boolean };

interface ChatsState {
  chats: ChatSummary[];
  current: (Omit<ChatDetail, 'messages'> & { messages: LocalMessage[] }) | null;
  loading: boolean;
  streaming: boolean;
  abortController: AbortController | null;
  loadChats: (userId?: number) => Promise<void>;
  createChat: () => Promise<number>;
  openChat: (id: number) => Promise<void>;
  renameChat: (id: number, title: string) => Promise<void>;
  setSystemPrompt: (prompt: string) => Promise<void>;
  deleteChat: (id: number) => Promise<void>;
  uploadAttachment: (file: File) => Promise<UploadedAttachment>;
  sendMessage: (modelId: number, content: string, attachmentTokens?: UploadedAttachment[]) => Promise<void>;
  editMessage: (messageId: number, modelId: number, content: string) => Promise<void>;
  regenerate: (modelId: number) => Promise<void>;
  stop: () => void;
}

function updateCurrentMessage(
  current: ChatsState['current'],
  id: number,
  patch: Partial<LocalMessage>,
): ChatsState['current'] {
  if (!current) return current;
  return {
    ...current,
    messages: current.messages.map((m) => (m.id === id ? { ...m, ...patch } : m)),
  };
}

export const useChatsStore = create<ChatsState>((set, get) => ({
  chats: [],
  current: null,
  loading: false,
  streaming: false,
  abortController: null,
  async loadChats(userId) {
    set({ loading: true });
    const { chats } = await chatApi.list(userId);
    set({ chats, loading: false });
  },
  async createChat() {
    const chat = await chatApi.create();
    set((state) => ({ chats: [chat, ...state.chats], current: { ...chat, systemPrompt: null, messages: [] } }));
    return chat.id;
  },
  async openChat(id) {
    set({ loading: true });
    const chat = await chatApi.detail(id);
    set({ current: chat, loading: false });
  },
  async renameChat(id, title) {
    await chatApi.update(id, { title });
    set((state) => ({
      chats: state.chats.map((chat) => (chat.id === id ? { ...chat, title } : chat)),
      current: state.current?.id === id ? { ...state.current, title } : state.current,
    }));
  },
  async setSystemPrompt(prompt) {
    const cur = get().current;
    if (!cur) return;
    const value = prompt.trim() ? prompt.trim() : null;
    await chatApi.update(cur.id, { systemPrompt: value });
    set((state) =>
      state.current && state.current.id === cur.id
        ? { current: { ...state.current, systemPrompt: value } }
        : {},
    );
  },
  async deleteChat(id) {
    await chatApi.remove(id);
    set((state) => ({
      chats: state.chats.filter((chat) => chat.id !== id),
      current: state.current?.id === id ? null : state.current,
    }));
  },
  async uploadAttachment(file) {
    let current = get().current;
    if (!current) {
      const id = await get().createChat();
      current = get().current;
      if (!current) await get().openChat(id);
      current = get().current;
    }
    if (!current) throw new Error('会话创建失败');
    return chatApi.uploadAttachment(current.id, file);
  },
  async sendMessage(modelId, content, attachmentTokens = []) {
    let current = get().current;
    if (!current) {
      const id = await get().createChat();
      current = get().current;
      if (!current) await get().openChat(id);
      current = get().current;
    }
    if (!current) return;

    const tempUserId = -Date.now();
    const tempAssistantId = tempUserId - 1;
    const now = Date.now();
    const controller = new AbortController();
    const attachments = attachmentTokens.map((att, index) => ({
      id: tempUserId - 100 - index,
      filename: att.filename,
      mime: att.mime,
      size: att.size,
      kind: att.kind,
    }));

    set((state) => ({
      streaming: true,
      abortController: controller,
      current: state.current
        ? {
            ...state.current,
            messages: [
              ...state.current.messages,
              { id: tempUserId, role: 'user', content, modelId, createdAt: now, attachments },
              { id: tempAssistantId, role: 'assistant', content: '', modelId, createdAt: now, streaming: true },
            ],
          }
        : state.current,
    }));

    await streamChat(
      current.id,
      { modelId, content, attachments: attachmentTokens.map((att) => att.token) },
      controller.signal,
      {
      onDelta(delta) {
        set((state) => ({
          current: updateCurrentMessage(state.current, tempAssistantId, {
            content: (state.current?.messages.find((m) => m.id === tempAssistantId)?.content ?? '') + delta,
            streaming: true,
          }),
        }));
      },
      onDone(payload) {
        set((state) => ({
          streaming: false,
          abortController: null,
          current: state.current
            ? {
                ...state.current,
                messages: state.current.messages.map((m) => {
                  if (m.id === tempUserId && payload.userMessageId) {
                    return { ...m, id: payload.userMessageId };
                  }
                  if (m.id === tempAssistantId && payload.assistantMessageId) {
                    return { ...m, id: payload.assistantMessageId, streaming: false };
                  }
                  return m;
                }),
              }
            : state.current,
        }));
        void get().loadChats();
      },
      onError(message) {
        set((state) => ({
          streaming: false,
          abortController: null,
          current: updateCurrentMessage(state.current, tempAssistantId, {
            content: message,
            streaming: false,
            error: true,
          }),
        }));
      },
    }).catch((err) => {
      if (controller.signal.aborted) return;
      set((state) => ({
        streaming: false,
        abortController: null,
        current: updateCurrentMessage(state.current, tempAssistantId, {
          content: err instanceof Error ? err.message : '发送失败',
          streaming: false,
          error: true,
        }),
      }));
    });
  },
  async editMessage(messageId, modelId, content) {
    const current = get().current;
    if (!current || get().streaming) return;
    const targetIndex = current.messages.findIndex((m) => m.id === messageId && m.role === 'user');
    if (targetIndex === -1) return;

    const tempAssistantId = -Date.now();
    const now = Date.now();
    const controller = new AbortController();

    set((state) => {
      if (!state.current) return {};
      const kept = state.current.messages.slice(0, targetIndex + 1).map((m) =>
        m.id === messageId ? { ...m, content, modelId } : m,
      );
      return {
        streaming: true,
        abortController: controller,
        current: {
          ...state.current,
          messages: [
            ...kept,
            { id: tempAssistantId, role: 'assistant', content: '', modelId, createdAt: now, streaming: true },
          ],
        },
      };
    });

    await streamEditMessage(current.id, messageId, { modelId, content }, controller.signal, {
      onDelta(delta) {
        set((state) => ({
          current: updateCurrentMessage(state.current, tempAssistantId, {
            content: (state.current?.messages.find((m) => m.id === tempAssistantId)?.content ?? '') + delta,
            streaming: true,
          }),
        }));
      },
      onDone(payload) {
        set((state) => ({
          streaming: false,
          abortController: null,
          current: state.current
            ? {
                ...state.current,
                messages: state.current.messages.map((m) => {
                  if (m.id === messageId && payload.userMessageId) return { ...m, id: payload.userMessageId };
                  if (m.id === tempAssistantId && payload.assistantMessageId) {
                    return { ...m, id: payload.assistantMessageId, streaming: false };
                  }
                  return m;
                }),
              }
            : state.current,
        }));
        void get().loadChats();
      },
      onError(message) {
        set((state) => ({
          streaming: false,
          abortController: null,
          current: updateCurrentMessage(state.current, tempAssistantId, {
            content: message,
            streaming: false,
            error: true,
          }),
        }));
      },
    }).catch((err) => {
      if (controller.signal.aborted) return;
      set((state) => ({
        streaming: false,
        abortController: null,
        current: updateCurrentMessage(state.current, tempAssistantId, {
          content: err instanceof Error ? err.message : '重新发送失败',
          streaming: false,
          error: true,
        }),
      }));
    });
  },
  async regenerate(modelId) {
    const current = get().current;
    if (!current || get().streaming) return;
    if (current.messages.length === 0) return;

    const tempAssistantId = -Date.now();
    const now = Date.now();
    const controller = new AbortController();

    set((state) => {
      if (!state.current) return {};
      const msgs = [...state.current.messages];
      if (msgs[msgs.length - 1]?.role === 'assistant') msgs.pop();
      return {
        streaming: true,
        abortController: controller,
        current: {
          ...state.current,
          messages: [
            ...msgs,
            { id: tempAssistantId, role: 'assistant', content: '', modelId, createdAt: now, streaming: true },
          ],
        },
      };
    });

    await streamRegenerate(current.id, { modelId }, controller.signal, {
      onDelta(delta) {
        set((state) => ({
          current: updateCurrentMessage(state.current, tempAssistantId, {
            content: (state.current?.messages.find((m) => m.id === tempAssistantId)?.content ?? '') + delta,
            streaming: true,
          }),
        }));
      },
      onDone(payload) {
        set((state) => ({
          streaming: false,
          abortController: null,
          current: state.current
            ? {
                ...state.current,
                messages: state.current.messages.map((m) =>
                  m.id === tempAssistantId && payload.assistantMessageId
                    ? { ...m, id: payload.assistantMessageId, streaming: false }
                    : m,
                ),
              }
            : state.current,
        }));
        void get().loadChats();
      },
      onError(message) {
        set((state) => ({
          streaming: false,
          abortController: null,
          current: updateCurrentMessage(state.current, tempAssistantId, {
            content: message,
            streaming: false,
            error: true,
          }),
        }));
      },
    }).catch((err) => {
      if (controller.signal.aborted) return;
      set((state) => ({
        streaming: false,
        abortController: null,
        current: updateCurrentMessage(state.current, tempAssistantId, {
          content: err instanceof Error ? err.message : '重新生成失败',
          streaming: false,
          error: true,
        }),
      }));
    });
  },
  stop() {
    get().abortController?.abort();
    set({ streaming: false, abortController: null });
  },
}));
