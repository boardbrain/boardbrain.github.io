import { aCustomGame, aGroup, aPerson } from '@tests/support/masterDataFakes';
import { renderWithApp } from '@tests/support/renderWithApp';
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { aMatch } from '@tests/support/resultFakes';
import { toMatchId, toPersonId } from '@/core/model';
import { CATAN_GAME_ID } from '@/games/catan';
import { localToday } from '@/ui/views/games/dates';
import { ManagementView } from './ManagementView';

describe('Architecture 13.1 management overview (design D-3, K-23)', () => {
  it('leads to persons, tables and games as playing cards', async () => {
    renderWithApp(<ManagementView />);

    expect(screen.getByRole('heading', { level: 1, name: 'Verwaltung' })).toBeInTheDocument();
    const areas = screen.getByRole('navigation', { name: 'Bereiche der Verwaltung' });
    const links = await within(areas).findAllByRole('link');
    expect(links.map((link) => link.getAttribute('aria-label'))).toEqual([
      'Personen: 0',
      'Tische: 0',
      'Spiele: 1',
      'Letzte Partien: 0',
    ]);
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/verwaltung/personen',
      '/verwaltung/gruppen',
      '/verwaltung/spiele',
      '/verwaltung/partien',
    ]);
  });

  it('I1-D: links to the diagnostics outside the area cards, for installed apps', async () => {
    renderWithApp(<ManagementView />);

    const areas = screen.getByRole('navigation', { name: 'Bereiche der Verwaltung' });
    expect(await within(areas).findAllByRole('link')).toHaveLength(4);
    expect(screen.getByRole('link', { name: 'Diagnose' })).toHaveAttribute('href', '/diagnose');
  });

  it('shows the first names of each area below the title', async () => {
    const { db } = renderWithApp(<ManagementView />);
    await db.persons.bulkAdd(
      ['Anna', 'Ben', 'Clara', 'David'].map((name, index) =>
        aPerson({
          id: toPersonId(`00000000-0000-4000-8000-0000000000a${String(index + 1)}`),
          name,
        }),
      ),
    );
    await db.groups.add(aGroup({ name: 'Freitagsrunde' }));
    await db.games.add(aCustomGame());

    expect(await screen.findByRole('link', { name: 'Personen: 4' })).toHaveTextContent(
      'Anna, Ben, Clara',
    );
    // Each area has its own live query, so wait for every count separately.
    expect(await screen.findByRole('link', { name: 'Tische: 1' })).toHaveTextContent(
      'Freitagsrunde',
    );
    expect(await screen.findByRole('link', { name: 'Spiele: 2' })).toHaveTextContent('Catan, Uno');
  });

  it('US-VW-08 AK-1: the card "Letzte Partien" shows the number and the latest match', async () => {
    const { db } = renderWithApp(<ManagementView />);
    expect(await screen.findByRole('link', { name: 'Letzte Partien: 0' })).toHaveTextContent(
      'noch keine Partien',
    );

    await db.games.add(aCustomGame());
    await db.matches.bulkAdd([
      aMatch({ id: toMatchId('00000000-0000-4000-8000-0000000000d1'), gameId: CATAN_GAME_ID }),
      aMatch({ id: toMatchId('00000000-0000-4000-8000-0000000000d2'), date: localToday() }),
    ]);

    expect(await screen.findByRole('link', { name: 'Letzte Partien: 2' })).toHaveTextContent(
      'Uno · heute',
    );
  });
});
