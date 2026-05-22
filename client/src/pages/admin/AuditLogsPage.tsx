import type { AuditLogEntry } from '@echo/shared';
import { useEffect, useState } from 'react';
import { auditApi } from '../../lib/api';
import { formatTime } from '../../lib/format';

const PAGE_SIZE = 100;

const EVENT_LABELS: Record<string, string> = {
  'login.success': '登录成功',
  'login.failed': '登录失败',
  'login.locked': '登录锁定',
  logout: '退出登录',
  register: '注册账号',
  'invite.create': '生成邀请',
  'invite.revoke': '撤销邀请',
  'invite.consume': '使用邀请',
  'model.create': '新增模型',
  'model.update': '修改模型',
  'model.delete': '删除模型',
  'admin.view_chat': '查看他人会话',
  'chat.delete': '删除会话',
  'user.update': '修改用户',
  'user.delete': '删除用户',
};

function eventLabel(event: string): string {
  return EVENT_LABELS[event] ?? event;
}

export function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);

  async function load(nextOffset: number) {
    setLoading(true);
    try {
      const res = await auditApi.list({ limit: PAGE_SIZE, offset: nextOffset });
      setLogs((prev) => (nextOffset === 0 ? res.logs : [...prev, ...res.logs]));
      setHasMore(res.logs.length === PAGE_SIZE);
      setOffset(nextOffset + res.logs.length);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-950">审计日志</h1>
        <p className="mt-2 text-sm text-slate-500">记录登录、模型变更、查看他人会话等关键事件,保留最近 90 天,不可删除。</p>
      </div>
      <div className="overflow-hidden rounded-[28px] border border-white/80 bg-white/80 shadow-soft">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50/80 text-xs uppercase text-slate-400">
            <tr>
              <th className="px-5 py-4">时间</th>
              <th className="px-5 py-4">事件</th>
              <th className="px-5 py-4">操作者</th>
              <th className="px-5 py-4">目标</th>
              <th className="px-5 py-4">详情</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-12 text-center text-sm text-slate-400">
                  {loading ? '加载中…' : '暂无审计记录'}
                </td>
              </tr>
            )}
            {logs.map((log) => (
              <tr key={log.id} className="text-slate-700">
                <td className="whitespace-nowrap px-5 py-4 text-slate-500">{formatTime(log.createdAt)}</td>
                <td className="px-5 py-4 font-medium text-slate-900">{eventLabel(log.event)}</td>
                <td className="px-5 py-4">{log.actorEmail ?? (log.actorId ? `#${log.actorId}` : '系统')}</td>
                <td className="px-5 py-4 text-slate-500">{log.targetId ?? '—'}</td>
                <td className="max-w-xs truncate px-5 py-4 text-xs text-slate-400">{log.meta ?? ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {hasMore && (
        <div className="mt-4 text-center">
          <button
            type="button"
            disabled={loading}
            onClick={() => void load(offset)}
            className="rounded-full border border-echo-line bg-white/80 px-5 py-2 text-sm text-slate-600 hover:border-indigo-200 disabled:opacity-50"
          >
            {loading ? '加载中…' : '加载更多'}
          </button>
        </div>
      )}
    </div>
  );
}
