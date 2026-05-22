import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Eye } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { userApi } from '../../lib/api';
import { formatDate } from '../../lib/format';
export function UsersPage() {
    const [users, setUsers] = useState([]);
    const navigate = useNavigate();
    async function load() {
        const res = await userApi.list();
        setUsers(res.users);
    }
    useEffect(() => {
        void load();
    }, []);
    return (_jsxs("div", { children: [_jsxs("div", { className: "mb-6", children: [_jsx("h1", { className: "text-2xl font-semibold tracking-tight text-slate-950", children: "\u7528\u6237\u7BA1\u7406" }), _jsx("p", { className: "mt-2 text-sm text-slate-500", children: "\u7BA1\u7406\u5458\u53EF\u542F\u505C\u7528\u6237,\u4E5F\u53EF\u4ECE\u8FD9\u91CC\u67E5\u770B\u7528\u6237\u4F1A\u8BDD\u3002" })] }), _jsx("div", { className: "overflow-hidden rounded-[28px] border border-white/80 bg-white/80 shadow-soft", children: _jsxs("table", { className: "w-full text-left text-sm", children: [_jsx("thead", { className: "bg-slate-50/80 text-xs uppercase text-slate-400", children: _jsxs("tr", { children: [_jsx("th", { className: "px-5 py-4", children: "\u90AE\u7BB1" }), _jsx("th", { className: "px-5 py-4", children: "\u89D2\u8272" }), _jsx("th", { className: "px-5 py-4", children: "\u72B6\u6001" }), _jsx("th", { className: "px-5 py-4", children: "\u6D88\u606F\u6570" }), _jsx("th", { className: "px-5 py-4", children: "\u521B\u5EFA\u65F6\u95F4" }), _jsx("th", { className: "px-5 py-4 text-right", children: "\u64CD\u4F5C" })] }) }), _jsx("tbody", { className: "divide-y divide-slate-100", children: users.map((user) => (_jsxs("tr", { className: "text-slate-700", children: [_jsx("td", { className: "px-5 py-4 font-medium text-slate-900", children: user.email }), _jsx("td", { className: "px-5 py-4", children: user.role }), _jsx("td", { className: "px-5 py-4", children: _jsx("button", { type: "button", onClick: async () => {
                                                await userApi.update(user.id, { status: user.status === 'active' ? 'disabled' : 'active' });
                                                await load();
                                            }, className: `rounded-full px-3 py-1 text-xs ${user.status === 'active' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'}`, children: user.status }) }), _jsx("td", { className: "px-5 py-4", children: user.messageCount }), _jsx("td", { className: "px-5 py-4 text-slate-500", children: formatDate(user.createdAt) }), _jsx("td", { className: "px-5 py-4 text-right", children: _jsxs("button", { type: "button", onClick: () => navigate(`/admin/users/${user.id}/chats`), className: "inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs text-echo-indigo hover:bg-indigo-50", children: [_jsx(Eye, { className: "h-3.5 w-3.5" }), " \u67E5\u770B\u4F1A\u8BDD"] }) })] }, user.id))) })] }) })] }));
}
