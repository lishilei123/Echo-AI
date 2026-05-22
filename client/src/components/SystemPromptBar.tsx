import { Check, Pencil, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { useChatsStore } from '../store/chats';

export function SystemPromptBar() {
  const { current, setSystemPrompt } = useChatsStore();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);

  if (!current) return null;
  const prompt = current.systemPrompt ?? '';

  function startEdit() {
    setDraft(prompt);
    setEditing(true);
  }

  async function save() {
    setSaving(true);
    try {
      await setSystemPrompt(draft);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <div className="mx-auto mb-4 max-w-3xl rounded-3xl border border-echo-line bg-white/80 p-4 shadow-sm">
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-500">
          <Sparkles className="h-3.5 w-3.5 text-echo-violet" /> 系统提示词(仅作用于当前会话)
        </div>
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={3}
          autoFocus
          placeholder="例如:你是一名严谨的中英互译助手,只输出译文。"
          className="w-full resize-none rounded-2xl border border-echo-line bg-white px-3 py-2 text-sm leading-6 text-slate-800 outline-none focus:border-echo-indigo"
        />
        <div className="mt-2 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="flex items-center gap-1 rounded-full px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-100"
          >
            <X className="h-3.5 w-3.5" /> 取消
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void save()}
            className="flex items-center gap-1 rounded-full bg-echo-ink px-3 py-1.5 text-xs text-white hover:bg-black disabled:opacity-50"
          >
            <Check className="h-3.5 w-3.5" /> 保存
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto mb-4 flex max-w-3xl items-center gap-2 rounded-3xl border border-transparent bg-white/50 px-4 py-2 text-xs text-slate-500">
      <Sparkles className="h-3.5 w-3.5 shrink-0 text-echo-violet" />
      <span className="min-w-0 flex-1 truncate">
        {prompt ? `系统提示词:${prompt}` : '未设置系统提示词'}
      </span>
      <button
        type="button"
        onClick={startEdit}
        className="flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-echo-indigo hover:bg-indigo-50"
      >
        <Pencil className="h-3.5 w-3.5" /> 编辑
      </button>
    </div>
  );
}
