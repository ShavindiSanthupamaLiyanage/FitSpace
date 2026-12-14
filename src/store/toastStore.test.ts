import { beforeEach, describe, expect, it } from 'vitest';
import { useToastStore } from './toastStore';
import { MAX_VISIBLE_TOASTS } from '../constants/toastSettings';

beforeEach(() => {
  useToastStore.setState({ toasts: [] });
});

describe('useToastStore', () => {
  it('adds a toast with its type, message and a default surface', () => {
    useToastStore.getState().showToast('success', 'Saved');

    expect(useToastStore.getState().toasts).toHaveLength(1);
    expect(useToastStore.getState().toasts[0]).toMatchObject({
      type: 'success',
      message: 'Saved',
      surface: 'light',
    });
  });

  it('ignores an identical toast that is already showing', () => {
    useToastStore.getState().showToast('error', 'Oops');
    useToastStore.getState().showToast('error', 'Oops');

    expect(useToastStore.getState().toasts).toHaveLength(1);
  });

  it('keeps toasts with the same message but a different type', () => {
    useToastStore.getState().showToast('error', 'Oops');
    useToastStore.getState().showToast('warning', 'Oops');

    expect(useToastStore.getState().toasts).toHaveLength(2);
  });

  it('keeps only the newest toasts when too many arrive', () => {
    for (let index = 1; index <= MAX_VISIBLE_TOASTS + 2; index += 1) {
      useToastStore.getState().showToast('info', `Message ${index}`);
    }

    const messages = useToastStore.getState().toasts.map((toast) => toast.message);
    expect(messages).toHaveLength(MAX_VISIBLE_TOASTS);
    expect(messages.at(-1)).toBe(`Message ${MAX_VISIBLE_TOASTS + 2}`);
  });

  it('removeToast removes just that toast', () => {
    useToastStore.getState().showToast('info', 'First');
    useToastStore.getState().showToast('info', 'Second');
    const [first] = useToastStore.getState().toasts;

    useToastStore.getState().removeToast(first.id);

    expect(useToastStore.getState().toasts.map((toast) => toast.message)).toEqual(['Second']);
  });
});
