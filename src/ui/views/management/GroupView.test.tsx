import { aCustomGame, aGroup, aPerson, TEST_NOW } from '@tests/support/masterDataFakes';
import { OverviewRoutes } from '@tests/support/overviewRoutes';
import { renderWithApp } from '@tests/support/renderWithApp';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { toGroupId, toPersonId } from '@/core/model';
import { aStoredSession } from '@tests/support/sessionFakes';
import { SESSION_SCHEMA_VERSION } from '@/core/generation';
import {
  createScorePad,
  DEFAULT_SCORE_PAD_SETTINGS,
  SCORE_PAD_SCHEMA_VERSION,
} from '@/core/scorepad';
import { CATAN_DEFAULT_OPTIONS, CATAN_GAME_ID } from '@/games/catan';
import type { BoardBrainDb } from '@/infra/db/database';

const ANNA = toPersonId('00000000-0000-4000-8000-0000000000a1');
const BEN = toPersonId('00000000-0000-4000-8000-0000000000a2');
const FRIDAY = toGroupId('00000000-0000-4000-8000-0000000000c1');
const PATH = `/verwaltung/gruppen/${FRIDAY}`;

async function addAnnaAndBen(db: BoardBrainDb): Promise<void> {
  await db.persons.bulkAdd([
    aPerson({ id: ANNA, name: 'Anna' }),
    aPerson({ id: BEN, name: 'Ben' }),
  ]);
}

describe('US-VW-05 Persons and tables in the overview (table page)', () => {
  it('AK-3: shows name, binding, number, date and the members with their colours', async () => {
    const { db } = renderWithApp(<OverviewRoutes />, { path: PATH });
    await addAnnaAndBen(db);
    await db.groups.add(aGroup({ id: FRIDAY, name: 'Freitagsrunde' }));

    expect(
      await screen.findByRole('heading', { name: 'Freitagsrunde', level: 1 }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Alle Spiele').length).toBeGreaterThan(0);
    expect(screen.getByText('Personen')).toBeInTheDocument();
    expect(screen.getByText('angelegt am 07.10.2026')).toBeInTheDocument();
    // Design I3-C RT2: the members are the tab "Am Tisch", chosen when the page opens.
    expect(screen.getByRole('tab', { name: 'Am Tisch', selected: true })).toBeInTheDocument();
    const members = within(screen.getByRole('list', { name: 'Mitglieder' })).getAllByRole('link');
    expect(members.map((link) => link.textContent)).toEqual(['AAnnaRot', 'BBenBlau']);
  });

  it('AK-3: does not show Catan colours, only in the editor', async () => {
    const { db } = renderWithApp(<OverviewRoutes />, { path: PATH });
    await addAnnaAndBen(db);
    await db.groups.add(
      aGroup({
        id: FRIDAY,
        members: [
          { personId: ANNA, groupColor: 'yellow', catanColor: 'red' },
          { personId: BEN, groupColor: 'green', catanColor: 'white' },
        ],
      }),
    );

    expect(await screen.findByRole('link', { name: 'Anna, Gelb' })).toBeInTheDocument();
    expect(screen.queryByText('Rot')).not.toBeInTheDocument();
    expect(screen.queryByText('Weiß')).not.toBeInTheDocument();
  });

  it('AK-3: names the bound game as "Nur …" for Catan and custom games', async () => {
    const { db } = renderWithApp(<OverviewRoutes />, { path: PATH });
    await addAnnaAndBen(db);
    await db.games.add(aCustomGame({ name: 'Uno' }));
    await db.groups.add(
      aGroup({ id: FRIDAY, binding: { kind: 'game', gameId: aCustomGame().id } }),
    );

    expect((await screen.findAllByText('Nur Uno')).length).toBeGreaterThan(0);
    await db.groups.put(aGroup({ id: FRIDAY, binding: { kind: 'game', gameId: CATAN_GAME_ID } }));
    expect((await screen.findAllByText('Nur Catan')).length).toBeGreaterThan(0);
    await db.groups.put(aGroup({ id: FRIDAY, binding: { kind: 'global', excludesCatan: true } }));
    expect((await screen.findAllByText('Alle Spiele ohne Catan')).length).toBeGreaterThan(0);
  });

  it('AK-4: a member in the list opens the page of the person', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, { path: PATH });
    await addAnnaAndBen(db);
    await db.groups.add(aGroup({ id: FRIDAY, name: 'Freitagsrunde' }));

    const members = await screen.findByRole('list', { name: 'Mitglieder' });
    await user.click(within(members).getByRole('link', { name: /Ben/ }));

    expect(await screen.findByRole('heading', { name: 'Ben', level: 1 })).toBeInTheDocument();
  });

  it('AK-4: every seat at the big table opens the page of the person', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, { path: PATH });
    await addAnnaAndBen(db);
    await db.groups.add(aGroup({ id: FRIDAY, name: 'Freitagsrunde' }));

    const seat = await screen.findByRole('link', { name: 'Anna, Rot' });
    expect(seat).toHaveAttribute('href', `/verwaltung/personen/${ANNA}`);
    await user.click(seat);

    expect(await screen.findByRole('heading', { name: 'Anna', level: 1 })).toBeInTheDocument();
  });

  it('shows a hint for an address without a known table', async () => {
    renderWithApp(<OverviewRoutes />, { path: '/verwaltung/gruppen/unbekannt' });

    expect(await screen.findByText('Diesen Tisch gibt es nicht.')).toBeInTheDocument();
  });
});

