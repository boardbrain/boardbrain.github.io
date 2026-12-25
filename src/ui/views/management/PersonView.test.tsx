import { aCustomGame, aGroup, aPerson } from '@tests/support/masterDataFakes';
import { OverviewRoutes } from '@tests/support/overviewRoutes';
import { renderWithApp } from '@tests/support/renderWithApp';
import { aMatch } from '@tests/support/resultFakes';
import { screen, waitFor, within } from '@testing-library/react';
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

const ANNA = toPersonId('00000000-0000-4000-8000-0000000000a1');
const BEN = toPersonId('00000000-0000-4000-8000-0000000000a2');
const ZOE = toPersonId('00000000-0000-4000-8000-0000000000a3');
const FRIDAY = toGroupId('00000000-0000-4000-8000-0000000000c1');

async function addAnnaAndBen(db: BoardBrainDb): Promise<void> {
  await db.persons.bulkAdd([
    aPerson({ id: ANNA, name: 'Anna' }),
    aPerson({ id: BEN, name: 'Ben' }),
  ]);
}

function rowNames(): string[] {
  return within(screen.getByRole('list', { name: 'Tische' }))
    .getAllByRole('link')
    .map((link) => link.querySelector('strong')?.textContent ?? '');
}

describe('US-VW-05 Persons and tables in the overview (person page)', () => {
  it('AK-2: shows name, date, numbers and the tables of the person with her colour', async () => {
    const { db } = renderWithApp(<OverviewRoutes />, { path: `/verwaltung/personen/${ANNA}` });
    await addAnnaAndBen(db);
    await db.groups.add(aGroup({ id: FRIDAY, name: 'Freitagsrunde' }));

    expect(await screen.findByRole('heading', { name: 'Anna', level: 1 })).toBeInTheDocument();
    expect(screen.getByText('dabei seit 07.10.2026')).toBeInTheDocument();
    // The table is written after the person, so the page may show her without it for a moment.
    expect(await screen.findByText('Tisch')).toBeInTheDocument();
    expect(screen.getByText('Mitspieler')).toBeInTheDocument();
    const row = within(screen.getByRole('list', { name: 'Tische' })).getByRole('link');
    expect(row).toHaveTextContent('Freitagsrunde');
    // Group colour only; the Catan colour of the member is not shown (PO decision I1-E).
    expect(row).toHaveTextContent('Alle Spiele · Rot');
  });

  it('AK-2: says that a person without tables sits at none', async () => {
    const { db } = renderWithApp(<OverviewRoutes />, { path: `/verwaltung/personen/${ZOE}` });
    await db.persons.add(aPerson({ id: ZOE, name: 'Zoe' }));

    expect(await screen.findByText('Zoe sitzt noch an keinem Tisch.')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Tische' })).toHaveAttribute('aria-selected', 'true');
  });

  it('AK-3: a table of the person opens the table page', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, { path: `/verwaltung/personen/${ANNA}` });
    await addAnnaAndBen(db);
    await db.groups.add(aGroup({ id: FRIDAY, name: 'Freitagsrunde' }));

    await user.click(await screen.findByRole('link', { name: /Freitagsrunde/ }));

    expect(
      await screen.findByRole('heading', { name: 'Freitagsrunde', level: 1 }),
    ).toBeInTheDocument();
  });

  it('collapses seven or more tables to six and shows all on request', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, { path: `/verwaltung/personen/${ANNA}` });
    await addAnnaAndBen(db);
    await db.groups.bulkAdd(
      Array.from({ length: 7 }, (_, index) =>
        aGroup({
          id: toGroupId(`00000000-0000-4000-8000-0000000000d${String(index)}`),
          name: `Tisch ${String(index)}`,
        }),
      ),
    );

    const more = await screen.findByRole('button', { name: 'Alle 7 anzeigen ▾' });
    expect(rowNames()).toHaveLength(6);
    await user.click(more);

    expect(rowNames()).toHaveLength(7);
    await user.click(screen.getByRole('button', { name: 'Weniger ▴' }));
    expect(rowNames()).toHaveLength(6);
  });

  it('shows a hint for an address without a valid or known person', async () => {
    renderWithApp(<OverviewRoutes />, { path: '/verwaltung/personen/unbekannt' });

    expect(await screen.findByText('Diese Person gibt es nicht.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Zurück' })).toBeInTheDocument();
  });

  it('shows a hint for a valid id without a person', async () => {
    renderWithApp(<OverviewRoutes />, { path: `/verwaltung/personen/${ZOE}` });

    expect(await screen.findByText('Diese Person gibt es nicht.')).toBeInTheDocument();
  });
});

