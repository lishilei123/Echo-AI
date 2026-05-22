import { LogOut, Settings, Shield } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/auth';

export function UserMenu() {
  const { user, logout } = useAuthStore();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  if (!user) return null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-slate-800 to-slate-600 text-sm font-semibold text-white shadow-sm"
      >
        {user.email.slice(0, 1).toUpperCase()}
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-30 w-64 rounded-3xl border border-echo-line bg-white p-2 shadow-soft dark:border-slate-700 dark:bg-slate-900">
          <div className="px-3 py-3">
            <div className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">{user.email}</div>
            <div className="mt-1 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
              {user.role === 'admin' ? <Shield className="h-3 w-3" /> : null}
              {user.role === 'admin' ? '管理员' : '普通用户'}
            </div>
          </div>
          {user.role === 'admin' && (
            <Link
              to="/admin/users"
              className="flex items-center gap-2 rounded-2xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
              onClick={() => setOpen(false)}
            >
              <Settings className="h-4 w-4" /> 管理后台
            </Link>
          )}
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/login');
            }}
            className="flex w-full items-center gap-2 rounded-2xl px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
          >
            <LogOut className="h-4 w-4" /> 退出登录
          </button>
        </div>
      )}
    </div>
  );
}
