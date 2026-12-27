import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { seedResults, type SeedResult } from './seedDatabase';

// K-43: a person shows as a coin, a seat or a swatch with the first letter of their name, on many
// pages. The letter stands in the middle with every system font, and an emoji stays whole.

const TABLE = { name: 'Freitagsrunde', members: ['Maximilian', 'Dora', 'Änne', '🦊 Fuchs'] };
const SIGNS = ['M', 'D', 'Ä', '🦊'];
const RESULTS: readonly SeedResult[] = [
  { date: '2026-10-29', winners: ['Maximilian'], scores: [10, 8, 7, 5] },
  { date: '2026-10-30', game: 'Wizard', winners: ['🦊 Fuchs'], scores: [120, 90, 80, 210] },
];
const id = (number: number): string =>
  `00000000-0000-4000-8000-${String(number).padStart(12, '0')}`;
const TABLE_ID = id(101);
const WIZARD = id(201);

type Signs = { readonly shown: string[]; readonly problems: string[] };

// Every sign on the page and those that do not stand in the middle of their shape. The box of a
// sign is as high as a capital letter, so its middle is the middle of the letter. In the page.
function readSigns(signs: readonly string[]): Signs {
  const pen = document.createElement('canvas').getContext('2d');
  const shown = new Set<string>();
  const problems: string[] = [];
  for (const sign of Array.from(document.querySelectorAll('main span'))) {
    const text = sign.textContent;
    const shape = sign.parentElement?.getBoundingClientRect();
    if (sign.childElementCount > 0 || !signs.includes(text) || pen === null || !shape) continue;
    // Folded parts of a page are not drawn yet.
    if (!sign.checkVisibility()) continue;
    shown.add(text);
    const box = sign.getBoundingClientRect();
    const { fontFamily, fontSize, fontWeight } = getComputedStyle(sign);
    pen.font = `${fontWeight} ${fontSize} ${fontFamily}`;
    const capital = pen.measureText('H').actualBoundingBoxAscent;
    const right = (box.left + box.right - shape.left - shape.right) / 2;
    const low = (box.top + box.bottom - shape.top - shape.bottom) / 2;
    if (Math.abs(right) > 0.75 || Math.abs(low) > 0.75 || Math.abs(box.height - capital) > 1) {
      problems.push(
        `${text} ${right.toFixed(2)} px right, ${low.toFixed(2)} px low, ` +
          `${box.height.toFixed(1)} instead of ${capital.toFixed(1)} px high`,
      );
    }
  }
  return { shown: [...shown].sort(), problems };
}

async function expectSignsInTheMiddle(
  page: Page,
  where: string,
  signs: readonly string[],
): Promise<void> {
  // Asked again until the page rests: cards and rows may still move in.
  await expect
    .poll(() => page.evaluate(readSigns, SIGNS), { message: where })
    .toEqual({ shown: signs.toSorted(), problems: [] });
}

test.describe('K-43 the sign of a person', () => {
  test('stands in the middle of coins, seats and swatches, an emoji is whole', async ({ page }) => {
    await seedResults(page, TABLE, RESULTS, { Wizard: 'highest-wins' });
    for (const [where, hash] of [
      ['persons', '/verwaltung/personen'],
      ['table', `/verwaltung/gruppen/${TABLE_ID}`],
      ['editing a table', `/verwaltung/gruppen/${TABLE_ID}/bearbeiten`],
      ['result of Catan', `/verwaltung/gruppen/${TABLE_ID}/ergebnisse/${id(1001)}`],
      ['result with points', `/verwaltung/gruppen/${TABLE_ID}/ergebnisse/${id(1002)}`],
      ['entering a result', `/ergebnis/neu/${WIZARD}/${TABLE_ID}`],
      ['statistics', `/statistik/${TABLE_ID}`],
    ] as const) {
      await page.goto(`/#${hash}`);
      await expectSignsInTheMiddle(page, where, SIGNS);
    }
    // A list goes by the first letter of a name, not by the emoji before it.
    await page.goto('/#/verwaltung/personen');
    await expect(page.getByRole('list', { name: 'Alle Personen' }).getByRole('link')).toHaveText([
      /Änne/u,
      /Dora/u,
      /Fuchs/u,
      /Maximilian/u,
    ]);
    // The card of a table shows only its winners.
    await page.goto('/#/statistik');
    await expectSignsInTheMiddle(page, 'tables of the statistics', ['M', '🦊']);
  });
});
