import { tv, type VariantProps } from 'tailwind-variants/lite';

const badge = tv({
  base: 'inline-block max-w-full truncate rounded-badge px-2 py-0.5 align-middle text-xs font-medium',
  variants: {
    tone: {
      green: 'bg-badge-green-fill text-badge-green',
      amber: 'bg-badge-amber-fill text-badge-amber',
      grey: 'bg-badge-grey-fill text-badge-grey',
      blue: 'bg-badge-blue-fill text-badge-blue',
    },
  },
});

type BadgeProps = Required<VariantProps<typeof badge>> & {
  /** Always text, so that colour is never the only signal. */
  children: string;
};

/** Always one line. Give it a space that fits its text: a longer one ends in an ellipsis. */
export function Badge({ tone, children }: BadgeProps) {
  return <span className={badge({ tone })}>{children}</span>;
}
