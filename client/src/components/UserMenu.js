import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { LogOut, Settings, Shield } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/auth';
export function UserMenu() {
    const { user, logout } = useAuthStore();
    const [open, setOpen] = useState(false);
    const navigate = useNavigate();
    if (!user)
        return null;
    return (_jsxs("div", { className: "relative", children: [_jsx("button", { type: "button", onClick: () => setOpen((v) => !v), className: "flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-slate-800 to-slate-600 text-sm font-semibold text-white shadow-sm", children: user.email.slice(0, 1).toUpperCase() }), open && (_jsxs("div", { className: "absolute right-0 top-12 z-30 w-64 rounded-3xl border border-echo-line bg-white p-2 shadow-soft", children: [_jsxs("div", { className: "px-3 py-3", children: [_jsx("div", { className: "truncate text-sm font-medium text-slate-900", children: user.email }), _jsxs("div", { className: "mt-1 flex items-center gap-1 text-xs text-slate-500", children: [user.role === 'admin' ? _jsx(Shield, { className: "h-3 w-3" }) : null, user.role === 'admin' ? '管理员' : '普通用户'] })] }), user.role === 'admin' && (_jsxs(Link, { to: "/admin/users", className: "flex items-center gap-2 rounded-2xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-50", onClick: () => setOpen(false), children: [_jsx(Settings, { className: "h-4 w-4" }), " \u7BA1\u7406\u540E\u53F0"] })), _jsxs("button", { type: "button", onClick: async () => {
                            await logout();
                            navigate('/login');
                        }, className: "flex w-full items-center gap-2 rounded-2xl px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50", children: [_jsx(LogOut, { className: "h-4 w-4" }), " \u9000\u51FA\u767B\u5F55"] })] }))] }));
}
