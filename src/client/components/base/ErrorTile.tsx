import { CircleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { tv, type VariantProps } from 'tailwind-variants/lite';
import { Button } from './Button';

const errorTile = tv({
  slots: { tile: 'flex items-center', icon: 'shrink-0 text-error' },
  variants: {
    /** One line, for small areas such as a stat card. */
    isCompact: {
      true: { tile: 'gap-2', icon: 'size-4' },
      false: { tile: 'min-h-40 flex-col justify-center gap-3 p-4 text-center', icon: 'size-6' },
    },
  },
  defaultVariants: { isCompact: false },
});

type ErrorTileProps = VariantProps<typeof errorTile> & {
  message: string;
  /** Left out when trying again cannot help; then there is no button. */
  onRetry?: () => void;
};

/** Stands where the data would be, after a failed load or a crash. */
export function ErrorTile({ message, onRetry, isCompact }: ErrorTileProps) {
  const { t } = useTranslation();
  const { tile, icon } = errorTile({ isCompact });
  return (
    <div role="alert" className={tile()}>
      <CircleAlert aria-hidden className={icon()} />
      <p className="wrap-anywhere">{message}</p>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          {t('common.retry')}
        </Button>
      )}
    </div>
  );
}
