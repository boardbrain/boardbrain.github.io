import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { defined } from '@tests/support/defined';
import { aCustomGame, aGroup, aPerson } from '@tests/support/masterDataFakes';
import { OverviewRoutes } from '@tests/support/overviewRoutes';
import { renderWithApp } from '@tests/support/renderWithApp';
import { toGroupId, toPersonId } from '@/core/model';
import { CATAN_GAME_ID } from '@/games/catan';
import type { BoardBrainDb } from '@/infra/db/database';
import { GameChoiceView } from '@/ui/views/match/GameChoiceView';
import { PreparationLayout } from '@/ui/views/match/PreparationLayout';
import { ResultTableView } from '@/ui/views/result/ResultTableView';

const ANNA = toPersonId('00000000-0000-4000-8000-0000000000a1');
const BEN = toPersonId('00000000-0000-4000-8000-0000000000a2');
const CATAN_TABLE = toGroupId('00000000-0000-4000-8000-0000000000c1');
const OPEN_TABLE = toGroupId('00000000-0000-4000-8000-0000000000c2');

async function hideCatan(db: BoardBrainDb): Promise<void> {
  await db.meta.put({ key: 'settings', value: { hidesCatan: true } });
}

async function addTables(db: BoardBrainDb): Promise<void> {
  await db.persons.bulkAdd([
    aPerson({ id: ANNA, name: 'Anna' }),
    aPerson({ id: BEN, name: 'Ben' }),
  ]);
  await db.groups.bulkAdd([
    aGroup({
      id: CATAN_TABLE,
      name: 'Catanrunde',
      binding: { kind: 'game', gameId: CATAN_GAME_ID },
    }),
    aGroup({ id: OPEN_TABLE, name: 'Freitagsrunde' }),
  ]);
}

function settingsLink(): HTMLElement {
  return screen.getByRole('link', { name: 'Einstellungen' });
}

