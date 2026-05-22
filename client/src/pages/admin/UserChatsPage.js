import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { MessageSquare } from 'lucide-react';
import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChatMessage } from '../../components/ChatMessage';
import { useChatsStore } from '../../store/chats';
export function UserChatsPage() {
    const params = useParams();
    const userId = Number(params.id);
    const navigate = useNavigate();
    const { chats, current, loadChats, openChat } = useChatsStore();
    useEffect(() => {
        if (Number.isFinite(userId))
            void loadChats(userId);
    }, [loadChats, userId]);
    return (_jsxs("div", { className: "grid h-[calc(100vh-8rem)] grid-cols-[20rem_1fr] gap-6", children: [_jsxs("div", { className: "overflow-auto rounded-[28px] border border-white/80 bg-white/80 p-4 shadow-sm", children: [_jsx("button", { onClick: () => navigate('/admin/users'), className: "mb-4 text-sm text-slate-500 hover:text-echo-indigo", children: "\u8FD4\u56DE\u7528\u6237\u5217\u8868" }), _jsx("h1", { className: "mb-4 text-xl font-semibold text-slate-950", children: "\u7528\u6237\u4F1A\u8BDD" }), _jsx("div", { className: "space-y-1", children: chats.map((chat) => (_jsxs("button", { onClick: () => void openChat(chat.id), className: `flex w-full items-center gap-2 rounded-2xl px-3 py-2 text-left text-sm ${current?.id === chat.id ? 'bg-echo-ink text-white' : 'text-slate-600 hover:bg-slate-50'}`, children: [_jsx(MessageSquare, { className: "h-4 w-4" }), " ", _jsx("span", { className: "truncate", children: chat.title })] }, chat.id))) })] }), _jsx("div", { className: "overflow-auto rounded-[28px] border border-white/80 bg-white/80 p-6 shadow-sm", children: !current ? _jsx("div", { className: "pt-24 text-center text-sm text-slate-400", children: "\u9009\u62E9\u5DE6\u4FA7\u4F1A\u8BDD\u67E5\u770B\u5185\u5BB9" }) : current.messages.map((m) => _jsx(ChatMessage, { ...m }, m.id)) })] }));
}
