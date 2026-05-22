import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Logo } from '../components/Logo';
import { useAuthStore } from '../store/auth';
const schema = z.object({
    email: z.string().email('请输入正确邮箱'),
    password: z.string().min(1, '请输入密码'),
    remember: z.boolean().optional(),
});
export function LoginPage() {
    const navigate = useNavigate();
    const { login, loading, error, checkBootstrap, bootstrapAvailable } = useAuthStore();
    const { register, handleSubmit, formState } = useForm({
        resolver: zodResolver(schema),
        defaultValues: { email: '', password: '', remember: true },
    });
    useEffect(() => {
        void checkBootstrap();
    }, [checkBootstrap]);
    async function submit(value) {
        await login(value);
        navigate('/');
    }
    return (_jsx("main", { className: "flex min-h-screen items-center justify-center px-6 py-12", children: _jsxs("div", { className: "w-full max-w-md rounded-[32px] border border-white/80 bg-white/80 p-8 shadow-soft backdrop-blur-xl", children: [_jsx(Logo, {}), _jsxs("div", { className: "mt-8", children: [_jsx("h1", { className: "text-2xl font-semibold tracking-tight text-slate-950", children: "\u6B22\u8FCE\u56DE\u6765" }), _jsx("p", { className: "mt-2 text-sm text-slate-500", children: "\u767B\u5F55\u540E\u7EE7\u7EED\u4F60\u7684 Echo \u5BF9\u8BDD\u3002" })] }), _jsxs("form", { className: "mt-8 space-y-4", onSubmit: handleSubmit(submit), children: [_jsxs("label", { className: "block", children: [_jsx("span", { className: "text-sm font-medium text-slate-700", children: "\u90AE\u7BB1" }), _jsx("input", { ...register('email'), className: "mt-2 w-full rounded-2xl border border-echo-line bg-white px-4 py-3 text-sm outline-none focus:border-echo-indigo", placeholder: "admin@example.com" }), _jsx("span", { className: "mt-1 block text-xs text-red-500", children: formState.errors.email?.message })] }), _jsxs("label", { className: "block", children: [_jsx("span", { className: "text-sm font-medium text-slate-700", children: "\u5BC6\u7801" }), _jsx("input", { ...register('password'), type: "password", className: "mt-2 w-full rounded-2xl border border-echo-line bg-white px-4 py-3 text-sm outline-none focus:border-echo-indigo", placeholder: "\u81F3\u5C11 8 \u4F4D,\u5305\u542B\u5B57\u6BCD\u548C\u6570\u5B57" }), _jsx("span", { className: "mt-1 block text-xs text-red-500", children: formState.errors.password?.message })] }), _jsxs("label", { className: "flex items-center gap-2 text-sm text-slate-500", children: [_jsx("input", { ...register('remember'), type: "checkbox", className: "rounded border-slate-300" }), " \u8BB0\u4F4F\u6211"] }), error && _jsx("div", { className: "rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600", children: error }), _jsxs("button", { type: "submit", disabled: loading, className: "flex w-full items-center justify-center gap-2 rounded-2xl bg-echo-ink px-4 py-3 text-sm font-medium text-white transition hover:bg-black disabled:opacity-60", children: [loading && _jsx(Loader2, { className: "h-4 w-4 animate-spin" }), " \u767B\u5F55"] })] }), bootstrapAvailable && (_jsx(Link, { to: "/register?bootstrap=1", className: "mt-5 block text-center text-sm text-echo-indigo hover:underline", children: "\u521B\u5EFA\u7B2C\u4E00\u4E2A\u7BA1\u7406\u5458\u8D26\u53F7" }))] }) }));
}
