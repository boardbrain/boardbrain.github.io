import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StickyBar } from './StickyBar';

type Report = (entries: readonly ObservedAs[]) => void;
type ObservedAs = { readonly ratio: number; readonly top: number };

// The screen in a test: the observer reports what the test says.
function fakeObserver(): { report: Report; options: () => IntersectionObserverInit | undefined } {
  const observers: FakeObserver[] = [];
  class FakeObserver implements IntersectionObserver {
    readonly root: Element | Document | null;
    readonly rootMargin: string;
    readonly scrollMargin = '';
    readonly thresholds: readonly number[] = [];
    readonly callback: IntersectionObserverCallback;
    readonly init: IntersectionObserverInit | undefined;
    private target: Element | null = null;
    constructor(callback: IntersectionObserverCallback, init?: IntersectionObserverInit) {
      this.callback = callback;
      this.init = init;
      this.root = init?.root ?? null;
      this.rootMargin = init?.rootMargin ?? '';
      observers.push(this);
    }
    observe(target: Element): void {
      this.target = target;
    }
    unobserve(): void {
      this.target = null;
    }
    disconnect(): void {
      this.target = null;
    }
    takeRecords(): IntersectionObserverEntry[] {
      return [];
    }
    report(entries: readonly ObservedAs[]): void {
      const target = this.target;
      if (target === null) return;
      this.callback(
        entries.map(({ ratio, top }) => ({
          intersectionRatio: ratio,
          isIntersecting: ratio > 0,
          boundingClientRect: DOMRect.fromRect({ y: top, height: 60 }),
          intersectionRect: DOMRect.fromRect({ y: top, height: 60 * ratio }),
          rootBounds: DOMRect.fromRect({ y: 1, height: 700 }),
          target,
          time: 0,
        })),
        this,
      );
    }
  }
  vi.stubGlobal('IntersectionObserver', FakeObserver);
  return {
    report: (entries) => {
      observers.at(-1)?.report(entries);
    },
    options: () => observers.at(-1)?.init,
  };
}

function backdrop(): HTMLElement | null {
  return screen.getByText('Filter').parentElement?.querySelector('[aria-hidden="true"]') ?? null;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('K-39 a bar that stays at the top while the content scrolls below it', () => {
  it('lies on the page without a backdrop at rest', () => {
    fakeObserver();
    render(<StickyBar>Filter</StickyBar>);

    expect(screen.getByText('Filter')).toBeVisible();
    expect(backdrop()?.style.opacity ?? '').toBe('');
  });

  it('watches the top of its scroller one pixel lower', () => {
    const observer = fakeObserver();
    render(
      <div style={{ overflowY: 'auto' }} data-testid="scroller">
        <StickyBar>Filter</StickyBar>
      </div>,
    );

    expect(observer.options()?.root).toBe(screen.getByTestId('scroller'));
    expect(observer.options()?.rootMargin).toBe('-1px 0px 0px 0px');
  });

  it('shows its backdrop once content runs beneath it and hides it at rest again', async () => {
    const observer = fakeObserver();
    render(<StickyBar>Filter</StickyBar>);

    act(() => {
      observer.report([{ ratio: 0.98, top: 0 }]);
    });
    await vi.waitFor(() => {
      expect(backdrop()?.style.opacity).toBe('1');
    });

    act(() => {
      observer.report([{ ratio: 1, top: 120 }]);
    });
    await vi.waitFor(() => {
      expect(backdrop()?.style.opacity).toBe('0');
    });
  });

  it('a bar cut off at the bottom of the scroller is not stuck', async () => {
    const observer = fakeObserver();
    render(<StickyBar>Filter</StickyBar>);

    act(() => {
      observer.report([{ ratio: 0.5, top: 680 }]);
    });
    await new Promise((resolve) => {
      setTimeout(resolve, 300);
    });
    expect(backdrop()?.style.opacity ?? '').toBe('');
  });
});
