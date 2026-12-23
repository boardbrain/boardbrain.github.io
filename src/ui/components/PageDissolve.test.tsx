import { act, render, screen, waitFor } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePageDissolve } from './usePageDissolve';

type FrameProps = { children: React.ReactNode };

function Frame({ children }: FrameProps): React.JSX.Element {
  const area = useRef<HTMLDivElement>(null);
  usePageDissolve(area);
  return (
    <div data-testid="frame">
      <div ref={area} className="area" data-testid="area">
        {children}
      </div>
      <nav />
    </div>
  );
}

// Pages of the app are components of their own, so React replaces their `main`.
function page(name: string, content: React.ReactNode = null): React.JSX.Element {
  return (
    <Frame>
      <main key={name}>
        <h1>{name}</h1>
        {content}
      </main>
    </Frame>
  );
}

// The page left: next to the view area, out of reach for finger, keyboard and screen reader.
function leavingPages(): HTMLElement[] {
  return Array.from(
    screen.getByTestId('frame').querySelectorAll<HTMLElement>(':scope > [data-page="leaving"]'),
  );
}

// Lets the observer hear of the change, without any time passing.
async function settle(): Promise<void> {
  await act(async () => {
    await Promise.resolve();
  });
}

describe('design I6-D S1: one page dissolves into the next', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps the page left in view, out of reach, until the new one is there', async () => {
    const { rerender } = render(page('first'));
    await settle();
    expect(leavingPages()).toEqual([]);

    rerender(page('second'));
    await settle();

    expect(leavingPages()).toHaveLength(1);
    const [old] = leavingPages();
    expect(old).toHaveTextContent('first');
    expect(old).toHaveAttribute('inert');
    expect(old).toHaveAttribute('aria-hidden', 'true');
    expect(old).toHaveClass('area');
    // Only the new page is there for everyone else, covered but in its place.
    expect(screen.getByTestId('area')).toHaveTextContent('second');
    expect(screen.getByTestId('area')).toHaveStyle({ opacity: '0' });
    expect(screen.getAllByRole('heading', { hidden: false })).toHaveLength(1);
  });

  it('then lets it fade away and takes it out', async () => {
    const { rerender } = render(page('first'));
    rerender(page('second'));
    await settle();

    vi.advanceTimersByTime(30);
    expect(screen.getByTestId('area').style.opacity).toBe('');
    vi.useRealTimers();

    await waitFor(() => {
      expect(leavingPages()).toEqual([]);
    });
    expect(screen.getByTestId('area')).toHaveTextContent('second');
  });

  it('waits for content that comes a moment after the head of the page', async () => {
    const { rerender } = render(page('first'));
    rerender(page('second'));
    await settle();
    vi.advanceTimersByTime(20);

    rerender(page('second', <p>from the database</p>));
    await settle();
    vi.advanceTimersByTime(20);
    expect(screen.getByTestId('area')).toHaveStyle({ opacity: '0' });

    vi.advanceTimersByTime(10);
    expect(screen.getByTestId('area').style.opacity).toBe('');
  });

  it('waits longer for a page that shows nothing yet, but not for ever', async () => {
    const { rerender } = render(page('first'));
    rerender(<Frame>{null}</Frame>);
    await settle();

    vi.advanceTimersByTime(399);
    expect(leavingPages()).toHaveLength(1);
    expect(screen.getByTestId('area')).toHaveStyle({ opacity: '0' });

    vi.advanceTimersByTime(1);
    expect(screen.getByTestId('area').style.opacity).toBe('');
  });

  it('does not wait for ever for a page that keeps changing', async () => {
    const { rerender } = render(page('first'));
    rerender(page('second'));
    await settle();
    for (let step = 0; step < 20; step += 1) {
      vi.advanceTimersByTime(20);
      rerender(page('second', <p key={step}>{step}</p>));
      await settle();
    }
    vi.advanceTimersByTime(0);

    expect(screen.getByTestId('area').style.opacity).toBe('');
  });

  it('does not wait for numbers that count up', async () => {
    const { rerender } = render(page('first'));
    rerender(page('second', <p>0</p>));
    await settle();
    vi.advanceTimersByTime(20);
    screen.getByText('0').textContent = '1';
    await settle();
    vi.advanceTimersByTime(10);

    expect(screen.getByTestId('area').style.opacity).toBe('');
  });

  it('keeps the page in view when the next one leads on at once, such as a redirect', async () => {
    const { rerender } = render(page('first'));
    rerender(page('second'));
    await settle();
    rerender(page('third'));
    await settle();

    expect(leavingPages()).toHaveLength(1);
    expect(leavingPages()[0]).toHaveTextContent('first');
    expect(screen.getByTestId('area')).toHaveTextContent('third');
  });

  it('leaves a change within the page alone, such as a tab', async () => {
    const { rerender } = render(page('first', <p>one tab</p>));
    rerender(page('first', <section>another tab</section>));
    await settle();

    expect(leavingPages()).toEqual([]);
    expect(screen.getByTestId('area').style.opacity).toBe('');
  });

  it('keeps the page left at the place it was scrolled to', async () => {
    const { rerender } = render(page('first'));
    const area = screen.getByTestId('area');
    area.scrollTop = 240;
    area.dispatchEvent(new Event('scroll'));
    area.scrollTop = 0;
    rerender(page('second'));
    await settle();

    expect(leavingPages()[0]?.scrollTop).toBe(240);
  });

  it('keeps the place of what is scrolled within the page left, such as a wide table', async () => {
    const { rerender } = render(page('first', <section data-testid="table" />));
    const table = screen.getByTestId('table');
    table.scrollLeft = 80;
    table.dispatchEvent(new Event('scroll'));
    // Browsers forget it with the element taken out.
    table.scrollLeft = 0;
    rerender(page('second'));
    await settle();

    expect(table.scrollLeft).toBe(80);
  });

  it('leaves nothing behind when the frame goes', async () => {
    const { container, rerender, unmount } = render(page('first'));
    rerender(page('second'));
    await settle();

    unmount();
    vi.advanceTimersByTime(500);

    expect(container).toBeEmptyDOMElement();
  });
});