describe('US-SP-05 AK-3 No Catan where something new begins (design I6-B F1)', () => {
  it('the game list leaves Catan out and says why, with the way to the settings (N2)', async () => {
    const { db } = renderWithApp(<GameChoiceView />, { path: '/partie/neu' });
    await hideCatan(db);
    await db.games.add(aCustomGame({ name: 'Uno' }));

    expect(await screen.findByText('Catan ausgeblendet')).toBeInTheDocument();
    expect(screen.getByText('Uno')).toBeInTheDocument();
    expect(screen.queryByText('Catan')).not.toBeInTheDocument();
    expect(settingsLink()).toHaveAttribute('href', '/einstellungen');
  });

  it('the game list without Catan and custom games still offers "Neues Spiel" (L1)', async () => {
    const { db } = renderWithApp(<GameChoiceView />, { path: '/partie/neu' });
    await hideCatan(db);

    expect(await screen.findByText('Catan ausgeblendet')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Neues Spiel' }).length).toBeGreaterThan(0);
  });

  it('the games page leaves Catan out and says why (N2)', async () => {
    const { db } = renderWithApp(<OverviewRoutes />, { path: '/verwaltung/spiele' });
    await hideCatan(db);
    await db.games.add(aCustomGame({ name: 'Uno' }));

    expect(await screen.findByText('Catan ausgeblendet')).toBeInTheDocument();
    const cards = within(screen.getByRole('list', { name: 'Spiele' }))
      .getAllByRole('listitem')
      .map((item) => item.textContent);
    expect(cards.some((card) => card.includes('Catan'))).toBe(false);
    expect(settingsLink()).toHaveAttribute('href', '/einstellungen');
  });
});

describe('US-SP-05 AK-5 Tables "Nur Catan" while Catan is hidden (design I6-B T2)', () => {
  it('the table list greys them out', async () => {
    const { db } = renderWithApp(<OverviewRoutes />, { path: '/verwaltung/gruppen' });
    await hideCatan(db);
    await addTables(db);

    await waitFor(() => {
      expect(screen.getByRole('link', { name: /Catanrunde/u }).className).toMatch(/catanHidden/u);
    });
    expect(screen.getByRole('link', { name: /Freitagsrunde/u }).className).not.toMatch(
      /catanHidden/u,
    );
  });

  it('the table page offers no new result and leads to the setting', async () => {
    const { db } = renderWithApp(<OverviewRoutes />, {
      path: `/verwaltung/gruppen/${CATAN_TABLE}`,
    });
    await hideCatan(db);
    await addTables(db);

    expect(await screen.findByText('Nur Catan · Catan ausgeblendet')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ergebnis eintragen' })).not.toBeInTheDocument();
    expect(settingsLink()).toHaveAttribute('href', '/einstellungen');
  });

  it('keeps the stored binding of the table (AK-7)', async () => {
    const { db } = renderWithApp(<OverviewRoutes />, {
      path: `/verwaltung/gruppen/${CATAN_TABLE}`,
    });
    await hideCatan(db);
    await addTables(db);

    expect(await screen.findByText('Nur Catan · Catan ausgeblendet')).toBeInTheDocument();
    expect((await db.groups.get(CATAN_TABLE))?.binding).toEqual({
      kind: 'game',
      gameId: CATAN_GAME_ID,
    });
  });
});

describe('US-SP-05 AK-4 A new table excludes Catan', () => {
  it('the switch is fixed on and "Nur Catan" is blocked', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, { path: '/verwaltung/gruppen' });
    await hideCatan(db);
    await addTables(db);
    const create = defined(
      (await screen.findAllByRole('button', { name: 'Neuer Tisch' }))[0],
      'plus',
    );
    await waitFor(() => {
      expect(create).toBeEnabled();
    });
    await user.click(create);

    const editor = await screen.findByRole('dialog', { name: 'Neuer Tisch' });
    const exclude = within(editor).getByRole('switch', { name: /Catan ausschließen/u });
    expect(exclude).toHaveAttribute('aria-checked', 'true');
    expect(exclude).toBeDisabled();
    expect(within(editor).getByText('Fest an: „Ich hasse Catan!“')).toBeInTheDocument();
    expect(within(editor).getByRole('button', { name: 'Nur Catan' })).toBeDisabled();
  });
});

describe('US-SP-05 Old addresses to Catan lead to the game list (L8)', () => {
  it('the steps of a Catan match', async () => {
    const { db, router } = renderWithApp(<></>, {
      path: '/partie/neu/tisch',
      routes: [
        {
          path: '/partie/neu',
          element: <PreparationLayout />,
          children: [
            { index: true, element: <p>Spielliste</p> },
            { path: 'tisch', element: <p>Tischwahl</p> },
          ],
        },
      ],
    });
    await hideCatan(db);

    expect(await screen.findByText('Spielliste')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/partie/neu');
  });

  it('a new Catan result', async () => {
    const { db, router } = renderWithApp(<></>, {
      path: `/ergebnis/neu/${CATAN_GAME_ID}`,
      routes: [
        { path: '/ergebnis/neu/:gameId', element: <ResultTableView /> },
        { path: '/partie/neu', element: <p>Spielliste</p> },
      ],
    });
    await hideCatan(db);
    await addTables(db);

    expect(await screen.findByText('Spielliste')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/partie/neu');
  });

  it('a new result at a table "Nur Catan" leads to its page', async () => {
    // The address opens once the table is stored; an unknown table leads to the table list.
    const { db, router } = renderWithApp(<></>, {
      path: '/',
      routes: [
        { path: '/', element: <p>Start</p> },
        { path: '/verwaltung/gruppen/:groupId/ergebnis', element: <GameChoiceView /> },
        { path: '/verwaltung/gruppen/:groupId', element: <p>Tischseite</p> },
      ],
    });
    await hideCatan(db);
    await addTables(db);
    await router.navigate(`/verwaltung/gruppen/${CATAN_TABLE}/ergebnis`);

    expect(await screen.findByText('Tischseite')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/verwaltung/gruppen/${CATAN_TABLE}`);
  });
});
