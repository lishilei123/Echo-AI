export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-echo-indigo to-echo-violet text-white shadow-soft">
        <span className="font-semibold tracking-[-0.35em]">)))</span>
      </div>
      {!compact && (
        <div>
          <div className="text-base font-semibold tracking-tight text-echo-ink">Echo AI</div>
          <div className="text-xs text-slate-500">让回答慢慢回响</div>
        </div>
      )}
    </div>
  );
}
