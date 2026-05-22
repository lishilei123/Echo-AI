import { Check, ChevronDown, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useModelsStore } from '../store/models';

export function ModelSelector() {
  const { models, selectedModelId, selectModel } = useModelsStore();
  const [open, setOpen] = useState(false);
  const [keyword, setKeyword] = useState('');
  const selected = models.find((m) => m.id === selectedModelId) ?? null;
  const filtered = useMemo(
    () => models.filter((m) => m.name.toLowerCase().includes(keyword.toLowerCase())),
    [keyword, models],
  );

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex min-w-44 items-center justify-between gap-3 rounded-full border border-echo-line bg-white/80 px-4 py-2 text-sm text-slate-700 shadow-sm transition hover:border-indigo-200 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-200"
      >
        <span className="truncate">{selected?.name ?? '选择模型'}</span>
        <ChevronDown className="h-4 w-4 text-slate-400" />
      </button>
      {open && (
        <div className="absolute left-0 top-12 z-30 w-72 rounded-3xl border border-echo-line bg-white p-3 shadow-soft dark:border-slate-700 dark:bg-slate-900">
          <label className="flex items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2 text-sm text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            <Search className="h-4 w-4" />
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜索模型"
              className="w-full bg-transparent outline-none"
            />
          </label>
          <div className="mt-3 max-h-72 space-y-1 overflow-auto">
            {filtered.length === 0 && <div className="px-3 py-8 text-center text-sm text-slate-400">暂无可用模型</div>}
            {filtered.map((model) => (
              <button
                key={model.id}
                type="button"
                onClick={() => {
                  selectModel(model.id);
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-2xl px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <span>
                  <span className="block font-medium text-slate-800 dark:text-slate-100">{model.name}</span>
                  <span className="text-xs text-slate-400">{model.provider}</span>
                </span>
                {selectedModelId === model.id && <Check className="h-4 w-4 text-echo-indigo" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
