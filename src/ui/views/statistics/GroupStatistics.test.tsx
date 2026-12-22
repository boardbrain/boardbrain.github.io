import { aCustomGame, aGroup, aPerson } from '@tests/support/masterDataFakes';
import { renderWithApp } from '@tests/support/renderWithApp';
import { aMatch } from '@tests/support/resultFakes';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { parseLocalDate, toMatchId, toPersonId, type LocalDate, type Match } from '@/core/model';
import { assert } from '@/core/shared';
import { CATAN_GAME_ID } from '@/games/catan';
import type { BoardBrainDb } from '@/infra/db/database';
import { GroupView } from '@/ui/views/management/GroupView';
import { ResultDetailView } from '@/ui/views/management/ResultDetailView';

// Data that has not arrived yet, to fix the order in which the database answers.
const heldBack = vi.hoisted((): { what: 'settings' | 'matches' | null } => ({ what: null }));

vi.mock(import('@/infra/db/readHooks'), async (importOriginal) => {
  const hooks = await importOriginal();
  return {
    ...hooks,
    useSettings: (db) => {
      const settings = hooks.useSettings(db);
      return heldBack.what === 'settings' ? undefined : settings;
    },
    useMatchesOfGroup: (db, groupId) => {
      const matches = hooks.useMatchesOfGroup(db, groupId);
      return heldBack.what === 'matches' ? undefined : matches;
    },
  };
});

const ANNA = toPersonId('00000000-0000-4000-8000-0000000000a1');
const BEN = toPersonId('00000000-0000-4000-8000-0000000000a2');
const CLARA = toPersonId('00000000-0000-4000-8000-0000000000a3');
const TABLE = aGroup({
  name: 'Freitagsrunde',
  members: [
    { personId: ANNA, groupColor: 'red', catanColor: 'red' },
    { personId: BEN, groupColor: 'blue', catanColor: 'blue' },
    { personId: CLARA, groupColor: 'green', catanColor: 'white' },
  ],
});
const PAGE = `/statistik/${TABLE.id}`;

// The quick choice of years depends on today: a fixed day keeps the tests stable over the years.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-11-26T12:00:00') });
});

afterEach(() => {
  vi.useRealTimers();
});

function day(text: string): LocalDate {
  const parsed = parseLocalDate(text);
  assert(parsed.ok, 'a calendar day');
  return parsed.value;
}

function match(id: number, fields: Partial<Match>): Match {
  return aMatch({
    id: toMatchId(`00000000-0000-4000-8000-0000000000${String(id)}`),
    groupId: TABLE.id,
    ...fields,
  });
}

const CATAN = match(14, {
  gameId: CATAN_GAME_ID,
  date: day('2026-11-01'),
  edition: 'base',
  mode: 'standard',
  winnerIds: [BEN],
  scores: { [ANNA]: 7, [BEN]: 10, [CLARA]: 8 },
  catanColors: { [ANNA]: 'red', [BEN]: 'blue', [CLARA]: 'white' },
  durationMinutes: 90,
});

// Anna wins the first, then Ben wins four in a row: Uno, Uno, Catan, Uno.
const MATCHES = [
  match(11, { date: day('2025-05-10'), winnerIds: [ANNA] }),
  match(12, { date: day('2026-03-01'), winnerIds: [BEN] }),
  match(13, { date: day('2026-10-01'), winnerIds: [BEN] }),
  CATAN,
  match(15, { date: day('2026-11-10'), winnerIds: [BEN] }),
];

async function seed(db: BoardBrainDb, matches: readonly Match[]): Promise<void> {
  await db.persons.bulkAdd([
    aPerson({ id: ANNA, name: 'Anna' }),
    aPerson({ id: BEN, name: 'Ben' }),
    aPerson({ id: CLARA, name: 'Clara' }),
  ]);
  await db.games.add(aCustomGame());
  await db.groups.add(TABLE);
  await db.matches.bulkAdd([...matches]);
}

function StatisticsRoutes(): React.JSX.Element {
  return (
    <Routes>
      <Route path="/statistik/:groupId" element={<GroupView isStatistics />} />
      <Route
        path="/verwaltung/gruppen/:groupId/ergebnisse/:matchId"
        element={<ResultDetailView />}
      />
    </Routes>
  );
}

