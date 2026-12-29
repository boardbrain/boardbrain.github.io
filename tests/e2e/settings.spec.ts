import type { Locator, Page } from '@playwright/test';
import { DEFAULT_SETTINGS } from '@/core/settings';
import { expect, test } from './fixtures';
import {
  importFileOf,
  ownFileOf,
  seedDatabase,
  seedMatch,
  seedResults,
  seedScorePadGames,
  type SeedResult,
  type SeedTable,
} from './seedDatabase';

const TABLE: SeedTable = { name: 'Freitagsrunde', members: ['Anna', 'Ben', 'Clara', 'David'] };
const CATAN_RESULT: SeedResult = { date: '2026-11-10', winners: ['Anna'] };
// The form of a new result for the first seeded game and table.
const RESULT_FORM =
  '/ergebnis/neu/00000000-0000-4000-8000-000000000201/00000000-0000-4000-8000-000000000101';
const HIDING = { ...DEFAULT_SETTINGS, hidesCatan: true };

function catanSwitch(page: Page): ReturnType<Page['getByRole']> {
  return page.getByRole('switch', { name: /Ich hasse Catan!/u });
}

// A hint leads to the settings: its switch lights up golden once (HL1), and the state of the link is
// used up, so a reload does not light it up again.
async function expectLitUp(page: Page, row: Locator): Promise<void> {
  await expect(row).toBeInViewport();
  // The colour of the fading light, read while it is seen (2.2 s).
  await expect
    .poll(() => row.evaluate((element) => element.style.backgroundColor))
    .toMatch(/^rgba\(\d+, \d+, \d+, 0\.(?!0+\))\d+\)$/u);
  await expect
    .poll(() =>
      page.evaluate(() => {
        const state: unknown = history.state;
        return typeof state === 'object' && state !== null && 'usr' in state ? state.usr : null;
      }),
    )
    .toBeNull();
}

// The largest difference of a colour channel (0 to 255) between two pictures of the same size.
async function largestDifference(page: Page, one: Buffer, other: Buffer): Promise<number> {
  const blank = await page.context().newPage();
  const result = await blank.evaluate(
    async ([one64, other64]) => {
      async function pixels(data: string): Promise<ImageData> {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext('2d');
        if (context === null) throw new Error('no canvas');
        context.drawImage(image, 0, 0);
        return context.getImageData(0, 0, image.width, image.height);
      }
      const [{ data: first }, { data: second }] = await Promise.all([
        pixels(one64),
        pixels(other64),
      ]);
      let most = 0;
      first.forEach((value, index) => {
        most = Math.max(most, Math.abs(value - (second[index] ?? 0)));
      });
      return most;
    },
    [one.toString('base64'), other.toString('base64')] as const,
  );
  await blank.close();
  return result;
}

async function hideCatan(page: Page): Promise<void> {
  await page.goto('/#/einstellungen');
  await catanSwitch(page).click();
  await page
    .getByRole('alertdialog', { name: 'Catan ausblenden?' })
    .getByRole('button', { name: 'Ausblenden' })
    .click();
  await expect(catanSwitch(page)).toHaveAttribute('aria-checked', 'true');
}

