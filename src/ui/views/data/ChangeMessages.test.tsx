import { aCustomGame, aGroup, aPerson } from '@tests/support/masterDataFakes';
import { OverviewRoutes } from '@tests/support/overviewRoutes';
import { renderWithApp } from '@tests/support/renderWithApp';
import { aMatch } from '@tests/support/resultFakes';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { toGameId, toPersonId } from '@/core/model';
import { assert } from '@/core/shared';
import type { BoardBrainDb } from '@/infra/db/database';
import { ResultDetailView } from '@/ui/views/management/ResultDetailView';
import { ResultEditView } from '@/ui/views/result/ResultView';

const ANNA = toPersonId('00000000-0000-4000-8000-0000000000a1');
const BEN = toPersonId('00000000-0000-4000-8000-0000000000a2');
const UNO = toGameId('00000000-0000-4000-8000-0000000000b1');
const TABLE = aGroup({ name: 'Freitagsrunde' });

async function seedPersonsAndTable(db: BoardBrainDb): Promise<void> {
  await db.persons.bulkAdd([
    aPerson({ id: ANNA, name: 'Anna' }),
    aPerson({ id: BEN, name: 'Ben' }),
  ]);
  await db.groups.add(TABLE);
}

describe('I5-C Confirmations after deleting', () => {
  it('US-ER-05: deleting a result says so and offers its snapshot "Vor Löschen"', async () => {
    const user = userEvent.setup();
    const uno = aMatch({ gameId: UNO, winnerIds: [BEN] });
    const { db } = renderWithApp(<OverviewRoutes />, {
      path: `/verwaltung/gruppen/${TABLE.id}/ergebnisse/${uno.id}`,
    });
    await seedPersonsAndTable(db);
    await db.games.add(aCustomGame({ id: UNO, name: 'Uno' }));
    await db.matches.add(uno);

    await user.click(await screen.findByRole('button', { name: 'Ergebnis löschen' }));
    const question = await screen.findByRole('alertdialog', { name: 'Ergebnis löschen?' });
    // Like every question before deleting (design I5-B T2).
    expect(question).toHaveTextContent('Zurückholbar über Sicherungspunkt „Vor Löschen“');
    await user.click(within(question).getByRole('button', { name: 'Löschen' }));

    const message = await screen.findByRole('status');
    expect(message).toHaveTextContent('Ergebnis gelöscht');
    expect(await db.matches.count()).toBe(0);
    await user.click(within(message).getByRole('button', { name: 'Wiederherstellen' }));
    const sheet = await screen.findByRole('dialog');
    expect(within(sheet).getByText('Vor Löschen')).toBeInTheDocument();
    // The button comes once the sheet has compared the snapshot with today.
    await user.click(await within(sheet).findByRole('button', { name: 'Wiederherstellen' }));

    expect(await screen.findByText(/^Stand von .* wiederhergestellt$/)).toBeInTheDocument();
    expect(await db.matches.count()).toBe(1);
  });
});

