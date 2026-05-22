import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { Logo } from '../components/Logo';
import { inviteApi } from '../lib/api';
import { useAuthStore } from '../store/auth';

const schema = z.object({
  email: z.string().email('请输入正确邮箱'),
  password: z.string().min(8, '至少 8 位密码'),
  agree: z.boolean().refine(Boolean, '请先确认管理员可见范围'),
});

type FormValue = z.infer<typeof schema>;

export function InvitePage() {
  const { token } = useParams();
  const [search] = useSearchParams();
  const bootstrap = search.get('bootstrap') === '1';
  const navigate = useNavigate();
  const { register: registerUser, loading, error } = useAuthStore();
  const [valid, setValid] = useState<boolean | null>(bootstrap ? true : null);
  const { register, handleSubmit, formState } = useForm<FormValue>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '', agree: false },
  });

  useEffect(() => {
    if (bootstrap) return;
    if (!token) {
      setValid(false);
      return;
    }
    inviteApi.check(token).then((res) => setValid(res.valid)).catch(() => setValid(false));
  }, [bootstrap, token]);

  async function submit(value: FormValue) {
    await registerUser({ email: value.email, password: value.password, token, bootstrap });
    navigate('/');
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="w-full max-w-lg rounded-[32px] border border-white/80 bg-white/80 p-8 shadow-soft backdrop-blur-xl">
        <Logo />
        <div className="mt-8">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-950">{bootstrap ? '创建管理员账号' : '加入 Echo AI'}</h1>
          <p className="mt-2 text-sm text-slate-500">这是一个邀请制的团队 AI 对话空间。</p>
        </div>
        {valid === false ? (
          <div className="mt-8 rounded-3xl bg-red-50 p-5 text-sm text-red-600">
            邀请链接无效或已过期。<Link to="/login" className="underline">返回登录</Link>
          </div>
        ) : (
          <form className="mt-8 space-y-4" onSubmit={handleSubmit(submit)}>
            <label className="block">
              <span className="text-sm font-medium text-slate-700">邮箱</span>
              <input {...register('email')} className="mt-2 w-full rounded-2xl border border-echo-line bg-white px-4 py-3 text-sm outline-none focus:border-echo-indigo" />
              <span className="mt-1 block text-xs text-red-500">{formState.errors.email?.message}</span>
            </label>
            <label className="block">
              <span className="text-sm font-medium text-slate-700">密码</span>
              <input {...register('password')} type="password" className="mt-2 w-full rounded-2xl border border-echo-line bg-white px-4 py-3 text-sm outline-none focus:border-echo-indigo" />
              <span className="mt-1 block text-xs text-red-500">{formState.errors.password?.message}</span>
            </label>
            <label className="flex gap-3 rounded-3xl bg-amber-50 p-4 text-sm leading-6 text-amber-800">
              <input {...register('agree')} type="checkbox" className="mt-1 rounded border-amber-300" />
              <span>我已知晓:管理员可在用户管理中查看团队成员的会话内容,用于安全审计与问题排查。</span>
            </label>
            <span className="block text-xs text-red-500">{formState.errors.agree?.message}</span>
            {error && <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600">{error}</div>}
            <button type="submit" disabled={loading || valid === null} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-echo-ink px-4 py-3 text-sm font-medium text-white transition hover:bg-black disabled:opacity-60">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />} 创建账号
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
