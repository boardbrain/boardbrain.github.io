import { aCustomGame, aGroup, aPerson } from '@tests/support/masterDataFakes';
import { renderWithApp } from '@tests/support/renderWithApp';
import { aStoredSession } from '@tests/support/sessionFakes';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SESSION_SCHEMA_VERSION } from '@/core/generation';
import { toGameId, toPersonId } from '@/core/model';
import { CATAN_DEFAULT_OPTIONS } from '@/games/catan';
import type { BoardBrainDb } from '@/infra/db/database';
import { DEAL_PAUSE_MS } from './logoDeal';
import { StartView } from './StartView';

function cards(): HTMLElement {
  return screen.getByRole('navigation', { name: 'Karten' });
}

describe('Architecture 13.1 start view (design D-3)', () => {
  it('has a heading for screen readers, the app name and the cards persons, tables and games', async () => {
    renderWithApp(<StartView />);

    expect(screen.getByRole('heading', { level: 1, name: 'Start' })).toBeInTheDocument();
    // Design I2-G: the only place of the app name, as the frame has no header.
    expect(screen.getByText('BoardBrain')).toBeInTheDocument();
    const links = await within(cards()).findAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/verwaltung/personen',
      '/verwaltung/gruppen',
      '/verwaltung/spiele',
    ]);
  });

  it('shows the counts in the corners and invites to start with persons while there are none', async () => {
    renderWithApp(<StartView />);

    const persons = await within(cards()).findByRole('link', { name: 'Personen: 0' });
    expect(persons).toHaveTextContent('hier anfangen');
    expect(within(cards()).getByRole('link', { name: 'Tische: 0' })).toBeInTheDocument();
    // Catan is built in, so there is always at least one game.
    expect(within(cards()).getByRole('link', { name: 'Spiele: 1' })).toBeInTheDocument();
  });

  it('counts persons, tables and built-in plus custom games', async () => {
    const { db } = renderWithApp(<StartView />);
    await db.persons.bulkAdd([
      aPerson(),
      aPerson({ id: toPersonId('00000000-0000-4000-8000-0000000000a2'), name: 'Ben' }),
    ]);
    await db.groups.add(aGroup());
    await db.games.bulkAdd([
      aCustomGame(),
      aCustomGame({ id: toGameId('00000000-0000-4000-8000-0000000000b2'), name: 'Wizard' }),
    ]);

    // Each count is a query of its own and may arrive later than the others: wait for each.
    const persons = await within(cards()).findByRole('link', { name: 'Personen: 2' });
    expect(persons).not.toHaveTextContent('hier anfangen');
    expect(await within(cards()).findByRole('link', { name: 'Tische: 1' })).toBeInTheDocument();
    expect(await within(cards()).findByRole('link', { name: 'Spiele: 3' })).toBeInTheDocument();
  });
});

describe('US-GB-01 AK-5 the design hidden in the logo', () => {
  const logo = (): HTMLElement => screen.getByRole('button', { name: 'Logo von BoardBrain' });
  const stored = async (db: BoardBrainDb): Promise<unknown> =>
    (await db.meta.get('settings'))?.value;

  afterEach(() => {
    vi.useRealTimers();
  });

  it('finds "Glas" with the fifth tap in a row, a pause starts anew', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ['setTimeout', 'clearTimeout'] });
    const { db } = renderWithApp(<StartView />);
    await within(cards()).findByRole('link', { name: 'Spiele: 1' });
    for (let tap = 0; tap < 4; tap += 1) fireEvent.click(logo());
    act(() => {
      vi.advanceTimersByTime(DEAL_PAUSE_MS);
    });
    fireEvent.click(logo());
    act(() => {
      vi.advanceTimersByTime(DEAL_PAUSE_MS);
    });
    expect(await stored(db)).toBeUndefined();

    for (let tap = 0; tap < 5; tap += 1) fireEvent.click(logo());
    act(() => {
      vi.advanceTimersByTime(DEAL_PAUSE_MS);
    });
    await waitFor(async () => {
      expect(await stored(db)).toEqual({ theme: 'glass', hasGlass: true });
    });
  });

  it('changes nothing for whoever has found it already', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ['setTimeout', 'clearTimeout'] });
    const { db } = renderWithApp(<StartView />);
    const mine = { theme: 'felt', accent: 'sage-gold', hasGlass: true };
    await db.meta.put({ key: 'settings', value: mine });
    await within(cards()).findByRole('link', { name: 'Spiele: 1' });
    for (let tap = 0; tap < 5; tap += 1) fireEvent.click(logo());
    act(() => {
      vi.advanceTimersByTime(DEAL_PAUSE_MS);
    });
    expect(await stored(db)).toEqual(mine);
  });
});