describe('I5-C Confirmations after changing', () => {
  it('US-VW-06: renaming a person says so, without a button', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, { path: `/verwaltung/personen/${ANNA}` });
    await seedPersonsAndTable(db);

    await user.click(await screen.findByRole('button', { name: 'Umbenennen' }));
    await user.clear(screen.getByLabelText('Neuer Name'));
    await user.type(screen.getByLabelText('Neuer Name'), ' Annika ');
    await user.click(screen.getByRole('button', { name: 'Speichern' }));

    const message = await screen.findByRole('status');
    expect(message).toHaveTextContent('„Annika“ geändert');
    expect(within(message).queryByRole('button')).not.toBeInTheDocument();
  });

  it('US-VW-02: changing a table says so with its new name, without a button', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, {
      path: `/verwaltung/gruppen/${TABLE.id}/bearbeiten`,
    });
    await seedPersonsAndTable(db);

    const editor = await screen.findByRole('dialog', { name: 'Tisch bearbeiten' });
    await user.clear(within(editor).getByLabelText('Name des Tisches'));
    await user.type(within(editor).getByLabelText('Name des Tisches'), 'Zu zweit');
    await user.click(within(editor).getByRole('button', { name: 'Änderungen speichern' }));

    const message = await screen.findByRole('status');
    expect(message).toHaveTextContent('„Zu zweit“ geändert');
    expect(within(message).queryByRole('button')).not.toBeInTheDocument();
  });

  it('a new game shows up in the list without a message', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, { path: '/verwaltung/spiele/neu' });

    await user.type(await screen.findByRole('textbox', { name: 'Name des Spiels' }), 'Wizard');
    await user.click(screen.getByRole('button', { name: 'Spiel anlegen' }));

    expect(await screen.findByRole('link', { name: /Wizard/ })).toBeInTheDocument();
    expect(await db.games.count()).toBe(1);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('US-VW-07: renaming a game says so, without a button', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, {
      path: `/verwaltung/spiele/${UNO}/bearbeiten`,
    });
    await db.games.add(aCustomGame({ id: UNO, name: 'Unno' }));

    const field = await screen.findByRole('textbox', { name: 'Name des Spiels' });
    await user.clear(field);
    await user.type(field, 'Uno');
    await user.click(screen.getByRole('button', { name: 'Änderungen speichern' }));

    const message = await screen.findByRole('status');
    expect(message).toHaveTextContent('„Uno“ geändert');
    expect(within(message).queryByRole('button')).not.toBeInTheDocument();
  });

  it('US-VW-07 AK-3: new winners after turning the points offer the snapshot "Vor Bearbeiten"', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<OverviewRoutes />, {
      path: `/verwaltung/spiele/${UNO}/bearbeiten`,
    });
    const [anna, ben] = aGroup().members.map((member) => member.personId);
    assert(anna !== undefined && ben !== undefined, 'the table has two members');
    await db.games.add(aCustomGame({ id: UNO, name: 'Skyjo', scoring: 'lowest-wins' }));
    await db.groups.add(aGroup());
    await db.matches.add(
      aMatch({ gameId: UNO, winnerIds: [anna], scores: { [anna]: 3, [ben]: 5 } }),
    );

    await user.click(await screen.findByRole('radio', { name: /Meiste Punkte gewinnen/ }));
    await user.click(screen.getByRole('button', { name: 'Änderungen speichern' }));
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Umkehren' }),
    );

    const message = await screen.findByRole('status');
    expect(message).toHaveTextContent('„Skyjo“ geändert');
    await user.click(within(message).getByRole('button', { name: 'Wiederherstellen' }));
    expect(
      within(await screen.findByRole('dialog')).getByText('Vor Bearbeiten'),
    ).toBeInTheDocument();
  });

  it('US-ER-05: changing a result says so and offers its snapshot "Vor Bearbeiten"', async () => {
    const user = userEvent.setup();
    const skyjo = aCustomGame({ id: UNO, name: 'Skyjo', scoring: 'lowest-wins' });
    const rounds = [
      { [ANNA]: 12, [BEN]: 25 },
      { [ANNA]: 8, [BEN]: -30 },
    ];
    const match = aMatch({
      gameId: skyjo.id,
      winnerIds: [BEN],
      scores: { [ANNA]: 20, [BEN]: -5 },
      rounds,
    });
    const page = `/verwaltung/gruppen/${TABLE.id}/ergebnisse/${match.id}`;
    const { db, router } = renderWithApp(<p />, {
      routes: [
        { path: '/', element: <p>start</p> },
        { path: '/verwaltung/gruppen/:groupId/ergebnisse/:matchId', element: <ResultDetailView /> },
        {
          path: '/verwaltung/gruppen/:groupId/ergebnisse/:matchId/bearbeiten',
          element: <ResultEditView />,
        },
      ],
    });
    await seedPersonsAndTable(db);
    await db.games.add(skyjo);
    await db.matches.add(match);
    await router.navigate(page);
    await router.navigate(`${page}/bearbeiten`);

    await user.click(await screen.findByRole('button', { name: 'Runde 2, Ben: Stand -5, ändern' }));
    const field = screen.getByRole('textbox', { name: /, Runde \d+ ändern/ });
    await user.clear(field);
    await user.type(field, '30{Enter}');
    await user.click(screen.getByRole('button', { name: 'Änderungen speichern' }));
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Speichern' }),
    );

    const message = await screen.findByRole('status');
    expect(message).toHaveTextContent('Ergebnis geändert');
    await user.click(within(message).getByRole('button', { name: 'Wiederherstellen' }));
    expect(
      within(await screen.findByRole('dialog')).getByText('Vor Bearbeiten'),
    ).toBeInTheDocument();
  });
});
