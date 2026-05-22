import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Copy, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { inviteApi } from '../../lib/api';
import { formatDate, inviteUrl } from '../../lib/format';
export function InvitesPage() {
    const [invites, setInvites] = useState([]);
    const [maxUses, setMaxUses] = useState(1);
    const [ttlDays, setTtlDays] = useState(7);
    async function load() {
        const res = await inviteApi.list();
        setInvites(res.invites);
    }
    useEffect(() => {
        void load();
    }, []);
    async function submit(e) {
        e.preventDefault();
        await inviteApi.create({ maxUses, ttlDays });
        await load();
    }
    return (_jsxs("div", { children: [_jsxs("div", { className: "mb-6", children: [_jsx("h1", { className: "text-2xl font-semibold tracking-tight text-slate-950", children: "\u9080\u8BF7\u7BA1\u7406" }), _jsx("p", { className: "mt-2 text-sm text-slate-500", children: "\u751F\u6210\u9080\u8BF7\u94FE\u63A5,\u6210\u5458\u6CE8\u518C\u65F6\u4F1A\u770B\u5230\u7BA1\u7406\u5458\u53EF\u89C1\u4F1A\u8BDD\u7684\u63D0\u793A\u3002" })] }), _jsxs("form", { onSubmit: submit, className: "mb-6 flex flex-wrap items-end gap-3 rounded-[28px] border border-white/80 bg-white/80 p-5 shadow-sm", children: [_jsxs("label", { className: "text-sm text-slate-600", children: ["\u6700\u5927\u4F7F\u7528\u6B21\u6570", _jsx("input", { type: "number", min: "1", max: "100", value: maxUses, onChange: (e) => setMaxUses(Number(e.target.value)), className: "mt-2 block w-32 rounded-2xl border border-echo-line px-4 py-2 outline-none focus:border-echo-indigo" })] }), _jsxs("label", { className: "text-sm text-slate-600", children: ["\u6709\u6548\u5929\u6570", _jsx("input", { type: "number", min: "1", max: "30", value: ttlDays, onChange: (e) => setTtlDays(Number(e.target.value)), className: "mt-2 block w-32 rounded-2xl border border-echo-line px-4 py-2 outline-none focus:border-echo-indigo" })] }), _jsxs("button", { className: "flex items-center gap-2 rounded-2xl bg-echo-ink px-4 py-2.5 text-sm font-medium text-white", children: [_jsx(Plus, { className: "h-4 w-4" }), " \u751F\u6210\u9080\u8BF7"] })] }), _jsx("div", { className: "grid gap-3", children: invites.map((invite) => {
                    const url = inviteUrl(invite.token);
                    const expired = invite.revokedAt || invite.expiresAt < Date.now() || invite.usedCount >= invite.maxUses;
                    return (_jsx("div", { className: "rounded-[24px] border border-white/80 bg-white/80 p-4 shadow-sm", children: _jsxs("div", { className: "flex items-center justify-between gap-4", children: [_jsxs("div", { className: "min-w-0", children: [_jsx("div", { className: "truncate text-sm font-medium text-slate-900", children: url }), _jsxs("div", { className: "mt-1 text-xs text-slate-500", children: [invite.usedCount, "/", invite.maxUses, " \u00B7 \u5230\u671F ", formatDate(invite.expiresAt), " \u00B7 ", expired ? '不可用' : '可用'] })] }), _jsxs("div", { className: "flex gap-2", children: [_jsx("button", { onClick: () => void navigator.clipboard.writeText(url), className: "rounded-full p-2 text-slate-500 hover:bg-indigo-50 hover:text-echo-indigo", children: _jsx(Copy, { className: "h-4 w-4" }) }), !invite.revokedAt && _jsx("button", { onClick: async () => { await inviteApi.revoke(invite.id); await load(); }, className: "rounded-full px-3 py-1.5 text-xs text-red-500 hover:bg-red-50", children: "\u64A4\u9500" })] })] }) }, invite.id));
                }) })] }));
}
