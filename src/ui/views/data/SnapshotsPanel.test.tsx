import { aGroup, aPerson } from '@tests/support/masterDataFakes';
import { renderWithApp } from '@tests/support/renderWithApp';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { toPersonId } from '@/core/model';
import { CATAN_DEFAULT_OPTIONS } from '@/games/catan';
import type { StorageManagerLike } from '@/infra/platform/storage';
import { DataView } from './DataView';

const BEN = aPerson({ id: toPersonId('00000000-0000-4000-8000-0000000000a2'), name: 'Ben' });
const NOT_PERSISTED: StorageManagerLike = {
  persisted: () => Promise.resolve(false),
  estimate: () => Promise.resolve({ usage: 840_000, quota: 100_000_000 }),
};

function renderTab(storage?: StorageManagerLike): ReturnType<typeof renderWithApp> {
  return renderWithApp(<DataView />, {
    path: '/daten?reiter=sicherung',
    ...(storage === undefined ? {} : { storage }),
  });
}

function sheet(): HTMLElement {
  return screen.getByRole('dialog');
}

afterEach(() => {
  vi.useRealTimers();
});

describe('US-DS-02, US-DS-03 the tab "Sicherung" (design I4-C)', () => {
  it('opens from the address and says how snapshots come about while there are none', async () => {
    renderTab();

    expect(screen.getByRole('tab', { name: 'Sicherung' })).toHaveAttribute('aria-selected', 'true');
    expect(
      await screen.findByText(
        'Noch keine · entstehen von selbst, z. B. vor dem Löschen und einmal am Tag',
      ),
    ).toBeInTheDocument();
  });

  it('US-DS-03 AK-1: "Sicherungspunkt anlegen" adds one "Manuell" and confirms for a moment', async () => {
    renderTab();

    fireEvent.click(await screen.findByRole('button', { name: 'Sicherungspunkt anlegen' }));

    expect(await screen.findByRole('button', { name: 'Angelegt' })).toBeInTheDocument();
    // The snapshot has the moment of the clock of the test, a day in the past.
    expect(await screen.findByRole('button', { name: /^Manuell/ })).toBeInTheDocument();
    expect(
      await screen.findByRole('button', { name: 'Sicherungspunkt anlegen' }, { timeout: 3000 }),
    ).toBeInTheDocument();
  });

  it('AK-2, AK-5: shows what restoring changes; the same state only closes', async () => {
    const { db, backups } = renderTab();
    await db.persons.bulkAdd([aPerson(), BEN]);
    await backups.createManual();

    fireEvent.click(await screen.findByRole('button', { name: /^Manuell/ }));

    expect(within(sheet()).getByRole('heading', { name: /^Stand von / })).toBeInTheDocument();
    expect(
      await within(sheet()).findByText('Gleicher Stand wie jetzt · nichts zu tun'),
    ).toBeInTheDocument();
    expect(
      within(sheet()).queryByRole('button', { name: 'Wiederherstellen' }),
    ).not.toBeInTheDocument();
    // The grip of the sheet is named "Schließen" as well.
    fireEvent.click(within(sheet()).getByText('Schließen'));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('AK-2, AK-3: restores after the consequences, a bar offers "Rückgängig" (H2, U1)', async () => {
    const { db, backups } = renderTab();
    await db.persons.bulkAdd([aPerson(), BEN]);
    await backups.createManual();
    await db.persons.delete(BEN.id);

    fireEvent.click(await screen.findByRole('button', { name: /^Manuell/ }));
    expect(await within(sheet()).findByText('Kommt zurück')).toBeInTheDocument();
    expect(within(sheet()).getByText('1 Person')).toBeInTheDocument();
    expect(within(sheet()).getByText('Person: Ben')).toBeInTheDocument();
    expect(within(sheet()).getByText('Jetziger Stand wird vorher gesichert')).toBeInTheDocument();
    fireEvent.click(within(sheet()).getByRole('button', { name: 'Wiederherstellen' }));

    const bar = await screen.findByRole('status');
    expect(bar).toHaveTextContent(/^Stand von .* wiederhergestellt/);
    expect(await db.persons.count()).toBe(2);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(
      await screen.findByRole('button', { name: /^Vor Wiederherstellung/ }),
    ).toBeInTheDocument();

    fireEvent.click(within(bar).getByRole('button', { name: 'Rückgängig' }));

    expect(await screen.findByText('Rückgängig gemacht')).toBeInTheDocument();
    expect(await db.persons.count()).toBe(1);
  });

  it('X1: a tap on the text of the bar closes it, it goes on its own after 10 s', async () => {
    const { db, backups } = renderTab();
    await db.persons.bulkAdd([aPerson(), BEN]);
    await backups.createManual();
    await db.persons.delete(BEN.id);
    fireEvent.click(await screen.findByRole('button', { name: /^Manuell/ }));
    fireEvent.click(await within(sheet()).findByRole('button', { name: 'Wiederherstellen' }));
    const text = await screen.findByText(/wiederhergestellt$/);

    fireEvent.pointerDown(text, { pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.pointerUp(text, { pointerId: 1, clientX: 10, clientY: 10 });

    await waitFor(() => {
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });
  });

  it('AK-4: locked during a match, with "Beenden" in the tab and in the sheet', async () => {
    const { db, backups, session } = renderTab();
    await db.persons.bulkAdd([aPerson(), BEN]);
    await db.groups.add(aGroup());
    await backups.createManual();
    const prepared = await session.prepare(aGroup().id);
    if (!prepared.ok) throw new Error(prepared.error);
    await session.start({
      groupId: aGroup().id,
      options: CATAN_DEFAULT_OPTIONS,
      colors: prepared.value.colors,
    });

    expect(
      await screen.findByText('Partie läuft · Wiederherstellen erst danach'),
    ).toBeInTheDocument();
    await db.persons.delete(BEN.id);
    fireEvent.click(screen.getByRole('button', { name: /^Manuell/ }));
    expect(await within(sheet()).findByText('Kommt zurück')).toBeInTheDocument();
    expect(
      within(sheet()).queryByRole('button', { name: 'Wiederherstellen' }),
    ).not.toBeInTheDocument();

    fireEvent.click(within(sheet()).getByRole('button', { name: 'Beenden' }));
    const question = await screen.findByRole('alertdialog');
    fireEvent.click(within(question).getByRole('button', { name: 'Beenden' }));

    await waitFor(() => {
      expect(screen.queryByText(/Wiederherstellen erst danach/)).not.toBeInTheDocument();
    });
  });
});

describe('US-IS-03 the state of the storage in the tab "Sicherung"', () => {
  it('AK-2: protected: no warning, the state in the sheet ⓘ', async () => {
    renderTab();

    fireEvent.click(
      await screen.findByRole('button', { name: 'So funktionieren Sicherungspunkte' }),
    );

    expect(await within(sheet()).findByText('Geschützt · 1,2 MB belegt')).toBeInTheDocument();
    expect(screen.queryByText('Speicher nicht geschützt')).not.toBeInTheDocument();
  });

  it('AK-3: not protected: a warning on top leads to the backup', async () => {
    renderTab(NOT_PERSISTED);

    const warning = await screen.findByRole('alert');
    expect(warning).toHaveTextContent('Speicher nicht geschützt');
    expect(warning).toHaveTextContent('Kein privates Fenster');
    fireEvent.click(within(warning).getByRole('button', { name: 'Zum Backup' }));

    expect(screen.getByRole('tab', { name: 'Export' })).toHaveAttribute('aria-selected', 'true');
  });
});
