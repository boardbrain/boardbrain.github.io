import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { PersonId } from '@/core/model';
import { winProgression } from '@/core/stats';
import { ANNA, BEN, CLARA, DAVID, TABLE, series } from '@tests/support/statsFakes';
import { WinsChartBody } from './WinsChart';

const NAMES = new Map<PersonId, string>([
  [ANNA, 'Anna'],
  [BEN, 'Ben'],
  [CLARA, 'Clara'],
  [DAVID, 'David'],
]);
const COLORS = new Map<PersonId, string>([
  [ANNA, 'var(--color-group-red)'],
  [BEN, 'var(--color-group-blue)'],
  [CLARA, 'var(--color-group-green)'],
  [DAVID, 'var(--color-group-teal)'],
]);

// Anna, a draw of Ben and Clara, Anna again, David: Anna 2, David 1, Ben and Clara 0.
const MATCHES = series([
  { winners: [ANNA] },
  { winners: [BEN, CLARA] },
  { winners: [ANNA] },
  { winners: [DAVID] },
]);

function renderChart(): void {
  render(
    <WinsChartBody
      progression={winProgression(MATCHES, TABLE)}
      matches={MATCHES}
      nameOf={(personId) => NAMES.get(personId) ?? ''}
      colorOf={(personId) => COLORS.get(personId) ?? ''}
      gameNameOf={() => 'Uno'}
      width={320}
    />,
  );
}

function coin(name: RegExp): HTMLElement {
  return screen.getByRole('button', { name });
}

describe('US-ST-04 progression of the wins (design I3-E)', () => {
  it('AK-1: the chart describes the state of every person, a draw is no win', () => {
    renderChart();

    expect(screen.getByRole('img')).toHaveAccessibleName(
      'Verlauf der Siege: Anna 2, David 1, Ben 0, Clara 0',
    );
    expect(screen.getByText('01.01.2026')).toBeInTheDocument();
    expect(screen.getByText('04.01.2026')).toBeInTheDocument();
  });

  it('AK-3: every line has the colour of its person', () => {
    renderChart();

    // The colour as set on the line: jsdom 31 does not resolve a custom property in the computed
    // style, so toHaveStyle would only see "none".
    const strokeOf = (personId: PersonId): string =>
      screen.getByTestId(`line-${personId}`).style.stroke;
    for (const personId of TABLE) {
      expect(strokeOf(personId)).toBe(COLORS.get(personId));
    }
    expect(strokeOf(BEN)).not.toBe(COLORS.get(ANNA));
  });

  it('AK-5: a coin with the initial stands at the end of every line', () => {
    renderChart();

    expect(coin(/^Anna, 2 Siege$/u)).toHaveTextContent('A');
    expect(coin(/^David, 1 Sieg$/u)).toHaveTextContent('D');
    expect(coin(/^Ben, 0 Siege$/u)).toHaveTextContent('B');
    expect(coin(/^Clara, 0 Siege$/u)).toHaveTextContent('C');
  });

  // A finger taps without hovering first; jsdom has no layout for the mouse over the coins.
  it('AK-6: a tap on a coin highlights the person, a second tap shows all again', () => {
    renderChart();
    expect(screen.getByText('Wischen für jede Partie · Antippen hebt hervor')).toBeInTheDocument();

    fireEvent.click(coin(/^Anna/u));

    expect(coin(/^Anna/u)).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('· 2 Siege in 4 Partien')).toBeInTheDocument();

    fireEvent.click(coin(/^Anna/u));

    expect(coin(/^Anna/u)).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('Wischen für jede Partie · Antippen hebt hervor')).toBeInTheDocument();
  });

  it('AK-7: reading a match names it with its winner, the coins show the state after it', async () => {
    const user = userEvent.setup();
    renderChart();
    const slider = screen.getByRole('slider', { name: 'Partie im Verlauf' });

    slider.focus();
    await user.keyboard('{ArrowLeft}{ArrowLeft}');

    expect(screen.getByText('Partie 2')).toBeInTheDocument();
    expect(screen.getByText('· 02.01.2026 · Uno')).toBeInTheDocument();
    expect(screen.getByText('Unentschieden')).toBeInTheDocument();
    expect(slider).toHaveAttribute('aria-valuetext', 'Partie 2, 02.01.2026, Uno, Ben und Clara');
    expect(coin(/^Anna/u)).toHaveTextContent('1');
    expect(coin(/^David/u)).toHaveTextContent('0');

    await user.keyboard('{Home}');
    expect(screen.getByText('Partie 1')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByText(/^Partie \d/u)).not.toBeInTheDocument();
    expect(within(slider).getByRole('button', { name: /^Anna/u })).toHaveTextContent('A');
  });
});
