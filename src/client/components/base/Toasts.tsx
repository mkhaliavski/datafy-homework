import { Toast } from '@base-ui/react/toast';
import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { TOAST_DURATION_MS, TOAST_VIEWPORT_ATTRIBUTE, toastManager } from '../../libs/toasts/toast';
import { Button } from './Button';

/** Rendered once for the whole app. Call `showToast` to add one. */
export function Toasts() {
  const { t } = useTranslation();
  return (
    <Toast.Provider toastManager={toastManager} timeout={TOAST_DURATION_MS}>
      <Toast.Portal>
        <Toast.Viewport
          {...{ [TOAST_VIEWPORT_ATTRIBUTE]: '' }}
          aria-label={t('common.notifications')}
          // Just left of the 428 px drawer, so that Save is never covered.
          className="fixed right-[452px] bottom-6 z-30 flex w-80 flex-col gap-3"
        >
          <ToastList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

function ToastList() {
  const { t } = useTranslation();
  const { toasts } = Toast.useToastManager();
  return toasts.map((toast) => (
    <Toast.Root
      key={toast.id}
      toast={toast}
      swipeDirection={[]}
      className="rounded-control border border-shell bg-surface shadow-card"
    >
      <Toast.Content className="flex items-center gap-3 py-2 pr-2 pl-4">
        {toast.type === 'error' ? (
          <CircleAlert aria-hidden className="size-5 shrink-0 text-error" />
        ) : (
          <CircleCheck aria-hidden className="size-5 shrink-0 text-success" />
        )}
        <Toast.Title className="flex-1 font-medium wrap-anywhere" />
        <Toast.Close
          render={
            <Button variant="icon" label={t('common.close')}>
              <X aria-hidden className="size-4" />
            </Button>
          }
        />
      </Toast.Content>
    </Toast.Root>
  ));
}
