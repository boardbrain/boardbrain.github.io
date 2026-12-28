import { describe, expect, it, vi } from 'vitest';
import { installGlobalErrorHandlers } from './globalErrorHandlers';

describe('Development Guidelines 7.2 global error handling', () => {
  it('reports an error event with the error object', () => {
    const onError = vi.fn();
    const uninstall = installGlobalErrorHandlers(window, onError);
    const error = new Error('global');

    window.dispatchEvent(new ErrorEvent('error', { error, message: 'global' }));
    uninstall();

    expect(onError).toHaveBeenCalledWith(error);
  });

  it('reports an error event without an error object with its message', () => {
    const onError = vi.fn();
    const uninstall = installGlobalErrorHandlers(window, onError);

    window.dispatchEvent(
      new ErrorEvent('error', {
        message: 'script error',
        filename: 'https://boardbrain.github.io/assets/index.js',
        lineno: 12,
      }),
    );
    uninstall();

    expect(onError).toHaveBeenCalledWith('script error');
  });

  it('K-24: ignores a muted error of a foreign script, e.g. from the share menu of Safari', () => {
    const onError = vi.fn();
    const uninstall = installGlobalErrorHandlers(window, onError);

    window.dispatchEvent(new ErrorEvent('error', { message: 'Script error.' }));
    window.dispatchEvent(new ErrorEvent('error', { message: 'Script error.', error: null }));
    uninstall();

    expect(onError).not.toHaveBeenCalled();
  });

  it('ignores the notice of a ResizeObserver, which only comes one frame later', () => {
    const onError = vi.fn();
    const uninstall = installGlobalErrorHandlers(window, onError);
    const notices = [
      'ResizeObserver loop completed with undelivered notifications.',
      'ResizeObserver loop limit exceeded',
    ].map(
      (message) =>
        new ErrorEvent('error', {
          message,
          filename: 'https://boardbrain.github.io/',
          cancelable: true,
        }),
    );

    for (const notice of notices) window.dispatchEvent(notice);
    uninstall();

    expect(onError).not.toHaveBeenCalled();
    expect(notices.map((notice) => notice.defaultPrevented)).toEqual([true, true]);
  });

  it('reports a thrown error that only mentions a ResizeObserver', () => {
    const onError = vi.fn();
    const uninstall = installGlobalErrorHandlers(window, onError);
    const error = new Error('ResizeObserver loop of our own');

    window.dispatchEvent(new ErrorEvent('error', { error, message: error.message }));
    uninstall();

    expect(onError).toHaveBeenCalledWith(error);
  });

  it('reports an unhandled rejection with its reason', () => {
    const onError = vi.fn();
    const uninstall = installGlobalErrorHandlers(window, onError);
    const event = new Event('unhandledrejection');
    Object.defineProperty(event, 'reason', { value: 'rejected' });

    window.dispatchEvent(event);
    uninstall();

    expect(onError).toHaveBeenCalledWith('rejected');
  });

  it('removes the handlers again', () => {
    const onError = vi.fn();
    const uninstall = installGlobalErrorHandlers(window, onError);
    uninstall();

    window.dispatchEvent(new ErrorEvent('error', { message: 'later' }));

    expect(onError).not.toHaveBeenCalled();
  });
});
