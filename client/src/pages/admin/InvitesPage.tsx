import type { InviteSummary } from '@echo/shared';
import { Copy, Plus } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { inviteApi } from '../../lib/api';
import { formatDate, inviteUrl } from '../../lib/format';

export function InvitesPage() {
  const [invites, setInvites] = useState<InviteSummary[]>([]);
  const [maxUses, setMaxUses] = useState(1);
  const [ttlDays, setTtlDays] = useState(7);

  async function load() {
    const res = await inviteApi.list();
    setInvites(res.invites);
  }

  useEffect(() => {
    void load();
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    await inviteApi.create({ maxUses, ttlDays });
    await load();
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-950">邀请管理</h1>
        <p className="mt-2 text-sm text-slate-500">生成邀请链接,成员注册时会看到管理员可见会话的提示。</p>
      </div>
      <form onSubmit={submit} className="mb-6 flex flex-wrap items-end gap-3 rounded-[28px] border border-white/80 bg-white/80 p-5 shadow-sm">
        <label className="text-sm text-slate-600">最大使用次数
          <input type="number" min="1" max="100" value={maxUses} onChange={(e) => setMaxUses(Number(e.target.value))} className="mt-2 block w-32 rounded-2xl border border-echo-line px-4 py-2 outline-none focus:border-echo-indigo" />
        </label>
        <label className="text-sm text-slate-600">有效天数
          <input type="number" min="1" max="30" value={ttlDays} onChange={(e) => setTtlDays(Number(e.target.value))} className="mt-2 block w-32 rounded-2xl border border-echo-line px-4 py-2 outline-none focus:border-echo-indigo" />
        </label>
        <button className="flex items-center gap-2 rounded-2xl bg-echo-ink px-4 py-2.5 text-sm font-medium text-white"><Plus className="h-4 w-4" /> 生成邀请</button>
      </form>
      <div className="grid gap-3">
        {invites.map((invite) => {
          const url = inviteUrl(invite.token);
          const expired = invite.revokedAt || invite.expiresAt < Date.now() || invite.usedCount >= invite.maxUses;
          return (
            <div key={invite.id} className="rounded-[24px] border border-white/80 bg-white/80 p-4 shadow-sm">
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-slate-900">{url}</div>
                  <div className="mt-1 text-xs text-slate-500">{invite.usedCount}/{invite.maxUses} · 到期 {formatDate(invite.expiresAt)} · {expired ? '不可用' : '可用'}</div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => void navigator.clipboard.writeText(url)} className="rounded-full p-2 text-slate-500 hover:bg-indigo-50 hover:text-echo-indigo"><Copy className="h-4 w-4" /></button>
                  {!invite.revokedAt && <button onClick={async () => { await inviteApi.revoke(invite.id); await load(); }} className="rounded-full px-3 py-1.5 text-xs text-red-500 hover:bg-red-50">撤销</button>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
