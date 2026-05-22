import { Bot, Link as LinkIcon, ScrollText, Users } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Logo } from '../../components/Logo';
import { UserMenu } from '../../components/UserMenu';

const nav = [
  { to: '/admin/users', label: '用户管理', icon: Users },
  { to: '/admin/models', label: '模型管理', icon: Bot },
  { to: '/admin/invites', label: '邀请管理', icon: LinkIcon },
  { to: '/admin/audit', label: '审计日志', icon: ScrollText },
];

export function AdminLayout() {
  return (
    <div className="flex min-h-screen bg-echo-mist">
      <aside className="w-72 border-r border-white/70 bg-white/70 p-4 backdrop-blur-xl">
        <Logo />
        <nav className="mt-8 space-y-1">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm ${isActive ? 'bg-echo-ink text-white' : 'text-slate-600 hover:bg-white'}`
              }
            >
              <item.icon className="h-4 w-4" /> {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="flex flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-white/70 bg-white/50 px-6 backdrop-blur-xl">
          <Link to="/" className="text-sm text-slate-500 hover:text-echo-indigo">返回对话</Link>
          <UserMenu />
        </header>
        <div className="flex-1 overflow-auto p-8"><Outlet /></div>
      </main>
    </div>
  );
}
