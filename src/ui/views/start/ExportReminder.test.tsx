import { RecordingDelivery } from '@tests/support/deliveryFakes';
import { aPerson, TEST_NOW } from '@tests/support/masterDataFakes';
import { renderWithApp } from '@tests/support/renderWithApp';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppState } from '@/core/backup';
import type { BoardBrainDb } from '@/infra/db/database';
import { StartView } from './StartView';

// The services write with the fixed clock of the tests; the start reads the time of the device.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(TEST_NOW), shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
});

const OLD_BACKUP: AppState = {
  lastFullBackupAt: '2026-09-01T18:00:00.000Z',
  lastUserDataChangeAt: '2026-10-01T18:00:00.000Z',
  // The hint on data loss was read; only the reminder lies on the start.
  dataLossNoticeSeenAt: '2026-09-01T18:00:00.000Z',
};

async function withState(db: BoardBrainDb, state: AppState): Promise<void> {
  await db.persons.add(aPerson());
  await db.meta.put({ key: 'state', value: state });
}

function renderStart(
  options: Parameters<typeof renderWithApp>[1] = {},
): ReturnType<typeof renderWithApp> {
  return renderWithApp(null, {
    routes: [{ path: '/', element: <StartView /> }],
    ...options,
  });
}

async function openReminder(): Promise<HTMLElement> {
  fireEvent.click(await screen.findByRole('button', { name: /Backup fällig/ }));
  return screen.findByRole('dialog', { name: 'Backup fällig' });
}

describe('US-EI-07 export reminder on the start (design I4-G)', () => {
  it('AK-1: lies on the start with the age of the last backup and opens with a tap', async () => {
    const { db } = renderStart();
    await withState(db, OLD_BACKUP);

    expect(await screen.findByRole('button', { name: /^Backup fällig/ })).toHaveAccessibleName(
      'Backup fällig, Letztes vor 36 Tagen',
    );
    const sheet = await openReminder();
    expect(within(sheet).getByText('Letztes Backup')).toBeInTheDocument();
    expect(within(sheet).getByRole('button', { name: 'Später' })).toBeInTheDocument();
  });

  it('AK-3: saving creates a full backup, which ends the reminder', async () => {
    const delivery = new RecordingDelivery();
    const { db } = renderStart({ delivery });
    await withState(db, OLD_BACKUP);

    const sheet = await openReminder();
    fireEvent.click(within(sheet).getByRole('button', { name: 'Backup speichern' }));

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /Backup fällig/ })).not.toBeInTheDocument();
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(delivery.delivered).toHaveLength(1);
    expect(delivery.delivered[0]?.document.name).toMatch(/_backup\.json/);
  });

  it('AK-2: "Später" hides it for 7 days', async () => {
    const { db } = renderStart();
    await withState(db, OLD_BACKUP);

    const sheet = await openReminder();
    fireEvent.click(within(sheet).getByRole('button', { name: 'Später' }));

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /Backup fällig/ })).not.toBeInTheDocument();
    });
    const state = await db.meta.get('state');
    expect(state?.key === 'state' && state.value.reminderSnoozedUntil).toBe(
      '2026-10-14T18:30:00.000Z',
    );
  });

  it('AK-4: does not appear without changes since the last backup', async () => {
    const { db } = renderStart();
    await withState(db, { ...OLD_BACKUP, lastUserDataChangeAt: '2026-08-01T18:00:00.000Z' });

    expect(await screen.findByRole('link', { name: /Personen/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Backup fällig/ })).not.toBeInTheDocument();
  });
});
