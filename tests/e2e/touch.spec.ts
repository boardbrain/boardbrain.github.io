import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures';

// The value of a CSS property as the browser computes it. The prefixed value comes first: WebKit
// reports user-select without prefix as "auto", but applies the inherited -webkit-user-select.
function computed(locator: Locator, property: string): Promise<string> {
  return locator.evaluate((element, name) => {
    const style = getComputedStyle(element);
    return style.getPropertyValue(`-webkit-${name}`) || style.getPropertyValue(name);
  }, property);
}

// A long press as the browser reports it: first the pointer, then the request for the menu.
// Returns whether the app suppressed the menu.
function longPress(locator: Locator, pointerType: string): Promise<boolean> {
  return locator.evaluate((element, type) => {
    element.dispatchEvent(new PointerEvent('pointerdown', { pointerType: type, bubbles: true }));
    const menu = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    element.dispatchEvent(menu);
    return menu.defaultPrevented;
  }, pointerType);
}

// How far a control is pressed or under the mouse pointer, from 0 to 1 (Pressable.module.css).
function valueOf(locator: Locator, name: '--press' | '--hover'): Promise<number> {
  return locator.evaluate(
    (element, property) => Number(getComputedStyle(element).getPropertyValue(property) || '0'),
    name,
  );
}

function pressValue(locator: Locator): Promise<number> {
  return valueOf(locator, '--press');
}

// The look that a control must not change while it cannot be used.
function lookOf(locator: Locator): Promise<string> {
  return locator.evaluate((element) => {
    const { boxShadow, filter, translate, cursor } = getComputedStyle(element);
    return [boxShadow, filter, translate, cursor].join(' | ');
  });
}

// Moves the mouse onto the middle of a control, also of a disabled one.
async function pointAt(page: Page, control: Locator): Promise<void> {
  const box = await control.boundingBox();
  expect(box).not.toBeNull();
  if (box === null) return;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
}

// K-29: presses the control and, while the finger is down, removes what lay under it, as a label
// that crossfades does at the end. The element is added by the test, so React never misses it.
async function tapWhileContentLeaves(page: Page, control: Locator): Promise<void> {
  await control.evaluate((element) => {
    const label = document.createElement('span');
    label.id = 'leaving-label';
    label.style.cssText = 'position: fixed; inset: 0;';
    element.append(label);
  });
  const box = await control.boundingBox();
  expect(box).not.toBeNull();
  if (box === null) return;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.evaluate(() => {
    document.getElementById('leaving-label')?.remove();
  });
  await page.mouse.up();
}

async function openPersonsWithAnna(page: Page): Promise<Locator> {
  await page.goto('/#/verwaltung/personen');
  await page.getByLabel('Name').fill('Anna');
  await page.getByRole('button', { name: 'Speichern' }).click();
  const card = page.getByRole('list', { name: 'Alle Personen' }).getByRole('link');
  await expect(card).toHaveCount(1);
  return card;
}

