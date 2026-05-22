import type { AdminModel, ModelInput } from '@echo/shared';
import { Loader2, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { modelApi } from '../../lib/api';
import { useModelsStore } from '../../store/models';

const emptyForm: ModelInput = {
  name: '',
  provider: 'openai-compatible',
  baseURL: 'https://api.openai.com/v1',
  modelId: '',
  apiKey: '',
  temperature: 0.7,
  maxContext: null,
  enabled: true,
  sortOrder: 0,
  vision: false,
};

export function ModelsPage() {
  const { adminModels, loadAdminModels, createModel, updateModel, removeModel } = useModelsStore();
  const [editing, setEditing] = useState<AdminModel | null>(null);
  const [form, setForm] = useState<ModelInput>(emptyForm);
  const [open, setOpen] = useState(false);
  const [upstreamModels, setUpstreamModels] = useState<Array<{ id: string }>>([]);
  const [discovering, setDiscovering] = useState(false);
  const [discoverError, setDiscoverError] = useState<string | null>(null);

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

  function startEdit(model: AdminModel) {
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
      vision: model.vision,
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
      if (!form.modelId && first) setForm((prev) => ({ ...prev, modelId: first.id }));
      if (res.models.length === 0) setDiscoverError('上游没有返回可用模型');
    } catch (err) {
      setDiscoverError(err instanceof Error ? err.message : '获取上游模型失败');
    } finally {
      setDiscovering(false);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (editing) {
      const patch = { ...form };
      if (!patch.apiKey) delete patch.apiKey;
      await updateModel(editing.id, patch);
    } else {
      await createModel(form);
    }
    setOpen(false);
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-950">模型管理</h1>
          <p className="mt-2 text-sm text-slate-500">配置 OpenAI 兼容模型,API Key 仅保存在服务端。</p>
        </div>
        <button onClick={startCreate} className="flex items-center gap-2 rounded-2xl bg-echo-ink px-4 py-2.5 text-sm font-medium text-white">
          <Plus className="h-4 w-4" /> 新建模型
        </button>
      </div>
      <div className="grid gap-4">
        {adminModels.map((model) => (
          <div key={model.id} className="rounded-[28px] border border-white/80 bg-white/80 p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <button type="button" onClick={() => startEdit(model)} className="text-left">
                <div className="flex items-center gap-2">
                  <h2 className="font-semibold text-slate-950">{model.name}</h2>
                  <span className={`rounded-full px-2 py-0.5 text-xs ${model.enabled ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>{model.enabled ? '启用' : '停用'}</span>
                </div>
                <p className="mt-1 text-sm text-slate-500">{model.modelId} · {model.baseURL}</p>
                <p className="mt-1 text-xs text-slate-400">Key: {model.apiKeyMasked} · temperature {model.temperature} · {model.vision ? '支持视觉' : '文本模型'}</p>
              </button>
              <button onClick={() => void removeModel(model.id)} className="rounded-full p-2 text-slate-400 hover:bg-red-50 hover:text-red-500">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
      {open && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/30 p-6 backdrop-blur-sm">
          <form onSubmit={submit} className="w-full max-w-xl rounded-[32px] bg-white p-6 shadow-soft">
            <h2 className="text-lg font-semibold text-slate-950">{editing ? '编辑模型' : '新建模型'}</h2>
            <div className="mt-5 grid gap-4">
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="显示名" className="rounded-2xl border border-echo-line px-4 py-3 text-sm outline-none focus:border-echo-indigo" />
              <input value={form.baseURL} onChange={(e) => setForm({ ...form, baseURL: e.target.value })} required placeholder="Base URL,如 https://api.openai.com/v1" className="rounded-2xl border border-echo-line px-4 py-3 text-sm outline-none focus:border-echo-indigo" />
              <input value={form.apiKey ?? ''} onChange={(e) => setForm({ ...form, apiKey: e.target.value })} required={!editing} placeholder={editing ? '留空则不更新 API Key；获取上游模型时仍需填写' : 'API Key'} className="rounded-2xl border border-echo-line px-4 py-3 text-sm outline-none focus:border-echo-indigo" />
              <div className="flex gap-3">
                <input value={form.modelId} onChange={(e) => setForm({ ...form, modelId: e.target.value })} required placeholder="上游模型 ID,如 gpt-4o-mini" className="min-w-0 flex-1 rounded-2xl border border-echo-line px-4 py-3 text-sm outline-none focus:border-echo-indigo" />
                <button
                  type="button"
                  onClick={() => void discoverModels()}
                  disabled={discovering || !form.baseURL || !form.apiKey}
                  className="flex items-center gap-2 rounded-2xl border border-echo-line px-4 py-3 text-sm text-slate-700 transition hover:border-echo-indigo hover:text-echo-indigo disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {discovering ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                  获取模型
                </button>
              </div>
              {upstreamModels.length > 0 && (
                <select
                  value={form.modelId}
                  onChange={(e) => setForm({ ...form, modelId: e.target.value })}
                  className="rounded-2xl border border-indigo-100 bg-indigo-50/60 px-4 py-3 text-sm text-slate-800 outline-none focus:border-echo-indigo"
                >
                  {upstreamModels.map((model) => (
                    <option key={model.id} value={model.id}>{model.id}</option>
                  ))}
                </select>
              )}
              {discoverError && <div className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-700">{discoverError}</div>}
              <div className="grid grid-cols-2 gap-3">
                <input type="number" step="0.1" min="0" max="2" value={form.temperature} onChange={(e) => setForm({ ...form, temperature: Number(e.target.value) })} className="rounded-2xl border border-echo-line px-4 py-3 text-sm outline-none focus:border-echo-indigo" />
                <input type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })} className="rounded-2xl border border-echo-line px-4 py-3 text-sm outline-none focus:border-echo-indigo" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={!!form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} /> 启用</label>
                <label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={!!form.vision} onChange={(e) => setForm({ ...form, vision: e.target.checked })} /> 支持图片</label>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setOpen(false)} className="rounded-2xl px-4 py-2 text-sm text-slate-500 hover:bg-slate-50">取消</button>
              <button type="submit" className="rounded-2xl bg-echo-ink px-4 py-2 text-sm font-medium text-white">保存</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
