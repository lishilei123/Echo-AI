import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { ChatInput } from '../components/ChatInput';
import { ChatMessage } from '../components/ChatMessage';
import { Sidebar } from '../components/Sidebar';
import { SystemPromptBar } from '../components/SystemPromptBar';
import { TopBar } from '../components/TopBar';
import { useChatsStore } from '../store/chats';
import { useModelsStore } from '../store/models';

const greetings = ['准备好了,你先开口。', '把问题放进来,我会慢慢接住。', '今天想让 Echo 回答什么?'];

export function ChatPage() {
  const params = useParams();
  const chatId = params.id ? Number(params.id) : null;
  const { current, editMessage, loadChats, openChat, regenerate, streaming } = useChatsStore();
  const { loadModels, selectedModelId } = useModelsStore();

  useEffect(() => {
    void loadChats();
    void loadModels();
  }, [loadChats, loadModels]);

  useEffect(() => {
    if (chatId && Number.isFinite(chatId)) void openChat(chatId);
  }, [chatId, openChat]);

  const empty = !current || current.messages.length === 0;

  return (
    <div className="flex min-h-screen text-slate-900 dark:text-slate-100">
      <div className="hidden lg:block"><Sidebar /></div>
      <main className="flex min-h-screen flex-1 flex-col">
        <TopBar />
        <section className="flex flex-1 flex-col overflow-hidden">
          {empty ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 pb-24 text-center">
              <div className="mb-8 flex h-20 w-20 items-center justify-center rounded-[32px] bg-white/80 text-2xl font-semibold tracking-[-0.35em] text-echo-indigo shadow-soft">)))</div>
              <h1 className="text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">{greetings[0]}</h1>
              <p className="mt-3 max-w-lg text-sm leading-6 text-slate-500 dark:text-slate-400">一个干净、安静、由管理员统一配置模型密钥的 AI 对话空间。</p>
              <div className="mt-10 w-full"><ChatInput /></div>
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-auto px-6 py-8">
                <SystemPromptBar />
                <div className="mx-auto max-w-3xl">
                  {current.messages.map((message, index) => {
                    const isLastAssistant =
                      message.role === 'assistant' && index === current.messages.length - 1;
                    return (
                      <ChatMessage
                        key={message.id}
                        {...message}
                        chatId={current.id}
                        onEdit={
                          message.role === 'user' && !streaming && selectedModelId !== null
                            ? (value) => void editMessage(message.id, selectedModelId, value)
                            : undefined
                        }
                        onRegenerate={
                          isLastAssistant && !streaming && selectedModelId !== null
                            ? () => void regenerate(selectedModelId)
                            : undefined
                        }
                      />
                    );
                  })}
                </div>
              </div>
              <div className="px-6 pb-6"><ChatInput /></div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
