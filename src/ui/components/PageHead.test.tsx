import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HeadPartsProvider } from './HeadPartsProvider';
import { PageHead } from './PageHead';
import { StickyBar } from './StickyBar';

// Where the parts lie in the page of the test, in px; jsdom has no layout.
const HEAD = { top: 20, height: 52 };
const FILTER = { top: 145, height: 66 };
const VIEW_HEIGHT = 700;
const PAGE_HEIGHT = 3000;
// The head and the filter are gone: 4 px above the head, its 52 px and the 66 px of the filter.
const TRAVEL = 122;

function view(): HTMLElement {
  return screen.getByRole('region', { name: 'Ansicht' });
}

function open(hasBack = true): void {
  render(
    <section aria-label="Ansicht" style={{ overflowY: 'auto' }}>
      <main>
        <HeadPartsProvider>
          <PageHead title="Freitagsrunde" back={hasBack && <button type="button">Zurück</button>} />
          <StickyBar>Filter</StickyBar>
          <button type="button">Zeile</button>
        </HeadPartsProvider>
      </main>
    </section>,
  );
}

function moveTo(top: number): void {
  view().scrollTop = top;
  fireEvent.scroll(view());
}

function byWheel(top: number): void {
  fireEvent.wheel(view());
  moveTo(top);
}

async function wait(ms: number): Promise<void> {
  await act(() => vi.advanceTimersByTimeAsync(ms));
}

// The head is the measured element besides the filter that is held in place.
const measured = new Set<HTMLElement>();
function topOfHead(): number {
  const head = [...measured].find((part) => part.style.top !== '' && part.textContent !== 'Filter');
  return Number.parseFloat(head?.style.top ?? '');
}
const topOfFilter = (): number => Number.parseFloat(screen.getByText('Filter').style.top);

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(PAGE_HEIGHT);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(VIEW_HEIGHT);
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    if (this === view()) return DOMRect.fromRect({ height: VIEW_HEIGHT });
    measured.add(this);
    const { top, height } = this.textContent === 'Filter' ? FILTER : HEAD;
    return DOMRect.fromRect({ y: top - view().scrollTop, height });
  });
});

afterEach(() => {
  measured.clear();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('E-115 the head of a page comes back on scrolling up', () => {
  it('B2, F2: head and filter leave on the way down and follow the wheel on the way up', () => {
    open();
    byWheel(300);
    byWheel(900);
    expect(topOfHead()).toBe(4 - TRAVEL);
    expect(topOfFilter()).toBe(56 - TRAVEL);

    byWheel(870);
    expect(topOfHead()).toBeCloseTo(4 - TRAVEL + 30);
    expect(topOfFilter()).toBeCloseTo(56 - TRAVEL + 30);

    byWheel(500);
    expect(topOfHead()).toBe(4);
    expect(topOfFilter()).toBe(56);
  });

  it('settles at rest where it is closer to, and keeps room for what is scrolled into view', async () => {
    open();
    byWheel(900);
    byWheel(870);
    await wait(500);
    expect(topOfHead()).toBe(4 - TRAVEL);
    expect(view().style.scrollPaddingTop).toBe('');

    byWheel(800);
    await wait(500);
    expect(topOfHead()).toBe(4);
    expect(view().style.scrollPaddingTop).toBe(`${String(TRAVEL)}px`);
  });

  it('waits for the finger: lying still, it holds the head where it is', async () => {
    open();
    byWheel(900);
    await wait(500);
    fireEvent.touchStart(view(), { touches: [{ identifier: 1, target: view() }] });
    fireEvent.touchMove(view(), { touches: [{ identifier: 1, target: view() }] });
    moveTo(820);
    await wait(500);
    expect(topOfHead()).toBeCloseTo(4 - TRAVEL + 80);

    fireEvent.touchEnd(view(), { touches: [] });
    await wait(500);
    expect(topOfHead()).toBe(4);
  });

  it('glides on with the page after the finger has left it', async () => {
    open();
    byWheel(900);
    await wait(500);
    fireEvent.touchMove(view());
    for (const top of [880, 850, 830, 815, 805, 800, 790, 780]) {
      moveTo(top);
      await wait(100);
    }
    expect(topOfHead()).toBeCloseTo(4 - TRAVEL + 120);
  });

  it('stays away when the app moves the page, a list gets shorter or rows are marked', async () => {
    open();
    byWheel(900);
    await wait(500);
    moveTo(400);
    expect(topOfHead()).toBe(4 - TRAVEL);

    // Dragging over rows marks them; the list moves along at the edge (US-EI-02 AK-6).
    const row = screen.getByRole('button', { name: 'Zeile' });
    row.addEventListener('touchmove', (event) => {
      event.preventDefault();
    });
    fireEvent.touchMove(row);
    moveTo(300);
    expect(topOfHead()).toBe(4 - TRAVEL);
  });

  it('moved down by the app, a head in view leaves as on reading', async () => {
    open();
    byWheel(900);
    byWheel(500);
    await wait(500);
    moveTo(1200);
    expect(topOfHead()).toBe(4 - TRAVEL);
  });

  it('comes back with the keys that scroll, not with others', async () => {
    open();
    byWheel(900);
    await wait(500);
    fireEvent.keyDown(document.body, { key: 'Enter' });
    moveTo(800);
    expect(topOfHead()).toBe(4 - TRAVEL);

    fireEvent.keyDown(document.body, { key: 'PageUp' });
    moveTo(200);
    expect(topOfHead()).toBe(4);
  });

  it('A3: with nothing but a title it has nothing to come back for', () => {
    open(false);
    byWheel(900);
    byWheel(500);
    expect(topOfHead()).toBe(4 - TRAVEL);
  });
});
