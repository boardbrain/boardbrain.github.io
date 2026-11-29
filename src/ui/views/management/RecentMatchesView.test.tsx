import { aCustomGame, aGroup, aPerson } from '@tests/support/masterDataFakes';
import { OverviewRoutes } from '@tests/support/overviewRoutes';
import { renderWithApp } from '@tests/support/renderWithApp';
import { aMatch } from '@tests/support/resultFakes';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import {
  parseLocalDate,
  parseLocalTime,
  toGroupId,
  toMatchId,
  toPersonId,
  type LocalDate,
  type LocalTime,
  type Match,
} from '@/core/model';
import { CATAN_GAME_ID } from '@/games/catan';
import type { BoardBrainDb } from '@/infra/db/database';

const PAGE = '/verwaltung/partien';
const ANNA = toPersonId('00000000-0000-4000-8000-0000000000a1');
const BEN = toPersonId('00000000-0000-4000-8000-0000000000a2');
const CLARA = toPersonId('00000000-0000-4000-8000-0000000000a3');
const EVENING = aGroup({ name: 'Spieleabend' });
const FAMILY = aGroup({
  id: toGroupId('00000000-0000-4000-8000-0000000000c2'),
  name: 'Familie Weber',
  members: [
    { personId: ANNA, groupColor: 'red' },
    { personId: CLARA, groupColor: 'blue' },
  ],
});

function day(text: string): LocalDate {
  const parsed = parseLocalDate(text);
  if (!parsed.ok) throw new Error(text);
  return parsed.value;
}

function at(text: string): LocalTime {
  const parsed = parseLocalTime(text);
  if (!parsed.ok) throw new Error(text);
  return parsed.value;
}

function match(id: number, fields: Partial<Match>): Match {
  return aMatch({ id: toMatchId(`00000000-0000-4000-8000-0000000000${String(id)}`), ...fields });
}

const UNO = match(11, { date: day('2026-11-14'), time: at('20:15'), winnerIds: [BEN] });
const CATAN = match(12, {
  gameId: CATAN_GAME_ID,
  groupId: FAMILY.id,
  date: day('2026-11-16'),
  time: at('19:00'),
  winnerIds: [CLARA],
});
const UNO_FAMILY = match(13, { groupId: FAMILY.id, date: day('2026-11-16'), winnerIds: [ANNA] });

async function seed(db: BoardBrainDb, matches: readonly Match[]): Promise<void> {
  await db.persons.bulkAdd([
    aPerson({ id: ANNA, name: 'Anna' }),
    aPerson({ id: BEN, name: 'Ben' }),
    aPerson({ id: CLARA, name: 'Clara' }),
  ]);
  await db.games.add(aCustomGame());
  await db.groups.bulkAdd([EVENING, FAMILY]);
  await db.matches.bulkAdd([...matches]);
}

describe('US-VW-08 Recent matches (design K-23)', () => {
  it('AK-2: lists the results of all tables newest first, with time and table', async () => {
    const { db } = renderWithApp(<OverviewRoutes />, { path: PAGE });
    await seed(db, [UNO, CATAN, UNO_FAMILY]);

    expect(await screen.findByRole('heading', { level: 1, name: 'Letzte Partien' })).toBeVisible();
    const rows = await screen.findAllByRole('link', { name: /gewinnt/u });
    expect(rows.map((row) => row.getAttribute('aria-label'))).toEqual([
      'Uno, Familie Weber, Anna gewinnt',
      'Catan, 19:00, Familie Weber, Clara gewinnt',
      'Uno, 20:15, Spieleabend, Ben gewinnt',
    ]);
    // Z2: the time first, so a long table name never hides it.
    expect(rows[1]).toHaveTextContent('19:00 · Familie Weber');
    expect(rows[0]).toHaveTextContent('Familie Weber');
    expect(screen.getAllByRole('list', { name: /^Ergebnisse am/u })).toHaveLength(2);
  });

  it('AK-3: the magnifier searches game, table and persons', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, { path: PAGE });
    await seed(db, [UNO, CATAN, UNO_FAMILY]);

    await user.click(await screen.findByRole('button', { name: 'Partien suchen' }));
    const field = screen.getByRole('searchbox', { name: 'Spiel, Tisch oder Person suchen' });
    await user.type(field, 'Clara');
    expect(screen.getAllByRole('link', { name: /gewinnt/u })).toHaveLength(2);

    await user.clear(field);
    await user.type(field, 'Spieleabend');
    expect(screen.getAllByRole('link', { name: /gewinnt/u })).toHaveLength(1);

    await user.clear(field);
    await user.type(field, 'Wizard');
    expect(screen.getByText('Keine Partie gefunden für „Wizard“.')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Suche leeren und schließen' }));
    expect(screen.getAllByRole('link', { name: /gewinnt/u })).toHaveLength(3);
  });

  it('AK-4: a row opens the result at its table, back leads to the list', async () => {
    const user = userEvent.setup();
    const { db, router } = renderWithApp(<OverviewRoutes />, { path: PAGE });
    await seed(db, [CATAN]);

    await user.click(
      await screen.findByRole('link', { name: 'Catan, 19:00, Familie Weber, Clara gewinnt' }),
    );
    expect(router.state.location.pathname).toBe(
      `/verwaltung/gruppen/${FAMILY.id}/ergebnisse/${CATAN.id}`,
    );
    expect(await screen.findByRole('heading', { level: 1, name: 'Catan' })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Zurück' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Letzte Partien' })).toBeVisible();
  });

  it('AK-5: without results a hint and no search', async () => {
    const { db } = renderWithApp(<OverviewRoutes />, { path: PAGE });
    await seed(db, []);

    expect(await screen.findByText('Noch keine Ergebnisse')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Partien suchen' })).not.toBeInTheDocument();
  });

  it('AK-5: the list follows a deleted result at once', async () => {
    const { db } = renderWithApp(<OverviewRoutes />, { path: PAGE });
    await seed(db, [UNO, CATAN]);
    expect(await screen.findAllByRole('link', { name: /gewinnt/u })).toHaveLength(2);

    await db.matches.delete(CATAN.id);

    await waitFor(() => {
      expect(screen.getAllByRole('link', { name: /gewinnt/u })).toHaveLength(1);
    });
    expect(
      screen.getByRole('link', { name: 'Uno, 20:15, Spieleabend, Ben gewinnt' }),
    ).toBeVisible();
  });
});
