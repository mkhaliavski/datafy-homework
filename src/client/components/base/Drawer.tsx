import { Dialog } from '@base-ui/react/dialog';
import { X } from 'lucide-react';
import { type PropsWithChildren, type ReactNode, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';

type DrawerProps = PropsWithChildren<{
  isOpen: boolean;
  title: ReactNode;
  /** A line under the title. Both stay in place while the content scrolls. */
  subtitle?: ReactNode;
  /** Stays in place while the content scrolls. Takes no space while it draws nothing. */
  footer?: ReactNode;
  /** Disables X and Escape, for work that closing would lose. */
  isCloseBlocked?: boolean;
  /** The X button or Escape was pressed. The drawer stays open until the caller changes `isOpen`. */
  onClose: () => void;
  /** Moves the focus to where it belongs on the page. Called when the drawer has slid out. */
  returnFocus: () => void;
}>;

/**
 * A side panel that blocks and dims the page behind it. Keep it rendered while it is closed: one that
 * is first rendered open does not slide in. Every opening starts with new content at its top.
 */
export function Drawer(props: DrawerProps) {
  const { isOpen, title, subtitle, children, footer, onClose, returnFocus } = props;
  const { isCloseBlocked = false } = props;
  const { t } = useTranslation();
  const popup = useRef<HTMLDivElement>(null);
  const [wasOpen, setWasOpen] = useState(isOpen);
  const [openingCount, setOpeningCount] = useState(0);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    // A drawer opened again while it slides out was never removed, so its content must be.
    if (isOpen) setOpeningCount(openingCount + 1);
  }

  function handleOpenChangeComplete(open: boolean) {
    if (open) return;
    const focused = document.activeElement;
    // The page can be used while the drawer slides out. Focus that has moved there stays.
    const isFree = !focused || focused === document.body || popup.current?.contains(focused);
    if (isFree) returnFocus();
  }

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(open, { cancel }) => {
        if (open) return;
        if (isCloseBlocked) cancel();
        else onClose();
      }}
      onOpenChangeComplete={handleOpenChangeComplete}
      disablePointerDismissal
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-10 bg-main/30 transition-opacity duration-200 data-ending-style:pointer-events-none data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
        <Dialog.Popup
          ref={popup}
          initialFocus={popup}
          finalFocus={false}
          className="fixed inset-y-0 right-0 z-10 flex w-[428px] flex-col bg-surface shadow-card outline-none transition-transform duration-200 data-ending-style:translate-x-full data-starting-style:translate-x-full motion-reduce:transition-none"
        >
          <div className="flex items-start justify-between gap-3 border-b border-shell px-6 pt-5 pb-4">
            <div className="min-w-0 flex-1">
              <Dialog.Title className="font-heading text-[22px] font-semibold wrap-anywhere">
                {title}
              </Dialog.Title>
              {subtitle}
            </div>
            {/* Moved by the button's own padding, so that the X itself lines up with the content. */}
            <div className="-mr-2 flex">
              <Dialog.Close
                disabled={isCloseBlocked}
                render={
                  <Button variant="icon" label={t('common.close')} disabled={isCloseBlocked}>
                    <X aria-hidden className="size-5" />
                  </Button>
                }
              />
            </div>
          </div>
          <div key={openingCount} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pt-3 pb-6">
            {children}
          </div>
          {footer && <div className="border-t border-shell px-6 py-4 empty:hidden">{footer}</div>}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