describe('US-VW-06 Rename a person (person page)', () => {
  async function startRenaming(): Promise<{
    user: ReturnType<typeof userEvent.setup>;
    db: BoardBrainDb;
  }> {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, { path: `/verwaltung/personen/${ANNA}` });
    await addAnnaAndBen(db);
    await db.persons.add(aPerson({ id: ZOE, name: 'Zoe' }));
    await db.groups.add(aGroup({ id: FRIDAY, name: 'Freitagsrunde' }));
    await user.click(await screen.findByRole('button', { name: 'Umbenennen' }));
    return { user, db };
  }

  it('AK-1: the field replaces the profile and saves the new name', async () => {
    const { user, db } = await startRenaming();
    const field = screen.getByLabelText('Neuer Name');
    expect(field).toHaveValue('Anna');
    expect(screen.queryByText('dabei seit 07.10.2026')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Speichern' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );

    await user.clear(field);
    await user.type(field, ' Annika ');
    await user.click(screen.getByRole('button', { name: 'Speichern' }));

    expect(await screen.findByRole('heading', { name: 'Annika', level: 1 })).toBeInTheDocument();
    // The live query may show the name a moment before the form closes.
    await waitFor(() => {
      expect(screen.queryByLabelText('Neuer Name')).not.toBeInTheDocument();
    });
    expect((await db.persons.get(ANNA))?.name).toBe('Annika');
  });

  it.each([
    ['a member of her table', 'BEN'],
    ['a person without a common table', 'zoe'],
  ])('AK-2: the name of %s is an error while typing', async (_case, name) => {
    const { user, db } = await startRenaming();

    await user.clear(screen.getByLabelText('Neuer Name'));
    await user.type(screen.getByLabelText('Neuer Name'), name);

    expect(screen.getByRole('alert')).toHaveTextContent(
      `Es gibt bereits eine Person namens „${name}“. Bitte wähle einen anderen Namen.`,
    );
    expect(screen.getByRole('button', { name: 'Speichern' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect((await db.persons.get(ANNA))?.name).toBe('Anna');
  });

  it('a blank name shows an error while typing and blocks saving', async () => {
    const { user } = await startRenaming();

    await user.clear(screen.getByLabelText('Neuer Name'));
    await user.type(screen.getByLabelText('Neuer Name'), '  ');

    expect(screen.getByRole('alert')).toHaveTextContent('Bitte gib einen Namen ein.');
    expect(screen.getByRole('button', { name: 'Speichern' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('cancelling keeps the old name without asking', async () => {
    const { user, db } = await startRenaming();

    await user.type(screen.getByLabelText('Neuer Name'), 'x');
    await user.click(screen.getByRole('button', { name: 'Abbrechen' }));

    expect(screen.queryByLabelText('Neuer Name')).not.toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect((await db.persons.get(ANNA))?.name).toBe('Anna');
  });

  it('Escape cancels as well', async () => {
    const { user } = await startRenaming();

    await user.type(screen.getByLabelText('Neuer Name'), 'x{Escape}');

    expect(screen.queryByLabelText('Neuer Name')).not.toBeInTheDocument();
  });

  it('leaving with an unsaved name asks first', async () => {
    const { user } = await startRenaming();
    await user.type(screen.getByLabelText('Neuer Name'), 'x');

    await user.click(screen.getByRole('link', { name: /Freitagsrunde/ }));
    const question = await screen.findByRole('alertdialog', { name: 'Änderungen verwerfen?' });
    expect(question).toHaveTextContent('Der neue Name „Annax“ ist noch nicht gespeichert.');
    await user.click(within(question).getByRole('button', { name: 'Weiter bearbeiten' }));
    expect(screen.getByLabelText('Neuer Name')).toHaveValue('Annax');

    await user.click(screen.getByRole('link', { name: /Freitagsrunde/ }));
    await user.click(await screen.findByRole('button', { name: 'Verwerfen' }));
    expect(
      await screen.findByRole('heading', { name: 'Freitagsrunde', level: 1 }),
    ).toBeInTheDocument();
  });
});

describe('US-VW-09 Matches of a person (design I3-E2)', () => {
  const CLARA = toPersonId('00000000-0000-4000-8000-0000000000a4');
  const FAMILY = aGroup({
    id: toGroupId('00000000-0000-4000-8000-0000000000c2'),
    name: 'Familie Weber',
    members: [
      { personId: ANNA, groupColor: 'yellow' },
      { personId: CLARA, groupColor: 'green' },
    ],
  });
  const EMPTY = aGroup({
    id: toGroupId('00000000-0000-4000-8000-0000000000c3'),
    name: 'Neue Runde',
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

  // Friday: Anna wins Uno once, draws once with Ben, Ben wins once. Family: Clara wins a Catan
  // match, Anna is second of two.
  const MATCHES = [
    match(11, { date: day('2026-11-13'), time: at('20:00'), winnerIds: [ANNA] }),
    match(12, { date: day('2026-11-14'), winnerIds: [ANNA, BEN] }),
    match(13, { date: day('2026-11-20'), time: at('21:15'), winnerIds: [BEN] }),
    match(14, {
      groupId: FAMILY.id,
      gameId: CATAN_GAME_ID,
      date: day('2026-11-21'),
      time: at('19:30'),
      winnerIds: [CLARA],
      scores: { [ANNA]: 7, [CLARA]: 10 },
    }),
  ];

  async function seed(db: BoardBrainDb, matches: readonly Match[] = MATCHES): Promise<void> {
    await addAnnaAndBen(db);
    await db.persons.add(aPerson({ id: CLARA, name: 'Clara' }));
    await db.games.add(aCustomGame());
    await db.groups.bulkAdd([aGroup({ id: FRIDAY, name: 'Freitagsrunde' }), FAMILY, EMPTY]);
    await db.matches.bulkAdd([...matches]);
  }

  it('AK-1: opens on "Tische" and switches to "Ergebnisse"', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, { path: `/verwaltung/personen/${ANNA}` });
    await seed(db);

    const tables = await screen.findByRole('tab', { name: 'Tische' });
    expect(tables).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('button', { name: 'Umbenennen' })).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Ergebnisse' }));

    expect(screen.getByRole('tab', { name: 'Ergebnisse' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(await screen.findAllByRole('link', { name: /gewinnt|Unentschieden/u })).toHaveLength(4);
  });

  it('AK-1: the address opens "Ergebnisse" directly', async () => {
    const { db } = renderWithApp(<OverviewRoutes />, {
      path: `/verwaltung/personen/${ANNA}?reiter=ergebnisse`,
    });
    await seed(db);

    expect(await screen.findByRole('tab', { name: 'Ergebnisse' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('AK-2: every table with matches shows her rank by wins and her wins', async () => {
    const { db } = renderWithApp(<OverviewRoutes />, { path: `/verwaltung/personen/${ANNA}` });
    await seed(db);

    const friday = await screen.findByRole('link', { name: /Freitagsrunde/u });
    await waitFor(() => {
      expect(friday).toHaveTextContent('Platz 1');
    });
    expect(friday).toHaveTextContent('1 Sieg');
    const family = screen.getByRole('link', { name: /Familie Weber/u });
    expect(family).toHaveTextContent('Platz 2');
    expect(family).toHaveTextContent('0 Siege');
    // A table without matches shows no rank.
    expect(screen.getByRole('link', { name: /Neue Runde/u })).not.toHaveTextContent('Platz');
  });

  it('AK-3: lists her matches of all tables with her result, time and table', async () => {
    const { db } = renderWithApp(<OverviewRoutes />, {
      path: `/verwaltung/personen/${ANNA}?reiter=ergebnisse`,
    });
    await seed(db);

    const rows = await screen.findAllByRole('link', { name: /gewinnt|Unentschieden/u });
    expect(rows.map((row) => row.getAttribute('aria-label'))).toEqual([
      'Platz 2: Catan, 19:30, Familie Weber, Clara gewinnt',
      'Uno, 21:15, Freitagsrunde, Ben gewinnt',
      'Unentschieden: Uno, Freitagsrunde, Unentschieden: Anna und Ben',
      'Sieg: Uno, 20:00, Freitagsrunde, Anna gewinnt',
    ]);
    expect(rows[0]).toHaveTextContent('Platz 2 · 19:30 · Familie Weber');
    expect(rows[2]).toHaveTextContent('Unentschieden · Freitagsrunde');
  });

  it('AK-4: the search keeps matches whose game, table or persons fit', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, {
      path: `/verwaltung/personen/${ANNA}?reiter=ergebnisse`,
    });
    await seed(db);

    await user.click(await screen.findByRole('button', { name: 'Partien suchen' }));
    await user.type(screen.getByLabelText('Spiel, Tisch oder Person suchen'), 'weber');
    expect(screen.getAllByRole('link', { name: /gewinnt|Unentschieden/u })).toHaveLength(1);

    await user.clear(screen.getByLabelText('Spiel, Tisch oder Person suchen'));
    await user.type(screen.getByLabelText('Spiel, Tisch oder Person suchen'), 'Skat');
    expect(screen.getByText('Keine Partie gefunden für „Skat“.')).toBeInTheDocument();
  });

  it('AK-4: the search is only on "Ergebnisse"', async () => {
    const { db } = renderWithApp(<OverviewRoutes />, { path: `/verwaltung/personen/${ANNA}` });
    await seed(db);

    await screen.findByRole('link', { name: /Freitagsrunde/u });
    expect(screen.queryByRole('button', { name: 'Partien suchen' })).not.toBeInTheDocument();
  });

  it('AK-5: without matches the list says so, and a new match shows at once', async () => {
    const { db } = renderWithApp(<OverviewRoutes />, {
      path: `/verwaltung/personen/${ANNA}?reiter=ergebnisse`,
    });
    await seed(db, []);

    expect(await screen.findByText('Noch keine Ergebnisse')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Partien suchen' })).not.toBeInTheDocument();
    await db.matches.add(MATCHES[0] ?? aMatch());

    expect(
      await screen.findByRole('link', { name: 'Sieg: Uno, 20:00, Freitagsrunde, Anna gewinnt' }),
    ).toBeInTheDocument();
  });
});
