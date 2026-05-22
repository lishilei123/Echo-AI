import type { UploadedAttachment } from '@echo/shared';
import { FileText, ImageIcon, Loader2, Paperclip, Send, Square, X } from 'lucide-react';
import { ChangeEvent, FormEvent, useRef, useState } from 'react';
import { useChatsStore } from '../store/chats';
import { useModelsStore } from '../store/models';

const IMAGE_EXT = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp']);

function isImageFile(file: File): boolean {
  const ext = file.name.toLowerCase().split('.').pop() ?? '';
  return file.type.startsWith('image/') || IMAGE_EXT.has(ext);
}

export function ChatInput() {
  const [content, setContent] = useState('');
  const [attachments, setAttachments] = useState<UploadedAttachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { models, selectedModelId } = useModelsStore();
  const { sendMessage, streaming, stop, uploadAttachment } = useChatsStore();
  const selectedModel = models.find((m) => m.id === selectedModelId) ?? null;
  const canSend = (content.trim().length > 0 || attachments.length > 0) && selectedModelId !== null && !streaming && !uploading;

  async function onFileChange(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    setUploadError(null);
    setUploading(true);
    try {
      const next: UploadedAttachment[] = [];
      for (const file of files.slice(0, Math.max(0, 5 - attachments.length))) {
        if (isImageFile(file) && selectedModel && !selectedModel.vision) {
          setUploadError('当前模型不支持图片,请切换到视觉模型');
          continue;
        }
        next.push(await uploadAttachment(file));
      }
      setAttachments((prev) => [...prev, ...next].slice(0, 5));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : '上传失败');
    } finally {
      setUploading(false);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canSend || !selectedModelId) return;
    const value = content.trim();
    const files = attachments;
    setContent('');
    setAttachments([]);
    setUploadError(null);
    await sendMessage(selectedModelId, value, files);
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto w-full max-w-3xl rounded-[28px] border border-white/80 bg-white/85 p-2 shadow-soft backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/85">
      {(attachments.length > 0 || uploadError) && (
        <div className="mb-2 flex flex-wrap gap-2 px-2 pt-2">
          {attachments.map((att) => (
            <div key={att.token} className="flex max-w-full items-center gap-2 rounded-2xl border border-echo-line bg-white px-3 py-2 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {att.kind === 'image' ? <ImageIcon className="h-4 w-4 text-echo-indigo" /> : <FileText className="h-4 w-4 text-echo-violet" />}
              <span className="max-w-44 truncate">{att.filename}</span>
              <span className="text-slate-400">{Math.ceil(att.size / 1024)}KB</span>
              <button
                type="button"
                onClick={() => setAttachments((prev) => prev.filter((item) => item.token !== att.token))}
                className="rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {uploadError && <div className="rounded-2xl bg-red-50 px-3 py-2 text-xs text-red-600">{uploadError}</div>}
        </div>
      )}
      <div className="flex items-end gap-2">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={(e) => void onFileChange(e)}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={streaming || uploading || attachments.length >= 5}
          className="mb-1 flex h-11 w-11 items-center justify-center rounded-full text-slate-500 transition hover:bg-white hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          title="添加附件"
        >
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Paperclip className="h-4 w-4" />}
        </button>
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
          className="max-h-40 min-h-12 flex-1 resize-none rounded-[22px] bg-transparent px-4 py-3 text-sm leading-6 text-slate-800 outline-none placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-500"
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
