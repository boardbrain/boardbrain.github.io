import { RecordingDelivery } from '@tests/support/deliveryFakes';
import { aGroup } from '@tests/support/masterDataFakes';
import { renderWithApp } from '@tests/support/renderWithApp';
import { aStoredSession } from '@tests/support/sessionFakes';
import { aBuild, FakeChannel } from '@tests/support/updateFakes';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { createScorePad, DEFAULT_SCORE_PAD_SETTINGS } from '@/core/scorepad';
import { toGameId, toPersonId } from '@/core/model';
import { StartView } from './StartView';

const TITLE = 'Update 0.4.a → 0.4.b';

function offering(): FakeChannel {
  return new FakeChannel({ active: aBuild('a'), latest: aBuild('b'), rollback: null });
}

async function openSheet(user: ReturnType<typeof userEvent.setup>): Promise<HTMLElement> {
  await user.click(await screen.findByRole('button', { name: 'Aktualisieren' }));
  return screen.findByRole('dialog', { name: TITLE });
}

describe('US-UP-01 the hint on a new version (design I4-D B1)', () => {
  it('AK-1: shows "Neue Version" with "Aktualisieren" while a newer build waits', async () => {
    renderWithApp(<StartView />, { updateChannel: offering() });

    expect(await screen.findByText('Neue Version')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Aktualisieren' })).toBeInTheDocument();
  });

  it('AK-1: shows nothing without a newer build', async () => {
    renderWithApp(<StartView />);

    await screen.findByRole('link', { name: 'Partie' });
    expect(screen.queryByText('Neue Version')).toBeNull();
  });

  it('AK-1: appears once the service worker reports a new build', async () => {
    const channel = new FakeChannel({ active: aBuild('a'), latest: aBuild('a'), rollback: null });
    renderWithApp(<StartView />, { updateChannel: channel });
    await screen.findByRole('link', { name: 'Partie' });
    expect(screen.queryByText('Neue Version')).toBeNull();

    channel.reported = { active: aBuild('a'), latest: aBuild('b'), rollback: null };
    channel.announce();

    expect(await screen.findByText('Neue Version')).toBeInTheDocument();
  });

  it('AK-2: during a match the hint says to end it first and offers no update', async () => {
    const { db } = renderWithApp(<StartView />, { updateChannel: offering() });
    await db.groups.add(aGroup());
    await db.session.put(aStoredSession({ groupId: aGroup().id }));

    expect(await screen.findByText(`Catan · ${aGroup().name}`)).toBeInTheDocument();
    expect(await screen.findByText('Zum Aktualisieren Partie beenden')).toBeInTheDocument();
    expect(screen.getByText('Neue Version')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Aktualisieren' })).toBeNull();
  });

  it('AK-2: after the end of the match the hint offers the update again', async () => {
    const { db } = renderWithApp(<StartView />, { updateChannel: offering() });
    await db.groups.add(aGroup());
    await db.session.put(aStoredSession({ groupId: aGroup().id }));
    expect(await screen.findByText('Zum Aktualisieren Partie beenden')).toBeInTheDocument();

    await db.session.clear();

    expect(await screen.findByRole('button', { name: 'Aktualisieren' })).toBeInTheDocument();
    expect(screen.queryByText('Zum Aktualisieren Partie beenden')).toBeNull();
  });

  it('AK-2: during a score pad the hint says to end it first', async () => {
    const { db } = renderWithApp(<StartView />, { updateChannel: offering() });
    await db.scorePad.put(
      createScorePad({
        gameId: toGameId('00000000-0000-4000-8000-0000000000b1'),
        groupId: aGroup().id,
        participants: [toPersonId('00000000-0000-4000-8000-0000000000a1')],
        startedAt: '2026-12-05T18:00:00.000Z',
        settings: DEFAULT_SCORE_PAD_SETTINGS,
      }),
    );

    await waitFor(() => {
      expect(screen.getByRole('link', { name: /Notizblock/ })).toHaveAttribute(
        'href',
        '/notizblock',
      );
    });
    expect(await screen.findByText('Zum Aktualisieren Notizblock beenden')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Aktualisieren' })).toBeNull();
  });
});

describe('US-UP-02 the sheet before an update (design I4-D D1, W1, A1)', () => {
  it('AK-1, AK-2: names the versions, the last backup and the three ways', async () => {
    const user = userEvent.setup();
    renderWithApp(<StartView />, { updateChannel: offering() });

    const sheet = await openSheet(user);

    expect(within(sheet).getByText('Letztes Backup')).toBeInTheDocument();
    expect(within(sheet).getByText('noch nie')).toBeInTheDocument();
    expect(within(sheet).getByText('Ergebnisse')).toBeInTheDocument();
    expect(
      within(sheet).getByText('Sicherungspunkt wird vorher angelegt · Daten bleiben erhalten'),
    ).toBeInTheDocument();
    expect(
      within(sheet)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(
      expect.arrayContaining([
        'Mit Backup aktualisieren',
        'Ohne Backup aktualisieren',
        'Abbrechen',
      ]),
    );
  });

  it('AK-5: "Abbrechen" closes the sheet; the hint stays', async () => {
    const user = userEvent.setup();
    const channel = offering();
    renderWithApp(<StartView />, { updateChannel: channel });
    const sheet = await openSheet(user);

    await user.click(within(sheet).getByRole('button', { name: 'Abbrechen' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    expect(screen.getByText('Neue Version')).toBeInTheDocument();
    expect(channel.calls).toEqual([]);
  });

  it('AK-3, AK-4: without backup takes the snapshot "Vor Update", switches and loads anew', async () => {
    const user = userEvent.setup();
    const channel = offering();
    const { db } = renderWithApp(<StartView />, { updateChannel: channel });
    const sheet = await openSheet(user);

    await user.click(within(sheet).getByRole('button', { name: 'Ohne Backup aktualisieren' }));

    await waitFor(() => {
      expect(channel.calls).toEqual(['switch boardbrain-build-b', 'reload']);
    });
    expect((await db.snapshots.toArray()).map((snapshot) => snapshot.reason)).toEqual([
      'before-update',
    ]);
    // The circle takes the place of the buttons; nothing closes the sheet meanwhile.
    expect(within(sheet).getByRole('status')).toHaveTextContent('Wird aktualisiert');
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name: TITLE })).toBeInTheDocument();
  });

  it('AK-2: with backup saves the whole data first, then updates', async () => {
    const user = userEvent.setup();
    const channel = offering();
    const delivery = new RecordingDelivery();
    renderWithApp(<StartView />, { updateChannel: channel, delivery });
    const sheet = await openSheet(user);

    await user.click(within(sheet).getByRole('button', { name: 'Mit Backup aktualisieren' }));

    await waitFor(() => {
      expect(channel.calls).toEqual(['switch boardbrain-build-b', 'reload']);
    });
    expect(delivery.delivered.map((delivered) => delivered.mode)).toEqual(['save']);
  });

  it('H2 A: a backup not made stops the update; the sheet tells so and stays', async () => {
    const user = userEvent.setup();
    const channel = offering();
    renderWithApp(<StartView />, {
      updateChannel: channel,
      delivery: new RecordingDelivery(true, 'cancelled'),
    });
    const sheet = await openSheet(user);

    await user.click(within(sheet).getByRole('button', { name: 'Mit Backup aktualisieren' }));

    expect(await within(sheet).findByRole('alert')).toHaveTextContent(
      'Backup nicht erstellt · kein Update',
    );
    expect(channel.calls).toEqual([]);
    expect(within(sheet).getByRole('button', { name: 'Ohne Backup aktualisieren' })).toBeVisible();
  });

  it('R3: a failed snapshot offers "Trotzdem aktualisieren"', async () => {
    const user = userEvent.setup();
    const channel = offering();
    const { db } = renderWithApp(<StartView />, { updateChannel: channel });
    db.snapshots.hook('creating', () => {
      throw new Error('disk full');
    });
    const sheet = await openSheet(user);

    await user.click(within(sheet).getByRole('button', { name: 'Ohne Backup aktualisieren' }));

    expect(await within(sheet).findByRole('alert')).toHaveTextContent(
      'Sicherungspunkt fehlgeschlagen',
    );
    expect(channel.calls).toEqual([]);
    await user.click(within(sheet).getByRole('button', { name: 'Trotzdem aktualisieren' }));
    await waitFor(() => {
      expect(channel.calls).toEqual(['switch boardbrain-build-b', 'reload']);
    });
  });

  it('R3: a refused switch tells so; the buttons come back', async () => {
    const user = userEvent.setup();
    const channel = offering();
    channel.doesAgree = false;
    renderWithApp(<StartView />, { updateChannel: channel });
    const sheet = await openSheet(user);

    await user.click(within(sheet).getByRole('button', { name: 'Ohne Backup aktualisieren' }));

    expect(await within(sheet).findByRole('alert')).toHaveTextContent(
      'Update nicht möglich · später erneut versuchen',
    );
    expect(within(sheet).getByRole('button', { name: 'Ohne Backup aktualisieren' })).toBeVisible();
  });

  it('R9: a match started meanwhile locks the sheet; "Beenden" ends it and frees the way', async () => {
    const user = userEvent.setup();
    const channel = offering();
    const { db } = renderWithApp(<StartView />, { updateChannel: channel });
    await db.groups.add(aGroup());
    await openSheet(user);

    await db.session.put(aStoredSession({ groupId: aGroup().id }));

    const sheet = await screen.findByRole('dialog', { name: TITLE });
    expect(await within(sheet).findByText('Partie läuft · Update erst danach')).toBeInTheDocument();
    expect(within(sheet).queryByRole('button', { name: 'Ohne Backup aktualisieren' })).toBeNull();
    await user.click(within(sheet).getByRole('button', { name: 'Beenden' }));
    const question = await screen.findByRole('alertdialog', {
      name: 'Partie beenden ohne Ergebnis?',
    });
    await user.click(within(question).getByRole('button', { name: 'Beenden' }));

    const again = await screen.findByRole('dialog', { name: TITLE });
    expect(
      await within(again).findByRole('button', { name: 'Ohne Backup aktualisieren' }),
    ).toBeInTheDocument();
    expect(await db.session.count()).toBe(0);
  });
});
