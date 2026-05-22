import type { PublicUser } from '@echo/shared';
import { Eye } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { userApi } from '../../lib/api';
import { formatDate } from '../../lib/format';

type Row = PublicUser & { messageCount: number };

export function UsersPage() {
  const [users, setUsers] = useState<Row[]>([]);
  const navigate = useNavigate();

  async function load() {
    const res = await userApi.list();
    setUsers(res.users);
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-950">用户管理</h1>
        <p className="mt-2 text-sm text-slate-500">管理员可启停用户,也可从这里查看用户会话。</p>
      </div>
      <div className="overflow-hidden rounded-[28px] border border-white/80 bg-white/80 shadow-soft">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50/80 text-xs uppercase text-slate-400">
            <tr>
              <th className="px-5 py-4">邮箱</th>
              <th className="px-5 py-4">角色</th>
              <th className="px-5 py-4">状态</th>
              <th className="px-5 py-4">消息数</th>
              <th className="px-5 py-4">创建时间</th>
              <th className="px-5 py-4 text-right">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((user) => (
              <tr key={user.id} className="text-slate-700">
                <td className="px-5 py-4 font-medium text-slate-900">{user.email}</td>
                <td className="px-5 py-4">{user.role}</td>
                <td className="px-5 py-4">
                  <button
                    type="button"
                    onClick={async () => {
                      await userApi.update(user.id, { status: user.status === 'active' ? 'disabled' : 'active' });
                      await load();
                    }}
                    className={`rounded-full px-3 py-1 text-xs ${user.status === 'active' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}
                  >
                    {user.status}
                  </button>
                </td>
                <td className="px-5 py-4">{user.messageCount}</td>
                <td className="px-5 py-4 text-slate-500">{formatDate(user.createdAt)}</td>
                <td className="px-5 py-4 text-right">
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/users/${user.id}/chats`)}
                    className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs text-echo-indigo hover:bg-indigo-50"
                  >
                    <Eye className="h-3.5 w-3.5" /> 查看会话
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