describe('US-AB-04 the match pile on the start', () => {
  it('starts a new match while none runs', async () => {
    renderWithApp(<StartView />);

    expect(await screen.findByRole('link', { name: 'Partie' })).toHaveAttribute(
      'href',
      '/partie/neu',
    );
  });

  it('AK-2: leads back to the match with one tap', async () => {
    const { db, session } = renderWithApp(<StartView />);
    await db.persons.bulkAdd([
      aPerson(),
      aPerson({ id: toPersonId('00000000-0000-4000-8000-0000000000a2'), name: 'Ben' }),
    ]);
    await db.groups.add(aGroup());
    const prepared = await session.prepare(aGroup().id);
    if (!prepared.ok) throw new Error(prepared.error);
    await session.start({
      groupId: aGroup().id,
      options: CATAN_DEFAULT_OPTIONS,
      colors: prepared.value.colors,
    });

    // K-37 P2: the pile names game and table, like a running score pad, and leads back.
    const pile = await screen.findByRole('link', { name: new RegExp(`Catan · ${aGroup().name}`) });
    expect(pile).toHaveAttribute('href', '/partie');
  });

  it('C-W-5: a match of an unknown version still names its table and leads back', async () => {
    const { db } = renderWithApp(<StartView />);
    await db.groups.add(aGroup());
    await db.session.put({
      ...aStoredSession({ groupId: aGroup().id }),
      schemaVersion: SESSION_SCHEMA_VERSION + 1,
    });

    const pile = await screen.findByRole('link', { name: new RegExp(`Catan · ${aGroup().name}`) });
    expect(pile).toHaveAttribute('href', '/partie');
  });

  it('K-37 P2: shows neither game nor table while no match runs', async () => {
    renderWithApp(<StartView />);

    await screen.findByRole('link', { name: 'Partie' });
    expect(screen.queryByText(/Catan ·/)).not.toBeInTheDocument();
  });
});

describe('K-27 the note after storing a result', () => {
  const NOTE = {
    saved: {
      who: 'Ben gewinnt',
      where: 'Uno · Freitagsrunde',
      groupId: aGroup().id,
      matchId: '00000000-0000-4000-8000-0000000000c1',
    },
  };
  const NOTE_NAME = 'Ben gewinnt, Uno · Freitagsrunde, Ergebnis ansehen';

  afterEach(() => {
    vi.useRealTimers();
    window.location.hash = '';
  });

  async function startWithNote(): Promise<ReturnType<typeof renderWithApp>['router']> {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true });
    const { router } = renderWithApp(<StartView />, {
      routes: [
        { path: '/', element: <StartView /> },
        { path: '/verwaltung/gruppen/:id', element: <p>Tisch</p> },
      ],
    });
    await act(() => router.navigate('/', { state: NOTE }));
    expect(screen.getByRole('button', { name: NOTE_NAME })).toBeInTheDocument();
    return router;
  }

  it('disappears on its own after at least 5 seconds', async () => {
    const router = await startWithNote();

    await act(() => vi.advanceTimersByTimeAsync(5000));

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: NOTE_NAME })).not.toBeInTheDocument();
    });
    expect(router.state.location.pathname).toBe('/');
  });

  it('a tap opens the results of the table, which stay when the time of the note passes', async () => {
    const router = await startWithNote();

    fireEvent.click(screen.getByRole('button', { name: NOTE_NAME }));
    await act(() => vi.advanceTimersByTimeAsync(10_000));

    expect(router.state.location.pathname).toBe(`/verwaltung/gruppen/${aGroup().id}`);
    expect(router.state.location.search).toBe('?reiter=ergebnisse');
    expect(router.state.location.state).toEqual({ highlight: NOTE.saved.matchId });
  });

  it('X1: a swipe sideways closes it and opens nothing; a short move springs back', async () => {
    const router = await startWithNote();
    const card = screen.getByRole('button', { name: NOTE_NAME });

    fireEvent.pointerDown(card, { pointerId: 1, clientX: 100, clientY: 20 });
    fireEvent.pointerMove(card, { pointerId: 1, clientX: 130, clientY: 22 });
    fireEvent.pointerUp(card, { pointerId: 1, clientX: 130, clientY: 22 });
    fireEvent.click(card);
    await act(() => vi.advanceTimersByTimeAsync(500));
    expect(screen.getByRole('button', { name: NOTE_NAME })).toBeInTheDocument();

    fireEvent.pointerDown(card, { pointerId: 2, clientX: 100, clientY: 20 });
    fireEvent.pointerUp(card, { pointerId: 2, clientX: 220, clientY: 20 });
    fireEvent.click(card);

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: NOTE_NAME })).not.toBeInTheDocument();
    });
    expect(router.state.location.pathname).toBe('/');
  });

  it('leaves the address as it is when another page is shown as the time passes', async () => {
    const router = await startWithNote();
    const before = router.state.location;

    // As when the router has just changed the page while the start is still mounted.
    window.location.hash = '#/partie';
    await act(() => vi.advanceTimersByTimeAsync(5000));

    expect(router.state.location).toBe(before);
  });
});
