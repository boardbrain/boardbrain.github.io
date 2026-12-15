import { aCustomGame, aGroup, aPerson } from '@tests/support/masterDataFakes';
import { renderWithApp } from '@tests/support/renderWithApp';
import { aMatch } from '@tests/support/resultFakes';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import {
  parseLocalDate,
  toGameId,
  toGroupId,
  toMatchId,
  toPersonId,
  type LocalDate,
  type Match,
} from '@/core/model';
import { assert } from '@/core/shared';
import type { BoardBrainDb } from '@/infra/db/database';
import { GroupView } from '@/ui/views/management/GroupView';
import { StatsTablesView } from './StatsTablesView';

const ANNA = toPersonId('00000000-0000-4000-8000-0000000000a1');
const BEN = toPersonId('00000000-0000-4000-8000-0000000000a2');
const FRIDAY = aGroup({ name: 'Freitagsrunde' });
const FAMILY = aGroup({ id: toGroupId('00000000-0000-4000-8000-0000000000c2'), name: 'Familie' });
const FRIENDS = aGroup({ id: toGroupId('00000000-0000-4000-8000-0000000000c3'), name: 'Freunde' });
const OLD = aGroup({
  id: toGroupId('00000000-0000-4000-8000-0000000000c4'),
  name: 'Alte Runde',
  archived: true,
});

function day(text: string): LocalDate {
  const parsed = parseLocalDate(text);
  assert(parsed.ok, 'a calendar day');
  return parsed.value;
}

function match(id: number, fields: Partial<Match>): Match {
  return aMatch({ id: toMatchId(`00000000-0000-4000-8000-0000000000${String(id)}`), ...fields });
}

async function seed(db: BoardBrainDb, matches: readonly Match[]): Promise<void> {
  await db.persons.bulkAdd([
    aPerson({ id: ANNA, name: 'Anna' }),
    aPerson({ id: BEN, name: 'Ben' }),
  ]);
  await db.games.add(aCustomGame());
  await db.groups.bulkAdd([FRIDAY, FAMILY, FRIENDS, OLD]);
  await db.matches.bulkAdd([...matches]);
}

function StatisticsRoutes(): React.JSX.Element {
  return (
    <Routes>
      <Route path="/statistik" element={<StatsTablesView />} />
      <Route path="/statistik/:groupId" element={<GroupView isStatistics />} />
    </Routes>
  );
}

const MATCHES = [
  match(11, { groupId: FRIDAY.id, date: day('2026-10-02'), winnerIds: [BEN] }),
  match(12, { groupId: FRIDAY.id, date: day('2026-10-09'), winnerIds: [BEN] }),
  match(13, { groupId: FRIDAY.id, date: day('2026-10-16'), winnerIds: [ANNA] }),
  match(14, { groupId: FAMILY.id, date: day('2026-11-01'), winnerIds: [ANNA] }),
  match(15, { groupId: FAMILY.id, date: day('2026-11-08'), winnerIds: [BEN] }),
];

