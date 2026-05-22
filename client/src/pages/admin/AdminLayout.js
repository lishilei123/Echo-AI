import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Bot, Link as LinkIcon, Users } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Logo } from '../../components/Logo';
import { UserMenu } from '../../components/UserMenu';
const nav = [
    { to: '/admin/users', label: '用户管理', icon: Users },
    { to: '/admin/models', label: '模型管理', icon: Bot },
    { to: '/admin/invites', label: '邀请管理', icon: LinkIcon },
];
export function AdminLayout() {
    return (_jsxs("div", { className: "flex min-h-screen bg-echo-mist", children: [_jsxs("aside", { className: "w-72 border-r border-white/70 bg-white/70 p-4 backdrop-blur-xl", children: [_jsx(Logo, {}), _jsx("nav", { className: "mt-8 space-y-1", children: nav.map((item) => (_jsxs(NavLink, { to: item.to, className: ({ isActive }) => `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm ${isActive ? 'bg-echo-ink text-white' : 'text-slate-600 hover:bg-white'}`, children: [_jsx(item.icon, { className: "h-4 w-4" }), " ", item.label] }, item.to))) })] }), _jsxs("main", { className: "flex flex-1 flex-col", children: [_jsxs("header", { className: "flex h-16 items-center justify-between border-b border-white/70 bg-white/50 px-6 backdrop-blur-xl", children: [_jsx(Link, { to: "/", className: "text-sm text-slate-500 hover:text-echo-indigo", children: "\u8FD4\u56DE\u5BF9\u8BDD" }), _jsx(UserMenu, {})] }), _jsx("div", { className: "flex-1 overflow-auto p-8", children: _jsx(Outlet, {}) })] })] }));
}
