import clsx from 'clsx';

export function EchoWaves({ className }: { className?: string }) {
  return (
    <div className={clsx('flex items-center gap-1 text-echo-indigo', className)}>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="h-2 w-2 animate-pulse rounded-full bg-current"
          style={{ animationDelay: `${i * 160}ms` }}
        />
      ))}
    </div>
  );
}
