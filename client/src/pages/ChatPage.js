import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { ChatInput } from '../components/ChatInput';
import { ChatMessage } from '../components/ChatMessage';
import { Sidebar } from '../components/Sidebar';
import { TopBar } from '../components/TopBar';
import { useChatsStore } from '../store/chats';
import { useModelsStore } from '../store/models';
const greetings = ['准备好了,你先开口。', '把问题放进来,我会慢慢接住。', '今天想让 Echo 回答什么?'];
export function ChatPage() {
    const params = useParams();
    const chatId = params.id ? Number(params.id) : null;
    const { current, loadChats, openChat } = useChatsStore();
    const { loadModels } = useModelsStore();
    useEffect(() => {
        void loadChats();
        void loadModels();
    }, [loadChats, loadModels]);
    useEffect(() => {
        if (chatId && Number.isFinite(chatId))
            void openChat(chatId);
    }, [chatId, openChat]);
    const empty = !current || current.messages.length === 0;
    return (_jsxs("div", { className: "flex min-h-screen text-slate-900", children: [_jsx("div", { className: "hidden lg:block", children: _jsx(Sidebar, {}) }), _jsxs("main", { className: "flex min-h-screen flex-1 flex-col", children: [_jsx(TopBar, {}), _jsx("section", { className: "flex flex-1 flex-col overflow-hidden", children: empty ? (_jsxs("div", { className: "flex flex-1 flex-col items-center justify-center px-6 pb-24 text-center", children: [_jsx("div", { className: "mb-8 flex h-20 w-20 items-center justify-center rounded-[32px] bg-white/80 text-2xl font-semibold tracking-[-0.35em] text-echo-indigo shadow-soft", children: ")))" }), _jsx("h1", { className: "text-3xl font-semibold tracking-tight text-slate-950", children: greetings[0] }), _jsx("p", { className: "mt-3 max-w-lg text-sm leading-6 text-slate-500", children: "\u4E00\u4E2A\u5E72\u51C0\u3001\u5B89\u9759\u3001\u7531\u7BA1\u7406\u5458\u7EDF\u4E00\u914D\u7F6E\u6A21\u578B\u5BC6\u94A5\u7684 AI \u5BF9\u8BDD\u7A7A\u95F4\u3002" }), _jsx("div", { className: "mt-10 w-full", children: _jsx(ChatInput, {}) })] })) : (_jsxs(_Fragment, { children: [_jsx("div", { className: "flex-1 overflow-auto px-6 py-8", children: _jsx("div", { className: "mx-auto max-w-3xl", children: current.messages.map((message) => (_jsx(ChatMessage, { ...message }, message.id))) }) }), _jsx("div", { className: "px-6 pb-6", children: _jsx(ChatInput, {}) })] })) })] })] }));
}
