import { expect, test } from './fixtures';
import { seedDatabase, seedResults } from './seedDatabase';

const TABLE = { name: 'Freitagsrunde', members: ['Anna', 'Ben', 'Clara', 'David'] };

function day(back: number): string {
  const date = new Date();
  date.setDate(date.getDate() - back);
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Two Catan matches with a duration, then Uno; Ben wins the last two in a row.
const RESULTS = [
  { date: day(30), winners: ['Anna'], scores: [10, 8, 7, 6], durationMinutes: 75 },
  { date: day(20), winners: ['Ben'], scores: [6, 10, 9, 5], durationMinutes: 50 },
  { date: day(10), game: 'Uno', winners: ['Clara'] },
  { date: day(5), game: 'Uno', winners: ['Ben'] },
  { date: day(2), game: 'Uno', winners: ['Ben'] },
];

test.describe('US-ST-01 to US-ST-05 statistics of a table (design I3-D)', () => {
  test('the card "Statistik" leads to the table; criterion, game, record and period work', async ({
    page,
  }) => {
    await seedResults(page, TABLE, RESULTS);

    // US-ST-01 AK-7: the third card of the hand, then the table.
    await page
      .getByRole('navigation', { name: 'Hauptnavigation' })
      .getByRole('link', { name: 'Statistik' })
      .click();
    await expect(page.getByRole('heading', { name: 'Statistik', level: 1 })).toBeVisible();
    await page.getByRole('link', { name: 'Freitagsrunde, 5 Partien, vorn Ben, 3 Siege' }).click();
    await expect(page.getByRole('heading', { name: 'Freitagsrunde', level: 1 })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Statistik', selected: true })).toBeVisible();

    // US-ST-01 AK-1, AK-6: podium by wins and the current series of Ben.
    const podium = page.getByRole('region', { name: 'Podest nach Siege' });
    await expect(podium.getByRole('listitem', { name: 'Platz 1: Ben, 3 Siege' })).toBeVisible();
    await page.getByRole('button', { name: 'Ben, 2 Siege in Folge, Kennzahlen zeigen' }).click();
    await expect(page.getByRole('group', { name: 'Kennzahlen von Ben' })).toBeVisible();

    // US-ST-02: another criterion.
    await page.getByRole('radio', { name: 'Längste Serie' }).click();
    await expect(page.getByRole('region', { name: 'Podest nach Längste Serie' })).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Platz 1, Ben, 2 Siege in Folge' }),
    ).toBeVisible();

    // US-ST-03 AK-1: only Catan, with victory points.
    await page
      .getByRole('radiogroup', { name: 'Spiel' })
      .getByRole('radio', { name: /Catan/u })
      .click();
    await expect(page.getByRole('radio', { name: 'Ø Siegpunkte' })).toBeVisible();
    await page.getByRole('radio', { name: 'Ø Siegpunkte' }).click();
    await expect(
      page.getByRole('button', { name: 'Platz 1, Ben, 9,00 Ø Siegpunkte' }),
    ).toBeVisible();

    // US-ST-05: a record opens its match; back returns to the same view.
    await page.getByRole('link', { name: 'Kürzeste Partie: 50 min, Partie ansehen' }).click();
    await expect(page.getByRole('heading', { name: 'Catan', level: 1 })).toBeVisible();
    await page.getByRole('button', { name: 'Zurück' }).click();
    await expect(page.getByRole('radio', { name: 'Ø Siegpunkte' })).toBeChecked();

    // PO 27.11.2026: the eternal streak shows its matches.
    await page.getByRole('radio', { name: /Alle/u }).click();
    await page.getByRole('button', { name: 'Ewige Serie: 2 Siege, Partien ansehen' }).click();
    const series = page.getByRole('dialog', { name: 'Ewige Serie' });
    await expect(series.getByRole('link')).toHaveCount(2);
    await page.keyboard.press('Escape');
    await expect(series).toBeHidden();

    // US-ST-03 AK-6: an own period.
    await page.getByRole('button', { name: 'Zeitraum wählen, jetzt Gesamt' }).click();
    const sheet = page.getByRole('dialog', { name: 'Zeitraum' });
    await sheet.getByLabel('Von').fill(day(12));
    await sheet.getByLabel('Bis').fill(day(1));
    await sheet.getByRole('button', { name: '3 Partien zeigen' }).click();
    await expect(sheet).toBeHidden();
    await expect(page.getByRole('button', { name: 'Platz 1, Ben, 2 Siege' })).toBeVisible();
  });

  test('US-ST-04: the progression of the wins, highlight, reading a match, filter', async ({
    page,
  }) => {
    await seedResults(page, TABLE, RESULTS);
    await page.goto('/#/statistik');
    await page.getByRole('link', { name: 'Freitagsrunde, 5 Partien, vorn Ben, 3 Siege' }).click();

    // AK-1, AK-4: under the ranking, a draw-free line per person.
    const progression = page.getByRole('region', { name: 'Verlauf' });
    await progression.scrollIntoViewIfNeeded();
    await expect(
      progression.getByRole('img', { name: 'Verlauf der Siege: Ben 3, Anna 1, Clara 1, David 0' }),
    ).toBeVisible();

    // AK-5, AK-6: a coin highlights its person, a second tap shows all again.
    const ben = progression.getByRole('button', { name: 'Ben, 3 Siege' });
    // The coins pop up only after the lines are drawn; before, a coin is invisible and small,
    // and a tap on it may land while the page still settles (lost on webkit-phone, 1 in 30).
    await expect.poll(async () => (await ben.boundingBox())?.width).toBe(20);
    await ben.click();
    await expect(ben).toHaveAttribute('aria-pressed', 'true');
    await expect(progression.getByText('· 3 Siege in 5 Partien')).toBeVisible();
    await ben.click();
    await expect(ben).toHaveAttribute('aria-pressed', 'false');

    // AK-7: a sideways drag reads single matches; letting go shows the end again.
    const plot = progression.getByRole('slider', { name: 'Partie im Verlauf' });
    // The mouse only reaches what is on screen: the chart in the middle, also on tall tablets.
    await plot.evaluate((element) => {
      element.scrollIntoView({ block: 'center' });
    });
    const box = await plot.boundingBox();
    if (box === null) throw new Error('no plot');
    await page.mouse.move(box.x + 30, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.45, box.y + box.height / 2, { steps: 6 });
    await expect(progression.getByText(/^Partie [23]$/u)).toBeVisible();
    await page.mouse.up();
    await page.mouse.move(box.x + box.width + 40, box.y - 40);
    await expect(progression.getByText(/^Partie \d$/u)).toBeHidden();

    // AK-3: the filter applies to the progression.
    await page
      .getByRole('radiogroup', { name: 'Spiel' })
      .getByRole('radio', { name: /Uno/u })
      .click();
    await expect(
      progression.getByRole('img', { name: 'Verlauf der Siege: Ben 2, Clara 1, Anna 0, David 0' }),
    ).toBeVisible();

    // AK-6, K-47: a tap on the slope between two matches highlights its line. Halfway up the
    // last slope of Ben (from 1 to 2 wins) no point of a match is near.
    await plot.evaluate((element) => {
      element.scrollIntoView({ block: 'center' });
    });
    const slope = await progression.locator('svg[role="img"]').evaluate((svg) => {
      const ends = [...svg.querySelectorAll('[data-testid^="line-"]')].map((path) =>
        [...(path.getAttribute('d') ?? '').matchAll(/[ML]([\d.]+),([\d.]+)/gu)].map((point) => ({
          x: Number(point[1]),
          y: Number(point[2]),
        })),
      );
      // The leader ends highest.
      const leader = ends.reduce((a, b) => ((b.at(-1)?.y ?? 0) < (a.at(-1)?.y ?? 0) ? b : a));
      const from = leader.at(-2) ?? { x: 0, y: 0 };
      const to = leader.at(-1) ?? { x: 0, y: 0 };
      const box = svg.getBoundingClientRect();
      return { x: box.left + (from.x + to.x) / 2, y: box.top + (from.y + to.y) / 2 };
    });
    await page.mouse.click(slope.x, slope.y);
    await expect(progression.getByRole('button', { name: 'Ben, 2 Siege' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    // Over the chart the mouse reads the match below it; away from it the line shows the person.
    await page.mouse.move(1, 1);
    await expect(progression.getByText('· 2 Siege in 3 Partien')).toBeVisible();

    await page
      .getByRole('radiogroup', { name: 'Spiel' })
      .getByRole('radio', { name: /Catan/u })
      .click();
    await expect(progression).toBeHidden();
  });

  test('K-39, US-ER-04 AK-3: the filter of the statistics applies to the results', async ({
    page,
  }) => {
    await seedResults(page, TABLE, RESULTS);
    await page.goto('/#/statistik');
    await page.getByRole('link', { name: 'Freitagsrunde, 5 Partien, vorn Ben, 3 Siege' }).click();

    // Uno in the statistics, then the tab "Ergebnisse": the filter stays and keeps three of five.
    await page
      .getByRole('radiogroup', { name: 'Spiel' })
      .getByRole('radio', { name: /Uno/u })
      .click();
    await page.getByRole('tab', { name: 'Ergebnisse' }).click();
    const results = page.getByRole('tabpanel', { name: 'Ergebnisse' });
    const rows = results.getByRole('link', { name: /gewinnt/u });
    await expect(rows).toHaveCount(3);
    await expect(results.getByRole('link', { name: /^Catan/u })).toHaveCount(0);
    await expect(
      results.getByRole('radiogroup', { name: 'Spiel' }).getByRole('radio', { name: /Uno/u }),
    ).toBeChecked();

    // A result opens; back returns to the filtered list.
    await rows.first().click();
    await expect(page.getByRole('heading', { name: 'Uno', level: 1 })).toBeVisible();
    await page.getByRole('button', { name: 'Zurück' }).click();
    await expect(rows).toHaveCount(3);

    // All games again in the list, also back in the statistics.
    await results
      .getByRole('radiogroup', { name: 'Spiel' })
      .getByRole('radio', { name: /Alle/u })
      .click();
    await expect(rows).toHaveCount(5);
    await page.getByRole('tab', { name: 'Statistik' }).click();
    await expect(
      page.getByRole('radiogroup', { name: 'Spiel' }).getByRole('radio', { name: /Alle/u }),
    ).toBeChecked();
  });

  test('a table without results invites to enter the first one', async ({ page }) => {
    await seedDatabase(page, [TABLE]);

    await page.goto('/#/statistik');
    await page.getByRole('link', { name: 'Freitagsrunde, noch keine Partien' }).click();

    await expect(page.getByText('Noch keine Ergebnisse')).toBeVisible();
    await expect(
      page.getByRole('tabpanel', { name: 'Statistik' }).getByRole('link', {
        name: 'Ergebnis eintragen',
      }),
    ).toBeVisible();
  });
});
