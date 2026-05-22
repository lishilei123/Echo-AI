import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { MessageSquare, Plus, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { monthLabel } from '../lib/format';
import { useChatsStore } from '../store/chats';
import { Logo } from './Logo';
export function Sidebar() {
    const navigate = useNavigate();
    const { chats, current, createChat, openChat, deleteChat } = useChatsStore();
    const groups = useMemo(() => {
        const map = new Map();
        for (const chat of chats) {
            const key = monthLabel(chat.updatedAt);
            map.set(key, [...(map.get(key) ?? []), chat]);
        }
        return [...map.entries()];
    }, [chats]);
    return (_jsxs("aside", { className: "flex h-screen w-72 shrink-0 flex-col border-r border-white/70 bg-white/65 p-4 backdrop-blur-xl", children: [_jsx(Logo, {}), _jsxs("button", { type: "button", onClick: async () => {
                    const id = await createChat();
                    navigate(`/chat/${id}`);
                }, className: "mt-6 flex items-center justify-center gap-2 rounded-2xl bg-echo-ink px-4 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-black", children: [_jsx(Plus, { className: "h-4 w-4" }), " \u65B0\u5BF9\u8BDD"] }), _jsxs("div", { className: "mt-6 flex-1 overflow-auto pr-1", children: [groups.length === 0 && _jsx("div", { className: "rounded-3xl bg-white/60 p-5 text-center text-sm text-slate-400", children: "\u8FD8\u6CA1\u6709\u4F1A\u8BDD" }), groups.map(([label, items]) => (_jsxs("div", { className: "mb-6", children: [_jsx("div", { className: "mb-2 px-2 text-xs font-medium text-slate-400", children: label }), _jsx("div", { className: "space-y-1", children: items.map((chat) => (_jsxs("div", { className: "group relative", children: [_jsxs("button", { type: "button", onClick: async () => {
                                                await openChat(chat.id);
                                                navigate(`/chat/${chat.id}`);
                                            }, className: `flex w-full items-center gap-2 rounded-2xl px-3 py-2 pr-9 text-left text-sm transition ${current?.id === chat.id ? 'bg-white text-echo-ink shadow-sm' : 'text-slate-600 hover:bg-white/70'}`, children: [_jsx(MessageSquare, { className: "h-4 w-4 shrink-0 text-slate-400" }), _jsx("span", { className: "truncate", children: chat.title })] }), _jsx("button", { type: "button", onClick: () => void deleteChat(chat.id), className: "absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-500 group-hover:block", children: _jsx(Trash2, { className: "h-3.5 w-3.5" }) })] }, chat.id))) })] }, label)))] })] }));
}
