import { Dialog } from '@base-ui/react/dialog';
import { X } from 'lucide-react';
import { type PropsWithChildren, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';

type ModalProps = PropsWithChildren<{
  isOpen: boolean;
  title: string;
  /** X or Escape was pressed, or the page behind. The window stays open until `isOpen` changes. */
  onClose: () => void;
  /** Moves the focus to where it belongs on the page. Called when the window is gone. */
  returnFocus: () => void;
}>;

/**
 * A centred window that blocks and dims the page behind it, and fills a narrow browser window. Its
 * content scrolls under the title, up to which a `sticky top-0` element stays in place. A shadow at the
 * bottom edge shows that there is more below.
 */
export function Modal({ isOpen, title, children, onClose, returnFocus }: ModalProps) {
  const { t } = useTranslation();
  const popup = useRef<HTMLDivElement>(null);
  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      onOpenChangeComplete={(open) => {
        if (!open) returnFocus();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-20 bg-main/30" />
        <Dialog.Popup
          ref={popup}
          initialFocus={popup}
          finalFocus={false}
          className="fixed z-20 flex flex-col overflow-hidden bg-surface shadow-card outline-none max-sm:inset-0 sm:top-1/2 sm:left-1/2 sm:max-h-[calc(100dvh-48px)] sm:w-[720px] sm:max-w-full sm:-translate-1/2 sm:rounded-card"
        >
          <div className="flex items-center justify-between gap-3 border-b border-shell px-6 py-4 max-sm:px-4">
            <Dialog.Title className="font-heading text-[22px] font-semibold wrap-anywhere">
              {title}
            </Dialog.Title>
            {/* Moved by the button's own padding, so that the X itself lines up with the content. */}
            <div className="-mr-2 flex">
              <Dialog.Close
                render={
                  <Button variant="icon" label={t('common.close')}>
                    <X aria-hidden className="size-5" />
                  </Button>
                }
              />
            </div>
          </div>
          <ModalBody>{children}</ModalBody>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function ModalBody({ children }: PropsWithChildren) {
  const scroller = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const [hasMoreBelow, setHasMoreBelow] = useState(false);

  // Unlike a scroll listener, this also notices a resized window and content that grows.
  useEffect(() => {
    if (!end.current) return;
    const observer = new IntersectionObserver(
      (entries) => setHasMoreBelow(entries.at(-1)?.isIntersecting === false),
      // Scroll positions are rounded, so the end can stay a fraction of a pixel away.
      { root: scroller.current, rootMargin: '0px 0px 1px' },
    );
    observer.observe(end.current);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {children}
        <div ref={end} />
      </div>
      {hasMoreBelow && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-1 h-8 bg-linear-to-t from-main/15 to-transparent" />
      )}
    </>
  );
}
