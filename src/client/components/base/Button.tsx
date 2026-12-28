import { Button as BaseButton } from '@base-ui/react/button';
import { LoaderCircle } from 'lucide-react';
import type { ComponentProps, PropsWithChildren } from 'react';
import { tv, type VariantProps } from 'tailwind-variants/lite';

const button = tv({
  base: 'rounded-control font-medium data-disabled:pointer-events-none data-disabled:opacity-60',
  variants: {
    variant: {
      primary: 'bg-action text-surface hover:bg-action-hover',
      outline: 'border border-control bg-surface text-main hover:bg-page',
      link: 'text-left text-action wrap-anywhere hover:text-action-hover hover:underline',
      icon: 'size-9 text-secondary hover:bg-page hover:text-main',
    },
    /** 36 px, or 44 px for the drawer's main action. Links and icons have their own size. */
    size: { medium: '', large: '' },
  },
  compoundVariants: [
    {
      variant: ['primary', 'outline', 'icon'],
      class: 'inline-flex max-w-full items-center justify-center gap-2',
    },
    { variant: ['primary', 'outline'], size: 'medium', class: 'h-9 px-3' },
    { variant: ['primary', 'outline'], size: 'large', class: 'h-11 px-5' },
  ],
  defaultVariants: { variant: 'primary', size: 'medium' },
});

type ButtonVariants = VariantProps<typeof button>;
type NativeProps = Pick<ComponentProps<'button'>, 'onClick' | 'disabled' | 'type' | 'ref' | 'autoFocus'>;

type ButtonProps = PropsWithChildren<NativeProps> & {
  size?: ButtonVariants['size'];
  /** Shows a spinner and blocks clicks, but keeps keyboard focus. */
  isLoading?: boolean;
} & (
    | { variant?: Exclude<ButtonVariants['variant'], 'icon'>; label?: never }
    // An icon alone says nothing to a screen reader, so it needs a label.
    | { variant: 'icon'; label: string }
  );

export function Button({
  variant = 'primary',
  size,
  isLoading = false,
  disabled = false,
  type = 'button',
  label,
  children,
  ...nativeProps
}: ButtonProps) {
  return (
    <BaseButton
      {...nativeProps}
      type={type}
      aria-label={label}
      aria-busy={isLoading || undefined}
      disabled={disabled || isLoading}
      focusableWhenDisabled={isLoading}
      className={button({ variant, size })}
    >
      {isLoading && <LoaderCircle aria-hidden className="size-4 shrink-0 animate-spin" />}
      {variant === 'primary' || variant === 'outline' ? (
        <span className="truncate">{children}</span>
      ) : (
        children
      )}
    </BaseButton>
  );
}
