import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Loader2, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { modelApi } from '../../lib/api';
import { useModelsStore } from '../../store/models';
const emptyForm = {
    name: '',
    provider: 'openai-compatible',
    baseURL: 'https://api.openai.com/v1',
    modelId: '',
    apiKey: '',
    temperature: 0.7,
    maxContext: null,
    enabled: true,
    sortOrder: 0,
};
export function ModelsPage() {
    const { adminModels, loadAdminModels, createModel, updateModel, removeModel } = useModelsStore();
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [open, setOpen] = useState(false);
    const [upstreamModels, setUpstreamModels] = useState([]);
    const [discovering, setDiscovering] = useState(false);
    const [discoverError, setDiscoverError] = useState(null);
    useEffect(() => {
        void loadAdminModels();
    }, [loadAdminModels]);
    function resetDiscovery() {
        setUpstreamModels([]);
        setDiscoverError(null);
        setDiscovering(false);
    }
    function startCreate() {
        setEditing(null);
        setForm(emptyForm);
        resetDiscovery();
        setOpen(true);
    }
    function startEdit(model) {
        setEditing(model);
        setForm({
            name: model.name,
            provider: model.provider,
            baseURL: model.baseURL,
            modelId: model.modelId,
            apiKey: '',
            temperature: model.temperature,
            maxContext: model.maxContext,
            enabled: model.enabled,
            sortOrder: model.sortOrder,
        });
        resetDiscovery();
        setOpen(true);
    }
    async function discoverModels() {
        setDiscovering(true);
        setDiscoverError(null);
        setUpstreamModels([]);
        try {
            const res = await modelApi.discover({
                provider: form.provider,
                baseURL: form.baseURL,
                apiKey: form.apiKey ?? '',
            });
            setUpstreamModels(res.models);
            const first = res.models[0];
            if (!form.modelId && first)
                setForm((prev) => ({ ...prev, modelId: first.id }));
            if (res.models.length === 0)
                setDiscoverError('上游没有返回可用模型');
        }
        catch (err) {
            setDiscoverError(err instanceof Error ? err.message : '获取上游模型失败');
        }
        finally {
            setDiscovering(false);
        }
    }
    async function submit(e) {
        e.preventDefault();
        if (editing) {
            const patch = { ...form };
            if (!patch.apiKey)
                delete patch.apiKey;
            await updateModel(editing.id, patch);
        }
        else {
            await createModel(form);
        }
        setOpen(false);
    }
    return (_jsxs("div", { children: [_jsxs("div", { className: "mb-6 flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("h1", { className: "text-2xl font-semibold tracking-tight text-slate-950", children: "\u6A21\u578B\u7BA1\u7406" }), _jsx("p", { className: "mt-2 text-sm text-slate-500", children: "\u914D\u7F6E OpenAI \u517C\u5BB9\u6A21\u578B,API Key \u4EC5\u4FDD\u5B58\u5728\u670D\u52A1\u7AEF\u3002" })] }), _jsxs("button", { onClick: startCreate, className: "flex items-center gap-2 rounded-2xl bg-echo-ink px-4 py-2.5 text-sm font-medium text-white", children: [_jsx(Plus, { className: "h-4 w-4" }), " \u65B0\u5EFA\u6A21\u578B"] })] }), _jsx("div", { className: "grid gap-4", children: adminModels.map((model) => (_jsx("div", { className: "rounded-[28px] border border-white/80 bg-white/80 p-5 shadow-sm", children: _jsxs("div", { className: "flex items-start justify-between gap-4", children: [_jsxs("button", { type: "button", onClick: () => startEdit(model), className: "text-left", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx("h2", { className: "font-semibold text-slate-950", children: model.name }), _jsx("span", { className: `rounded-full px-2 py-0.5 text-xs ${model.enabled ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'}`, children: model.enabled ? '启用' : '停用' })] }), _jsxs("p", { className: "mt-1 text-sm text-slate-500", children: [model.modelId, " \u00B7 ", model.baseURL] }), _jsxs("p", { className: "mt-1 text-xs text-slate-400", children: ["Key: ", model.apiKeyMasked, " \u00B7 temperature ", model.temperature] })] }), _jsx("button", { onClick: () => void removeModel(model.id), className: "rounded-full p-2 text-slate-400 hover:bg-red-50 hover:text-red-500", children: _jsx(Trash2, { className: "h-4 w-4" }) })] }) }, model.id))) }), open && (_jsx("div", { className: "fixed inset-0 z-40 flex items-center justify-center bg-slate-950/30 p-6 backdrop-blur-sm", children: _jsxs("form", { onSubmit: submit, className: "w-full max-w-xl rounded-[32px] bg-white p-6 shadow-soft", children: [_jsx("h2", { className: "text-lg font-semibold text-slate-950", children: editing ? '编辑模型' : '新建模型' }), _jsxs("div", { className: "mt-5 grid gap-4", children: [_jsx("input", { value: form.name, onChange: (e) => setForm({ ...form, name: e.target.value }), required: true, placeholder: "\u663E\u793A\u540D", className: "rounded-2xl border border-echo-line px-4 py-3 text-sm outline-none focus:border-echo-indigo" }), _jsx("input", { value: form.baseURL, onChange: (e) => setForm({ ...form, baseURL: e.target.value }), required: true, placeholder: "Base URL,\u5982 https://api.openai.com/v1", className: "rounded-2xl border border-echo-line px-4 py-3 text-sm outline-none focus:border-echo-indigo" }), _jsx("input", { value: form.apiKey ?? '', onChange: (e) => setForm({ ...form, apiKey: e.target.value }), required: !editing, placeholder: editing ? '留空则不更新 API Key；获取上游模型时仍需填写' : 'API Key', className: "rounded-2xl border border-echo-line px-4 py-3 text-sm outline-none focus:border-echo-indigo" }), _jsxs("div", { className: "flex gap-3", children: [_jsx("input", { value: form.modelId, onChange: (e) => setForm({ ...form, modelId: e.target.value }), required: true, placeholder: "\u4E0A\u6E38\u6A21\u578B ID,\u5982 gpt-4o-mini", className: "min-w-0 flex-1 rounded-2xl border border-echo-line px-4 py-3 text-sm outline-none focus:border-echo-indigo" }), _jsxs("button", { type: "button", onClick: () => void discoverModels(), disabled: discovering || !form.baseURL || !form.apiKey, className: "flex items-center gap-2 rounded-2xl border border-echo-line px-4 py-3 text-sm text-slate-700 transition hover:border-echo-indigo hover:text-echo-indigo disabled:cursor-not-allowed disabled:opacity-50", children: [discovering ? _jsx(Loader2, { className: "h-4 w-4 animate-spin" }) : _jsx(RefreshCw, { className: "h-4 w-4" }), "\u83B7\u53D6\u6A21\u578B"] })] }), upstreamModels.length > 0 && (_jsx("select", { value: form.modelId, onChange: (e) => setForm({ ...form, modelId: e.target.value }), className: "rounded-2xl border border-indigo-100 bg-indigo-50/60 px-4 py-3 text-sm text-slate-800 outline-none focus:border-echo-indigo", children: upstreamModels.map((model) => (_jsx("option", { value: model.id, children: model.id }, model.id))) })), discoverError && _jsx("div", { className: "rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-700", children: discoverError }), _jsxs("div", { className: "grid grid-cols-2 gap-3", children: [_jsx("input", { type: "number", step: "0.1", min: "0", max: "2", value: form.temperature, onChange: (e) => setForm({ ...form, temperature: Number(e.target.value) }), className: "rounded-2xl border border-echo-line px-4 py-3 text-sm outline-none focus:border-echo-indigo" }), _jsx("input", { type: "number", value: form.sortOrder, onChange: (e) => setForm({ ...form, sortOrder: Number(e.target.value) }), className: "rounded-2xl border border-echo-line px-4 py-3 text-sm outline-none focus:border-echo-indigo" })] }), _jsxs("label", { className: "flex items-center gap-2 text-sm text-slate-600", children: [_jsx("input", { type: "checkbox", checked: !!form.enabled, onChange: (e) => setForm({ ...form, enabled: e.target.checked }) }), " \u542F\u7528"] })] }), _jsxs("div", { className: "mt-6 flex justify-end gap-3", children: [_jsx("button", { type: "button", onClick: () => setOpen(false), className: "rounded-2xl px-4 py-2 text-sm text-slate-500 hover:bg-slate-50", children: "\u53D6\u6D88" }), _jsx("button", { type: "submit", className: "rounded-2xl bg-echo-ink px-4 py-2 text-sm font-medium text-white", children: "\u4FDD\u5B58" })] })] }) }))] }));
}
