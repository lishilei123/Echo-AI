import clsx from 'clsx';
import { Copy } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import remarkGfm from 'remark-gfm';
import type { ChatMessage as ChatMessageType } from '@echo/shared';
import { EchoWaves } from './EchoWaves';

type Props = ChatMessageType & { streaming?: boolean; error?: boolean };

export function ChatMessage({ role, content, streaming, error }: Props) {
  const isUser = role === 'user';
  return (
    <div className={clsx('group flex w-full gap-3 py-5', isUser ? 'justify-end' : 'justify-start')}>
      {!isUser && (
        <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-echo-indigo to-echo-violet text-xs font-bold tracking-[-0.25em] text-white">
          )))
        </div>
      )}
      <div className={clsx('min-w-0 max-w-[78%]', isUser && 'flex justify-end')}>
        <div
          className={clsx(
            'relative text-sm leading-7',
            isUser ? 'rounded-[22px] bg-black/[0.04] px-4 py-2 text-slate-800' : 'text-slate-800',
            error && 'text-red-600',
          )}
        >
          {!isUser && streaming && content.length === 0 ? (
            <EchoWaves className="py-2" />
          ) : isUser ? (
            <span className="whitespace-pre-wrap">{content}</span>
          ) : (
            <div className="prose prose-slate max-w-none prose-p:my-2 prose-ul:my-2 prose-ol:my-2">
              <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
                {content + (streaming ? '▍' : '')}
              </ReactMarkdown>
            </div>
          )}
        </div>
        <div className={clsx('mt-1 flex opacity-0 transition group-hover:opacity-100', isUser && 'justify-end')}>
          <button
            type="button"
            onClick={() => void navigator.clipboard.writeText(content)}
            className="rounded-full p-1.5 text-slate-400 hover:bg-white hover:text-slate-700"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
