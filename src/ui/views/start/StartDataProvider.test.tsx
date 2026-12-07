import { aGroup, aPerson } from '@tests/support/masterDataFakes';
import { renderWithApp } from '@tests/support/renderWithApp';
import { aBuild, FakeChannel } from '@tests/support/updateFakes';
import { act, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { toPersonId } from '@/core/model';
import { useStartData } from './StartDataProvider';
import { StartView } from './StartView';

function renderStart(): ReturnType<typeof renderWithApp> {
  return renderWithApp(null, {
    routes: [
      { path: '/', element: <StartView /> },
      { path: '/verwaltung', element: <h1>Verwaltung</h1> },
    ],
    updateChannel: new FakeChannel({ active: aBuild('a'), latest: aBuild('b'), rollback: null }),
  });
}

describe('K-40 the start is complete in its first frame', () => {
  it('shows hints and cards at once when coming back to the start', async () => {
    const { db, router } = renderStart();
    await db.persons.bulkAdd([
      aPerson(),
      aPerson({ id: toPersonId('00000000-0000-4000-8000-0000000000a2'), name: 'Ben' }),
    ]);
    await db.groups.add(aGroup());
    expect(await screen.findByRole('button', { name: 'Warum ein Backup?' })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Tische: 1' })).toBeInTheDocument();

    await act(() => router.navigate('/verwaltung'));
    expect(screen.getByRole('heading', { name: 'Verwaltung' })).toBeInTheDocument();
    await act(() => router.navigate('/'));

    // Synchronously after the first render of the start: nothing waits for the database.
    expect(screen.getByRole('button', { name: 'Warum ein Backup?' })).toBeInTheDocument();
    expect(screen.getByText('Neue Version')).toBeInTheDocument();
    const cards = screen.getByRole('navigation', { name: 'Karten' });
    expect(within(cards).getByRole('link', { name: 'Personen: 2' })).toBeInTheDocument();
    expect(within(cards).getByRole('link', { name: 'Tische: 1' })).toBeInTheDocument();
  });

  it('keeps the data current while another page is shown', async () => {
    const { db, router } = renderStart();
    expect(await screen.findByRole('link', { name: 'Personen: 0' })).toBeInTheDocument();
    await act(() => router.navigate('/verwaltung'));

    await db.persons.add(aPerson());
    // Long enough for the live query to answer, while the start is not shown.
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    await act(() => router.navigate('/'));

    expect(screen.getByRole('link', { name: 'Personen: 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Warum ein Backup?' })).toBeInTheDocument();
  });

  it('needs the provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    function Reader(): null {
      useStartData();
      return null;
    }

    expect(() => render(<Reader />)).toThrow('useStartData needs a StartDataProvider');
  });
});
