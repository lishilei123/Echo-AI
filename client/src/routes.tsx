import { useEffect } from 'react';
import { Navigate, Outlet, createBrowserRouter } from 'react-router-dom';
import { useAuthStore } from './store/auth';
import { AdminLayout } from './pages/admin/AdminLayout';
import { AuditLogsPage } from './pages/admin/AuditLogsPage';
import { InvitesPage } from './pages/admin/InvitesPage';
import { ModelsPage } from './pages/admin/ModelsPage';
import { UserChatsPage } from './pages/admin/UserChatsPage';
import { UsersPage } from './pages/admin/UsersPage';
import { ChatPage } from './pages/ChatPage';
import { InvitePage } from './pages/InvitePage';
import { LoginPage } from './pages/LoginPage';

function RequireAuth() {
  const user = useAuthStore((s) => s.user);
  const loading = useAuthStore((s) => s.loading);
  const initialized = useAuthStore((s) => s.initialized);
  const loadMe = useAuthStore((s) => s.loadMe);
  useEffect(() => {
    void loadMe();
  }, [loadMe]);
  if (!user && (loading || !initialized)) return <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">正在进入 Echo...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}

function RequireAdmin() {
  const user = useAuthStore((state) => state.user);
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/" replace />;
  return <Outlet />;
}

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <InvitePage /> },
  { path: '/invite/:token', element: <InvitePage /> },
  {
    element: <RequireAuth />,
    children: [
      { path: '/', element: <ChatPage /> },
      { path: '/chat/:id', element: <ChatPage /> },
      {
        element: <RequireAdmin />,
        children: [
          {
            path: '/admin',
            element: <AdminLayout />,
            children: [
              { index: true, element: <Navigate to="/admin/users" replace /> },
              { path: 'users', element: <UsersPage /> },
              { path: 'users/:id/chats', element: <UserChatsPage /> },
              { path: 'models', element: <ModelsPage /> },
              { path: 'invites', element: <InvitesPage /> },
              { path: 'audit', element: <AuditLogsPage /> },
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);
