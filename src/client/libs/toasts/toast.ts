import { Toast } from '@base-ui/react/toast';

export const TOAST_DURATION_MS = 5_000;

export const toastManager = Toast.createToastManager();

/** Shows the result of a mutation. Screen readers announce an error immediately. */
export function showToast(type: 'success' | 'error', text: string): void {
  toastManager.add({ type, title: text, priority: type === 'error' ? 'high' : 'low' });
}
