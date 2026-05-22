import { Send, Square } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { useChatsStore } from '../store/chats';
import { useModelsStore } from '../store/models';

export function ChatInput() {
  const [content, setContent] = useState('');
  const { selectedModelId } = useModelsStore();
  const { sendMessage, streaming, stop } = useChatsStore();
  const canSend = content.trim().length > 0 && selectedModelId !== null && !streaming;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canSend || !selectedModelId) return;
    const value = content.trim();
    setContent('');
    await sendMessage(selectedModelId, value);
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto w-full max-w-3xl rounded-[28px] border border-white/80 bg-white/85 p-2 shadow-soft backdrop-blur-xl">
      <div className="flex items-end gap-2">
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void onSubmit(e);
            }
          }}
          placeholder={selectedModelId ? '问点什么,让 Echo 回答。' : '请先在后台添加并选择模型'}
          rows={1}
          className="max-h-40 min-h-12 flex-1 resize-none rounded-[22px] bg-transparent px-4 py-3 text-sm leading-6 text-slate-800 outline-none placeholder:text-slate-400"
        />
        {streaming ? (
          <button
            type="button"
            onClick={stop}
            className="mb-1 flex h-11 w-11 items-center justify-center rounded-full bg-slate-900 text-white transition hover:bg-black"
          >
            <Square className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!canSend}
            className="mb-1 flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-echo-indigo to-echo-violet text-white transition disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        )}
      </div>
    </form>
  );
}