async function renderStatistics(
  path: string,
  matches: readonly Match[] = MATCHES,
): Promise<ReturnType<typeof renderWithApp>> {
  const view = renderWithApp(<StatisticsRoutes />, { path });
  await seed(view.db, matches);
  return view;
}

// The screen of the test: everything watched is on it.
class EverythingOnScreen {
  readonly #onChange: (entries: readonly object[]) => void;
  constructor(onChange: (entries: readonly object[]) => void) {
    this.#onChange = onChange;
  }
  observe(target: Element): void {
    queueMicrotask(() => {
      this.#onChange([{ target, isIntersecting: true, intersectionRatio: 1 }]);
    });
  }
  unobserve(): void {
    // Nothing to stop: every element is reported once.
  }
  disconnect(): void {
    // As above.
  }
}

// The rows of the statistics that have not appeared yet, by their text.
function waitingRows(): (string | null)[] {
  return Array.from(document.querySelectorAll('[data-reveal]:not([data-reveal="revealed"])')).map(
    (row) => row.textContent,
  );
}

function podium(): HTMLElement {
  return screen.getByRole('region', { name: /^Podest nach/u });
}

describe('US-ST-01 Key figures and ranking of a table (design I3-D)', () => {
  it('AK-7: the card hand leads to the tab "Statistik" of the table', async () => {
    await renderStatistics(PAGE);

    expect(
      await screen.findByRole('tab', { name: 'Statistik', selected: true }),
    ).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Rangliste' })).toBeInTheDocument();
  });

  it('AK-1: the podium shows the first three by wins with their unit, nobody with 0', async () => {
    await renderStatistics(PAGE);
    await screen.findByRole('heading', { name: 'Rangliste' });

    expect(podium()).toHaveAccessibleName('Podest nach Siege');
    expect(
      within(podium())
        .getAllByRole('listitem')
        .map((step) => step.getAttribute('aria-label')),
    ).toEqual(['Platz 2: Anna, 1 Sieg', 'Platz 1: Ben, 4 Siege']);
    expect(within(podium()).getByText('5')).toBeInTheDocument();
    expect(within(podium()).getByText('seit 10.05.2025')).toBeInTheDocument();
  });

  it('PO 26.11.2026: equal ranks stand together on one step', async () => {
    await renderStatistics(PAGE, [
      match(30, { date: day('2026-10-01'), winnerIds: [ANNA] }),
      match(31, { date: day('2026-10-02'), winnerIds: [BEN] }),
    ]);
    await screen.findByRole('heading', { name: 'Rangliste' });

    expect(
      within(podium())
        .getAllByRole('listitem')
        .map((step) => step.getAttribute('aria-label')),
    ).toEqual(['Platz 1: Anna, Ben, 1 Sieg']);
  });

  it('PO 26.11.2026: a past period has no current series and shows its span', async () => {
    await renderStatistics(`${PAGE}?zeitraum=2026-03-01_2026-10-31`);
    await screen.findByRole('heading', { name: 'Rangliste' });

    expect(within(podium()).getByText('01.03. – 01.10.2026')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /in Folge/u })).not.toBeInTheDocument();
    expect(screen.queryByText(/^seit /u)).not.toBeInTheDocument();
  });

  it('AK-1: the ranking lists every member; a row unfolds the key figures of the person', async () => {
    const user = userEvent.setup();
    await renderStatistics(PAGE);

    const ben = await screen.findByRole('button', { name: 'Platz 1, Ben, 4 Siege' });
    expect(screen.getByRole('button', { name: 'Platz 2, Anna, 1 Sieg' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Platz 3, Clara, 0 Siege' })).toBeInTheDocument();

    await user.click(ben);
    expect(ben).toHaveAttribute('aria-expanded', 'true');
    const details = screen.getByRole('group', { name: 'Kennzahlen von Ben' });
    expect(
      within(details)
        .getAllByRole('term')
        .map((term) => term.textContent),
    ).toEqual(['Siege', 'Siegquote', 'Durststrecke', 'Längste Serie', 'Ø Platz', 'Letzter']);
    expect(
      within(details)
        .getAllByRole('definition')
        .map((value) => value.textContent),
    ).toEqual(['4', '80 %', '0längste 1', '4', '1,00', '0']);
  });

  it('AK-6: from two wins in a row the current series has its own card that opens the person', async () => {
    const user = userEvent.setup();
    await renderStatistics(PAGE);

    await user.click(
      await screen.findByRole('button', { name: 'Ben, 4 Siege in Folge, Kennzahlen zeigen' }),
    );
    expect(screen.getByRole('button', { name: 'Platz 1, Ben, 4 Siege' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('AK-6: one win alone is no series card', async () => {
    await renderStatistics(PAGE, MATCHES.slice(0, 2));

    await screen.findByRole('heading', { name: 'Rangliste' });
    expect(screen.queryByRole('button', { name: /in Folge/u })).not.toBeInTheDocument();
  });

  it('AK-2: another criterion reorders the podium and stands in the address', async () => {
    const user = userEvent.setup();
    const { router } = await renderStatistics(PAGE);

    await user.click(await screen.findByRole('radio', { name: 'Längste Serie' }));
    expect(router.state.location.search).toBe('?nach=serie');
    expect(podium()).toHaveAccessibleName('Podest nach Längste Serie');
    expect(
      screen.getByRole('button', { name: 'Platz 1, Ben, 4 Siege in Folge' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Platz 2, Anna, 1 Sieg' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Platz 3, Clara, 0' })).toBeInTheDocument();
  });

  it('the small info symbol beside "Rangliste" explains how the statistics count', async () => {
    const user = userEvent.setup();
    await renderStatistics(PAGE);

    await user.click(await screen.findByRole('button', { name: 'So rechnet die Statistik' }));
    const sheet = screen.getByRole('dialog', { name: 'So rechnet die Statistik' });
    // K-28: by relevance and the order of the page, the podium first, the filter last.
    expect(
      within(sheet)
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual([
      'Podest',
      'Rangliste',
      'Sieg und Unentschieden',
      'Letzte fünf',
      'Siegquote',
      'Serie',
      'Durststrecke',
      'Plätze und Ø\u00a0Platz',
      'Ø\u00a0Punkte',
      'Paradespiel',
      'Rekorde',
      'Welche Partien zählen',
      'Zeitraum',
    ]);
    // K-28: what decides a tie, as a numbered list in the order of the ranking.
    expect(
      within(within(sheet).getByRole('list'))
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Siege', 'Unentschieden', 'Ø Platz', 'Ø Punkte']);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('a sheet goes when swiped down at the top, not while its content is scrolled', async () => {
    const user = userEvent.setup();
    await renderStatistics(PAGE);

    await user.click(await screen.findByRole('button', { name: 'So rechnet die Statistik' }));
    const sheet = screen.getByRole('dialog', { name: 'So rechnet die Statistik' });
    sheet.scrollTop = 80;
    fireEvent.touchStart(sheet, { touches: [{ clientY: 100 }] });
    fireEvent.touchMove(sheet, { touches: [{ clientY: 400 }] });
    fireEvent.touchEnd(sheet, { touches: [] });
    expect(screen.getByRole('dialog', { name: 'So rechnet die Statistik' })).toBeInTheDocument();

    sheet.scrollTop = 0;
    fireEvent.touchStart(sheet, { touches: [{ clientY: 100 }] });
    fireEvent.touchMove(sheet, { touches: [{ clientY: 400 }] });
    fireEvent.touchEnd(sheet, { touches: [] });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('without results the tab invites to enter the first one', async () => {
    await renderStatistics(PAGE, []);

    const panel = await screen.findByRole('tabpanel', { name: 'Statistik' });
    expect(await within(panel).findByText('Noch keine Ergebnisse')).toBeInTheDocument();
    expect(within(panel).getByRole('link', { name: 'Ergebnis eintragen' })).toHaveAttribute(
      'href',
      `/verwaltung/gruppen/${TABLE.id}/ergebnis`,
    );
  });
});

describe('US-ST-03 Filter of the statistics (design I3-D ZE2)', () => {
  it('AK-1: a game in the filter shows only its matches and its criteria', async () => {
    const user = userEvent.setup();
    const { router } = await renderStatistics(PAGE);

    const games = await screen.findByRole('radiogroup', { name: 'Spiel' });
    expect(screen.getByRole('heading', { name: 'Spiele' })).toBeInTheDocument();
    await user.click(within(games).getByRole('radio', { name: /Catan/u }));

    expect(router.state.location.search).toBe(`?spiel=${CATAN_GAME_ID}`);
    expect(screen.getByRole('radio', { name: 'Ø Siegpunkte' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Spiele' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Platz 1, Ben, 1 Sieg' })).toBeInTheDocument();
  });

  it('K-33: the editions stand in the order of the game, the base game left', async () => {
    // Cities & Knights was played first.
    const knights = match(16, {
      gameId: CATAN_GAME_ID,
      date: day('2026-10-20'),
      edition: 'cities-and-knights',
      mode: 'standard',
      winnerIds: [ANNA],
    });
    await renderStatistics(`${PAGE}?spiel=${CATAN_GAME_ID}`, [knights, CATAN]);

    const editions = await screen.findByRole('radiogroup', { name: 'Spielversion' });
    expect(
      within(editions)
        .getAllByRole('radio')
        .map((tab) => tab.textContent),
    ).toEqual(['Gesamt', 'Basisspiel', 'Städte & Ritter']);
  });

  it('AK-1: with only one game played the bar names it instead of a choice', async () => {
    await renderStatistics(PAGE, MATCHES.slice(0, 2));

    const games = await screen.findByRole('radiogroup', { name: 'Spiel' });
    expect(within(games).getByRole('radio', { name: /^Uno/u, checked: true })).toBeInTheDocument();
    expect(within(games).getAllByRole('radio')).toHaveLength(1);
    expect(screen.queryByRole('heading', { name: 'Spiele' })).not.toBeInTheDocument();
  });

  it('AK-1: a row of the matches per game filters to that game', async () => {
    const user = userEvent.setup();
    const { router } = await renderStatistics(PAGE);

    await user.click(
      await screen.findByRole('button', { name: 'Uno, 4 Partien, nur dieses Spiel zeigen' }),
    );
    expect(router.state.location.search).toBe(`?spiel=${aCustomGame().id}`);
  });

  it('AK-5: a year of the period sheet keeps only its matches', async () => {
    const user = userEvent.setup();
    const { router } = await renderStatistics(PAGE);

    await user.click(await screen.findByRole('button', { name: 'Zeitraum wählen, jetzt Gesamt' }));
    const sheet = screen.getByRole('dialog', { name: 'Zeitraum' });
    await user.click(within(sheet).getByRole('button', { name: '2025' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(router.state.location.search).toBe('?zeitraum=2025');
    expect(screen.getByRole('button', { name: 'Zeitraum wählen, jetzt 2025' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Platz 1, Anna, 1 Sieg' })).toBeInTheDocument();
  });

  it('AK-6: an own range shows its errors at once and says how many matches it holds', async () => {
    const user = userEvent.setup();
    const { router } = await renderStatistics(PAGE);

    await user.click(await screen.findByRole('button', { name: 'Zeitraum wählen, jetzt Gesamt' }));
    const sheet = screen.getByRole('dialog', { name: 'Zeitraum' });
    const from = within(sheet).getByLabelText('Von');
    const to = within(sheet).getByLabelText('Bis');

    fireEvent.change(from, { target: { value: '2026-11-05' } });
    fireEvent.change(to, { target: { value: '2026-10-01' } });
    expect(within(sheet).getByRole('alert')).toHaveTextContent('Beginn nach Ende');
    const take = within(sheet).getByRole('button', { name: 'Übernehmen' });
    expect(take).toHaveAttribute('aria-disabled', 'true');
    // A tap on the greyed-out button takes nothing.
    await user.click(take);
    expect(screen.getByRole('dialog', { name: 'Zeitraum' })).toBeInTheDocument();

    fireEvent.change(to, { target: { value: '' } });
    expect(within(sheet).getByRole('alert')).toHaveTextContent('Beginn und Ende wählen');

    fireEvent.change(from, { target: { value: '2024-01-01' } });
    fireEvent.change(to, { target: { value: '2024-12-31' } });
    expect(within(sheet).queryByRole('alert')).not.toBeInTheDocument();
    expect(
      within(sheet).getByRole('button', { name: 'Keine Partien im Zeitraum' }),
    ).toHaveAttribute('aria-disabled', 'true');

    fireEvent.change(from, { target: { value: '2026-10-01' } });
    fireEvent.change(to, { target: { value: '2026-11-05' } });
    await user.click(within(sheet).getByRole('button', { name: '2 Partien zeigen' }));
    expect(router.state.location.search).toBe('?zeitraum=2026-10-01_2026-11-05');
    expect(
      screen.getByRole('button', { name: 'Zeitraum wählen, jetzt 01.10. – 05.11.2026' }),
    ).toBeInTheDocument();
  });

  it('AK-6: an end in the future is an error', async () => {
    const user = userEvent.setup();
    await renderStatistics(PAGE);

    await user.click(await screen.findByRole('button', { name: 'Zeitraum wählen, jetzt Gesamt' }));
    const sheet = screen.getByRole('dialog', { name: 'Zeitraum' });
    fireEvent.change(within(sheet).getByLabelText('Bis'), { target: { value: '2999-01-01' } });
    expect(within(sheet).getByRole('alert')).toHaveTextContent('Ende in der Zukunft');
  });

  it('the period sheet closes with Escape and with the grip without a change', async () => {
    const user = userEvent.setup();
    const { router } = await renderStatistics(PAGE);

    await user.click(await screen.findByRole('button', { name: 'Zeitraum wählen, jetzt Gesamt' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Zeitraum wählen, jetzt Gesamt' }));
    await user.click(screen.getByRole('button', { name: 'Schließen' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(router.state.location.search).toBe('');
  });

  it('AK-5: a period without matches says so and offers another one', async () => {
    const user = userEvent.setup();
    await renderStatistics(`${PAGE}?zeitraum=2024`);

    expect(await screen.findByText('Keine Partien im Zeitraum')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Zeitraum ändern' }));
    expect(screen.getByRole('dialog', { name: 'Zeitraum' })).toBeInTheDocument();
  });
});

describe('US-ST-04 Progression of the wins (design I3-E)', () => {
  it('AK-4: from three matches in the filter the progression stands under the ranking', async () => {
    await renderStatistics(PAGE);

    const ranking = await screen.findByRole('heading', { name: 'Rangliste' });
    const progression = screen.getByRole('heading', { name: 'Verlauf' });
    expect(
      ranking.compareDocumentPosition(progression) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByText('Siege je Partie')).toBeInTheDocument();
  });

  it('AK-4: with fewer than three matches there is no progression', async () => {
    await renderStatistics(PAGE, MATCHES.slice(0, 2));

    await screen.findByRole('heading', { name: 'Rangliste' });
    expect(screen.queryByRole('heading', { name: 'Verlauf' })).not.toBeInTheDocument();
  });

  it('AK-3: the filter applies, one Catan match is too few for a progression', async () => {
    await renderStatistics(`${PAGE}?spiel=${CATAN_GAME_ID}`);

    await screen.findByRole('heading', { name: 'Rangliste' });
    expect(screen.queryByRole('heading', { name: 'Verlauf' })).not.toBeInTheDocument();
  });
});

describe('US-ST-05 Records (design I3-D)', () => {
  it('AK-1: the series and the drought name the person and the span', async () => {
    await renderStatistics(PAGE);

    expect(await screen.findByRole('heading', { name: 'Rekorde' })).toBeInTheDocument();
    expect(screen.getByText('Ewige Serie')).toBeInTheDocument();
    expect(screen.getByText('4 Siege')).toBeInTheDocument();
    expect(screen.getByText('seit 01.03.2026')).toBeInTheDocument();
    expect(screen.getByText('Längste Durststrecke')).toBeInTheDocument();
  });

  it('AK-1: equal records all show, at most three and then "+N weitere"', async () => {
    const user = userEvent.setup();
    // Two wins in a row for Anna, Ben, Clara and again Anna: four eternal streaks of two.
    const winners = [ANNA, ANNA, BEN, BEN, CLARA, CLARA, ANNA, ANNA];
    await renderStatistics(
      PAGE,
      winners.map((winner, index) =>
        match(20 + index, { date: day(`2026-10-0${String(index + 1)}`), winnerIds: [winner] }),
      ),
    );

    expect(await screen.findByText('Ewige Serie')).toBeInTheDocument();
    expect(screen.getByText('01.10. – 02.10.2026')).toBeInTheDocument();
    expect(screen.getByText('03.10. – 04.10.2026')).toBeInTheDocument();
    expect(screen.getByText('05.10. – 06.10.2026')).toBeInTheDocument();
    const more = screen.getByRole('button', { name: '+1 weitere' });
    await user.click(more);
    expect(more).toHaveAttribute('aria-expanded', 'true');
    expect(more).toHaveTextContent('Weniger');
    expect(screen.getByText('seit 07.10.2026')).toBeInTheDocument();
  });

  it('PO 27.11.2026: a tap on a series shows its matches, a row opens one', async () => {
    const user = userEvent.setup();
    const { router } = await renderStatistics(PAGE);

    await user.click(
      await screen.findByRole('button', { name: 'Ewige Serie: 4 Siege, Partien ansehen' }),
    );
    const sheet = screen.getByRole('dialog', { name: 'Ewige Serie' });
    // Ben's four wins in a row, newest first as in the results; not Anna's first match.
    const rows = within(sheet).getAllByRole('link');
    expect(rows).toHaveLength(4);
    expect(within(sheet).getByText('Ben')).toBeInTheDocument();
    expect(within(sheet).getByText('Catan')).toBeInTheDocument();
    const [newest] = rows;
    assert(newest !== undefined, 'a row');
    await user.click(newest);
    expect(router.state.location.pathname).toBe(
      `/verwaltung/gruppen/${TABLE.id}/ergebnisse/${MATCHES[4]?.id ?? ''}`,
    );
  });

  it('PO 27.11.2026: with equal records each line shows the matches of its series', async () => {
    const user = userEvent.setup();
    const winners = [ANNA, ANNA, BEN, BEN];
    await renderStatistics(
      PAGE,
      winners.map((winner, index) =>
        match(40 + index, { date: day(`2026-10-0${String(index + 1)}`), winnerIds: [winner] }),
      ),
    );

    await user.click(
      await screen.findByRole('button', {
        name: 'Ewige Serie: 2 Siege, Anna, 01.10. – 02.10.2026, Partien ansehen',
      }),
    );
    const sheet = screen.getByRole('dialog', { name: 'Ewige Serie' });
    expect(within(sheet).getAllByRole('link')).toHaveLength(2);
    expect(within(sheet).getByText('01.10. – 02.10.2026')).toBeInTheDocument();
  });

  it('AK-2: the longest match of one game opens that match', async () => {
    const user = userEvent.setup();
    const { router } = await renderStatistics(`${PAGE}?spiel=${CATAN_GAME_ID}`);

    await user.click(
      await screen.findByRole('link', { name: 'Längste Partie: 1 h 30 min, Partie ansehen' }),
    );
    expect(router.state.location.pathname).toBe(
      `/verwaltung/gruppen/${TABLE.id}/ergebnisse/${CATAN.id}`,
    );
    // The shortest match needs two matches with a duration.
    expect(screen.queryByText('Kürzeste Partie')).not.toBeInTheDocument();
  });
});

describe('US-ST-07 Freundliche Statistik (design I6-B2 F2)', () => {
  async function renderFriendly(): Promise<ReturnType<typeof renderWithApp>> {
    const view = renderWithApp(<StatisticsRoutes />, { path: PAGE });
    await view.db.meta.put({ key: 'settings', value: { friendlyStatistics: true } });
    await seed(view.db, MATCHES);
    return view;
  }

  it('AK-2, AK-4: no drought and no "Letzter" in the key figures, the others stay', async () => {
    const user = userEvent.setup();
    await renderFriendly();

    await user.click(await screen.findByRole('button', { name: 'Platz 3, Clara, 0 Siege' }));
    const details = screen.getByRole('group', { name: 'Kennzahlen von Clara' });
    expect(
      within(details)
        .getAllByRole('term')
        .map((term) => term.textContent),
    ).toEqual(['Siege', 'Siegquote', 'Längste Serie', 'Ø Platz']);
  });

  it('AK-2, AK-4: the record of the longest drought is gone, the series stays', async () => {
    await renderFriendly();

    expect(await screen.findByText('Ewige Serie')).toBeInTheDocument();
    expect(screen.queryByText(/Durststrecke/u)).not.toBeInTheDocument();
    expect(screen.queryByText(/Letzter/u)).not.toBeInTheDocument();
  });

  it('AK-3: a last place counts at its number in the place bar', async () => {
    await renderFriendly();
    await screen.findByText('Ewige Serie');

    // Catan with 7, 10 and 8 points: Anna was last, on place 3.
    expect(
      screen
        .getAllByRole('img', { name: /Platz \d+/u })
        .map((bar) => bar.getAttribute('aria-label')),
    ).toEqual(['1. Platz 1', '3. Platz 1', '2. Platz 1']);
  });

  it('AK-2: "So rechnet die Statistik" explains neither', async () => {
    const user = userEvent.setup();
    await renderFriendly();

    await user.click(await screen.findByRole('button', { name: 'So rechnet die Statistik' }));
    const sheet = screen.getByRole('dialog', { name: 'So rechnet die Statistik' });
    expect(sheet).not.toHaveTextContent(/Durststrecke|Letzter/u);
    expect(within(sheet).getAllByRole('heading', { level: 3 })).toHaveLength(12);
    expect(sheet).toHaveTextContent('Bei Siegquote und Serie zählt es als Partie ohne Sieg.');
    expect(sheet).toHaveTextContent('Die „Ewige Serie“ zählt ab zwei Siegen.');
  });

  it('F2: a small line at the end leads to the switch, only while it is on', async () => {
    const user = userEvent.setup();
    const { router, db } = await renderFriendly();

    expect(await screen.findByText('Freundliche Statistik')).toBeInTheDocument();
    await db.meta.put({ key: 'settings', value: {} });
    await waitFor(() => {
      expect(screen.queryByText('Freundliche Statistik')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Längste Durststrecke')).toBeInTheDocument();

    await db.meta.put({ key: 'settings', value: { friendlyStatistics: true } });
    await user.click(await screen.findByRole('link', { name: 'Einstellungen' }));
    expect(router.state.location).toMatchObject({
      pathname: '/einstellungen',
      state: { highlight: 'friendlyStatistics' },
    });
  });

  // The rows wait for the screen before their bars and numbers start. If the settings arrived
  // after the matches, nobody watched them: bars and numbers stayed empty (PO 22.12.2026).
  it.each(['settings', 'matches'] as const)(
    'every row appears if the %s arrive last, also after switching while the page is open',
    async (late) => {
      vi.stubGlobal('IntersectionObserver', EverythingOnScreen);
      onTestFinished(() => {
        heldBack.what = null;
        vi.unstubAllGlobals();
      });
      heldBack.what = late;
      const { db } = await renderFriendly();
      await screen.findByRole('tab', { name: 'Statistik' });
      expect(await db.matches.count()).toBe(MATCHES.length);
      expect(screen.queryByText('Ewige Serie')).not.toBeInTheDocument();

      heldBack.what = null;
      await db.meta.put({ key: 'settings', value: { friendlyStatistics: true } });
      await db.matches.put(CATAN);
      await screen.findByText('Ewige Serie');
      await waitFor(() => {
        expect(waitingRows()).toEqual([]);
      });

      await db.meta.put({ key: 'settings', value: {} });
      await screen.findByText('Längste Durststrecke');
      await waitFor(() => {
        expect(waitingRows()).toEqual([]);
      });
    },
  );
});
