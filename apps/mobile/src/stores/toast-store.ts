import { create } from 'zustand';

export type ToastType = 'success' | 'info' | 'error';

export interface ToastMessage {
  id: string;
  message: string;
  type: ToastType;
}

/** How long a toast stays on screen. */
export const TOAST_DURATION_MS = 3500;

interface ToastState {
  toast: ToastMessage | null;
  show: (message: string, type?: ToastType) => void;
  dismiss: () => void;
}

let counter = 0;
let timer: ReturnType<typeof setTimeout> | null = null;

/** One toast at a time: a new one replaces the old and restarts the timer. */
export const useToastStore = create<ToastState>()((set) => ({
  toast: null,
  show: (message, type = 'success') => {
    counter += 1;
    const id = `toast-${counter}`;
    if (timer) clearTimeout(timer);
    set({ toast: { id, message, type } });
    timer = setTimeout(() => {
      timer = null;
      set((state) => (state.toast?.id === id ? { toast: null } : state));
    }, TOAST_DURATION_MS);
  },
  dismiss: () => {
    if (timer) clearTimeout(timer);
    timer = null;
    set({ toast: null });
  },
}));

/** For code outside React (callbacks, mutations): `showToast('Saved')`. */
export function showToast(message: string, type: ToastType = 'success') {
  useToastStore.getState().show(message, type);
}

/** For components: `const showToast = useShowToast()`. */
export const useShowToast = () => useToastStore((state) => state.show);
