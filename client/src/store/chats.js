import { create } from 'zustand';
import { chatApi } from '../lib/api';
import { streamChat } from '../lib/stream';
function updateCurrentMessage(current, id, patch) {
    if (!current)
        return current;
    return {
        ...current,
        messages: current.messages.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    };
}
export const useChatsStore = create((set, get) => ({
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
    async deleteChat(id) {
        await chatApi.remove(id);
        set((state) => ({
            chats: state.chats.filter((chat) => chat.id !== id),
            current: state.current?.id === id ? null : state.current,
        }));
    },
    async sendMessage(modelId, content) {
        let current = get().current;
        if (!current) {
            const id = await get().createChat();
            current = get().current;
            if (!current)
                await get().openChat(id);
            current = get().current;
        }
        if (!current)
            return;
        const tempUserId = -Date.now();
        const tempAssistantId = tempUserId - 1;
        const now = Date.now();
        const controller = new AbortController();
        set((state) => ({
            streaming: true,
            abortController: controller,
            current: state.current
                ? {
                    ...state.current,
                    messages: [
                        ...state.current.messages,
                        { id: tempUserId, role: 'user', content, modelId, createdAt: now },
                        { id: tempAssistantId, role: 'assistant', content: '', modelId, createdAt: now, streaming: true },
                    ],
                }
                : state.current,
        }));
        await streamChat(current.id, { modelId, content }, controller.signal, {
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
                                if (m.id === tempUserId)
                                    return { ...m, id: payload.userMessageId };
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
            if (controller.signal.aborted)
                return;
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
    stop() {
        get().abortController?.abort();
        set({ streaming: false, abortController: null });
    },
}));
