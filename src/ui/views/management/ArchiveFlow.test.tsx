import { aCustomGame, aGroup, aPerson, TEST_NOW } from '@tests/support/masterDataFakes';
import { OverviewRoutes } from '@tests/support/overviewRoutes';
import { renderWithApp } from '@tests/support/renderWithApp';
import { aMatch } from '@tests/support/resultFakes';
import { aStoredSession } from '@tests/support/sessionFakes';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { toGameId, toGroupId, toMatchId, toPersonId } from '@/core/model';
import { createScorePad, DEFAULT_SCORE_PAD_SETTINGS } from '@/core/scorepad';
import type { BoardBrainDb } from '@/infra/db/database';

const ANNA = toPersonId('00000000-0000-4000-8000-0000000000a1');
const BEN = toPersonId('00000000-0000-4000-8000-0000000000a2');
const CLARA = toPersonId('00000000-0000-4000-8000-0000000000a3');
const FRIDAY = toGroupId('00000000-0000-4000-8000-0000000000c1');
const HOLIDAY = toGroupId('00000000-0000-4000-8000-0000000000c2');
const SKYJO = toGameId('00000000-0000-4000-8000-0000000000b1');
const TABLE_PATH = `/verwaltung/gruppen/${FRIDAY}`;

async function seed(db: BoardBrainDb, matches = 2): Promise<void> {
  await db.persons.bulkAdd([
    aPerson({ id: ANNA, name: 'Anna' }),
    aPerson({ id: BEN, name: 'Ben' }),
    aPerson({ id: CLARA, name: 'Clara' }),
  ]);
  await db.games.add(aCustomGame({ id: SKYJO, name: 'Skyjo' }));
  await db.groups.add(aGroup({ id: FRIDAY, name: 'Freitag' }));
  for (let index = 1; index <= matches; index += 1) {
    await db.matches.add(
      aMatch({ id: toMatchId(`00000000-0000-4000-8000-0000000000d${String(index)}`) }),
    );
  }
}

function dialog(): HTMLElement {
  return screen.getByRole('alertdialog');
}

