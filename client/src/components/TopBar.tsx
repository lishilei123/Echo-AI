import { Moon, PanelLeft, Sun } from 'lucide-react';
import { useThemeStore } from '../store/theme';
import { ModelSelector } from './ModelSelector';
import { UserMenu } from './UserMenu';

export function TopBar({ onToggleSidebar }: { onToggleSidebar?: () => void }) {
  const { mode, toggle } = useThemeStore();
  const dark = mode === 'dark' || (mode === 'system' && document.documentElement.classList.contains('dark'));
  return (
    <header className="flex h-16 items-center justify-between border-b border-white/60 bg-white/55 px-5 backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-950/55">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="rounded-full p-2 text-slate-500 hover:bg-white hover:text-slate-900 lg:hidden"
        >
          <PanelLeft className="h-5 w-5" />
        </button>
        <ModelSelector />
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggle}
          className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          title="切换深色模式"
        >
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
        <UserMenu />
      </div>
    </header>
  );
}