test.describe('K-4 Touch behaviour in the whole app', () => {
  test('no selected text on controls and texts; text fields stay selectable', async ({ page }) => {
    const card = await openPersonsWithAnna(page);
    const back = page.getByRole('button', { name: 'Zurück' });
    const field = page.getByLabel('Name');

    expect(await computed(card, 'user-select')).toBe('none');
    expect(await computed(back, 'user-select')).toBe('none');
    expect(await computed(page.locator('h1').first(), 'user-select')).toBe('none');
    expect(await computed(field, 'user-select')).toBe('text');
  });

  // The callout menu of Safari on iOS (-webkit-touch-callout) is unknown to the desktop WebKit of
  // Playwright; it is checked by hand on the iPad (docs/Abnahme-Checkliste.md).
  test('no blue tap highlight on controls', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'the desktop WebKit of Playwright has no tap highlight');
    const card = await openPersonsWithAnna(page);

    // Fully transparent: the alpha of the colour is 0.
    expect(await computed(card, 'tap-highlight-color')).toMatch(/, 0\)$/);
  });

  test('a long press with a finger opens no browser menu; text fields and the mouse keep it', async ({
    page,
  }) => {
    const card = await openPersonsWithAnna(page);

    expect(await longPress(card, 'touch')).toBe(true);
    expect(await longPress(page.getByRole('button', { name: 'Zurück' }), 'touch')).toBe(true);
    expect(await longPress(page.getByLabel('Name'), 'touch')).toBe(false);
    expect(await longPress(card, 'mouse')).toBe(false);
  });

  test('cards and buttons show their pressed state while held and return afterwards', async ({
    page,
  }) => {
    const card = await openPersonsWithAnna(page);
    const back = page.getByRole('button', { name: 'Zurück' });

    for (const control of [card, back]) {
      const box = await control.boundingBox();
      expect(box).not.toBeNull();
      if (box === null) return;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await expect.poll(() => pressValue(control)).toBe(1);
      // Held and moved away before release, so the press ends without leaving the page. In
      // WebKit a draggable link would swallow the release here.
      await page.mouse.move(0, 0);
      await page.mouse.up();
      await expect.poll(() => pressValue(control)).toBe(0);
    }
  });

  test('K-29: a tap counts although the content under the finger disappears meanwhile', async ({
    page,
  }) => {
    const card = await openPersonsWithAnna(page);

    await tapWhileContentLeaves(page, card);
    await expect(page.getByRole('heading', { name: 'Anna', level: 1 })).toBeVisible();

    await tapWhileContentLeaves(page, page.getByRole('button', { name: 'Zurück' }));
    await expect(page.getByRole('list', { name: 'Alle Personen' })).toBeVisible();
  });
});

test.describe('NFA-GB-04 answer to the mouse pointer (design I6-D H1)', () => {
  test('cards rise and buttons shimmer under the pointer, with the hand as pointer', async ({
    page,
  }) => {
    const card = await openPersonsWithAnna(page);
    const back = page.getByRole('button', { name: 'Zurück' });

    for (const control of [card, back]) {
      expect(await computed(control, 'cursor')).toBe('pointer');
      await pointAt(page, control);
      await expect.poll(() => valueOf(control, '--hover')).toBe(1);
      await page.mouse.move(0, 0);
      await expect.poll(() => valueOf(control, '--hover')).toBe(0);
    }

    await pointAt(page, card);
    await expect.poll(() => computed(card, 'translate')).toBe('0px -2px');
    // Pressing takes over: the lift of the pressed state, not both added up.
    await page.mouse.down();
    await expect.poll(() => computed(card, 'translate')).toBe('0px -3px');
    await page.mouse.move(0, 0);
    await page.mouse.up();
    await expect.poll(() => computed(card, 'translate')).toMatch(/^(none|0px|0px 0px)$/);
  });

  test('nothing stays raised after a tap with a finger', async ({ page, hasTouch }) => {
    test.skip(!hasTouch, 'only devices with a touchscreen');
    await openPersonsWithAnna(page);
    const search = page.getByRole('button', { name: 'Personen suchen' });
    const tab = page.getByRole('button', { name: 'Zurück' });

    await search.tap();
    await expect(page.getByRole('searchbox')).toBeVisible();
    await tab.evaluate((element) => {
      element.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'touch' }));
    });
    await page.waitForTimeout(250);

    expect(await valueOf(tab, '--hover')).toBe(0);
  });

  test('a greyed out and a locked button stay calm', async ({ page }) => {
    await page.goto('/#/verwaltung/personen');
    const save = page.getByRole('button', { name: 'Speichern' });
    await expect(save).toHaveAttribute('aria-disabled', 'true');
    const before = await lookOf(save);
    expect(before).toContain('default');

    await pointAt(page, save);
    await page.waitForTimeout(250);
    expect(await lookOf(save)).toBe(before);

    // Locked while the pointer rests on it: the shimmer goes, too.
    await page.getByLabel('Name').fill('Anna');
    await expect.poll(() => lookOf(save)).not.toBe(before);
    await save.evaluate((element) => {
      element.setAttribute('disabled', '');
    });
    expect(await lookOf(save)).toMatch(/^[^|]*(\/ 0\)|, 0\))[^|]*\|/);
  });
});
