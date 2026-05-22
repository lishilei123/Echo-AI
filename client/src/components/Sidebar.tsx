import { MessageSquare, Plus, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { monthLabel } from '../lib/format';
import { useChatsStore } from '../store/chats';
import { Logo } from './Logo';

export function Sidebar() {
  const navigate = useNavigate();
  const { chats, current, createChat, openChat, deleteChat } = useChatsStore();
  const groups = useMemo(() => {
    const map = new Map<string, typeof chats>();
    for (const chat of chats) {
      const key = monthLabel(chat.updatedAt);
      map.set(key, [...(map.get(key) ?? []), chat]);
    }
    return [...map.entries()];
  }, [chats]);

  return (
    <aside className="flex h-screen w-72 shrink-0 flex-col border-r border-white/70 bg-white/65 p-4 backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-950/60">
      <Logo />
      <button
        type="button"
        onClick={async () => {
          const id = await createChat();
          navigate(`/chat/${id}`);
        }}
        className="mt-6 flex items-center justify-center gap-2 rounded-2xl bg-echo-ink px-4 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-black"
      >
        <Plus className="h-4 w-4" /> 新对话
      </button>
      <div className="mt-6 flex-1 overflow-auto pr-1">
        {groups.length === 0 && <div className="rounded-3xl bg-white/60 p-5 text-center text-sm text-slate-400 dark:bg-slate-900/60 dark:text-slate-500">还没有会话</div>}
        {groups.map(([label, items]) => (
          <div key={label} className="mb-6">
            <div className="mb-2 px-2 text-xs font-medium text-slate-400">{label}</div>
            <div className="space-y-1">
              {items.map((chat) => (
                <div key={chat.id} className="group relative">
                  <button
                    type="button"
                    onClick={async () => {
                      await openChat(chat.id);
                      navigate(`/chat/${chat.id}`);
                    }}
                    className={`flex w-full items-center gap-2 rounded-2xl px-3 py-2 pr-9 text-left text-sm transition ${
                      current?.id === chat.id ? 'bg-white text-echo-ink shadow-sm dark:bg-slate-800 dark:text-white' : 'text-slate-600 hover:bg-white/70 dark:text-slate-400 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <MessageSquare className="h-4 w-4 shrink-0 text-slate-400" />
                    <span className="truncate">{chat.title}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteChat(chat.id)}
                    className="absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-500 group-hover:block"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
