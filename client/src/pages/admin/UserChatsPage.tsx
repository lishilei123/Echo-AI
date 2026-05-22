import { MessageSquare } from 'lucide-react';
import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChatMessage } from '../../components/ChatMessage';
import { useChatsStore } from '../../store/chats';

export function UserChatsPage() {
  const params = useParams();
  const userId = Number(params.id);
  const navigate = useNavigate();
  const { chats, current, loadChats, openChat } = useChatsStore();

  useEffect(() => {
    if (Number.isFinite(userId)) void loadChats(userId);
  }, [loadChats, userId]);

  return (
    <div className="grid h-[calc(100vh-8rem)] grid-cols-[20rem_1fr] gap-6">
      <div className="overflow-auto rounded-[28px] border border-white/80 bg-white/80 p-4 shadow-sm">
        <button onClick={() => navigate('/admin/users')} className="mb-4 text-sm text-slate-500 hover:text-echo-indigo">返回用户列表</button>
        <h1 className="mb-4 text-xl font-semibold text-slate-950">用户会话</h1>
        <div className="space-y-1">
          {chats.map((chat) => (
            <button key={chat.id} onClick={() => void openChat(chat.id)} className={`flex w-full items-center gap-2 rounded-2xl px-3 py-2 text-left text-sm ${current?.id === chat.id ? 'bg-echo-ink text-white' : 'text-slate-600 hover:bg-slate-50'}`}>
              <MessageSquare className="h-4 w-4" /> <span className="truncate">{chat.title}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="overflow-auto rounded-[28px] border border-white/80 bg-white/80 p-6 shadow-sm">
        {!current ? <div className="pt-24 text-center text-sm text-slate-400">选择左侧会话查看内容</div> : current.messages.map((m) => <ChatMessage key={m.id} {...m} />)}
      </div>
    </div>
  );
}
