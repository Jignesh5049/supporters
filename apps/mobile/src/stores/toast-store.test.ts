import { showToast, TOAST_DURATION_MS, useToastStore } from './toast-store';

describe('toast store', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    useToastStore.getState().dismiss();
  });
  afterEach(() => jest.useRealTimers());

  it('shows a toast and clears it after the duration', () => {
    showToast('Saved');
    expect(useToastStore.getState().toast).toMatchObject({ message: 'Saved', type: 'success' });
    jest.advanceTimersByTime(TOAST_DURATION_MS);
    expect(useToastStore.getState().toast).toBeNull();
  });

  it('a newer toast replaces the older one and keeps its own full time', () => {
    showToast('First', 'info');
    jest.advanceTimersByTime(TOAST_DURATION_MS - 100);
    showToast('Second', 'error');
    jest.advanceTimersByTime(200);
    expect(useToastStore.getState().toast).toMatchObject({ message: 'Second', type: 'error' });
    jest.advanceTimersByTime(TOAST_DURATION_MS);
    expect(useToastStore.getState().toast).toBeNull();
  });
});
