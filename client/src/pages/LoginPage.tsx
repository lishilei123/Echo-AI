import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Logo } from '../components/Logo';
import { useAuthStore } from '../store/auth';

const schema = z.object({
  email: z.string().email('请输入正确邮箱'),
  password: z.string().min(1, '请输入密码'),
  remember: z.boolean().optional(),
});

type FormValue = z.infer<typeof schema>;

export function LoginPage() {
  const navigate = useNavigate();
  const { login, loading, error, checkBootstrap, bootstrapAvailable } = useAuthStore();
  const { register, handleSubmit, formState } = useForm<FormValue>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '', remember: true },
  });

  useEffect(() => {
    void checkBootstrap();
  }, [checkBootstrap]);

  async function submit(value: FormValue) {
    await login(value);
    navigate('/');
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="w-full max-w-md rounded-[32px] border border-white/80 bg-white/80 p-8 shadow-soft backdrop-blur-xl">
        <Logo />
        <div className="mt-8">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-950">欢迎回来</h1>
          <p className="mt-2 text-sm text-slate-500">登录后继续你的 Echo 对话。</p>
        </div>
        <form className="mt-8 space-y-4" onSubmit={handleSubmit(submit)}>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">邮箱</span>
            <input
              {...register('email')}
              className="mt-2 w-full rounded-2xl border border-echo-line bg-white px-4 py-3 text-sm outline-none focus:border-echo-indigo"
              placeholder="admin@example.com"
            />
            <span className="mt-1 block text-xs text-red-500">{formState.errors.email?.message}</span>
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">密码</span>
            <input
              {...register('password')}
              type="password"
              className="mt-2 w-full rounded-2xl border border-echo-line bg-white px-4 py-3 text-sm outline-none focus:border-echo-indigo"
              placeholder="至少 8 位,包含字母和数字"
            />
            <span className="mt-1 block text-xs text-red-500">{formState.errors.password?.message}</span>
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-500">
            <input {...register('remember')} type="checkbox" className="rounded border-slate-300" /> 记住我
          </label>
          {error && <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600">{error}</div>}
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-echo-ink px-4 py-3 text-sm font-medium text-white transition hover:bg-black disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />} 登录
          </button>
        </form>
        {bootstrapAvailable && (
          <Link to="/register?bootstrap=1" className="mt-5 block text-center text-sm text-echo-indigo hover:underline">
            创建第一个管理员账号
          </Link>
        )}
      </div>
    </main>
  );
}