describe('US-VW-03 Archive and delete a table (design I5-B)', () => {
  it('AK-1: archiving asks, then the stripe shows; "Rückgängig" revives', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, { path: TABLE_PATH });
    await seed(db);

    await user.click(await screen.findByRole('button', { name: 'Archivieren' }));
    expect(within(dialog()).getByRole('heading', { name: '„Freitag“ archivieren?' })).toBeVisible();
    expect(dialog()).toHaveTextContent('Keine neuen Partien und Ergebnisse');
    await user.click(within(dialog()).getByRole('button', { name: 'Archivieren' }));

    const message = await screen.findByRole('status');
    expect(message).toHaveTextContent('„Freitag“ archiviert');
    expect(await screen.findByRole('button', { name: 'Wiederbeleben' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ergebnis eintragen' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Archivieren' })).not.toBeInTheDocument();
    expect((await db.groups.get(FRIDAY))?.archived).toBe(true);

    await user.click(within(message).getByRole('button', { name: 'Rückgängig' }));
    expect(await screen.findByText('Rückgängig gemacht')).toBeInTheDocument();
    expect((await db.groups.get(FRIDAY))?.archived).toBe(false);
    expect(await screen.findByRole('link', { name: 'Ergebnis eintragen' })).toBeInTheDocument();
  });

  it('AK-2: "Wiederbeleben" in the stripe revives at once, with "Rückgängig"', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, { path: TABLE_PATH });
    await seed(db);
    await db.groups.update(FRIDAY, { archived: true });

    await user.click(await screen.findByRole('button', { name: 'Wiederbeleben' }));

    expect(await screen.findByRole('status')).toHaveTextContent('„Freitag“ wiederbelebt');
    expect((await db.groups.get(FRIDAY))?.archived).toBe(false);
    expect(await screen.findByRole('button', { name: 'Archivieren' })).toBeInTheDocument();
  });

  it('AK-3, AK-4: deleting names the matches, goes back and offers the snapshot', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, { path: TABLE_PATH });
    await seed(db);

    await user.click(await screen.findByRole('button', { name: 'Tisch löschen' }));
    expect(dialog()).toHaveTextContent('Auch 2 Partien gehen verloren');
    expect(dialog()).toHaveTextContent('Personen bleiben');
    expect(dialog()).toHaveTextContent('Zurückholbar über Sicherungspunkt „Vor Löschen“');
    await user.click(within(dialog()).getByRole('button', { name: 'Tisch löschen' }));

    // Without a page before, deleting leads to the list of tables, never to "gibt es nicht".
    expect(await screen.findByRole('list', { name: 'Alle Tische' })).toBeInTheDocument();
    expect(screen.queryByText('Diesen Tisch gibt es nicht.')).not.toBeInTheDocument();
    const message = await screen.findByRole('status');
    expect(message).toHaveTextContent('„Freitag“ gelöscht');
    expect(await db.groups.count()).toBe(0);
    expect(await db.matches.count()).toBe(0);

    await user.click(within(message).getByRole('button', { name: 'Wiederherstellen' }));
    const sheet = await screen.findByRole('dialog');
    expect(within(sheet).getByText('Vor Löschen')).toBeInTheDocument();
    expect(await within(sheet).findByText('Tisch: Freitag')).toBeInTheDocument();
    await user.click(within(sheet).getByRole('button', { name: 'Wiederherstellen' }));

    expect(await screen.findByText(/^Stand von .* wiederhergestellt$/)).toBeInTheDocument();
    expect(await db.groups.count()).toBe(1);
    expect(await db.matches.count()).toBe(2);
  });

  it('AK-5: during its match the question shows the lock with "Beenden"', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, { path: TABLE_PATH });
    await seed(db);
    await db.session.put(aStoredSession({ groupId: FRIDAY }));

    await user.click(await screen.findByRole('button', { name: 'Tisch löschen' }));

    const question = await screen.findByRole('dialog', { name: '„Freitag“ löschen?' });
    expect(within(question).getByText('Partie läuft an diesem Tisch')).toBeInTheDocument();
    expect(
      within(question).queryByRole('button', { name: 'Tisch löschen' }),
    ).not.toBeInTheDocument();
    await user.click(within(question).getByRole('button', { name: 'Beenden' }));
    expect(await screen.findByRole('alertdialog', { name: /Partie beenden/ })).toBeInTheDocument();
  });

  it('US-VW-01 AK-4: an archived person stays among the members as she sits, she plays on', async () => {
    const { db } = renderWithApp(<OverviewRoutes />, { path: TABLE_PATH });
    await seed(db);
    await db.persons.update(ANNA, { archived: true });

    const members = await screen.findByRole('list', { name: 'Mitglieder' });
    await waitFor(() => {
      expect(
        within(members)
          .getAllByRole('link')
          .map((link) => link.textContent),
      ).toEqual([expect.stringContaining('Anna'), expect.stringContaining('Ben')]);
    });
    expect(screen.queryByRole('button', { name: /^Archiviert · / })).not.toBeInTheDocument();
  });

  it('US-VW-04 AK-6: a table bound to an archived game says so and takes no result', async () => {
    const { db } = renderWithApp(<OverviewRoutes />, { path: TABLE_PATH });
    await seed(db);
    await db.games.update(SKYJO, { archived: true });
    await db.groups.update(FRIDAY, { binding: { kind: 'game', gameId: SKYJO } });

    expect(await screen.findByText('„Skyjo“ ist archiviert')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ansehen' })).toHaveAttribute(
      'href',
      `/verwaltung/spiele/${SKYJO}`,
    );
    expect(screen.queryByRole('link', { name: 'Ergebnis eintragen' })).not.toBeInTheDocument();
  });
});

