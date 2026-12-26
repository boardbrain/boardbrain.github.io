import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UpdateNote } from '@/app/ports';
import { renderWithApp } from '@tests/support/renderWithApp';
import { AppLayout } from './AppLayout';
import { LONG_PRESS_MS } from './cardHand';

function renderAt(path: string, updateNote: UpdateNote | null = null): void {
  renderWithApp(null, {
    path,
    updateNote,
    routes: [
      {
        element: <AppLayout />,
        children: [
          { path: '/', element: <h1>start page</h1> },
          { path: '/verwaltung', element: <h1>management page</h1> },
          { path: '/verwaltung/personen', element: <h1>persons page</h1> },
          { path: '/partie/neu/tisch', element: <h1>table choice</h1> },
          { path: '/diagnose', element: <h1>diagnostics</h1> },
        ],
      },
    ],
  });
}

function navigation(): HTMLElement {
  return screen.getByRole('navigation', { name: 'Hauptnavigation' });
}

describe('US-UP-02 the note after an update (design I4-D N1, S1)', () => {
  it('tells the new version once if it has no texts for "Was ist neu?"', () => {
    renderAt('/', { kind: 'updated', version: '0.3.9' });

    expect(screen.getByRole('status')).toHaveTextContent('Aktualisiert auf 0.3.9');
  });

  it('US-UP-03 AK-2: another build of the same version only tells that it runs (E-110)', () => {
    renderAt('/', { kind: 'updated', version: __APP_VERSION__, from: __APP_VERSION__ });

    expect(screen.getByRole('status')).toHaveTextContent(`Aktualisiert auf ${__APP_VERSION__}`);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('US-UP-03 AK-1: an update from 0.5.0, which does not name itself, opens it', () => {
    renderAt('/', { kind: 'updated', version: __APP_VERSION__ });

    expect(screen.getByRole('dialog', { name: 'Was ist neu?' })).toBeInTheDocument();
  });

  it('US-UP-03 AK-1: with texts for the version "Was ist neu?" opens once instead', async () => {
    const user = userEvent.setup();
    renderAt('/', { kind: 'updated', version: __APP_VERSION__, from: '0.4.9' });

    const sheet = screen.getByRole('dialog', { name: 'Was ist neu?' });
    expect(sheet).toHaveTextContent(`Aktualisiert auf ${__APP_VERSION__}`);
    expect(screen.queryByRole('status')).toBeNull();

    await user.click(within(sheet).getByRole('button', { name: 'Verstanden' }));
    await user.click(within(navigation()).getByRole('link', { name: 'Verwaltung' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('US-UP-03 AK-2: never after the way back, also with texts for the version', () => {
    renderAt('/', { kind: 'back', version: __APP_VERSION__ });

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent('Vorige Version');
  });

  it('tells the way back with the previous version', () => {
    renderAt('/', { kind: 'back', version: '0.3.1' });

    expect(screen.getByRole('status')).toHaveTextContent(
      'Vorige Version 0.3.1 · Daten unverändert',
    );
  });

  it('tells nothing after a normal start', () => {
    renderAt('/');

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('Architecture 13.1 app frame and navigation', () => {
  it('shows the five areas of the main navigation and no header (design I2-G, I6-B)', () => {
    renderAt('/');

    expect(screen.queryByRole('banner')).not.toBeInTheDocument();
    expect(screen.queryByText('BoardBrain')).not.toBeInTheDocument();
    const links = within(navigation()).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      'Start',
      'Verwaltung',
      'Statistik',
      'Daten',
      'Einstellungen',
    ]);
  });

  it('NFA-PL-04: contains the hint to turn the phone, shown by the layout only in low landscape', () => {
    renderAt('/');

    expect(screen.getByText('Bitte das Handy hochkant drehen')).toBeInTheDocument();
  });

  it('I6-B G1: the diagnostics belong to the card "Einstellungen"', () => {
    renderAt('/diagnose');

    expect(within(navigation()).getByRole('link', { name: 'Einstellungen' }).className).toMatch(
      /activeCard/,
    );
  });

  it('marks the current area, also on sub-pages', () => {
    renderAt('/verwaltung/personen');

    expect(within(navigation()).getByRole('link', { name: 'Verwaltung' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(navigation()).getByRole('link', { name: 'Start' })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('shows Start as the current area during a match (design I2-C)', () => {
    renderAt('/partie/neu/tisch');

    expect(within(navigation()).getByRole('link', { name: 'Start' }).className).toMatch(
      /activeCard/,
    );
    expect(within(navigation()).getByRole('link', { name: 'Verwaltung' }).className).not.toMatch(
      /activeCard/,
    );
  });

  it('navigates between the areas', async () => {
    const user = userEvent.setup();
    renderAt('/');

    await user.click(within(navigation()).getByRole('link', { name: 'Verwaltung' }));

    expect(screen.getByRole('heading', { name: 'management page' })).toBeInTheDocument();
  });
});

describe('Design K-3 folded card hand', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  function link(name: string): HTMLElement {
    return within(navigation()).getByRole('link', { name });
  }

  function longPress(name: string): void {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.pointerDown(link(name));
    act(() => {
      vi.advanceTimersByTime(LONG_PRESS_MS);
    });
    fireEvent.pointerUp(link(name));
    fireEvent.click(link(name));
    vi.useRealTimers();
  }

  it('is fanned out on the start view and folded on every other page', () => {
    renderAt('/');
    expect(navigation()).toHaveAttribute('data-state', 'fanned');
  });

  it('is folded in the management and on sub-pages, with the names still readable', () => {
    renderAt('/verwaltung/personen');

    expect(navigation()).toHaveAttribute('data-state', 'folded');
    expect(
      within(navigation())
        .getAllByRole('link')
        .map((card) => card.textContent),
    ).toEqual(['Start', 'Verwaltung', 'Statistik', 'Daten', 'Einstellungen']);
  });

  it('leads straight to the area with a tap on a folded card and fans out on the start view', async () => {
    const user = userEvent.setup();
    renderAt('/verwaltung/personen');

    await user.click(link('Start'));

    expect(screen.getByRole('heading', { name: 'start page' })).toBeInTheDocument();
    expect(navigation()).toHaveAttribute('data-state', 'fanned');
  });

  it('fans out the whole hand with a long press without leaving the page', () => {
    renderAt('/verwaltung/personen');

    longPress('Start');

    expect(navigation()).toHaveAttribute('data-state', 'open');
    expect(screen.getByRole('heading', { name: 'persons page' })).toBeInTheDocument();
  });

  it('folds the opened hand again with a tap on the backdrop', async () => {
    const user = userEvent.setup();
    renderAt('/verwaltung/personen');
    longPress('Start');

    await user.click(screen.getByRole('button', { name: 'Navigation schließen' }));

    expect(navigation()).toHaveAttribute('data-state', 'folded');
    await waitFor(() => {
      expect(
        screen.queryByRole('button', { name: 'Navigation schließen' }),
      ).not.toBeInTheDocument();
    });
  });

  it('folds the opened hand again with Escape', async () => {
    const user = userEvent.setup();
    renderAt('/verwaltung/personen');
    longPress('Verwaltung');

    await user.keyboard('{Escape}');

    expect(navigation()).toHaveAttribute('data-state', 'folded');
  });

  it('leads to the area with a tap on a card of the opened hand, folded there again', async () => {
    const user = userEvent.setup();
    renderAt('/verwaltung/personen');
    longPress('Start');

    await user.click(link('Verwaltung'));

    expect(screen.getByRole('heading', { name: 'management page' })).toBeInTheDocument();
    expect(navigation()).toHaveAttribute('data-state', 'folded');
  });

  it('closes the opened hand with a tap on the card of the current page', async () => {
    const user = userEvent.setup();
    renderAt('/verwaltung');
    longPress('Start');

    await user.click(link('Verwaltung'));

    expect(screen.getByRole('heading', { name: 'management page' })).toBeInTheDocument();
    expect(navigation()).toHaveAttribute('data-state', 'folded');
  });

  it('does not open on the start view, where the hand is already fanned out', () => {
    renderAt('/');

    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.pointerDown(link('Verwaltung'));
    act(() => {
      vi.advanceTimersByTime(LONG_PRESS_MS);
    });

    expect(navigation()).toHaveAttribute('data-state', 'fanned');
  });

  it('does not open after a short tap that was released early', () => {
    renderAt('/verwaltung/personen');

    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.pointerDown(link('Start'));
    fireEvent.pointerLeave(link('Start'));
    act(() => {
      vi.advanceTimersByTime(LONG_PRESS_MS);
    });

    expect(navigation()).toHaveAttribute('data-state', 'folded');
  });

  function onTablet(check: () => void): void {
    const originalMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia');
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (query: string) => ({
        matches: query === '(width >= 37.5rem)',
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }),
    });
    try {
      check();
    } finally {
      if (originalMatchMedia !== undefined) {
        Object.defineProperty(window, 'matchMedia', originalMatchMedia);
      }
    }
  }

  it('stays fanned out on tablets and PCs, also on sub-pages', () => {
    onTablet(() => {
      renderAt('/verwaltung/personen');

      expect(navigation()).toHaveAttribute('data-state', 'fanned');
    });
  });

  // How far down a card stands in the hand; it gets smaller while the card rises.
  function sinksBy(name: string): number {
    const card = within(navigation())
      .getAllByRole('listitem')
      .find((item) => item.textContent === name);
    return Number(/translateY\(([-\d.]+)px\)/.exec(card?.style.transform ?? '')?.[1]);
  }

  function depths(): number[] {
    return ['Start', 'Verwaltung', 'Statistik', 'Daten', 'Einstellungen'].map((name) =>
      Math.round(sinksBy(name)),
    );
  }

  it('K-55 F2: the fanned cards follow a gentle arc on tablets and PCs, the active one lifted', () => {
    onTablet(() => {
      renderAt('/verwaltung/personen');

      expect(depths()).toEqual([20, 6, 10, 12, 20]);
    });
  });

  it('K-55 H0: the fanned cards stay level on phones, the active one lifted', () => {
    renderAt('/');

    expect(depths()).toEqual([10, 16, 16, 16, 16]);
  });

  it('NFA-GB-04: a pressed card rises, also in the fanned hand (I6-D)', async () => {
    renderAt('/');
    const rest = sinksBy('Verwaltung');

    fireEvent.pointerDown(link('Verwaltung'));
    await waitFor(() => {
      expect(sinksBy('Verwaltung')).toBeCloseTo(rest - 8, 0);
    });
    fireEvent.pointerUp(link('Verwaltung'));
    await waitFor(() => {
      expect(sinksBy('Verwaltung')).toBeCloseTo(rest, 0);
    });
  });

  it('design I6-D H1: a card rises a little under the mouse pointer', async () => {
    const user = userEvent.setup();
    renderAt('/');
    const rest = sinksBy('Daten');

    await user.hover(link('Daten'));
    await waitFor(() => {
      expect(sinksBy('Daten')).toBeCloseTo(rest - 6, 0);
    });
    await user.unhover(link('Daten'));
    await waitFor(() => {
      expect(sinksBy('Daten')).toBeCloseTo(rest, 0);
    });
  });

  // K-4: the frame suppresses the menu of a long press with a finger in the whole app, also on
  // the fanned hand of the start view; a right click with the mouse keeps it.
  it('K-4: suppresses the browser menu of a long press with a finger everywhere', () => {
    renderAt('/');
    fireEvent.pointerDown(link('Verwaltung'), { pointerType: 'touch' });
    // fireEvent returns false when the default action was prevented.
    expect(fireEvent.contextMenu(link('Verwaltung'))).toBe(false);
  });

  it('K-4: keeps the browser menu for a right click with the mouse', () => {
    renderAt('/verwaltung');
    fireEvent.pointerDown(link('Start'), { pointerType: 'mouse' });
    expect(fireEvent.contextMenu(link('Start'))).toBe(true);
  });
});