test.describe('US-SP-05 "Ich hasse Catan!" (design I6-B)', () => {
  test('AK-2, AK-3, AK-6: on after the warning, Catan gone, its results stay, off again', async ({
    page,
  }) => {
    await seedResults(page, TABLE, [CATAN_RESULT]);
    // The fifth card of the hand leads to the settings (design I6-B).
    await page
      .getByRole('navigation', { name: 'Hauptnavigation' })
      .getByRole('link', { name: 'Einstellungen' })
      .click();
    await expect(page.getByRole('heading', { level: 1, name: 'Einstellungen' })).toBeVisible();
    await catanSwitch(page).click();
    const warning = page.getByRole('alertdialog', { name: 'Catan ausblenden?' });
    await expect(warning.getByText('Nicht mehr in Spielliste und an Tischen')).toBeVisible();
    await warning.getByRole('button', { name: 'Ausblenden' }).click();
    await expect(catanSwitch(page)).toHaveAttribute('aria-checked', 'true');

    // AK-3: the game list without Catan; its hint leads back to the switch (N2).
    await page.goto('/#/partie/neu');
    await expect(page.getByText('Catan ausgeblendet')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Catan' })).toHaveCount(0);
    await page.getByRole('link', { name: 'Einstellungen', exact: true }).last().click();
    await expect(catanSwitch(page)).toBeInViewport();

    // AK-6: the Catan result so far stays in the statistics.
    await page.goto('/#/statistik');
    await expect(page.getByRole('link', { name: /^Freitagsrunde, 1 Partie/u })).toBeVisible();

    // Off again needs no question.
    await page.goto('/#/einstellungen');
    await catanSwitch(page).click();
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    await expect(catanSwitch(page)).toHaveAttribute('aria-checked', 'false');
    await page.goto('/#/partie/neu');
    await expect(page.getByRole('button', { name: 'Catan' })).toBeVisible();
  });

  test('AK-8: during a Catan match the switch asks to end it first (S2)', async ({ page }) => {
    await seedMatch(page, { table: TABLE });
    await page.goto('/#/einstellungen');

    await catanSwitch(page).click();
    const lock = page.getByRole('alertdialog', { name: 'Erst Partie beenden' });
    await expect(lock.getByText('Catan-Partie läuft · Freitagsrunde')).toBeVisible();
    await lock.getByRole('button', { name: 'Partie beenden' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Beenden' }).click();

    // The match is over; the switch stays off until tapped again.
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    await expect(catanSwitch(page)).toHaveAttribute('aria-checked', 'false');
    await catanSwitch(page).click();
    await expect(page.getByRole('alertdialog', { name: 'Catan ausblenden?' })).toBeVisible();
  });

  test('N2: every hint "Catan ausgeblendet" lets the switch light up', async ({ page }) => {
    await seedDatabase(page, [{ ...TABLE, onlyCatan: true }]);
    await hideCatan(page);
    // The list of games, the management of games and a table "Nur Catan".
    for (const hash of [
      '/partie/neu',
      '/verwaltung/spiele',
      '/verwaltung/gruppen/00000000-0000-4000-8000-000000000101',
    ]) {
      await page.goto(`/#${hash}`);
      await page.locator('main').getByRole('link', { name: 'Einstellungen', exact: true }).click();
      await expectLitUp(page, catanSwitch(page));
    }
  });

  test('V4: with Catan hidden no page offers Catan, only the hints name it', async ({ page }) => {
    // Without any result, nothing stored may name Catan either.
    await seedDatabase(page, [TABLE]);
    await hideCatan(page);
    const allowed = [
      /Ich hasse Catan!/u,
      /Catan-Funktionen/u,
      /Catan ausgeblendet/u,
      /Catan ausschließen/u,
      /ohne Catan/u,
      // The editor shows the binding blocked, as the design I6-B shows it.
      /^Nur Catan$/u,
    ];
    for (const hash of [
      '/',
      '/partie/neu',
      '/notizblock/neu',
      '/statistik',
      '/verwaltung',
      '/verwaltung/spiele',
      '/verwaltung/gruppen',
      '/verwaltung/gruppen/00000000-0000-4000-8000-000000000101',
      '/verwaltung/gruppen/00000000-0000-4000-8000-000000000101/bearbeiten',
      '/daten',
      '/daten?reiter=import',
      '/einstellungen',
    ]) {
      await page.goto(`/#${hash}`);
      await page.locator('main').first().waitFor();
      await expect
        .poll(
          async () =>
            (await page.locator('body').innerText())
              .split('\n')
              .filter((line) => line.includes('Catan'))
              .filter((line) => !allowed.some((pattern) => pattern.test(line))),
          { message: hash },
        )
        .toEqual([]);
    }
  });
});

test.describe('FA-EI-10 the settings of a full backup (design I6-B I1)', () => {
  test('are asked in "Das passiert"; taken over, undoing the import keeps them', async ({
    page,
  }) => {
    await seedResults(page, TABLE, [CATAN_RESULT]);
    await page.goto('/#/daten?reiter=import');
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Datei wählen' }).click();
    await (
      await chooser
    ).setFiles(
      ownFileOf(
        TABLE,
        [CATAN_RESULT, { date: '2026-11-15', winners: ['Clara'] }],
        {},
        (records) => records,
        HIDING,
      ),
    );
    await page.getByRole('button', { name: 'Alles übernehmen' }).click();

    // L5: with data here, mine stay unless chosen.
    await expect(page.getByText('Ich hasse Catan!: an statt aus')).toBeVisible();
    await expect(page.getByRole('radio', { name: 'Meine behalten' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await page.getByRole('radio', { name: 'Übernehmen' }).click();
    await expect(page.getByText('Catan wird dann ausgeblendet')).toBeVisible();
    await page.getByRole('button', { name: 'Importieren' }).click();

    await expect(page.getByText('Übernommen · Catan ausgeblendet')).toBeVisible();
    await expect(
      page.getByText('Rückgängig unter „Letzte Importe“ · Einstellungen bleiben'),
    ).toBeVisible();
    await page.goto('/#/partie/neu');
    await expect(page.getByText('Catan ausgeblendet')).toBeVisible();
  });

  test('L5: into empty data the settings of the file are chosen', async ({ page }) => {
    await page.goto('/#/daten?reiter=import');
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Datei wählen' }).click();
    await (await chooser).setFiles(importFileOf(TABLE, [CATAN_RESULT], {}, HIDING));
    await page.getByRole('button', { name: 'Alles übernehmen' }).click();

    await expect(page.getByRole('radio', { name: 'Übernehmen' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });
});

test.describe('US-ST-07 "Freundliche Statistik" (design I6-B2)', () => {
  test('AK-1 to AK-4: on hides droughts and "Letzter", the hint leads back, off shows all', async ({
    page,
  }) => {
    await seedResults(page, TABLE, [
      { date: '2026-11-10', winners: ['Anna'] },
      { date: '2026-11-11', winners: ['Anna'] },
      { date: '2026-11-12', winners: ['Ben'] },
    ]);
    const statistics = '/#/statistik/00000000-0000-4000-8000-000000000101';
    const friendly = page.getByRole('switch', { name: /Freundliche Statistik/u });
    await page.goto(statistics);
    await expect(page.getByText('Längste Durststrecke')).toBeVisible();

    await page.goto('/#/einstellungen');
    await friendly.click();
    await expect(friendly).toHaveAttribute('aria-checked', 'true');
    // Opened from the list of tables, like by a person: every number and bar is drawn, in whatever
    // order the matches and the settings arrive (PO 22.12.2026), and only the droughts are gone.
    for (let visit = 0; visit < 3; visit++) {
      await page.goto('/#/statistik');
      await page.getByRole('link', { name: /^Freitagsrunde/u }).click();
      const first = page.getByRole('button', { name: 'Platz 1, Anna, 2 Siege' });
      await first.scrollIntoViewIfNeeded();
      await expect(first).toContainText(/2\s*67 %/u);
    }
    await expect(page.getByText('Ewige Serie')).toBeVisible();
    await expect(page.getByText(/Durststrecke/u)).toHaveCount(0);

    // F2: the line at the end lets the switch light up.
    await page.locator('main').getByRole('link', { name: 'Einstellungen', exact: true }).click();
    await expectLitUp(page, friendly);
    await friendly.click();
    await expect(friendly).toHaveAttribute('aria-checked', 'false');
    await page.goto(statistics);
    await expect(page.getByText('Längste Durststrecke')).toBeVisible();
  });
});

test.describe('US-NB-06 "Bildschirm beim Notizblock an" (design I6-B2)', () => {
  // The browser of the test: counts the locks on the screen instead of holding a real one. The
  // number of locks held stands on the document.
  async function countScreenLocks(page: Page): Promise<void> {
    await page.addInitScript(() => {
      let held = 0;
      const show = (change: number): void => {
        held += change;
        document.documentElement.dataset.screenLocks = String(held);
      };
      Object.defineProperty(navigator, 'wakeLock', {
        value: {
          request: () => {
            show(1);
            const lock = Object.assign(new EventTarget(), {
              released: false,
              release: () => {
                lock.released = true;
                show(-1);
                return Promise.resolve();
              },
            });
            return Promise.resolve(lock);
          },
        },
      });
    });
  }

  test('AK-1 to AK-3: held on every page while a score pad runs, then given back', async ({
    page,
  }) => {
    await countScreenLocks(page);
    await seedScorePadGames(page, TABLE, { Skyjo: 'lowest-wins' });
    const root = page.locator('html');
    const screenSwitch = page.getByRole('switch', { name: /Bildschirm beim Notizblock an/u });
    await page.goto('/#/einstellungen');
    await screenSwitch.click();
    await expect(screenSwitch).toHaveAttribute('aria-checked', 'true');
    await expect(root).not.toHaveAttribute('data-screen-locks', '1');

    await page.goto('/#/notizblock/neu');
    await page.getByRole('link', { name: 'Skyjo' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Starten' }).click();
    await expect(root).toHaveAttribute('data-screen-locks', '1');

    // AK-2: also on another page and after a restart; AK-3: off gives the screen back at once.
    await page.goto('/#/einstellungen');
    await page.reload();
    await expect(root).toHaveAttribute('data-screen-locks', '1');
    await screenSwitch.click();
    await expect(root).toHaveAttribute('data-screen-locks', '0');
    await screenSwitch.click();
    await expect(root).toHaveAttribute('data-screen-locks', '1');

    // AK-3: the end of the score pad as well.
    await page.goto('/#/notizblock');
    await page.getByRole('button', { name: 'Beenden' }).click();
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: /^Beenden/u })
      .click();
    await expect(root).toHaveAttribute('data-screen-locks', '0');
  });

  test('AK-4, H1: a browser without the interface greys the switch and says why', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Reflect.deleteProperty(Navigator.prototype, 'wakeLock');
    });
    await page.goto('/#/einstellungen');
    const row = page.getByRole('switch', { name: /Bildschirm beim Notizblock an/u });

    await expect(row).toBeDisabled();
    await expect(row).toContainText('Geht auf diesem Gerät nicht');
  });
});

test.describe('US-RM-01 feedback', () => {
  test('AK-1 to AK-5: from the settings and from "Was ist neu?" to a mail or the address', async ({
    page,
  }) => {
    await page.goto('/#/einstellungen');
    const feedback = page.getByRole('dialog', { name: 'Feedback' });
    const address = feedback.getByText(/^[^@\s]+@[^@\s]+$/u);
    await page.getByRole('button', { name: /^Feedback/u }).click();
    await expect(feedback.getByText('Jonas, Entwickler von BoardBrain')).toBeVisible();
    const to = (await address.textContent()) ?? '';
    for (const [name, subject] of [
      ['Ich nutze die App', /^Ich nutze BoardBrain \d+\.\d+\.\d+$/u],
      ['Fehler oder Idee', /^Feedback zu BoardBrain \d+\.\d+\.\d+$/u],
    ] as const) {
      const link = await feedback.getByRole('link', { name }).getAttribute('href');
      const mail = new URL(link ?? '');
      expect(`${mail.protocol}${mail.pathname}`, name).toBe(`mailto:${to}`);
      expect(mail.searchParams.get('subject'), name).toMatch(subject);
    }
    await page.keyboard.press('Escape');
    await expect(feedback).toHaveCount(0);

    // AK-5: on top of "Was ist neu?", which is still there afterwards.
    await page.getByRole('button', { name: /Was ist neu\?/u }).click();
    const news = page.getByRole('dialog', { name: 'Was ist neu?' });
    await news.getByRole('button', { name: /^Feedback/u }).click();
    await expect(address).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(feedback).toHaveCount(0);
    await news.getByRole('button', { name: 'Verstanden' }).click();
    await expect(news).toHaveCount(0);
  });
});

test.describe('US-GB-01 designs and accent colour (design I6-C)', () => {
  const root = (page: Page): Locator => page.locator('html');
  const accents = (page: Page): Locator => page.getByRole('radiogroup', { name: 'Akzentfarbe' });
  const statusBar = (page: Page): Locator => page.locator('meta[name="theme-color"]');

  type Point = { readonly x: number; readonly y: number };

  // The page glides to the unfolded design; taps by position need the tiles at rest for 20 frames.
  // Returns their centres.
  function restingTiles(page: Page): Promise<readonly Point[]> {
    return page
      .getByRole('radiogroup', { name: 'Design' })
      .getByRole('radio')
      .evaluateAll(async (tiles) => {
        const centres = (): Point[] =>
          tiles.map((tile) => {
            const { left, top, width, height } = tile.getBoundingClientRect();
            return { x: Math.round(left + width / 2), y: Math.round(top + height / 2) };
          });
        let last = centres();
        for (let still = 0; still < 20;) {
          await new Promise(requestAnimationFrame);
          const now = centres();
          still = JSON.stringify(now) === JSON.stringify(last) ? still + 1 : 0;
          last = now;
        }
        return last;
      });
  }

  async function openDesign(page: Page): Promise<void> {
    await page.goto('/#/einstellungen');
    await page.getByRole('button', { name: /^Design/u }).click();
    await expect(accents(page)).toBeVisible();
  }

  // The colour of the page and of the strip behind the status bar of iPhone and iPad.
  function painted(page: Page): Promise<readonly string[]> {
    return page.evaluate(() =>
      ['html', '.statusBarStrip'].map((selector) => {
        const element = document.querySelector(selector);
        return element === null ? '' : getComputedStyle(element).backgroundColor;
      }),
    );
  }

  test('AK-1 to AK-3: design and accent show at once in the whole app and stay', async ({
    page,
  }) => {
    await openDesign(page);
    // E1: the app recommends "Holz" with its amber, and nothing else.
    await expect(page.getByRole('radio', { name: /empfohlen/u })).toHaveCount(2);
    const wood = await painted(page);
    const woodBar = await statusBar(page).getAttribute('content');
    await accents(page).getByRole('radio', { name: 'Moos und Sand' }).click();
    await expect(root(page)).toHaveAttribute('data-accent', 'moss-sand');

    // S2: another design brings its own accent back.
    await page.getByRole('radio', { name: 'Schiefer' }).click();
    await expect(root(page)).toHaveAttribute('data-theme', 'slate');
    await expect(root(page)).not.toHaveAttribute('data-accent');
    await expect(
      accents(page).getByRole('radio', { name: 'Bernstein, Standard', exact: true }),
    ).toBeChecked();
    const slate = await painted(page);
    expect(slate[0]).not.toBe(wood[0]);
    expect(slate[1]).toBe(slate[0]);
    await expect(statusBar(page)).not.toHaveAttribute('content', woodBar ?? '');

    // E-112: "Schiefer" has colours of its own, and the choice is still there after a reload.
    await accents(page).getByRole('radio', { name: 'Pflaume und Kreideblau' }).click();
    await expect(root(page)).toHaveAttribute('data-accent', 'plum-ice');
    await page.reload();
    await expect(root(page)).toHaveAttribute('data-theme', 'slate');
    await expect(root(page)).toHaveAttribute('data-accent', 'plum-ice');
    await page.getByRole('button', { name: /^Design Schiefer/u }).click();
    await expect(
      accents(page).getByRole('radio', { name: 'Pflaume und Kreideblau' }),
    ).toBeChecked();
    await page.goto('/#/statistik');
    expect(await painted(page)).toEqual(slate);
  });

  test('AK-3: the next start shows the design before the app has loaded', async ({ page }) => {
    await openDesign(page);
    await page.getByRole('radio', { name: 'Samt' }).click();
    await accents(page).getByRole('radio', { name: 'Taubenblau und Silber' }).click();
    await expect(root(page)).toHaveAttribute('data-theme', 'velvet');
    await expect(root(page)).toHaveAttribute('data-accent', 'dove-silver');
    const velvet = await painted(page);
    const bar = await statusBar(page).getAttribute('content');

    let letAppLoad = (): void => undefined;
    const held = new Promise<void>((resolve) => {
      letAppLoad = resolve;
    });
    await page.route(/\/assets\/.*\.js$/u, async (route) => {
      await held;
      await route.continue();
    });
    await page.reload({ waitUntil: 'commit' });
    await expect(root(page)).toHaveAttribute('data-theme', 'velvet');
    await expect(root(page)).toHaveAttribute('data-accent', 'dove-silver');
    await expect(statusBar(page)).toHaveAttribute('content', bar ?? '');
    await expect.poll(() => painted(page)).toEqual(velvet);
    await expect(page.locator('#root')).toBeEmpty();

    letAppLoad();
    await expect(page.getByRole('heading', { level: 1, name: 'Einstellungen' })).toBeVisible();
    await expect(root(page)).toHaveAttribute('data-theme', 'velvet');
  });

  // Counts the transitions of the whole page and names what moves in the latest one.
  async function watchFlows(page: Page): Promise<() => Promise<string>> {
    await page.addInitScript(() => {
      const start = document.startViewTransition.bind(document);
      let count = 0;
      const movingNow = (): string[] =>
        document
          .getAnimations()
          .flatMap(({ effect }) =>
            effect instanceof KeyframeEffect &&
            effect.pseudoElement === '::view-transition-new(root)'
              ? Object.keys(effect.getKeyframes()[0] ?? {})
              : [],
          );
      document.startViewTransition = (update) => {
        const transition = start(update);
        transition.ready.then(
          () => {
            // The fade of the browser stands from here on, Motion sets its own animations up at the
            // same moment. Look at both: on a slow machine the fade can be over by the second look.
            const atStart = movingNow();
            setTimeout(() => {
              count += 1;
              const moving = [...atStart, ...movingNow()];
              const kind = moving.includes('clipPath')
                ? 'circle'
                : moving.includes('opacity')
                  ? 'fade'
                  : 'none';
              document.documentElement.dataset.flow = `${String(count)} ${kind}`;
            });
          },
          () => undefined,
        );
        return transition;
      };
    });
    return async () => (await root(page).getAttribute('data-flow')) ?? '';
  }

  test('design and accent fade', async ({ page }) => {
    const flow = await watchFlows(page);
    await openDesign(page);
    await page.getByRole('radio', { name: 'Filz' }).click();
    await expect.poll(flow).toBe('1 fade');
    await accents(page).getByRole('radio', { name: 'Rot und Elfenbein' }).click();
    await expect.poll(flow).toBe('2 fade');
  });

  test('a tap during the transition is not lost', async ({ page }) => {
    const flow = await watchFlows(page);
    await openDesign(page);
    const [wood, felt, slate, velvet] = await restingTiles(page);
    // Real taps at once after the start of the transition before; a locator would wait for its end.
    for (const [index, tile] of [felt, velvet, slate, wood, velvet].entries()) {
      await page.mouse.click(tile?.x ?? 0, tile?.y ?? 0);
      await expect.poll(flow, { intervals: [20] }).toBe(`${String(index + 1)} fade`);
    }
    await expect(page.getByRole('radio', { name: 'Samt' })).toBeChecked();
    await expect(root(page)).toHaveAttribute('data-theme', 'velvet');
  });

  test('quick changes end with the last design, and the app stays usable', async ({ page }) => {
    await openDesign(page);
    for (const name of ['Filz', 'Samt', 'Schiefer']) {
      await page.getByRole('radio', { name }).click();
    }
    await expect(page.getByRole('radio', { name: 'Schiefer' })).toBeChecked();
    await expect(root(page)).toHaveAttribute('data-theme', 'slate');
    await page.getByRole('link', { name: 'Verwaltung' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Verwaltung' })).toBeVisible();
    await expect(root(page)).toHaveAttribute('data-theme', 'slate');
  });

  test.describe('AK-5: the design hidden in the logo', () => {
    const logo = (page: Page): Locator =>
      page.getByRole('button', { name: 'Logo von BoardBrain', exact: true });
    const found = (page: Page): Locator => page.getByText('Joker gezogen!');
    const dealt = (page: Page): Locator => logo(page).locator('g[opacity]');

    async function openStart(page: Page): Promise<void> {
      await page.goto('/');
      await expect(logo(page)).toBeVisible();
    }

    // Taps count as one row only if less than 1.5 s lie between them. A locator waits before each
    // tap until the logo rests, which takes longer on a slow machine; so only the first one waits.
    async function tapLogo(page: Page, times: number): Promise<void> {
      await logo(page).click();
      const box = await logo(page).boundingBox();
      const x = (box?.x ?? 0) + (box?.width ?? 0) / 2;
      const y = (box?.y ?? 0) + (box?.height ?? 0) / 2;
      for (let tap = 1; tap < times; tap += 1) {
        await page.mouse.click(x, y);
      }
    }

    test('five taps in a row find "Glas", which spreads as a circle and stays', async ({
      page,
    }) => {
      const flow = await watchFlows(page);
      await openStart(page);
      await tapLogo(page, 5);
      await expect(found(page)).toBeVisible();
      await expect(page.getByText('Neues Design: „Glas“')).toBeVisible();
      await expect(root(page)).toHaveAttribute('data-theme', 'glass');
      await expect.poll(flow).toBe('1 circle');
      // K-52: the browser itself moves the time line, and only once the design has changed.
      const line = page.getByRole('status').filter({ hasText: 'Joker gezogen!' });
      const delays = (): Promise<unknown[]> =>
        line.evaluate((bar) =>
          bar.getAnimations({ subtree: true }).map(({ effect }) => effect?.getTiming().delay),
        );
      expect(await delays()).toEqual([800]);

      // It stands in the settings from now on, also under another design.
      await openDesign(page);
      await expect(page.getByRole('radio', { name: 'Glas', exact: true })).toBeChecked();
      await page.getByRole('radio', { name: 'Holz' }).click();
      await expect(root(page)).toHaveAttribute('data-theme', 'wood');
      await page.reload();
      await page.getByRole('button', { name: /^Design Holz/u }).click();
      await expect(page.getByRole('radio', { name: 'Glas', exact: true })).toBeVisible();

      // Found once, further taps only deal cards.
      await openStart(page);
      await tapLogo(page, 7);
      await expect(dealt(page)).not.toHaveCount(0);
      await expect(dealt(page)).toHaveCount(0);
      await expect(found(page)).toHaveCount(0);
      await expect(root(page)).toHaveAttribute('data-theme', 'wood');
    });

    test('AK-6: the diagnostics puts the joker back, and it can be found again', async ({
      page,
    }) => {
      const find = async (): Promise<void> => {
        await openStart(page);
        await tapLogo(page, 5);
        await expect(found(page)).toBeVisible();
        await expect(root(page)).toHaveAttribute('data-theme', 'glass');
      };
      await find();
      await page.goto('/#/diagnose');
      const app = page.getByRole('region', { name: 'App und Update' });
      await app.getByRole('button', { expanded: false }).click();
      await app.getByRole('button', { name: 'Joker zurücklegen' }).click();
      await expect(root(page)).toHaveAttribute('data-theme', 'wood');
      await expect(page.getByText('Joker zurückgelegt')).toBeVisible();
      await expect(app.getByRole('button', { name: 'Joker zurücklegen' })).toHaveCount(0);
      await openDesign(page);
      await expect(page.getByRole('radio', { name: 'Samt' })).toBeVisible();
      await expect(page.getByRole('radio', { name: 'Glas', exact: true })).toHaveCount(0);
      await find();
    });

    // PO 23.12.2026: on the iPad the patch of colour at the bottom ended at the cards.
    test('its background goes on behind the card hand and a save button', async ({ page }) => {
      await seedResults(page, TABLE, [{ ...CATAN_RESULT, game: 'Wizard' }]);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await openStart(page);
      await logo(page).focus();
      for (let tap = 0; tap < 5; tap += 1) {
        await page.keyboard.press('Enter');
      }
      await expect(root(page)).toHaveAttribute('data-theme', 'glass');
      const strips = page.locator('[class*="floor"]');
      for (const [hash, count] of [
        ['/', 1],
        [RESULT_FORM, 2],
        ['/daten/tische', 2],
      ] as const) {
        await page.goto(`/#${hash}`);
        await expect(strips).toHaveCount(count);
        // Only the background and the strips; they are decoration, so found by their class.
        const only = await page.addStyleTag({
          content:
            '#root * { visibility: hidden !important } [class*="floor"]::before { visibility: visible }',
        });
        const withStrips = await page.screenshot();
        const without = await page.addStyleTag({
          content: '[class*="floor"]::before { display: none !important }',
        });
        // The fade rounds by up to 3 steps of a colour; a strip in one plain colour differs by far
        // more (57).
        const difference = await largestDifference(page, withStrips, await page.screenshot());
        expect(difference, hash).toBeLessThanOrEqual(5);
        await without.evaluate((element) => {
          element.parentNode?.removeChild(element);
        });
        await only.evaluate((element) => {
          element.parentNode?.removeChild(element);
        });
      }
    });

    test('after a pause the logo is as before, and counting starts anew', async ({ page }) => {
      await openStart(page);
      const before = await logo(page).innerHTML();
      const picture = await logo(page).screenshot();
      for (let round = 0; round < 2; round += 1) {
        await tapLogo(page, 3);
        await expect(dealt(page)).not.toHaveCount(0);
        await expect(dealt(page)).toHaveCount(0);
      }
      await expect.poll(() => logo(page).innerHTML()).toBe(before);
      await page.mouse.move(0, 0);
      await expect.poll(async () => (await logo(page).screenshot()).equals(picture)).toBe(true);
      await expect(root(page)).toHaveAttribute('data-theme', 'wood');
    });

    test('works by keyboard and without movement', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await openStart(page);
      await logo(page).focus();
      for (let tap = 0; tap < 5; tap += 1) {
        await page.keyboard.press('Enter');
        await expect(dealt(page)).toHaveCount(0);
      }
      await expect(found(page)).toBeVisible();
      await expect(root(page)).toHaveAttribute('data-theme', 'glass');
    });
  });
});
