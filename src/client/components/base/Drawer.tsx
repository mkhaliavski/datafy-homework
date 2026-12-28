import { Dialog } from '@base-ui/react/dialog';
import { X } from 'lucide-react';
import type { PropsWithChildren, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { TOAST_VIEWPORT_ATTRIBUTE } from '../../libs/toasts/toast';
import { Button } from './Button';

export type DrawerCloseReason = 'close-button' | 'escape' | 'outside-press';

const CLOSE_REASONS: Partial<Record<Dialog.Root.ChangeEventReason, DrawerCloseReason>> = {
  'close-press': 'close-button',
  'escape-key': 'escape',
  'outside-press': 'outside-press',
};

type DrawerProps = PropsWithChildren<{
  isOpen: boolean;
  title: ReactNode;
  /** Stays in place while the content scrolls. */
  footer?: ReactNode;
  /** A request to close. The drawer stays open until the caller changes `isOpen`. */
  onClose: (reason: DrawerCloseReason) => void;
}>;

/** A side panel that keeps keyboard focus inside, while the page behind it stays clickable. */
export function Drawer({ isOpen, title, children, footer, onClose }: DrawerProps) {
  const { t } = useTranslation();

  function handleOpenChange(_open: boolean, details: Dialog.Root.ChangeEventDetails) {
    details.cancel();
    const reason = CLOSE_REASONS[details.reason];
    if (reason && !isOnToast(details.event)) onClose(reason);
  }

  return (
    <Dialog.Root open={isOpen} onOpenChange={handleOpenChange} modal="trap-focus">
      <Dialog.Portal>
        <Dialog.Popup className="fixed inset-y-0 right-0 z-10 flex w-[428px] flex-col border-l border-shell bg-surface shadow-card outline-none">
          <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-3">
            <Dialog.Title className="font-heading text-[22px] font-semibold wrap-anywhere">
              {title}
            </Dialog.Title>
            <Dialog.Close
              render={
                <Button variant="icon" label={t('common.close')}>
                  <X aria-hidden className="size-5" />
                </Button>
              }
            />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6">{children}</div>
          {footer && <div className="border-t border-shell px-6 py-4">{footer}</div>}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Toasts sit outside the drawer, but clicking one is not a request to close it. */
function isOnToast(event: Event): boolean {
  return (
    event.target instanceof Element &&
    event.target.closest(`[${TOAST_VIEWPORT_ATTRIBUTE}]`) !== null
  );
}
