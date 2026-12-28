import { AlertDialog } from '@base-ui/react/alert-dialog';
import { useRef } from 'react';
import { Button } from './Button';

type ConfirmDialogProps = {
  isOpen: boolean;
  title: string;
  text: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Asks before something is lost. Escape cancels; clicking outside does nothing. */
export function ConfirmDialog({
  isOpen,
  title,
  text,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const cancelButton = useRef<HTMLButtonElement>(null);
  return (
    <AlertDialog.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <AlertDialog.Portal>
        {/* Base UI leaves out the backdrop of a dialog opened inside another unless told not to. */}
        <AlertDialog.Backdrop forceRender className="fixed inset-0 z-20 bg-main/30" />
        <AlertDialog.Popup
          initialFocus={cancelButton}
          className="fixed top-1/2 left-1/2 z-20 w-96 -translate-1/2 rounded-card bg-surface p-6 shadow-card outline-none"
        >
          <AlertDialog.Title className="font-heading text-lg font-semibold">
            {title}
          </AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-secondary">{text}</AlertDialog.Description>
          <div className="mt-6 flex justify-end gap-3">
            <Button ref={cancelButton} variant="outline" onClick={onCancel}>
              {cancelLabel}
            </Button>
            <Button onClick={onConfirm}>{confirmLabel}</Button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
