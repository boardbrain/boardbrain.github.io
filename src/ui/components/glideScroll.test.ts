import { MotionGlobalConfig } from 'motion/react';
import { beforeEach, describe, expect, it, onTestFinished, vi, type Mock } from 'vitest';
import { glideIntoView, glideToTop } from './glideScroll';

// Where the browser would take the page to show the element.
const PLACE = 300;

function pageWith(): { view: HTMLElement; element: HTMLElement; intoView: Mock } {
  const view = document.createElement('section');
  view.style.overflowY = 'auto';
  const element = document.createElement('p');
  view.append(element);
  document.body.append(view);
  const intoView = vi.spyOn(element, 'scrollIntoView').mockImplementation(() => {
    view.scrollTop = PLACE;
  });
  return { view, element, intoView };
}

beforeEach(() => {
  onTestFinished(async () => {
    await vi.advanceTimersByTimeAsync(1000);
    MotionGlobalConfig.skipAnimations = true;
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });
  vi.useFakeTimers();
  MotionGlobalConfig.skipAnimations = false;
});

describe('K-58 the page glides to what has opened', () => {
  it('starts from where it is and ends where the browser would show the element', async () => {
    const { view, element, intoView } = pageWith();
    glideIntoView(element, 'nearest', false);
    expect(intoView).toHaveBeenCalledWith({ block: 'nearest', behavior: 'instant' });
    expect(view.scrollTop).toBe(0);

    await vi.advanceTimersByTimeAsync(150);
    expect(view.scrollTop).toBeGreaterThan(0);
    expect(view.scrollTop).toBeLessThan(PLACE);
    await vi.advanceTimersByTimeAsync(500);
    expect(view.scrollTop).toBe(PLACE);
    expect(view.style.getPropertyValue('overflow-anchor')).toBe('');
  });

  it.each(['pointerdown', 'wheel'])('stands still at once on %s', async (type) => {
    const { view, element } = pageWith();
    glideIntoView(element, 'center', false);
    // Between two frames: Motion would still take the page to the place of this very moment.
    await vi.advanceTimersByTimeAsync(150);
    const stopped = view.scrollTop;
    expect(stopped).toBeGreaterThan(0);
    const clock = vi.spyOn(performance, 'now').mockReturnValue(performance.now() + 40);
    element.dispatchEvent(new Event(type, { bubbles: true }));
    expect(view.scrollTop).toBe(stopped);
    clock.mockRestore();
    await vi.advanceTimersByTimeAsync(500);
    expect(view.scrollTop).toBe(stopped);
    expect(view.style.getPropertyValue('overflow-anchor')).toBe('');
  });

  it('leaves the next page alone once the element is gone', async () => {
    const { view, element } = pageWith();
    glideIntoView(element, 'nearest', false);
    await vi.advanceTimersByTimeAsync(100);
    element.remove();
    view.scrollTop = 0;
    await vi.advanceTimersByTimeAsync(500);
    expect(view.scrollTop).toBe(0);
  });

  it('a newer glide takes over from the one before', async () => {
    const { view, element } = pageWith();
    glideIntoView(element, 'nearest', false);
    await vi.advanceTimersByTimeAsync(150);
    glideToTop(element, false);
    const from = view.scrollTop;
    await vi.advanceTimersByTimeAsync(100);
    expect(view.scrollTop).toBeLessThan(from);
    expect(view.style.getPropertyValue('overflow-anchor')).toBe('none');
    await vi.advanceTimersByTimeAsync(500);
    expect(view.scrollTop).toBe(0);
    expect(view.style.getPropertyValue('overflow-anchor')).toBe('');
  });

  it('on its way to the top it does not stop short for what has opened there (E-115)', async () => {
    const { view, element, intoView } = pageWith();
    view.scrollTop = 1000;
    glideToTop(element, false);
    await vi.advanceTimersByTimeAsync(200);
    glideIntoView(element, 'nearest', false);
    expect(intoView).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(500);
    expect(view.scrollTop).toBe(0);
  });

  it('is there at once with reduced motion', () => {
    const { view, element, intoView } = pageWith();
    glideIntoView(element, 'center', true);
    expect(intoView).toHaveBeenCalledWith({ block: 'center', behavior: 'auto' });
    expect(view.scrollTop).toBe(PLACE);
  });
});
