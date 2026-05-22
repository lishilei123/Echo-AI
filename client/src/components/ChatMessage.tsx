import clsx from 'clsx';
import { Check, Copy, Download, FileText, ImageIcon, Pencil, RefreshCw, X } from 'lucide-react';
import { FormEvent, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import remarkGfm from 'remark-gfm';
import type { ChatMessage as ChatMessageType } from '@echo/shared';
import { EchoWaves } from './EchoWaves';

type Props = ChatMessageType & {
  chatId?: number;
  streaming?: boolean;
  error?: boolean;
  onEdit?: (content: string) => void;
  onRegenerate?: () => void;
};

export function ChatMessage({ chatId, role, content, attachments = [], streaming, error, onEdit, onRegenerate }: Props) {
  const isUser = role === 'user';
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(content);

  function submitEdit(e: FormEvent) {
    e.preventDefault();
    const value = draft.trim();
    if (!value) return;
    setEditing(false);
    onEdit?.(value);
  }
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
            isUser ? 'rounded-[22px] bg-black/[0.04] px-4 py-2 text-slate-800 dark:bg-white/[0.08] dark:text-slate-100' : 'text-slate-800 dark:text-slate-200',
            error && 'text-red-600',
          )}
        >
          {attachments.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-2">
              {attachments.map((att) => {
                const canDownload = !!chatId && chatId > 0 && att.id > 0;
                const body = (
                  <>
                    {att.kind === 'image' ? <ImageIcon className="h-4 w-4 text-echo-indigo" /> : <FileText className="h-4 w-4 text-echo-violet" />}
                    <span className="max-w-48 truncate">{att.filename}</span>
                    <span className="text-slate-400">{Math.ceil(att.size / 1024)}KB</span>
                    {canDownload && <Download className="h-3.5 w-3.5 text-slate-400" />}
                  </>
                );
                return canDownload ? (
                  <a
                    key={att.id}
                    href={`/api/chats/${chatId}/attachments/${att.id}`}
                    className="flex max-w-full items-center gap-2 rounded-2xl border border-white/70 bg-white/70 dark:bg-slate-800/70 px-3 py-2 text-xs text-slate-600 hover:border-indigo-100 hover:text-echo-indigo"
                  >
                    {body}
                  </a>
                ) : (
                  <div key={att.id} className="flex max-w-full items-center gap-2 rounded-2xl border border-white/70 bg-white/70 dark:bg-slate-800/70 px-3 py-2 text-xs text-slate-600">
                    {body}
                  </div>
                );
              })}
            </div>
          )}
          {!isUser && streaming && content.length === 0 ? (
            <EchoWaves className="py-2" />
          ) : isUser && editing ? (
            <form onSubmit={submitEdit} className="min-w-72 space-y-2">
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={Math.min(8, Math.max(2, draft.split('\n').length))}
                className="w-full resize-none rounded-2xl border border-echo-line bg-white px-3 py-2 text-sm leading-6 text-slate-800 outline-none focus:border-echo-indigo dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => { setDraft(content); setEditing(false); }} className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                  <X className="h-3.5 w-3.5" />
                </button>
                <button type="submit" className="rounded-full p-1.5 text-echo-indigo hover:bg-indigo-50">
                  <Check className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
          ) : isUser ? (
            content ? <span className="whitespace-pre-wrap">{content}</span> : <span className="text-slate-400">已发送附件</span>
          ) : (
            <div className="prose prose-slate max-w-none prose-p:my-2 prose-ul:my-2 prose-ol:my-2">
              <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
                {content + (streaming ? '▍' : '')}
              </ReactMarkdown>
            </div>
          )}
        </div>
        <div className={clsx('mt-1 flex gap-1 opacity-0 transition group-hover:opacity-100', isUser && 'justify-end')}>
          <button
            type="button"
            onClick={() => void navigator.clipboard.writeText(content)}
            className="rounded-full p-1.5 text-slate-400 hover:bg-white hover:text-slate-700"
            title="复制"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
          {isUser && onEdit && !streaming && !editing && (
            <button
              type="button"
              onClick={() => { setDraft(content); setEditing(true); }}
              className="rounded-full p-1.5 text-slate-400 hover:bg-white hover:text-slate-700"
              title="编辑并重发"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
          {!isUser && onRegenerate && !streaming && (
            <button
              type="button"
              onClick={onRegenerate}
              className="rounded-full p-1.5 text-slate-400 hover:bg-white hover:text-slate-700"
              title="重新生成"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
