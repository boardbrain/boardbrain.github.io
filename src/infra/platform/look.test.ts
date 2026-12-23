// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createLookPainter, LOOK_KEY, type Look } from './look';

const GLASS: Look = { theme: 'glass', accent: 'berry' };
const WOOD: Look = { theme: 'wood', accent: null };

const root = document.documentElement;
const ATTRIBUTES = ['data-theme', 'data-accent'];
const shown = (): readonly (string | null)[] => ATTRIBUTES.map((name) => root.getAttribute(name));
const statusBar = (): string | null | undefined =>
  document.querySelector('meta[name="theme-color"]')?.getAttribute('content');

/** Runs the script of the first frame as the page does. */
async function firstFrame(): Promise<void> {
  vi.resetModules();
  // @ts-expect-error -- a classic script without types
  await import('../../../public/look.js');
}

beforeEach(() => {
  const meta = document.createElement('meta');
  meta.name = 'theme-color';
  meta.content = 'default';
  document.head.append(meta);
  root.style.setProperty('--color-surface', 'surface');
});

afterEach(() => {
  document.querySelector('meta[name="theme-color"]')?.remove();
  root.removeAttribute('style');
  for (const name of ATTRIBUTES) {
    root.removeAttribute(name);
  }
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('US-GB-01 showing the look', () => {
  it('AK-1, AK-2: sets design, accent and the colour of the status bar', () => {
    const painter = createLookPainter();
    expect(painter.isShown(GLASS)).toBe(false);
    painter.show(GLASS);
    expect(shown()).toEqual(['glass', 'berry']);
    expect(statusBar()).toBe('surface');
    expect(painter.isShown(GLASS)).toBe(true);
    painter.show(WOOD);
    expect(shown()).toEqual(['wood', null]);
    expect(painter.isShown(WOOD)).toBe(true);
    expect(painter.isShown({ ...WOOD, accent: 'plum-gold' })).toBe(false);
  });

  it('AK-3: the next start shows it before the first frame', async () => {
    createLookPainter().show(GLASS);
    for (const name of ATTRIBUTES) {
      root.removeAttribute(name);
    }
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', 'default');
    await firstFrame();
    expect(shown()).toEqual(['glass', 'berry']);
    expect(statusBar()).toBe('surface');
  });

  it('AK-3: the first start and a damaged copy leave the default design', async () => {
    const warn = vi.spyOn(console, 'warn').mockReturnValue(undefined);
    await firstFrame();
    expect(warn).not.toHaveBeenCalled();
    localStorage.setItem(LOOK_KEY, '{');
    await firstFrame();
    expect(warn).toHaveBeenCalledOnce();
    expect(shown()).toEqual([null, null]);
    expect(statusBar()).toBe('default');
  });

  it('shows the look even if the copy cannot be kept', () => {
    const warn = vi.spyOn(console, 'warn').mockReturnValue(undefined);
    const painter = createLookPainter({
      document,
      getComputedStyle: (element) => window.getComputedStyle(element),
      localStorage: {
        setItem: () => {
          throw new Error('full');
        },
      },
    });
    painter.show(GLASS);
    expect(painter.isShown(GLASS)).toBe(true);
    expect(warn).toHaveBeenCalledOnce();
  });
});
