import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect } from 'react';
import { Navigate, Outlet, createBrowserRouter } from 'react-router-dom';
import { useAuthStore } from './store/auth';
import { AdminLayout } from './pages/admin/AdminLayout';
import { InvitesPage } from './pages/admin/InvitesPage';
import { ModelsPage } from './pages/admin/ModelsPage';
import { UserChatsPage } from './pages/admin/UserChatsPage';
import { UsersPage } from './pages/admin/UsersPage';
import { ChatPage } from './pages/ChatPage';
import { InvitePage } from './pages/InvitePage';
import { LoginPage } from './pages/LoginPage';
function RequireAuth() {
    const { user, loading, loadMe } = useAuthStore();
    useEffect(() => {
        if (!user)
            void loadMe();
    }, [loadMe, user]);
    if (loading)
        return _jsx("div", { className: "flex min-h-screen items-center justify-center text-sm text-slate-500", children: "\u6B63\u5728\u8FDB\u5165 Echo..." });
    if (!user)
        return _jsx(Navigate, { to: "/login", replace: true });
    return _jsx(Outlet, {});
}
function RequireAdmin() {
    const user = useAuthStore((state) => state.user);
    if (!user)
        return _jsx(Navigate, { to: "/login", replace: true });
    if (user.role !== 'admin')
        return _jsx(Navigate, { to: "/", replace: true });
    return _jsx(Outlet, {});
}
export const router = createBrowserRouter([
    { path: '/login', element: _jsx(LoginPage, {}) },
    { path: '/register', element: _jsx(InvitePage, {}) },
    { path: '/invite/:token', element: _jsx(InvitePage, {}) },
    {
        element: _jsx(RequireAuth, {}),
        children: [
            { path: '/', element: _jsx(ChatPage, {}) },
            { path: '/chat/:id', element: _jsx(ChatPage, {}) },
            {
                element: _jsx(RequireAdmin, {}),
                children: [
                    {
                        path: '/admin',
                        element: _jsx(AdminLayout, {}),
                        children: [
                            { index: true, element: _jsx(Navigate, { to: "/admin/users", replace: true }) },
                            { path: 'users', element: _jsx(UsersPage, {}) },
                            { path: 'users/:id/chats', element: _jsx(UserChatsPage, {}) },
                            { path: 'models', element: _jsx(ModelsPage, {}) },
                            { path: 'invites', element: _jsx(InvitesPage, {}) },
                        ],
                    },
                ],
            },
        ],
    },
    { path: '*', element: _jsx(Navigate, { to: "/", replace: true }) },
]);
