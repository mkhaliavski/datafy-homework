import { Toast } from '@base-ui/react/toast';

export const TOAST_DURATION_MS = 5_000;

/** Marks the toasts' container, so that the drawer can tell a click on a toast apart. */
export const TOAST_VIEWPORT_ATTRIBUTE = 'data-toast-viewport';

export const toastManager = Toast.createToastManager();

/** Shows the result of a mutation. Screen readers announce an error immediately. */
export function showToast(type: 'success' | 'error', text: string): void {
  toastManager.add({ type, title: text, priority: type === 'error' ? 'high' : 'low' });
}
