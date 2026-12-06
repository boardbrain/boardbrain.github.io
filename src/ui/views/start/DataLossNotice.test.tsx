import { aPerson } from '@tests/support/masterDataFakes';
import { renderWithApp } from '@tests/support/renderWithApp';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NOTICE_WAIT_MS } from './DataLossNotice';
import { StartView } from './StartView';

const TITLE = 'Deine Daten liegen nur auf diesem Gerät';

function renderStart(
  options: Parameters<typeof renderWithApp>[1] = {},
): ReturnType<typeof renderWithApp> {
  return renderWithApp(null, {
    routes: [
      { path: '/', element: <StartView /> },
      { path: '/daten', element: <p>Daten</p> },
      { path: '/verwaltung', element: <p>Verwaltung</p> },
    ],
    ...options,
  });
}

// Design I4-C C1: the banner on the start opens the page.
async function notice(): Promise<HTMLElement> {
  fireEvent.click(await screen.findByRole('button', { name: 'Warum ein Backup?' }));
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
    expect(screen.queryByText('Wichtig')).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('C1, K-37 H2: a hint on the start offers it until it is read; only a tap on it opens it', async () => {
    const { db } = renderStart();
    await db.persons.add(aPerson());

    expect(await screen.findByRole('button', { name: 'Warum ein Backup?' })).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(NOTICE_WAIT_MS));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const page = await notice();
    expect(within(page).getByRole('button', { name: 'Verstanden' })).toBeDisabled();
  });

  it('AK-1: shows once there are data, with what applies to this device and no liability', async () => {
    const { db } = renderStart();
    await db.persons.add(aPerson());

    const page = await notice();
    expect(within(page).getByText('Speicher geschützt')).toBeInTheDocument();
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
    expect(await within(page).findByText('Speicher nicht geschützt')).toBeInTheDocument();
    expect(page).toHaveTextContent('Installiere die App, am besten mit Chrome.');
  });

  it('G1: a protected tab of Brave is a caution, not good, and advises to install', async () => {
    const { db } = renderStart({
      platform: { browser: 'Brave', system: 'android', isInstalled: false },
      storage: { persisted: () => Promise.resolve(true) },
    });
    await db.persons.add(aPerson());

    const page = await notice();
    expect(await within(page).findByText('Im Browser-Tab')).toBeInTheDocument();
    expect(within(page).queryByText('Speicher geschützt')).not.toBeInTheDocument();
    expect(page).toHaveTextContent('die installierte App ist aber sicherer');
  });

  it('Z15: the buttons wait 15 s, meanwhile the page cannot be left', async () => {
    const { db, router } = renderStart();
    await db.persons.add(aPerson());
    const page = await notice();
    const understood = within(page).getByRole('button', { name: 'Verstanden' });

    expect(understood).toBeDisabled();
    expect(within(page).getByRole('button', { name: 'Zum Backup' })).toBeDisabled();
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
    // K-37: the hint slides aside before it goes.
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Warum ein Backup?' })).not.toBeInTheDocument();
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
