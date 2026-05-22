import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Check, ChevronDown, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useModelsStore } from '../store/models';
export function ModelSelector() {
    const { models, selectedModelId, selectModel } = useModelsStore();
    const [open, setOpen] = useState(false);
    const [keyword, setKeyword] = useState('');
    const selected = models.find((m) => m.id === selectedModelId) ?? null;
    const filtered = useMemo(() => models.filter((m) => m.name.toLowerCase().includes(keyword.toLowerCase())), [keyword, models]);
    return (_jsxs("div", { className: "relative", children: [_jsxs("button", { type: "button", onClick: () => setOpen((v) => !v), className: "flex min-w-44 items-center justify-between gap-3 rounded-full border border-echo-line bg-white/80 px-4 py-2 text-sm text-slate-700 shadow-sm transition hover:border-indigo-200", children: [_jsx("span", { className: "truncate", children: selected?.name ?? '选择模型' }), _jsx(ChevronDown, { className: "h-4 w-4 text-slate-400" })] }), open && (_jsxs("div", { className: "absolute left-0 top-12 z-30 w-72 rounded-3xl border border-echo-line bg-white p-3 shadow-soft", children: [_jsxs("label", { className: "flex items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2 text-sm text-slate-500", children: [_jsx(Search, { className: "h-4 w-4" }), _jsx("input", { value: keyword, onChange: (e) => setKeyword(e.target.value), placeholder: "\u641C\u7D22\u6A21\u578B", className: "w-full bg-transparent outline-none" })] }), _jsxs("div", { className: "mt-3 max-h-72 space-y-1 overflow-auto", children: [filtered.length === 0 && _jsx("div", { className: "px-3 py-8 text-center text-sm text-slate-400", children: "\u6682\u65E0\u53EF\u7528\u6A21\u578B" }), filtered.map((model) => (_jsxs("button", { type: "button", onClick: () => {
                                    selectModel(model.id);
                                    setOpen(false);
                                }, className: "flex w-full items-center justify-between rounded-2xl px-3 py-2 text-left text-sm hover:bg-slate-50", children: [_jsxs("span", { children: [_jsx("span", { className: "block font-medium text-slate-800", children: model.name }), _jsx("span", { className: "text-xs text-slate-400", children: model.provider })] }), selectedModelId === model.id && _jsx(Check, { className: "h-4 w-4 text-echo-indigo" })] }, model.id)))] })] }))] }));
}
