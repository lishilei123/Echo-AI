import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { PanelLeft } from 'lucide-react';
import { Logo } from './Logo';
import { ModelSelector } from './ModelSelector';
import { UserMenu } from './UserMenu';
export function TopBar({ onToggleSidebar }) {
    return (_jsxs("header", { className: "flex h-16 items-center justify-between border-b border-white/60 bg-white/55 px-5 backdrop-blur-xl", children: [_jsxs("div", { className: "flex items-center gap-4", children: [_jsx("button", { type: "button", onClick: onToggleSidebar, className: "rounded-full p-2 text-slate-500 hover:bg-white hover:text-slate-900 lg:hidden", children: _jsx(PanelLeft, { className: "h-5 w-5" }) }), _jsx(Logo, { compact: true }), _jsx(ModelSelector, {})] }), _jsx(UserMenu, {})] }));
}
