import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import clsx from 'clsx';
import { Copy } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import remarkGfm from 'remark-gfm';
import { EchoWaves } from './EchoWaves';
export function ChatMessage({ role, content, streaming, error }) {
    const isUser = role === 'user';
    return (_jsxs("div", { className: clsx('group flex w-full gap-3 py-5', isUser ? 'justify-end' : 'justify-start'), children: [!isUser && (_jsx("div", { className: "mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-echo-indigo to-echo-violet text-xs font-bold tracking-[-0.25em] text-white", children: ")))" })), _jsxs("div", { className: clsx('min-w-0 max-w-[78%]', isUser && 'flex justify-end'), children: [_jsx("div", { className: clsx('relative text-sm leading-7', isUser ? 'rounded-[22px] bg-black/[0.04] px-4 py-2 text-slate-800' : 'text-slate-800', error && 'text-red-600'), children: !isUser && streaming && content.length === 0 ? (_jsx(EchoWaves, { className: "py-2" })) : isUser ? (_jsx("span", { className: "whitespace-pre-wrap", children: content })) : (_jsx("div", { className: "prose prose-slate max-w-none prose-p:my-2 prose-ul:my-2 prose-ol:my-2", children: _jsx(ReactMarkdown, { remarkPlugins: [remarkGfm], rehypePlugins: [rehypeHighlight], children: content + (streaming ? '▍' : '') }) })) }), _jsx("div", { className: clsx('mt-1 flex opacity-0 transition group-hover:opacity-100', isUser && 'justify-end'), children: _jsx("button", { type: "button", onClick: () => void navigator.clipboard.writeText(content), className: "rounded-full p-1.5 text-slate-400 hover:bg-white hover:text-slate-700", children: _jsx(Copy, { className: "h-3.5 w-3.5" }) }) })] })] }));
}
