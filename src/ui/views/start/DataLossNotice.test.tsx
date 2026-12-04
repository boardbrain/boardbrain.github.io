import { aPerson } from '@tests/support/masterDataFakes';
import { renderWithApp } from '@tests/support/renderWithApp';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataLossNotice, NOTICE_WAIT_MS } from './DataLossNotice';

const TITLE = 'Deine Daten liegen nur auf diesem Gerät';

function renderStart(
  options: Parameters<typeof renderWithApp>[1] = {},
): ReturnType<typeof renderWithApp> {
  return renderWithApp(null, {
    routes: [
      { path: '/', element: <DataLossNotice /> },
      { path: '/daten', element: <p>Daten</p> },
      { path: '/verwaltung', element: <p>Verwaltung</p> },
    ],
    ...options,
  });
}

async function notice(): Promise<HTMLElement> {
  return screen.findByRole('dialog', { name: TITLE });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('US-DS-04 the one-time hint on data loss (design I4-C H2, S1)', () => {
  it('AK-1: does not show without data', async () => {
    const { db } = renderStart();
    await db.meta.toArray();

    await act(() => vi.advanceTimersByTimeAsync(100));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('AK-1: shows once there are data, with what applies to this device and no liability', async () => {
    const { db } = renderStart();
    await db.persons.add(aPerson());

    const page = await notice();
    expect(within(page).getByText('Hier geschützt')).toBeInTheDocument();
    expect(page).toHaveTextContent('deinstallierst Chrome');
    expect(within(page).getByRole('heading', { name: 'Keine Haftung' })).toBeInTheDocument();
    expect(page).toHaveTextContent(
      'Normalerweise gibt es in der installierten App aber keine Probleme.',
    );
  });

  it('advises to install in a tab of Brave that is not protected', async () => {
    const { db } = renderStart({
      platform: { browser: 'Brave', system: 'android', isInstalled: false },
      storage: { persisted: () => Promise.resolve(false) },
    });
    await db.persons.add(aPerson());

    const page = await notice();
    expect(await within(page).findByText('Hier nicht geschützt')).toBeInTheDocument();
    expect(page).toHaveTextContent('Installiere die App, am besten mit Chrome.');
  });

  it('Z15: the buttons wait 15 s, meanwhile the page cannot be left', async () => {
    const { db, router } = renderStart();
    await db.persons.add(aPerson());
    const page = await notice();
    const understood = within(page).getByRole('button', { name: 'Verstanden' });

    expect(understood).toBeDisabled();
    expect(within(page).getByRole('button', { name: 'Zum Backup' })).toBeDisabled();
    // The page appeared after a change of the database, outside act: its effects, among them the
    // blocker of the router, may still be pending. Flush them first.
    await act(async () => {
      await Promise.resolve();
    });
    await act(() => router.navigate('/verwaltung'));
    expect(router.state.location.pathname).toBe('/');

    await act(() => vi.advanceTimersByTimeAsync(NOTICE_WAIT_MS));
    expect(understood).toBeEnabled();
  });

  it('AK-2: "Verstanden" closes it for good', async () => {
    const { db } = renderStart();
    await db.persons.add(aPerson());
    const page = await notice();
    await act(() => vi.advanceTimersByTimeAsync(NOTICE_WAIT_MS));

    fireEvent.click(within(page).getByRole('button', { name: 'Verstanden' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    const state = await db.meta.get('state');
    expect(state?.key === 'state' && state.value.dataLossNoticeSeenAt).toBeTruthy();
  });

  it('AK-2: "Zum Backup" closes it and opens the area "Daten"', async () => {
    const { db, router } = renderStart();
    await db.persons.add(aPerson());
    const page = await notice();
    await act(() => vi.advanceTimersByTimeAsync(NOTICE_WAIT_MS));

    fireEvent.click(within(page).getByRole('button', { name: 'Zum Backup' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/daten');
    });
  });
});
