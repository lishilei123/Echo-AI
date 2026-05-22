import { jsx as _jsx } from "react/jsx-runtime";
import clsx from 'clsx';
export function EchoWaves({ className }) {
    return (_jsx("div", { className: clsx('flex items-center gap-1 text-echo-indigo', className), children: [0, 1, 2].map((i) => (_jsx("span", { className: "h-2 w-2 animate-pulse rounded-full bg-current", style: { animationDelay: `${i * 160}ms` } }, i))) }));
}
