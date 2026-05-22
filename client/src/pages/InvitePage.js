import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { Logo } from '../components/Logo';
import { inviteApi } from '../lib/api';
import { useAuthStore } from '../store/auth';
const schema = z.object({
    email: z.string().email('请输入正确邮箱'),
    password: z.string().min(8, '至少 8 位密码'),
    agree: z.boolean().refine(Boolean, '请先确认管理员可见范围'),
});
export function InvitePage() {
    const { token } = useParams();
    const [search] = useSearchParams();
    const bootstrap = search.get('bootstrap') === '1';
    const navigate = useNavigate();
    const { register: registerUser, loading, error } = useAuthStore();
    const [valid, setValid] = useState(bootstrap ? true : null);
    const { register, handleSubmit, formState } = useForm({
        resolver: zodResolver(schema),
        defaultValues: { email: '', password: '', agree: false },
    });
    useEffect(() => {
        if (bootstrap)
            return;
        if (!token) {
            setValid(false);
            return;
        }
        inviteApi.check(token).then((res) => setValid(res.valid)).catch(() => setValid(false));
    }, [bootstrap, token]);
    async function submit(value) {
        await registerUser({ email: value.email, password: value.password, token, bootstrap });
        navigate('/');
    }
    return (_jsx("main", { className: "flex min-h-screen items-center justify-center px-6 py-12", children: _jsxs("div", { className: "w-full max-w-lg rounded-[32px] border border-white/80 bg-white/80 p-8 shadow-soft backdrop-blur-xl", children: [_jsx(Logo, {}), _jsxs("div", { className: "mt-8", children: [_jsx("h1", { className: "text-2xl font-semibold tracking-tight text-slate-950", children: bootstrap ? '创建管理员账号' : '加入 Echo AI' }), _jsx("p", { className: "mt-2 text-sm text-slate-500", children: "\u8FD9\u662F\u4E00\u4E2A\u9080\u8BF7\u5236\u7684\u56E2\u961F AI \u5BF9\u8BDD\u7A7A\u95F4\u3002" })] }), valid === false ? (_jsxs("div", { className: "mt-8 rounded-3xl bg-red-50 p-5 text-sm text-red-600", children: ["\u9080\u8BF7\u94FE\u63A5\u65E0\u6548\u6216\u5DF2\u8FC7\u671F\u3002", _jsx(Link, { to: "/login", className: "underline", children: "\u8FD4\u56DE\u767B\u5F55" })] })) : (_jsxs("form", { className: "mt-8 space-y-4", onSubmit: handleSubmit(submit), children: [_jsxs("label", { className: "block", children: [_jsx("span", { className: "text-sm font-medium text-slate-700", children: "\u90AE\u7BB1" }), _jsx("input", { ...register('email'), className: "mt-2 w-full rounded-2xl border border-echo-line bg-white px-4 py-3 text-sm outline-none focus:border-echo-indigo" }), _jsx("span", { className: "mt-1 block text-xs text-red-500", children: formState.errors.email?.message })] }), _jsxs("label", { className: "block", children: [_jsx("span", { className: "text-sm font-medium text-slate-700", children: "\u5BC6\u7801" }), _jsx("input", { ...register('password'), type: "password", className: "mt-2 w-full rounded-2xl border border-echo-line bg-white px-4 py-3 text-sm outline-none focus:border-echo-indigo" }), _jsx("span", { className: "mt-1 block text-xs text-red-500", children: formState.errors.password?.message })] }), _jsxs("label", { className: "flex gap-3 rounded-3xl bg-amber-50 p-4 text-sm leading-6 text-amber-800", children: [_jsx("input", { ...register('agree'), type: "checkbox", className: "mt-1 rounded border-amber-300" }), _jsx("span", { children: "\u6211\u5DF2\u77E5\u6653:\u7BA1\u7406\u5458\u53EF\u5728\u7528\u6237\u7BA1\u7406\u4E2D\u67E5\u770B\u56E2\u961F\u6210\u5458\u7684\u4F1A\u8BDD\u5185\u5BB9,\u7528\u4E8E\u5B89\u5168\u5BA1\u8BA1\u4E0E\u95EE\u9898\u6392\u67E5\u3002" })] }), _jsx("span", { className: "block text-xs text-red-500", children: formState.errors.agree?.message }), error && _jsx("div", { className: "rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600", children: error }), _jsxs("button", { type: "submit", disabled: loading || valid === null, className: "flex w-full items-center justify-center gap-2 rounded-2xl bg-echo-ink px-4 py-3 text-sm font-medium text-white transition hover:bg-black disabled:opacity-60", children: [loading && _jsx(Loader2, { className: "h-4 w-4 animate-spin" }), " \u521B\u5EFA\u8D26\u53F7"] })] }))] }) }));
}
