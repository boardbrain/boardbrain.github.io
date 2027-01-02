import { readFileSync } from 'node:fs';
import type { Locator, Page } from '@playwright/test';
import { CATAN_GAME_ID } from '@/games/catan';
import { expect, storageNotProtected, test } from './fixtures';
import {
  BOUNDARY_CATAN_TABLE,
  BOUNDARY_GAME,
  BOUNDARY_LONG_GAME,
  BOUNDARY_TABLE,
  importFileOf,
  markDataLossNoticeSeen,
  patchAppState,
  seedBoundary,
  seedDatabase,
  seedMatch,
  seedResults,
  type SeedResult,
} from './seedDatabase';
import { expectNoProblems, NARROWEST } from './boundaryChecks';
import { scrollByHand } from './scrolling';

// Ids of the boundary data (seedDatabase.ts): the large table and Wizard come first.
const id = (number: number): string =>
  `00000000-0000-4000-8000-${String(number).padStart(12, '0')}`;
const LARGE = id(101);
const CATAN_TABLE = id(102);
const WIZARD = id(201);
const LONG_GAME = id(202);
const SCORED = id(1001);
const RANKED = id(1002);
const CATAN_MATCH = id(1004);
const BOUND_TABLE = id(103);
const FIRST_PERSON = id(1);

// K-41: every card of a list is as large as the others, in the format 5 : 7.4 of a playing
// card, and nothing sticks out of it, however long the name.
const CARD_RATIO = 7.4 / 5;

// The differences from that format; empty when every card fits. Measured in the page.
function cardProblems(list: Element, ratio: number): string[] {
  const cards = Array.from(list.children, (item) => item.firstElementChild).filter(
    (card) => card instanceof HTMLElement,
  );
  const [first] = cards;
  if (first === undefined) return ['no cards'];
  const size = (card: HTMLElement): string => {
    const box = card.getBoundingClientRect();
    return `${String(Math.round(box.width))}x${String(Math.round(box.height))}`;
  };
  return cards.flatMap((card) => {
    const box = card.getBoundingClientRect();
    const firstBox = first.getBoundingClientRect();
    const problems: string[] = [];
    if (Math.abs(box.width - firstBox.width) > 1 || Math.abs(box.height - firstBox.height) > 1) {
      problems.push(`size ${size(card)} instead of ${size(first)}`);
    }
    if (box.width === 0 || Math.abs(box.height / box.width - ratio) >= 0.02) {
      problems.push(`format ${size(card)}`);
    }
    if (card.scrollHeight > card.clientHeight + 1 || card.scrollWidth > card.clientWidth + 1) {
      problems.push(`content sticks out: ${card.textContent.trim().slice(0, 40)}`);
    }
    return problems;
  });
}

async function expectUniformCards(page: Page, list: Locator, where: string): Promise<void> {
  // Asked again until the page rests: after a change of page the old list may still leave.
  await expect.poll(() => list.evaluate(cardProblems, CARD_RATIO), { message: where }).toEqual([]);
  await expectNoProblems(page, where);
}

// K-42: the head of a page keeps its height with every title; a long title gets at most two lines.
// The differences, measured in the page; empty when the head fits.
function headProblems(title: Element): string[] {
  const head = title.parentElement?.parentElement;
  if (!(title instanceof HTMLElement) || head === null || head === undefined) return ['no head'];
  const probe = document.createElement('div');
  probe.style.height = 'var(--page-head-height)';
  document.body.append(probe);
  const headHeight = probe.getBoundingClientRect().height;
  probe.remove();
  const problems: string[] = [];
  const height = head.getBoundingClientRect().height;
  if (height > headHeight + 1) problems.push(`head ${String(Math.round(height))} px high`);
  const lines = Math.round(
    title.clientHeight / Number.parseFloat(getComputedStyle(title).lineHeight),
  );
  if (lines > 2) problems.push(`title in ${String(lines)} lines`);
  if (title.scrollWidth > title.clientWidth + 1) problems.push('title wider than the head');
  return problems;
}

async function expectHeadKeepsHeight(page: Page, where: string): Promise<void> {
  const title = page.locator('main h1').first();
  await expect.poll(() => title.evaluate(headProblems), { message: where }).toEqual([]);
}

// I6-D2: what lies side by side in the head and the row of its tabs keeps apart, however long the
// name. Measured in the page; empty when nothing overlaps.
function headOverlaps(title: Element): string[] {
  const head = title.parentElement?.parentElement;
  const view = title.closest('main')?.parentElement;
  if (head === null || head === undefined || view === null || view === undefined)
    return ['no head'];
  const text = document.createRange();
  text.selectNodeContents(title);
  const tabs = head.hasAttribute('data-row') ? view.querySelectorAll('main [role="tab"]') : [];
  const parts = [...head.querySelectorAll('button, a[href]'), text, ...tabs]
    .map((part) => part.getBoundingClientRect())
    .sort((a, b) => a.left - b.left);
  const problems = parts.flatMap((part, index) => {
    const next = parts[index + 1];
    return next === undefined || part.right <= next.left + 1
      ? []
      : [`${String(Math.round(part.right))} px over ${String(Math.round(next.left))} px`];
  });
  const top = view.getBoundingClientRect().top;
  if (parts.some((part) => part.top < top)) problems.push('cut off at the top');
  return problems;
}

async function visit(page: Page, hash: string): Promise<void> {
  await page.goto(`/#${hash}`);
  await page.locator('main').first().waitFor();
  await expectNoProblems(page, hash);
}

