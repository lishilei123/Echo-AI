import { PanelLeft } from 'lucide-react';
import { ModelSelector } from './ModelSelector';
import { UserMenu } from './UserMenu';

export function TopBar({ onToggleSidebar }: { onToggleSidebar?: () => void }) {
  return (
    <header className="flex h-16 items-center justify-between border-b border-white/60 bg-white/55 px-5 backdrop-blur-xl">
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
      <UserMenu />
    </header>
  );
}