describe('US-ST-01 AK-7 Choice of the table (design I3-D KS2, TW1)', () => {
  it('lists the tables last played first and those without matches at the end', async () => {
    const { db } = renderWithApp(<StatisticsRoutes />, { path: '/statistik' });
    await seed(db, MATCHES);

    expect(await screen.findByRole('heading', { name: 'Statistik' })).toBeInTheDocument();
    // The seed writes tables before their matches; wait until all matches are counted.
    await waitFor(() => {
      expect(
        screen
          .getAllByRole('link', { name: /Partien/u })
          .map((card) => card.getAttribute('aria-label')),
      ).toEqual([
        'Familie, 2 Partien, vorn Gleichstand, 1 Sieg',
        'Freitagsrunde, 3 Partien, vorn Ben, 2 Siege',
        'Freunde, noch keine Partien',
      ]);
    });
  });

  it('a card opens the statistics of its table', async () => {
    const user = userEvent.setup();
    const { db, router } = renderWithApp(<StatisticsRoutes />, { path: '/statistik' });
    await seed(db, MATCHES);

    await user.click(
      await screen.findByRole('link', { name: 'Freitagsrunde, 3 Partien, vorn Ben, 2 Siege' }),
    );
    expect(router.state.location.pathname).toBe(`/statistik/${FRIDAY.id}`);
    expect(
      await screen.findByRole('tab', { name: 'Statistik', selected: true }),
    ).toBeInTheDocument();
  });

  it('an archived table shows only with matches, folded at the end (I5-B K6)', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<StatisticsRoutes />, { path: '/statistik' });
    await seed(db, [...MATCHES, match(16, { groupId: OLD.id, date: day('2025-01-03') })]);

    await user.click(await screen.findByRole('button', { name: 'Archiviert · 1' }));

    expect(
      await screen.findByRole('link', { name: 'Alte Runde, 1 Partie, vorn Anna, 1 Sieg' }),
    ).toBeInTheDocument();
  });

  it('PO 26.11.2026: only draws so far: nobody leads yet', async () => {
    const { db } = renderWithApp(<StatisticsRoutes />, { path: '/statistik' });
    await seed(db, [match(17, { groupId: FRIENDS.id, winnerIds: [ANNA, BEN] })]);

    expect(
      await screen.findByRole('link', { name: 'Freunde, 1 Partie, noch kein Sieg' }),
    ).toBeInTheDocument();
  });

  it('PO 27.11.2026: equal wins are decided as on the page of the table', async () => {
    const clara = toPersonId('00000000-0000-4000-8000-0000000000a3');
    const trio = aGroup({
      id: toGroupId('00000000-0000-4000-8000-0000000000c5'),
      name: 'Zu dritt',
      members: [...FRIDAY.members, { personId: clara, groupColor: 'green', catanColor: 'white' }],
    });
    const { db } = renderWithApp(<StatisticsRoutes />, { path: '/statistik' });
    // Anna and Ben have one win each; Anna's draw with Clara puts her ahead, as on the page.
    await seed(db, [
      match(18, { groupId: trio.id, date: day('2026-11-01'), winnerIds: [ANNA] }),
      match(19, { groupId: trio.id, date: day('2026-11-08'), winnerIds: [BEN] }),
      match(20, { groupId: trio.id, date: day('2026-11-15'), winnerIds: [ANNA, clara] }),
    ]);
    await db.persons.add(aPerson({ id: clara, name: 'Clara' }));
    await db.groups.add(trio);

    expect(
      await screen.findByRole('link', { name: 'Zu dritt, 3 Partien, vorn Anna, 1 Sieg' }),
    ).toBeInTheDocument();
  });

  it('PO 27.11.2026: a table of a single game counts that game as its page does', async () => {
    const skat = aCustomGame({
      id: toGameId('00000000-0000-4000-8000-0000000000b2'),
      name: 'Skat',
      scoring: 'highest-wins',
    });
    const { db } = renderWithApp(<StatisticsRoutes />, { path: '/statistik' });
    // One win each; Anna's higher average points put her ahead, as in the ranking of Skat.
    await seed(db, [
      match(21, {
        groupId: FRIENDS.id,
        gameId: skat.id,
        date: day('2026-11-01'),
        winnerIds: [ANNA],
        scores: { [ANNA]: 50, [BEN]: 10 },
      }),
      match(22, {
        groupId: FRIENDS.id,
        gameId: skat.id,
        date: day('2026-11-08'),
        winnerIds: [BEN],
        scores: { [ANNA]: 40, [BEN]: 45 },
      }),
    ]);
    await db.games.add(skat);

    expect(
      await screen.findByRole('link', { name: 'Freunde, 2 Partien, vorn Anna, 1 Sieg' }),
    ).toBeInTheDocument();
  });

  it('without tables it says so', async () => {
    renderWithApp(<StatisticsRoutes />, { path: '/statistik' });

    expect(await screen.findByText('Noch keine Tische angelegt.')).toBeInTheDocument();
  });
});
