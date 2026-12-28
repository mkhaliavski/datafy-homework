import type { LucideIcon } from 'lucide-react';
import type { PropsWithChildren } from 'react';
import { tv, type VariantProps } from 'tailwind-variants/lite';

const navItem = tv({
  base: 'flex h-10 w-full items-center gap-3 rounded-control px-3 font-medium',
  variants: {
    isActive: {
      true: 'bg-action text-surface',
      false: 'text-main hover:bg-badge-blue-fill',
    },
  },
  defaultVariants: { isActive: false },
});

type NavItemProps = PropsWithChildren<VariantProps<typeof navItem>> & {
  icon: LucideIcon;
  label: string;
};

/** Decorative: it completes the design and does nothing yet. */
export function NavItem({ icon: Icon, label, isActive, children }: NavItemProps) {
  return (
    <button
      type="button"
      data-decorative
      aria-current={isActive ? 'page' : undefined}
      className={navItem({ isActive })}
    >
      <Icon aria-hidden className="size-5 shrink-0" />
      <span className="truncate">{label}</span>
      {children}
    </button>
  );
}