describe('US-VW-01 Archive and delete a person (design I5-B)', () => {
  it('AK-2: a person at a table cannot be deleted; "Stattdessen archivieren" archives', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, { path: `/verwaltung/personen/${ANNA}` });
    await seed(db);
    await db.groups.add(aGroup({ id: HOLIDAY, name: 'Urlaub', archived: true }));

    await user.click(await screen.findByRole('button', { name: 'Person löschen' }));
    expect(
      within(dialog()).getByRole('heading', { name: '„Anna“ lässt sich nicht löschen' }),
    ).toBeVisible();
    expect(dialog()).toHaveTextContent('Sitzt an 2 Tischen, auch archivierten');
    expect(within(dialog()).getByRole('link', { name: 'Freitag' })).toBeInTheDocument();
    expect(within(dialog()).getByRole('link', { name: 'Urlaub · archiviert' })).toBeInTheDocument();
    await user.click(within(dialog()).getByRole('button', { name: 'Stattdessen archivieren' }));

    expect(await screen.findByRole('status')).toHaveTextContent('„Anna“ archiviert');
    expect((await db.persons.get(ANNA))?.archived).toBe(true);
    expect(await screen.findByRole('button', { name: 'Wiederbeleben' })).toBeInTheDocument();
  });

  it('AK-3: a person at no table is deleted after the question', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, { path: `/verwaltung/personen/${CLARA}` });
    await seed(db);

    await user.click(await screen.findByRole('button', { name: 'Person löschen' }));
    expect(dialog()).toHaveTextContent('Sitzt an keinem Tisch');
    await user.click(within(dialog()).getByRole('button', { name: 'Person löschen' }));

    expect(await screen.findByRole('list', { name: 'Alle Personen' })).toBeInTheDocument();
    expect(await screen.findByRole('status')).toHaveTextContent('„Clara“ gelöscht');
    expect(await db.persons.get(CLARA)).toBeUndefined();
  });

  it('AK-4: archived tables of a person wait folded at the end', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, { path: `/verwaltung/personen/${ANNA}` });
    await seed(db);
    await db.groups.add(aGroup({ id: HOLIDAY, name: 'Urlaub', archived: true }));

    // The archived table is written last, so the page may show the list before it knows of it.
    const archived = await screen.findByRole('button', { name: 'Archiviert · 1' });
    const tables = screen.getByRole('list', { name: 'Tische' });
    expect(within(tables).getAllByRole('link')).toHaveLength(1);
    await user.click(archived);
    expect(
      within(screen.getByRole('list', { name: 'Archiviert' })).getByRole('link', {
        name: /Urlaub/,
      }),
    ).toBeInTheDocument();
  });
});

describe('US-VW-04 Archive and delete a custom game (design I5-B)', () => {
  const GAME_PATH = `/verwaltung/spiele/${SKYJO}`;

  it('AK-3: a game with results cannot be deleted, but archived', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, { path: GAME_PATH });
    await seed(db);

    await user.click(await screen.findByRole('button', { name: 'Spiel löschen' }));
    expect(dialog()).toHaveTextContent('Hat 2 Ergebnisse');
    await user.click(within(dialog()).getByRole('button', { name: 'Stattdessen archivieren' }));

    expect(await screen.findByRole('status')).toHaveTextContent('„Skyjo“ archiviert');
    expect((await db.games.get(SKYJO))?.archived).toBe(true);
  });

  it('AK-2: a game never played is deleted and the list shows no card of it', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, { path: GAME_PATH });
    await seed(db, 0);

    await user.click(await screen.findByRole('button', { name: 'Spiel löschen' }));
    expect(dialog()).toHaveTextContent('Noch nie gespielt, an keinem Tisch');
    await user.click(within(dialog()).getByRole('button', { name: 'Spiel löschen' }));

    expect(await screen.findByRole('list', { name: 'Spiele' })).toBeInTheDocument();
    expect(await screen.findByRole('status')).toHaveTextContent('„Skyjo“ gelöscht');
    expect(await db.games.get(SKYJO)).toBeUndefined();
  });

  it('AK-7: while a score pad of it runs, the question shows the lock', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, { path: GAME_PATH });
    await seed(db, 0);
    await db.scorePad.put(
      createScorePad({
        gameId: SKYJO,
        groupId: FRIDAY,
        participants: [ANNA, BEN],
        startedAt: TEST_NOW,
        settings: DEFAULT_SCORE_PAD_SETTINGS,
      }),
    );

    await user.click(await screen.findByRole('button', { name: 'Archivieren' }));

    expect(await screen.findByText('Notizblock läuft mit diesem Spiel')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Beenden' })).toBeInTheDocument();
  });

  it('C: the list shows archived games folded at the end, a search finds them', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, { path: '/verwaltung/spiele' });
    await seed(db, 0);
    await db.games.update(SKYJO, { archived: true });

    const fold = await screen.findByRole('button', { name: 'Archiviert · 1' });
    expect(fold).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('list', { name: 'Archiviert' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Spiele suchen' }));
    await user.type(screen.getByRole('searchbox'), 'sky');

    expect(fold).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('list', { name: 'Archiviert' })).toBeInTheDocument();
  });
});