test.describe('K-22 boundaries: 12 persons with long names on narrow screens', () => {
  test.beforeEach(async ({ page }, info) => {
    if (info.project.name.endsWith('-phone')) {
      const size = page.viewportSize();
      await page.setViewportSize({ width: NARROWEST, height: size?.height ?? 700 });
    }
  });

  test('management, tables and persons', async ({ page }) => {
    // Many pages, each with its checks: on WebKit on GitHub close to the usual 30 s.
    test.slow();
    await seedBoundary(page);
    for (const hash of [
      '/',
      '/verwaltung',
      '/verwaltung/partien',
      '/verwaltung/personen',
      `/verwaltung/personen/${FIRST_PERSON}`,
      `/verwaltung/personen/${FIRST_PERSON}?reiter=ergebnisse`,
      '/verwaltung/gruppen',
      `/verwaltung/gruppen/${LARGE}`,
      `/verwaltung/gruppen/${LARGE}/bearbeiten`,
      `/verwaltung/gruppen/${LARGE}/ergebnis`,
      `/verwaltung/gruppen/${LARGE}/ergebnisse/${SCORED}`,
      `/verwaltung/gruppen/${LARGE}/ergebnisse/${SCORED}/bearbeiten`,
      `/verwaltung/gruppen/${LARGE}/ergebnisse/${RANKED}`,
      `/verwaltung/gruppen/${CATAN_TABLE}/ergebnisse/${CATAN_MATCH}`,
      '/verwaltung/spiele',
      `/verwaltung/spiele/${WIZARD}`,
      `/verwaltung/spiele/${LONG_GAME}`,
      '/verwaltung/spiele/neu',
      '/diagnose',
    ]) {
      await visit(page, hash);
    }
    // K-46: the diagnostics with every group open.
    const heads = page.getByRole('main').getByRole('button', { expanded: false });
    while ((await heads.count()) > 0) {
      await heads.first().click();
    }
    await expectNoProblems(page, '/diagnose open');
  });

  test('K-41: the cards of tables, persons and games keep one format with every name', async ({
    page,
  }) => {
    await seedBoundary(page);
    const lists: [string, string][] = [
      ['/verwaltung/gruppen', 'Alle Tische'],
      ['/verwaltung/personen', 'Alle Personen'],
      ['/verwaltung/spiele', 'Spiele'],
      ['/partie/neu', 'Spiele'],
    ];
    for (const [hash, label] of lists) {
      await page.goto(`/#${hash}`);
      await expectUniformCards(page, page.getByRole('list', { name: label }), hash);
    }
    // The table choices of Catan and of a result.
    for (const hash of ['/partie/neu/tisch', `/ergebnis/neu/${WIZARD}`]) {
      await page.goto(`/#${hash}`);
      await expectUniformCards(page, page.locator('main ul').first(), hash);
    }
    // A search that hits many persons of a table: the line of hits stays one line.
    await page.goto('/#/verwaltung/gruppen');
    await page.getByRole('button', { name: 'Gruppen suchen' }).click();
    await page.getByRole('searchbox', { name: 'Gruppe oder Person suchen' }).fill('ine');
    await expect(page.getByText(/sitzen hier$/u).first()).toBeVisible();
    await expectUniformCards(page, page.getByRole('list', { name: 'Alle Tische' }), 'table search');
  });

  test('K-43: the rows of cards keep their distance after turning the device', async ({ page }) => {
    await seedBoundary(page);
    // Sizes of a tablet: a phone held sideways asks to be turned instead of showing the page.
    await page.setViewportSize({ width: 820, height: 1180 });
    await page.goto('/#/verwaltung/personen');
    const list = page.getByRole('list', { name: 'Alle Personen' });
    // The free room between the cards of neighbouring rows, in whole pixels.
    const gaps = (): Promise<number[]> =>
      list.evaluate((element) => {
        const cards = Array.from(element.querySelectorAll(':scope > li > *'), (card) =>
          card.getBoundingClientRect(),
        );
        const tops = [...new Set(cards.map((card) => Math.round(card.top)))];
        return tops.slice(1).map((top, row) => {
          const above = cards.filter((card) => Math.round(card.top) === tops[row]);
          return top - Math.round(Math.max(...above.map((card) => card.bottom)));
        });
      });
    for (const [width, height] of [
      [820, 1180],
      [1180, 820],
      [820, 1180],
    ] as const) {
      await page.setViewportSize({ width, height });
      const where = `${String(width)} x ${String(height)}`;
      await expect
        .poll(async () => (await gaps()).filter((gap) => Math.abs(gap - 12) > 1), {
          message: where,
        })
        .toEqual([]);
      await expectUniformCards(page, list, where);
    }
  });

  test('K-42: the head of every page keeps its height with the longest names', async ({ page }) => {
    await seedBoundary(page);
    for (const hash of [
      `/verwaltung/gruppen/${LARGE}`,
      `/verwaltung/gruppen/${BOUND_TABLE}`,
      `/statistik/${LARGE}`,
      `/verwaltung/gruppen/${LARGE}/ergebnis`,
      `/verwaltung/gruppen/${LARGE}/ergebnisse/${RANKED}`,
      `/verwaltung/personen/${FIRST_PERSON}`,
      `/verwaltung/spiele/${LONG_GAME}`,
      `/ergebnis/neu/${LONG_GAME}`,
      `/daten/partien/${LARGE}`,
      '/notizblock',
    ]) {
      await page.goto(`/#${hash}`);
      await expectHeadKeepsHeight(page, hash);
    }
    // A short title keeps its full size.
    await page.goto(`/#/verwaltung/spiele/${WIZARD}`);
    await expect(page.getByRole('heading', { level: 1, name: BOUNDARY_GAME })).toHaveCSS(
      'font-size',
      '24px',
    );
    // On the page of a game its tables are no longer named after it again.
    await page.goto(`/#/verwaltung/spiele/${LONG_GAME}`);
    await expect(
      page.getByRole('heading', { level: 2, name: 'Tische nur für dieses Spiel · 1' }),
    ).toBeVisible();
  });

  test('I6-D2: the head that comes back, with its filter, holds the longest names', async ({
    page,
  }) => {
    // Every step of the scrolling waits for a frame: with a pause in drawing (K-30) WebKit on
    // GitHub needs longer than the usual 30 s.
    test.slow();
    await seedBoundary(page);
    let returned = 0;
    for (const hash of [
      `/verwaltung/gruppen/${LARGE}?reiter=statistik`,
      `/verwaltung/gruppen/${LARGE}/ergebnisse/${SCORED}`,
      `/verwaltung/personen/${FIRST_PERSON}`,
      `/verwaltung/spiele/${LONG_GAME}`,
      `/daten/partien/${LARGE}`,
    ]) {
      await page.goto(`/#${hash}`);
      const title = page.locator('main h1').first();
      await expect(title).toBeInViewport();
      await scrollByHand(page, 700);
      // On a large screen some of these pages are too short for the head to leave.
      if (await title.evaluate((element) => element.getBoundingClientRect().bottom <= 0)) {
        await scrollByHand(page, -160);
        await expect(title, hash).toBeInViewport({ ratio: 0.99 });
        await expectNoProblems(page, `${hash} scrolled up`);
        await expectHeadKeepsHeight(page, `${hash} scrolled up`);
        expect(await title.evaluate(headOverlaps), `${hash} scrolled up`).toEqual([]);
        returned += 1;
      }
      // Addresses opened by hand share one remembered place, so the next page begins at its top.
      await scrollByHand(page, -900);
    }
    expect(returned).toBeGreaterThan(1);
  });

  test('I4-B: the area "Daten" with its lists, tabs and sheets', async ({ page }) => {
    await seedBoundary(page);
    for (const hash of [
      '/daten',
      '/daten/partien',
      `/daten/partien/${LARGE}`,
      '/daten/tische',
      '/daten/spiele',
    ]) {
      await visit(page, hash);
    }
    await visit(page, '/daten');
    for (const tab of ['Sicherung', 'Import']) {
      await page.getByRole('tab', { name: tab }).click();
      await expectNoProblems(page, `tab ${tab}`);
    }
    await page.getByRole('tab', { name: 'Export' }).click();
    for (const info of ['So funktioniert das Backup', 'So funktioniert der Teilexport']) {
      await page.getByRole('button', { name: info }).click();
      await expectNoProblems(page, info);
      await page.getByRole('button', { name: 'Schließen' }).click();
      await expect(page.getByRole('dialog')).toBeHidden();
    }
    await visit(page, `/daten/partien/${LARGE}`);
    for (const mark of await page.getByRole('checkbox').all()) {
      await mark.click();
    }
    await expectNoProblems(page, 'all matches marked');
  });

  test('I4-F: every page and sheet of an import of twelve persons with long names', async ({
    page,
  }) => {
    // The whole way of an import, its page and its undo, with every check: on WebKit on GitHub
    // longer than the usual 30 s.
    test.slow();
    await seedBoundary(page);
    // The friend's file: Clara has another long name there, a new game with a long name, and the
    // Wizard match of the same evening with the same points as yours (seedBoundary).
    const NEWCOMER = 'Kunigunde Mechthild von Wolkenstein';
    const NEW_GAME = 'Die Baumeister von Arkadia: Erweiterung für fünf bis sechs Personen';
    const members = BOUNDARY_TABLE.members.map((name) => (name === 'Clara' ? NEWCOMER : name));
    const twelve = members.map((_, seat) => 100 + ((seat * 37 + 3) % 89));
    const best = Math.max(...twelve);
    const file = importFileOf(
      { name: BOUNDARY_TABLE.name, members },
      [
        {
          date: '2026-10-30',
          time: '21:45',
          game: BOUNDARY_GAME,
          winners: members.filter((_, seat) => twelve[seat] === best),
          scores: twelve,
        },
        { date: '2026-11-20', game: BOUNDARY_LONG_GAME, winners: [NEWCOMER] },
        { date: '2026-11-20', time: '22:30', game: NEW_GAME, winners: [NEWCOMER] },
      ],
      { [BOUNDARY_GAME]: 'highest-wins' },
    );
    // The running score pad of the boundary data locks the import until it ends.
    await visit(page, '/daten?reiter=import');
    await expect(page.getByText(/Import erst danach$/u)).toBeVisible();
    await page.getByRole('button', { name: 'Beenden' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Beenden' }).click();
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Datei wählen' }).click();
    await (await chooser).setFiles(file);
    await expect(page.getByRole('button', { name: 'Alles übernehmen' })).toBeVisible();
    await expectNoProblems(page, 'import, the file');
    await page.getByRole('button', { name: 'Alles übernehmen' }).click();
    const next = page.getByRole('button', { name: /^(Weiter|Noch \d+ offen)/u });

    await expect(page.getByText(/^Schritt 1 von/u)).toBeVisible();
    await expectNoProblems(page, 'import, games');
    for (const game of [BOUNDARY_GAME, BOUNDARY_LONG_GAME]) {
      await page.getByRole('radio', { name: `${game}: ${game}` }).click();
    }
    // A game only in the file: its sheet offers "Neu anlegen" first, then your games (S1).
    await page.getByRole('button', { name: `${NEW_GAME}: Wählen …` }).click();
    await expectNoProblems(page, 'import, sheet of a game');
    await page
      .getByRole('dialog')
      .getByRole('button', { name: /^Neu anlegen/u })
      .click();
    const create = page.getByRole('dialog', { name: 'Neues Spiel' });
    await expect(create.getByRole('textbox', { name: 'Name' })).toHaveValue(NEW_GAME);
    await expectNoProblems(page, 'import, sheet of a new game');
    await create.getByRole('button', { name: 'Spiel anlegen' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
    await expectNoProblems(page, 'import, games answered');
    await next.click();

    await expect(page.getByText(/· Tische$/u)).toBeVisible();
    await expectNoProblems(page, 'import, tables');
    await page
      .getByRole('radiogroup', { name: BOUNDARY_TABLE.name })
      .getByRole('radio')
      .first()
      .click();
    await expect(page.getByText(/^Wer ist wer\?/u)).toBeVisible();
    for (const name of members.filter((name) => name !== NEWCOMER)) {
      await page.getByRole('radio', { name: `${name}: ${name}` }).click();
    }
    await page.getByRole('button', { name: `${NEWCOMER}: Wählen …` }).click();
    await expectNoProblems(page, 'import, sheet of a person');
    await page
      .getByRole('dialog', { name: `${NEWCOMER} zuordnen` })
      .getByRole('button', { name: /^Clara/u })
      .click();
    await expect(page.getByRole('dialog')).toBeHidden();
    await expectNoProblems(page, 'import, tables and persons');
    // "Weiter" lies below the twelve persons; the next step starts at its top (PO 08.12.2026).
    const view = page.locator('main').first().locator('..');
    await view.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });
    await next.click();

    await expect(page.getByText(/· Partien$/u)).toBeVisible();
    expect(await view.evaluate((element) => element.scrollTop)).toBe(0);
    await expectNoProblems(page, 'import, matches');
    await page.getByRole('radio', { name: /^Wizard · 21:45: / }).click();
    await next.click();

    await expect(page.getByRole('heading', { name: 'Das passiert' })).toBeVisible();
    await expectNoProblems(page, 'import, summary');
    await page.getByRole('button', { name: 'Importieren' }).click();
    await expect(page.getByRole('heading', { name: 'Import fertig' })).toBeVisible();
    await expectNoProblems(page, 'import, done');

    // US-EI-06: the last imports, one import with its matches, its undo and after it.
    await page.getByRole('button', { name: 'Fertig' }).click();
    await expect(page.getByRole('heading', { name: 'Letzte Importe' })).toBeVisible();
    await expectNoProblems(page, 'import, last imports');
    await page.getByRole('link', { name: /^Heute, /u }).click();
    await expect(page.getByRole('heading', { name: 'Neue Partien' })).toBeVisible();
    await expectNoProblems(page, 'import, one import');
    await page.getByRole('button', { name: 'Rückgängig' }).click();
    const undo = page.getByRole('dialog', { name: 'Import rückgängig machen?' });
    await expect(undo.getByRole('button', { name: 'Rückgängig' })).toBeVisible();
    await expectNoProblems(page, 'import, undoing an import');
    await undo.getByRole('button', { name: 'Rückgängig' }).click();
    await expect(page.getByText('Wirkt nicht mehr')).toBeVisible();
    await expectNoProblems(page, 'import, an import undone');
  });

  test('I4-F: a changed game and match with the longest values, cut in two lines and compared', async ({
    page,
  }) => {
    await seedBoundary(page);
    // The running score pad of the boundary data locks the import until it ends.
    await visit(page, '/daten?reiter=import');
    await page.getByRole('button', { name: 'Beenden' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Beenden' }).click();
    // Your own backup, changed on another device: a note of 1000 characters and another long name.
    await visit(page, '/daten');
    const downloading = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Backup speichern' }).click();
    const backup = readFileSync(await (await downloading).path(), 'utf8');
    const NOTE =
      'Sehr lange Notiz ohne Absatz, die über mehrere Zeilen läuft und trotzdem lesbar bleibt';
    const LONG_NOTE = 'Revanche beim nächsten Mal, diesmal ganz ohne Glück beim Würfeln. '
      .repeat(16)
      .slice(0, 1000)
      .trim();
    const RENAMED = 'Die Legenden von Andor: Die ewige Kälte der Nordlande und der Ruf des Drachen';
    expect(backup).toContain(NOTE);
    const changed = backup
      .replace(NOTE, LONG_NOTE)
      .replace(`"${BOUNDARY_LONG_GAME}"`, `"${RENAMED}"`);

    await visit(page, '/daten?reiter=import');
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Datei wählen' }).click();
    await (
      await chooser
    ).setFiles({
      name: 'boardbrain_backup.json.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from(changed),
    });
    await page.getByRole('button', { name: 'Alles übernehmen' }).click();
    const next = page.getByRole('button', { name: /^(Weiter|Noch \d+ offen)/u });
    const compare = page.getByRole('button', { name: /vergleichen$/u });
    const sheet = page.getByRole('dialog', { name: /vergleichen$/u });

    // The game: both long names stay two lines; the sheet shows them whole.
    await expect(page.getByText(/· Spiele$/u)).toBeVisible();
    await expectNoProblems(page, 'import, a changed game with long names');
    await compare.click();
    await expect(sheet.getByRole('definition').getByText(RENAMED, { exact: true })).toBeVisible();
    await expectNoProblems(page, 'import, comparing a game');
    await sheet.getByRole('button', { name: 'Schließen' }).click();
    await expect(sheet).toBeHidden();
    await page.getByRole('radiogroup').first().getByRole('radio').last().click();
    await next.click();

    // The match: the note of 1000 characters stays two lines; the sheet shows it whole.
    await expect(page.getByText(/· Partien$/u)).toBeVisible();
    await expectNoProblems(page, 'import, a changed match with a long note');
    await compare.click();
    await expect(
      sheet.getByRole('definition').getByText(`„${LONG_NOTE}“`, { exact: true }),
    ).toBeVisible();
    await expectNoProblems(page, 'import, comparing a match');
    await sheet.getByRole('button', { name: 'Schließen' }).click();
    await expect(sheet).toBeHidden();
    await page.getByRole('radiogroup').first().getByRole('radio').last().click();
    await next.click();

    // US-EI-06 AK-3 (PO 09.12.2026): the page of the import names the long names and what changed.
    await page.getByRole('button', { name: 'Importieren' }).click();
    await page.getByRole('button', { name: 'Fertig' }).click();
    await page.getByRole('link', { name: /^Heute, /u }).click();
    const games = page.getByRole('list', { name: 'Spiele' });
    await expect(games).toContainText(RENAMED);
    await expect(games).toContainText(`Vorher „${BOUNDARY_LONG_GAME}“`);
    await expect(page.getByText('Notiz geändert')).toBeVisible();
    await expectNoProblems(page, 'import, one import with changed records');
  });

  test('I4-C: the tab "Sicherung", the lock, restoring and the bar after it', async ({ page }) => {
    await storageNotProtected(page);
    // A snapshot of the empty app: restoring it would remove all the boundary data.
    await page.goto('/#/daten?reiter=sicherung');
    await page.getByRole('button', { name: 'Sicherungspunkt anlegen' }).click();
    await expect(page.getByRole('button', { name: /^Manuell/ })).toBeVisible();
    await seedBoundary(page);
    await visit(page, '/daten?reiter=sicherung');
    await expect(page.getByRole('alert')).toContainText('Speicher nicht geschützt');

    await page.getByRole('button', { name: 'So funktionieren Sicherungspunkte' }).click();
    await expectNoProblems(page, 'sheet ⓘ');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    // The boundary data have a running score pad: restoring waits for its end.
    await expect(page.getByText(/Wiederherstellen erst danach/)).toBeVisible();
    await page.getByRole('button', { name: /^Manuell/ }).click();
    const sheet = page.getByRole('dialog', { name: /^Stand von / });
    await expect(sheet.getByText('Geht verloren')).toBeVisible();
    await expectNoProblems(page, 'locked consequences of restoring');
    await sheet.getByRole('button', { name: 'Beenden' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Beenden' }).click();
    await expect(page.getByText(/Wiederherstellen erst danach/)).toBeHidden();

    await page.getByRole('button', { name: /^Manuell/ }).click();
    await sheet.getByRole('button', { name: 'Wiederherstellen' }).click();
    await expect(page.getByRole('status')).toContainText('wiederhergestellt');
    await expectNoProblems(page, 'bar after restoring');
  });

  // I5-B in three parts, each short enough for WebKit on GitHub (one test took 32 s there).
  test('I5-B: a person at three tables with the longest names, archived instead', async ({
    page,
  }) => {
    await storageNotProtected(page);
    await seedBoundary(page);

    // Not deletable, archived instead; folded in the list, still seated at the table.
    await visit(page, `/verwaltung/personen/${FIRST_PERSON}`);
    await page.getByRole('button', { name: 'Person löschen' }).click();
    const notPossible = page.getByRole('alertdialog', { name: /lässt sich nicht löschen$/ });
    await expect(notPossible.getByRole('link', { name: BOUNDARY_CATAN_TABLE.name })).toBeVisible();
    await expectNoProblems(page, 'a person that cannot be deleted');
    await notPossible.getByRole('button', { name: 'Stattdessen archivieren' }).click();
    await expect(page.getByRole('button', { name: 'Wiederbeleben' })).toBeVisible();
    await expectNoProblems(page, 'archived person with stripe and message');
    await visit(page, '/verwaltung/personen');
    await page.getByRole('button', { name: 'Archiviert · 1' }).click();
    await expectNoProblems(page, 'persons, archived unfolded');
    await visit(page, `/verwaltung/gruppen/${LARGE}`);
    await expectNoProblems(page, 'members with an archived one, all as they sit');
  });

  test('I5-B: the longest game, archived instead, and the table bound to it', async ({ page }) => {
    await storageNotProtected(page);
    await seedBoundary(page);

    // The long game has results and a table that plays only it.
    await visit(page, `/verwaltung/spiele/${LONG_GAME}`);
    await page.getByRole('button', { name: 'Spiel löschen' }).click();
    await expect(page.getByRole('alertdialog')).toContainText('Ein Tisch spielt nur dieses Spiel');
    await expectNoProblems(page, 'a game that cannot be deleted');
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Stattdessen archivieren' })
      .click();
    await expect(page.getByRole('button', { name: 'Wiederbeleben' })).toBeVisible();
    await expectNoProblems(page, 'archived game with stripe and message');
    await visit(page, `/verwaltung/gruppen/${BOUND_TABLE}`);
    await expect(page.getByText(/ist archiviert$/)).toBeVisible();
    await expectNoProblems(page, 'a table bound to an archived game');
    await visit(page, '/verwaltung/spiele');
    await page.getByRole('button', { name: 'Archiviert · 1' }).click();
    await expectNoProblems(page, 'games, archived unfolded');
  });

  test('I5-B: the lock, then a table archived, folded, deleted and restored', async ({ page }) => {
    await storageNotProtected(page);
    await seedBoundary(page);

    // The large table has the running score pad: deleting it shows the lock.
    await visit(page, `/verwaltung/gruppen/${LARGE}`);
    await page.getByRole('button', { name: 'Tisch löschen' }).click();
    await expect(page.getByText('Notizblock läuft an diesem Tisch')).toBeVisible();
    await expectNoProblems(page, 'deleting a table, locked');
    await page.keyboard.press('Escape');

    // The Catan table: archived with stripe, folded in lists and statistics, then deleted.
    await visit(page, `/verwaltung/gruppen/${CATAN_TABLE}`);
    await page.getByRole('button', { name: 'Archivieren' }).click();
    await expectNoProblems(page, 'question before archiving a table');
    await page.getByRole('alertdialog').getByRole('button', { name: 'Archivieren' }).click();
    await expect(page.getByRole('button', { name: 'Wiederbeleben' })).toBeVisible();
    await expectNoProblems(page, 'archived table with stripe and message');
    for (const hash of ['/verwaltung/gruppen', '/statistik']) {
      await visit(page, hash);
      await page.getByRole('button', { name: 'Archiviert · 1' }).click();
      await expectNoProblems(page, `${hash}, archived unfolded`);
    }
    await visit(page, `/verwaltung/gruppen/${CATAN_TABLE}`);
    await page.getByRole('button', { name: 'Tisch löschen' }).click();
    await expectNoProblems(page, 'question before deleting a table');
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: /löschen$/ })
      .click();
    const message = page.getByRole('status');
    await expect(message).toContainText('gelöscht');
    await expectNoProblems(page, 'message after deleting');
    await message.getByRole('button', { name: 'Wiederherstellen' }).click();
    await expect(page.getByRole('dialog', { name: /^Stand von / })).toBeVisible();
    await expectNoProblems(page, 'restoring after deleting');
  });

  test('I6-B: the settings, their dialogs and every page with Catan hidden', async ({ page }) => {
    await seedMatch(page, { table: BOUNDARY_CATAN_TABLE });
    await visit(page, '/einstellungen');
    const catanSwitch = page.getByRole('switch', { name: /Ich hasse Catan!/u });
    // S2: the lock names the longest table.
    await catanSwitch.click();
    await expect(page.getByRole('alertdialog', { name: 'Erst Partie beenden' })).toBeVisible();
    await expectNoProblems(page, 'lock of "Ich hasse Catan!"');
    await page.getByRole('button', { name: 'Partie beenden' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Beenden' }).click();
    await expect(page.getByRole('alertdialog')).toHaveCount(0);

    await seedBoundary(page);
    await visit(page, '/einstellungen');
    await catanSwitch.click();
    await expect(page.getByRole('alertdialog', { name: 'Catan ausblenden?' })).toBeVisible();
    await expectNoProblems(page, 'warning of "Ich hasse Catan!"');
    await page.getByRole('button', { name: 'Ausblenden' }).click();
    await expect(catanSwitch).toHaveAttribute('aria-checked', 'true');
    for (const hash of [
      '/einstellungen',
      '/',
      '/partie/neu',
      '/verwaltung/spiele',
      '/verwaltung/gruppen',
      `/verwaltung/gruppen/${LARGE}`,
      `/verwaltung/gruppen/${LARGE}/bearbeiten`,
      `/verwaltung/gruppen/${BOUND_TABLE}`,
    ]) {
      await visit(page, hash);
    }
  });

  test('I6-C: the design folded out with every accent, and pages in "Glas"', async ({ page }) => {
    // Five designs and six pages, each with its checks: with a pause in drawing (K-30) WebKit on
    // GitHub needs longer than the usual 30 s.
    test.slow();
    await seedBoundary(page);
    // "Glas" is hidden in the logo (US-GB-01 AK-5); by keyboard, as hints may lie over it.
    await page.goto('/#/');
    await page.getByRole('button', { name: 'Logo von BoardBrain', exact: true }).focus();
    for (let tap = 0; tap < 5; tap += 1) {
      await page.keyboard.press('Enter');
    }
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'glass');
    await visit(page, '/einstellungen');
    await page.getByRole('button', { name: /^Design/u }).click();
    const accents = page.getByRole('radiogroup', { name: 'Akzentfarbe' }).getByRole('radio');
    // "Schiefer" has the longest names, "Glas" stays for the pages below.
    for (const [name, count] of [
      ['Holz, empfohlen', 3],
      ['Filz', 3],
      ['Samt', 3],
      ['Schiefer', 4],
      ['Glas', 3],
    ] as const) {
      await page.getByRole('radio', { name, exact: true }).click();
      await expect(accents).toHaveCount(count);
      await expectNoProblems(page, `design ${name}`);
      // Each name keeps to its own colour.
      const boxes = await accents.evaluateAll((radios) =>
        radios.map((radio) => {
          const label = document.createRange();
          label.selectNodeContents(radio);
          const { left, right } = label.getBoundingClientRect();
          const { left: from, right: to } = radio.getBoundingClientRect();
          return left >= from && right <= to;
        }),
      );
      expect(boxes, `names of ${name}`).not.toContain(false);
    }
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'glass');
    // The diagnostics offers to put the joker back (US-GB-01 AK-6).
    await visit(page, '/diagnose');
    const app = page.getByRole('region', { name: 'App und Update' });
    await app.getByRole('button', { expanded: false }).click();
    await expect(app.getByRole('button', { name: 'Joker zurücklegen' })).toBeVisible();
    await expectNoProblems(page, 'diagnostics with the joker');
    for (const hash of [
      '/',
      '/partie/neu',
      `/verwaltung/gruppen/${LARGE}`,
      `/verwaltung/gruppen/${LARGE}/bearbeiten`,
      `/statistik/${LARGE}`,
    ]) {
      await visit(page, hash);
    }
  });

  test('I6-B: the hint of a table "Nur Catan" keeps the margins of the page', async ({ page }) => {
    await seedDatabase(page, [{ ...BOUNDARY_CATAN_TABLE, onlyCatan: true }]);
    await visit(page, '/einstellungen');
    await page.getByRole('switch', { name: /Ich hasse Catan!/u }).click();
    await page.getByRole('button', { name: 'Ausblenden' }).click();
    await visit(page, `/verwaltung/gruppen/${LARGE}`);
    const hint = page.locator('main p').filter({ hasText: 'Catan ausgeblendet' });
    // The round table is wider than the page here; it must not stretch what stands below it.
    const right = (box: { x: number; width: number } | null): number =>
      box === null ? NaN : Math.round(box.x + box.width);
    expect(right(await hint.boundingBox())).toBeLessThanOrEqual(
      right(await page.getByRole('tablist').boundingBox()),
    );
  });

  // The row stands whole between the upper edge of the sheet and "Verstanden". By position, not by
  // the visible share: WebKit rounds the clipping edge of the card around the row to whole pixels,
  // so up to 1 px of it counts as hidden, depending on the font (0.7 px on GitHub, 28.12.2026).
  async function expectWholeAbove(row: Locator, done: Locator, sheet: Locator): Promise<void> {
    await expect
      .poll(async () => {
        const [edge, own, button] = await Promise.all([
          sheet.boundingBox(),
          row.boundingBox(),
          done.boundingBox(),
        ]);
        if (edge === null || own === null || button === null) {
          return 'not shown';
        }
        if (own.y < edge.y) {
          return 'cut off at the top';
        }
        return own.y + own.height > button.y ? 'behind the button' : 'whole';
      })
      .toBe('whole');
  }

  test('I6-B2: "Was ist neu?" folded out and in, "Verstanden" stays in reach', async ({ page }) => {
    await visit(page, '/einstellungen');
    await page.getByRole('button', { name: /Was ist neu\?/u }).click();
    const sheet = page.getByRole('dialog', { name: 'Was ist neu?' });
    const done = sheet.getByRole('button', { name: 'Verstanden' });
    await expect(done).toBeInViewport({ ratio: 1 });
    await expectNoProblems(page, '"Was ist neu?"');

    const row = sheet.getByRole('button', { name: /^Frühere Versionen/u });
    await row.click();
    await expect(sheet.getByRole('heading', { level: 3 }).first()).toBeInViewport({ ratio: 1 });
    // The row stays in view above the versions, so a tap closes them again.
    await expectWholeAbove(row, done, sheet);
    await expect(done).toBeInViewport({ ratio: 1 });
    await expectNoProblems(page, '"Was ist neu?" with the earlier versions');
    await row.click();
    await expect(sheet.getByRole('heading', { level: 3 })).toHaveCount(0);
    await done.click();
    await expect(sheet).toHaveCount(0);
  });

  test('US-RM-01: "Feedback" from the settings and over "Was ist neu?"', async ({ page }) => {
    await visit(page, '/einstellungen');
    const feedback = page.getByRole('dialog', { name: 'Feedback' });
    const copy = feedback.getByRole('button', { name: / kopieren$/u });
    await page.getByRole('button', { name: /^Feedback/u }).click();
    await expect(copy).toBeInViewport({ ratio: 1 });
    await expectNoProblems(page, '"Feedback"');
    await page.keyboard.press('Escape');
    await expect(feedback).toHaveCount(0);

    await page.getByRole('button', { name: /Was ist neu\?/u }).click();
    const news = page.getByRole('dialog', { name: 'Was ist neu?' });
    await news.getByRole('button', { name: /^Feedback/u }).click();
    await expect(copy).toBeInViewport({ ratio: 1 });
    await expectNoProblems(page, '"Feedback" over "Was ist neu?"');
  });

  test('US-UP-03: "Verstanden" stays in view where "Was ist neu?" is longer than the screen', async ({
    page,
  }) => {
    // Wide letters and a low screen: the length of the texts and the font must not matter.
    await page.setViewportSize({ width: NARROWEST, height: 568 });
    await visit(page, '/einstellungen');
    await page.addStyleTag({ content: '[role="dialog"] li { letter-spacing: 1px; }' });
    await page.getByRole('button', { name: /Was ist neu\?/u }).click();
    const sheet = page.getByRole('dialog', { name: 'Was ist neu?' });
    const done = sheet.getByRole('button', { name: 'Verstanden' });
    await expect(done).toBeInViewport({ ratio: 1 });
    expect(await sheet.evaluate((e) => e.scrollHeight - e.clientHeight)).toBeGreaterThan(48);

    // Scrolled to the end nothing lies below the button.
    const row = sheet.getByRole('button', { name: /^Frühere Versionen/u });
    await sheet.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });
    await expectWholeAbove(row, done, sheet);
    await expect(done).toBeInViewport({ ratio: 1 });
    await done.click();
    await expect(sheet).toHaveCount(0);
  });

  test('I6-B2: the friendly statistics of 12 persons, their explanation and the hint', async ({
    page,
  }) => {
    await seedBoundary(page);
    await visit(page, '/einstellungen');
    const friendly = page.getByRole('switch', { name: /Freundliche Statistik/u });
    await friendly.click();
    await expect(friendly).toHaveAttribute('aria-checked', 'true');
    for (const hash of [`/statistik/${LARGE}`, `/statistik/${CATAN_TABLE}`]) {
      await visit(page, hash);
      await expect(page.locator('main').getByRole('link', { name: 'Einstellungen' })).toBeVisible();
      await expect(page.getByText(/Durststrecke|Letzter$/u)).toHaveCount(0);
      await page
        .getByRole('button', { name: /^Platz 1, /u })
        .first()
        .click();
      await expect(page.getByRole('group', { name: /^Kennzahlen von/u })).toBeVisible();
      await expectNoProblems(page, `friendly key figures ${hash}`);
    }
    await page.getByRole('button', { name: 'So rechnet die Statistik' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expectNoProblems(page, 'friendly explanation');
  });

  test('I5-C: the message after changing the longest table name', async ({ page }) => {
    await storageNotProtected(page);
    await seedBoundary(page);

    await visit(page, `/verwaltung/gruppen/${LARGE}/bearbeiten`);
    const editor = page.getByRole('dialog', { name: 'Tisch bearbeiten' });
    await editor.getByLabel('Name des Tisches').press('End');
    await editor.getByLabel('Name des Tisches').pressSequentially(' II');
    await editor.getByRole('button', { name: 'Änderungen speichern' }).click();
    await expect(page.getByRole('status')).toContainText(`„${BOUNDARY_TABLE.name} II“ geändert`);
    await expectNoProblems(page, 'message after changing a table');
  });

  test('I4-C: the hint on data loss, its banner on the start and its own page', async ({
    page,
  }) => {
    await storageNotProtected(page);
    await seedBoundary(page);
    await page.goto('/#/verwaltung');
    await markDataLossNoticeSeen(page, false);
    await page.getByRole('link', { name: 'Start' }).click();
    await expect(page.getByRole('button', { name: 'Warum ein Backup?' })).toBeVisible();
    await expectNoProblems(page, 'banner of the hint on data loss');
    await page.getByRole('button', { name: 'Warum ein Backup?' }).click();
    await expect(page.getByRole('dialog', { name: /^Deine Daten/ })).toBeVisible();
    await expectNoProblems(page, 'hint on data loss');
  });

  test('I4-G: the reminder of a backup on the start and its sheet', async ({ page }) => {
    await seedBoundary(page);
    await patchAppState(page, {
      lastFullBackupAt: new Date(Date.now() - 400 * 24 * 60 * 60 * 1000).toISOString(),
      lastUserDataChangeAt: new Date().toISOString(),
      dataLossNoticeSeenAt: new Date().toISOString(),
    });
    await expect(page.getByRole('button', { name: /^Backup fällig/ })).toBeVisible();
    await expectNoProblems(page, 'banner of the reminder');
    await page.getByRole('button', { name: /^Backup fällig/ }).click();
    await expect(page.getByRole('dialog', { name: 'Backup fällig' })).toBeVisible();
    await expectNoProblems(page, 'sheet of the reminder');
  });

  test.describe('I4-G in a browser tab', () => {
    test.use({ isInstalledApp: false });

    test('the hint to install in Brave on the start and its sheet', async ({ page }) => {
      // The longest way: Brave on Android advises Chrome and the backup (B1).
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'brave', { value: {}, configurable: true });
        Object.defineProperty(navigator, 'userAgent', {
          value:
            'Mozilla/5.0 (Linux; Android 15; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Mobile Safari/537.36',
        });
      });
      await page.goto('/');
      await expect(page.getByRole('button', { name: 'App installieren' })).toBeVisible();
      await expectNoProblems(page, 'banner of the hint to install');
      await page.getByRole('button', { name: 'App installieren' }).click();
      await expect(page.getByText('Am sichersten mit Chrome installiert')).toBeVisible();
      await expectNoProblems(page, 'sheet of the hint to install');
    });

    test('the guide on iPhone and iPad in another browser, with data', async ({ page }) => {
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'userAgent', {
          value:
            'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/138.0.7204.156 Mobile/15E148 Safari/604.1',
        });
      });
      await seedBoundary(page);
      await expect(page.getByText('Schon Daten hier?')).toBeVisible();
      await expectNoProblems(page, 'guide to install in another browser');
    });
  });

  test('K-37: a hint and a running match with the longest table move nothing on the start', async ({
    page,
  }) => {
    // Without the score pad of the boundary data: "Partie" leads back instead of asking (E-51).
    await seedDatabase(page, [BOUNDARY_CATAN_TABLE]);
    const places = async (): Promise<(number | undefined)[]> => {
      const boxes = await Promise.all(
        [
          // With a running match "Notizblock" asks first, so it is a button (E-51).
          page
            .getByRole('link', { name: /^Notizblock/ })
            .or(page.getByRole('button', { name: /^Notizblock/ })),
          page.getByRole('link', { name: /^Partie/ }),
          page.getByRole('navigation', { name: 'Karten' }),
          page.getByText('BoardBrain', { exact: true }),
        ].map((element) => element.boundingBox()),
      );
      return boxes.flatMap((box) => [box?.y, box?.height]);
    };
    const before = await places();

    await seedMatch(page, { table: BOUNDARY_CATAN_TABLE });
    await markDataLossNoticeSeen(page, false);
    await page.goto('/#/');

    await expect(page.getByRole('button', { name: 'Warum ein Backup?' })).toBeVisible();
    await expect(page.getByRole('link', { name: /^Partie/ })).toContainText(
      `Catan · ${BOUNDARY_CATAN_TABLE.name}`,
    );
    expect(await places()).toEqual(before);
    await expectNoProblems(page, 'start with a hint and a running match');

    // What a hint opens fills the screen, never the narrow place of the hint.
    await page.getByRole('button', { name: 'Warum ein Backup?' }).click();
    const notice = await page.getByRole('dialog', { name: /^Deine Daten/ }).boundingBox();
    const screen = page.viewportSize();
    expect(notice?.width).toBe(screen?.width);
    expect(notice?.height).toBe(screen?.height);
  });

  test('K-39: on opening the app in a low window the start stands still from the first frame', async ({
    page,
  }) => {
    await seedDatabase(page, [BOUNDARY_CATAN_TABLE]);
    // An iPad in landscape with the bars of the browser: the cards are higher than 5:7 here.
    await page.setViewportSize({ width: 944, height: 656 });
    await page.addInitScript(() => {
      const tops = new Set<number>();
      Object.assign(window, { topsOfCards: tops });
      const look = (): void => {
        const cards = document.querySelector('nav[aria-labelledby]');
        if (cards !== null) {
          tops.add(cards.getBoundingClientRect().top);
        }
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    await page.reload();

    await expect(page.getByRole('link', { name: /^Personen/ })).toBeVisible();
    const tops = await page.evaluate(() => {
      const seen: unknown = Reflect.get(window, 'topsOfCards');
      return seen instanceof Set ? Array.from(seen, String) : [];
    });
    expect(tops).toHaveLength(1);
  });

  test('K-21: the place bars of 12 persons after 140 matches show every number', async ({
    page,
  }) => {
    // Every place about 12 times per person: two digits in every part (E-62).
    const seats = BOUNDARY_TABLE.members.length;
    const results: SeedResult[] = Array.from({ length: 140 }, (_, match) => {
      const places = BOUNDARY_TABLE.members.map((_, seat) => ((seat * 5 + match) % seats) + 1);
      const date = new Date(Date.UTC(2025, 0, 1 + match)).toISOString().slice(0, 10);
      return {
        date,
        game: 'Rangspiel',
        places,
        winners: BOUNDARY_TABLE.members.filter((_, seat) => places[seat] === 1),
      };
    });
    await seedResults(page, BOUNDARY_TABLE, results);
    await visit(page, `/statistik/${LARGE}`);

    const bars = page.getByRole('img', { name: /Letzter \d+$/u });
    await expect(bars).toHaveCount(seats);
    const cut = await bars.evaluateAll((elements) =>
      elements.flatMap((bar) => {
        const right = bar.getBoundingClientRect().right;
        return Array.from(bar.children)
          .filter(
            (part) =>
              part.scrollWidth > part.clientWidth || part.getBoundingClientRect().right > right + 1,
          )
          .map((part) => `${bar.getAttribute('aria-label') ?? ''}: ${part.textContent}`);
      }),
    );
    expect(cut).toEqual([]);
    await expect(bars.first()).toHaveAccessibleName(/, ab 4\. Platz \d+, Letzter \d+$/u);
  });

  test('K-23: no line of a management card runs over its edge; the search of all matches', async ({
    page,
  }) => {
    await seedBoundary(page);
    await page.goto('/#/verwaltung');
    const cards = page
      .getByRole('navigation', { name: 'Bereiche der Verwaltung' })
      .getByRole('link');
    await expect(cards).toHaveCount(4);
    const overflowing = await cards.evaluateAll((links) =>
      links.flatMap((link) => {
        const card = link.getBoundingClientRect();
        return Array.from(link.children)
          .filter((line) => {
            const box = line.getBoundingClientRect();
            return (
              box.left < card.left - 1 || box.right > card.right + 1 || box.bottom > card.bottom + 1
            );
          })
          .map((line) => `${link.getAttribute('aria-label') ?? ''}: ${line.textContent}`);
      }),
    );
    expect(overflowing).toEqual([]);

    await page.goto('/#/verwaltung/partien');
    await page.getByRole('button', { name: 'Partien suchen' }).click();
    await page.getByRole('searchbox').fill('Donaudampfschifffahrtskapitänin');
    await expectNoProblems(page, 'recent matches, search');
  });

  test('I3-E2: the matches of a person with the longest name and their search', async ({
    page,
  }) => {
    await seedBoundary(page);
    await page.goto(`/#/verwaltung/personen/${FIRST_PERSON}?reiter=ergebnisse`);
    await page.getByRole('button', { name: 'Partien suchen' }).click();
    await page.getByRole('searchbox').fill('Donaudampfschifffahrtskapitänin');
    await expectNoProblems(page, 'matches of a person, search');
  });

  test('a new table with all twelve persons, bench folded and unfolded', async ({ page }) => {
    await seedBoundary(page);
    await page.goto('/#/verwaltung/gruppen');
    await page.getByRole('button', { name: 'Neuer Tisch' }).first().click();
    const bench = page.getByRole('group', { name: 'Bank' });
    await expectNoProblems(page, 'new table, empty');
    for (const person of BOUNDARY_TABLE.members) {
      await bench.getByRole('button', { name: person, exact: true }).click();
    }
    await expectNoProblems(page, 'new table, twelve persons');
    await bench.locator('..').getByRole('button', { name: /^Alle/ }).click();
    await expectNoProblems(page, 'new table, bench unfolded');
  });

  test('statistics', async ({ page }) => {
    await seedBoundary(page);
    for (const hash of ['/statistik', `/statistik/${LARGE}`, `/statistik/${CATAN_TABLE}`]) {
      await visit(page, hash);
    }
    // K-36: average points with two decimals far below zero, e.g. "-158,50", on podium and list.
    await visit(page, `/statistik/${LARGE}?spiel=${WIZARD}`);
    await page.getByRole('radio', { name: 'Ø Punkte' }).click();
    await expect(
      page.getByRole('button', { name: /^Platz 1, .+, -\d{3},\d\d Ø Punkte$/ }),
    ).toBeVisible();
    await expectNoProblems(page, 'statistics, average points below zero');
    // K-39: the filter above the results: all, one game, the Catan table, a period without any.
    for (const hash of [
      `/verwaltung/gruppen/${LARGE}?reiter=ergebnisse`,
      `/verwaltung/gruppen/${LARGE}?reiter=ergebnisse&spiel=${WIZARD}`,
      `/verwaltung/gruppen/${CATAN_TABLE}?reiter=ergebnisse`,
      `/verwaltung/gruppen/${LARGE}?reiter=ergebnisse&zeitraum=2020`,
    ]) {
      await visit(page, hash);
    }
    await expect(page.getByText('Keine Partien im Zeitraum')).toBeVisible();
  });

  test('entering a result: points, ranking, without points and Catan', async ({ page }) => {
    await seedBoundary(page);
    await visit(page, '/partie/neu');
    await visit(page, `/ergebnis/neu/${WIZARD}`);
    await visit(page, `/ergebnis/neu/${WIZARD}/${LARGE}`);
    await page.getByRole('switch', { name: /Sieger oder Rangfolge/ }).click();
    await expectNoProblems(page, 'result, ranking of twelve');
    await visit(page, `/ergebnis/neu/${LONG_GAME}/${LARGE}`);
    await visit(page, `/ergebnis/neu/${CATAN_GAME_ID}/${CATAN_TABLE}`);
  });

  test('the score pad and its result', async ({ page }) => {
    await seedBoundary(page);
    await visit(page, '/notizblock');
    await visit(page, '/notizblock/ergebnis');
  });

  test('a running Catan match of the four longest names', async ({ page }) => {
    await seedMatch(page, { table: BOUNDARY_CATAN_TABLE });
    for (const hash of ['/partie/uebersicht', '/partie', '/partie/ergebnis']) {
      await visit(page, hash);
    }
  });
});
