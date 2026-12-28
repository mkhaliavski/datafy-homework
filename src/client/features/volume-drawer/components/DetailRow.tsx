import type { PropsWithChildren, ReactNode } from 'react';

/** One label and its value, inside a `<dl>`. The labels share one width, so the values line up. */
export function DetailRow({ label, children }: PropsWithChildren<{ label: ReactNode }>) {
  return (
    <div className="flex gap-4 border-b border-divider py-2.5 last:border-b-0">
      <dt className="w-36 shrink-0 text-secondary wrap-anywhere">{label}</dt>
      {/* A flex box, so that icons and badges do not make their row taller. */}
      <dd className="flex min-w-0 flex-1 items-center font-medium text-table wrap-anywhere">{children}</dd>
    </div>
  );
}
