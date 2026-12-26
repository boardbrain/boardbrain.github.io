import { act, fireEvent, render, screen } from '@testing-library/react';
import { MotionGlobalConfig } from 'motion/react';
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { SearchButton, SearchRow } from './SearchControls';
import { useSearch } from './useSearch';

const LABELS = { open: 'Personen suchen', field: 'Person suchen', close: 'Suche schließen' };
// How far down the page is scrolled; the search row lies at its top.
const FAR = 1000;

function Persons(): React.JSX.Element {
  const [search, searchRef] = useSearch();
  return (
    <section aria-label="Ansicht" style={{ overflowY: 'auto' }}>
      <SearchButton labels={LABELS} search={search} className={undefined} />
      <SearchRow labels={LABELS} search={search} fieldRef={searchRef} closeClassName={undefined} />
      <p>{`Gesucht: ${search.query}`}</p>
    </section>
  );
}

function view(): HTMLElement {
  return screen.getByRole('region', { name: 'Ansicht' });
}
const magnifier = (): HTMLElement => screen.getByRole('button', { name: LABELS.open });
const field = (): HTMLElement => screen.getByRole('searchbox', { name: LABELS.field });

function openFarDown(): void {
  render(<Persons />);
  view().scrollTop = FAR;
  fireEvent.click(magnifier());
}

async function wait(ms: number): Promise<void> {
  await act(() => vi.advanceTimersByTimeAsync(ms));
}

beforeEach(() => {
  // Motion runs one loop for all tests and asks for a frame when the page is taken down, too. Left
  // to the real clock, that frame would come after the next test, whose animations would wait for
  // it. So the fake clock stays until then: this runs after every `afterEach`.
  onTestFinished(async () => {
    await wait(1000);
    MotionGlobalConfig.skipAnimations = true;
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
  vi.useFakeTimers();
  MotionGlobalConfig.skipAnimations = false;
  // jsdom has no layout and does not scroll.
  HTMLElement.prototype.scrollTo = function (this: HTMLElement, left?: unknown, top?: unknown) {
    this.scrollLeft = Number(left);
    this.scrollTop = Number(top);
  };
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    return DOMRect.fromRect({ y: this === view() ? 0 : 90 - view().scrollTop, height: 44 });
  });
});

describe('E-115 a search opened from the head that has come back', () => {
  it('glides up to its field instead of jumping there', async () => {
    openFarDown();
    expect(field()).toHaveFocus();
    expect(view().scrollTop).toBe(FAR);

    await wait(150);
    expect(view().scrollTop).toBeGreaterThan(0);
    expect(view().scrollTop).toBeLessThan(FAR);
    await wait(500);
    expect(view().scrollTop).toBe(0);
  });

  it('keeps the browser from moving the page itself meanwhile', async () => {
    openFarDown();
    expect(view().style.getPropertyValue('overflow-anchor')).toBe('none');
    await wait(500);
    expect(view().style.getPropertyValue('overflow-anchor')).toBe('');

    fireEvent.click(screen.getByRole('button', { name: LABELS.close }));
    await wait(500);
    view().scrollTop = FAR;
    fireEvent.click(magnifier());
    await wait(100);
    fireEvent.pointerDown(view());
    expect(view().style.getPropertyValue('overflow-anchor')).toBe('');
  });

  it('leaves the page to whoever touches it meanwhile', async () => {
    openFarDown();
    await wait(150);
    fireEvent.pointerDown(view());
    const stopped = view().scrollTop;
    expect(stopped).toBeGreaterThan(0);
    await wait(500);
    expect(view().scrollTop).toBe(stopped);
  });

  it('open but far away, the magnifier leads to it; in view, it closes it', async () => {
    render(<Persons />);
    fireEvent.click(magnifier());
    fireEvent.change(field(), { target: { value: 'ann' } });
    view().scrollTop = FAR;
    fireEvent.click(magnifier());
    await wait(500);
    expect(view().scrollTop).toBe(0);
    expect(field()).toHaveValue('ann');

    fireEvent.click(magnifier());
    await wait(500);
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
    expect(screen.getByText('Gesucht:')).toBeInTheDocument();
  });

  it('the cross closes it from anywhere', async () => {
    render(<Persons />);
    fireEvent.click(magnifier());
    view().scrollTop = FAR;
    fireEvent.click(screen.getByRole('button', { name: LABELS.close }));
    await wait(500);
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  });
});
