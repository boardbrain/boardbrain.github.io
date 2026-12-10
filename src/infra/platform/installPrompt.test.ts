import { describe, expect, it, vi } from 'vitest';
import { createInstallPrompt } from './installPrompt';

// A stand-in for the event of Chromium; `choice` is what the person chose in the dialog.
function offer(choice: unknown): Event & { prompt: () => Promise<void> } {
  const event = new Event('beforeinstallprompt', { cancelable: true });
  return Object.assign(event, {
    prompt: vi.fn(() => Promise.resolve()),
    userChoice: Promise.resolve(choice),
  });
}

describe('US-IS-02 install dialog of the browser (Architecture 12.1)', () => {
  it('cannot prompt until the browser offers it', async () => {
    const prompt = createInstallPrompt(new EventTarget());

    expect(prompt.canPrompt()).toBe(false);
    expect(await prompt.prompt()).toBe('unavailable');
  });

  it('keeps the offer, holds back the bar of the browser and tells the listeners', () => {
    const target = new EventTarget();
    const prompt = createInstallPrompt(target);
    const listener = vi.fn();
    prompt.onChange(listener);
    const event = offer({ outcome: 'accepted' });

    target.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    expect(prompt.canPrompt()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('opens the dialog once and tells what was chosen', async () => {
    const target = new EventTarget();
    const prompt = createInstallPrompt(target);
    const event = offer({ outcome: 'accepted', platform: 'web' });
    target.dispatchEvent(event);

    expect(await prompt.prompt()).toBe('accepted');
    expect(event.prompt).toHaveBeenCalledTimes(1);
    expect(prompt.canPrompt()).toBe(false);
  });

  it('counts anything but "accepted" as dismissed', async () => {
    const target = new EventTarget();
    const prompt = createInstallPrompt(target);
    target.dispatchEvent(offer({ outcome: 'dismissed' }));
    expect(await prompt.prompt()).toBe('dismissed');

    target.dispatchEvent(offer('nonsense'));
    expect(await prompt.prompt()).toBe('dismissed');
  });

  it('ignores an event without a dialog and forgets the offer once the app is installed', () => {
    const target = new EventTarget();
    const prompt = createInstallPrompt(target);
    const listener = vi.fn();
    const stop = prompt.onChange(listener);

    target.dispatchEvent(new Event('beforeinstallprompt'));
    expect(prompt.canPrompt()).toBe(false);

    target.dispatchEvent(offer({ outcome: 'accepted' }));
    target.dispatchEvent(new Event('appinstalled'));
    expect(prompt.canPrompt()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);

    stop();
    target.dispatchEvent(offer({ outcome: 'accepted' }));
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