describe('US-VW-02 Edit a table (table page)', () => {
  async function openEditor(): Promise<{
    user: ReturnType<typeof userEvent.setup>;
    db: BoardBrainDb;
  }> {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, { path: PATH });
    await addAnnaAndBen(db);
    await db.groups.add(aGroup({ id: FRIDAY, name: 'Freitagsrunde' }));
    await user.click(await screen.findByRole('link', { name: 'Bearbeiten' }));
    return { user, db };
  }

  it('AK-1, AK-2: opens the editor with the stored values and without a bench', async () => {
    await openEditor();

    const editor = await screen.findByRole('dialog', { name: 'Tisch bearbeiten' });
    expect(within(editor).getByLabelText('Name des Tisches')).toHaveValue('Freitagsrunde');
    expect(within(editor).getByText(/Wer am Tisch sitzt, bleibt fest/)).toBeInTheDocument();
    expect(within(editor).queryByRole('heading', { name: 'Wer spielt mit?' })).toBeNull();
    expect(within(editor).getByRole('button', { name: 'Änderungen speichern' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('AK-1: saves a new name and colours and closes the editor', async () => {
    const { user, db } = await openEditor();
    const editor = await screen.findByRole('dialog', { name: 'Tisch bearbeiten' });

    await user.clear(within(editor).getByLabelText('Name des Tisches'));
    await user.type(within(editor).getByLabelText('Name des Tisches'), 'Zu zweit');
    await user.click(within(editor).getByRole('button', { name: 'Gelb' }));
    await user.click(within(editor).getByRole('button', { name: 'Änderungen speichern' }));

    expect(await screen.findByRole('heading', { name: 'Zu zweit', level: 1 })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    const stored = await db.groups.get(FRIDAY);
    expect(stored?.name).toBe('Zu zweit');
    expect(stored?.members[0]?.groupColor).toBe('yellow');
  });

  it('AK-6: excluding Catan drops the Catan colours', async () => {
    const { user, db } = await openEditor();
    const editor = await screen.findByRole('dialog', { name: 'Tisch bearbeiten' });

    await user.click(within(editor).getByRole('switch', { name: /Catan ausschließen/ }));
    await user.click(within(editor).getByRole('button', { name: 'Änderungen speichern' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    const stored = await db.groups.get(FRIDAY);
    expect(stored?.binding).toEqual({ kind: 'global', excludesCatan: true });
    expect(stored?.members.every((member) => member.catanColor === undefined)).toBe(true);
  });

  it('a blank name shows an error while typing and blocks saving', async () => {
    const { user } = await openEditor();
    const editor = await screen.findByRole('dialog', { name: 'Tisch bearbeiten' });

    await user.clear(within(editor).getByLabelText('Name des Tisches'));

    expect(within(editor).getByRole('alert')).toHaveTextContent('Bitte gib einen Namen ein.');
    expect(within(editor).getByRole('button', { name: 'Änderungen speichern' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('closing with unsaved changes asks first', async () => {
    const { user } = await openEditor();
    const editor = await screen.findByRole('dialog', { name: 'Tisch bearbeiten' });
    await user.type(within(editor).getByLabelText('Name des Tisches'), '!');

    await user.click(within(editor).getByRole('button', { name: 'Schließen' }));

    expect(
      await screen.findByRole('alertdialog', { name: 'Änderungen verwerfen?' }),
    ).toHaveTextContent('Deine Änderungen an „Freitagsrunde“ sind noch nicht gespeichert.');
  });

  it('closing without changes goes back to the table page', async () => {
    const { user } = await openEditor();

    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Schließen' }),
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Freitagsrunde', level: 1 })).toBeInTheDocument();
  });
});

describe('US-VW-02 AK-5 The game of a table in a match (design I2-D, S1)', () => {
  it('is locked with a note; "Partie beenden" ends the match and frees the choice', async () => {
    const user = userEvent.setup();
    const { db, session } = renderWithApp(<OverviewRoutes />, { path: PATH });
    await addAnnaAndBen(db);
    await db.groups.add(aGroup({ id: FRIDAY, name: 'Freitagsrunde' }));
    const prepared = await session.prepare(FRIDAY);
    if (!prepared.ok) throw new Error(prepared.error);
    await session.start({
      groupId: FRIDAY,
      options: CATAN_DEFAULT_OPTIONS,
      colors: prepared.value.colors,
    });
    await user.click(await screen.findByRole('link', { name: 'Bearbeiten' }));
    const editor = await screen.findByRole('dialog', { name: 'Tisch bearbeiten' });

    expect(
      await within(editor).findByText('Partie läuft · Spiel bis zum Ende fest'),
    ).toBeInTheDocument();
    const allGames = within(editor).getByRole('button', { name: 'Alle Spiele' });
    expect(allGames).toBeDisabled();
    expect(within(editor).getByRole('switch', { name: /Catan ausschließen/ })).toBeDisabled();
    // Name and colours stay changeable during the match.
    expect(within(editor).getByLabelText('Name des Tisches')).toBeEnabled();

    await user.click(within(editor).getByRole('button', { name: 'Partie beenden' }));
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Beenden' }),
    );

    await waitFor(() => {
      expect(within(editor).getByRole('button', { name: 'Alle Spiele' })).toBeEnabled();
    });
    expect(within(editor).queryByText('Partie läuft · Spiel bis zum Ende fest')).toBeNull();
    expect(await db.session.count()).toBe(0);
  });
});

describe('K-11 The game of a table locked by a match of an unknown version (C-G-3, C-W-5)', () => {
  it('the lock shows right away, as the match still names its table', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, { path: PATH });
    await addAnnaAndBen(db);
    await db.groups.add(aGroup({ id: FRIDAY, name: 'Freitagsrunde' }));
    await db.session.put({
      ...aStoredSession({ groupId: FRIDAY }),
      schemaVersion: SESSION_SCHEMA_VERSION + 1,
    });
    await user.click(await screen.findByRole('link', { name: 'Bearbeiten' }));
    const editor = await screen.findByRole('dialog', { name: 'Tisch bearbeiten' });

    expect(
      await within(editor).findByText('Partie läuft · Spiel bis zum Ende fest'),
    ).toBeInTheDocument();
    const exclude = within(editor).getByRole('switch', { name: /Catan ausschließen/ });
    expect(exclude).toBeDisabled();

    await user.click(within(editor).getByRole('button', { name: 'Partie beenden' }));
    await user.click(
      within(screen.getByRole('alertdialog', { name: 'Partie beenden ohne Ergebnis?' })).getByRole(
        'button',
        { name: 'Beenden' },
      ),
    );

    await waitFor(() => {
      expect(within(editor).getByRole('switch', { name: /Catan ausschließen/ })).toBeEnabled();
    });
    expect(await db.session.count()).toBe(0);
  });
});

describe('FA-NB-02 The game of a table with a running score pad', () => {
  it('is locked with a note; "Partie beenden" asks as the score pad does and ends it', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, { path: PATH });
    await addAnnaAndBen(db);
    const game = aCustomGame();
    await db.games.add(game);
    await db.groups.add(aGroup({ id: FRIDAY, name: 'Freitagsrunde' }));
    await db.scorePad.put(
      createScorePad({
        gameId: game.id,
        groupId: FRIDAY,
        participants: [ANNA, BEN],
        startedAt: TEST_NOW,
        settings: DEFAULT_SCORE_PAD_SETTINGS,
      }),
    );
    await user.click(await screen.findByRole('link', { name: 'Bearbeiten' }));
    const editor = await screen.findByRole('dialog', { name: 'Tisch bearbeiten' });

    expect(
      await within(editor).findByText('Partie läuft · Spiel bis zum Ende fest'),
    ).toBeInTheDocument();
    expect(within(editor).getByRole('button', { name: 'Alle Spiele' })).toBeDisabled();

    await user.click(within(editor).getByRole('button', { name: 'Partie beenden' }));
    const question = screen.getByRole('alertdialog', { name: 'Notizblock beenden?' });
    expect(question).toHaveTextContent('Noch keine Runde eingetragen');
    await user.click(within(question).getByRole('button', { name: 'Beenden' }));

    await waitFor(() => {
      expect(within(editor).getByRole('button', { name: 'Alle Spiele' })).toBeEnabled();
    });
    expect(await db.scorePad.count()).toBe(0);
  });
});

describe('K-11 The game of a table locked by a score pad of an unknown version (C-G-3)', () => {
  it('saving shows the lock instead of a general error', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, { path: PATH });
    await addAnnaAndBen(db);
    const game = aCustomGame();
    await db.games.add(game);
    await db.groups.add(aGroup({ id: FRIDAY, name: 'Freitagsrunde' }));
    await db.scorePad.put({
      ...createScorePad({
        gameId: game.id,
        groupId: FRIDAY,
        participants: [ANNA, BEN],
        startedAt: TEST_NOW,
        settings: DEFAULT_SCORE_PAD_SETTINGS,
      }),
      schemaVersion: SCORE_PAD_SCHEMA_VERSION + 1,
    });
    await user.click(await screen.findByRole('link', { name: 'Bearbeiten' }));
    const editor = await screen.findByRole('dialog', { name: 'Tisch bearbeiten' });
    const exclude = within(editor).getByRole('switch', { name: /Catan ausschließen/ });
    expect(exclude).toBeEnabled();

    await user.click(exclude);
    await user.click(within(editor).getByRole('button', { name: 'Änderungen speichern' }));

    expect(
      await within(editor).findByText('Partie läuft · Spiel bis zum Ende fest'),
    ).toBeInTheDocument();
    // The game goes back to the stored one and stays fixed; no general error.
    expect(exclude).toHaveAttribute('aria-checked', 'false');
    expect(exclude).toBeDisabled();
    expect(within(editor).queryByText(/konnten nicht gespeichert werden/)).toBeNull();
  });
});

describe('US-VW-02 AK-1 Unique table names when editing', () => {
  it('the name of another table is an error while typing; its own name is not', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, { path: PATH });
    await addAnnaAndBen(db);
    await db.groups.bulkAdd([
      aGroup({ id: FRIDAY, name: 'Freitagsrunde' }),
      aGroup({ id: toGroupId('00000000-0000-4000-8000-0000000000c9'), name: 'Familie' }),
    ]);
    await user.click(await screen.findByRole('link', { name: 'Bearbeiten' }));
    const editor = await screen.findByRole('dialog', { name: 'Tisch bearbeiten' });
    const field = within(editor).getByLabelText('Name des Tisches');

    await user.clear(field);
    await user.type(field, 'familie');
    expect(within(editor).getByRole('alert')).toHaveTextContent(
      'Es gibt bereits einen Tisch namens „familie“.',
    );
    expect(within(editor).getByRole('button', { name: 'Änderungen speichern' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );

    await user.clear(field);
    await user.type(field, 'FREITAGSRUNDE');
    expect(within(editor).queryByRole('alert')).not.toBeInTheDocument();
    expect(within(editor).getByRole('button', { name: 'Änderungen speichern' })).toHaveAttribute(
      'aria-disabled',
      'false',
    );
  });
});
