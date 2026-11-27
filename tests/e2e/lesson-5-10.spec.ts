import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/5-10/';

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

test.describe('lesson 5.10: analysing a function', () => {
  test('both figures draw, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    const canvases = page.locator('.sim-stage canvas');
    await expect(canvases).toHaveCount(2);
    for (let i = 0; i < 2; i++) {
      const c = canvases.nth(i);
      await c.scrollIntoViewIfNeeded();
      await expect(c).toHaveCSS('direction', 'ltr');
      await expect.poll(() => inked(c)).toBeGreaterThan(200);
    }
  });

  test('on x²/(x − 1) the guess m = 1, b = 1 is the slant asymptote and ticks slant-fit', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-10a');
    const m = fig.getByLabel('m: השיפוע');
    const b = fig.getByLabel('b: החיתוך עם ציר y');
    // a wrong guess first: the slope is right, the intercept is not (b is a limit, not 0)
    await slide(m, 1);
    await slide(b, 0);
    expect((await progress(page))?.tasks?.['fig-5-10a:slant-fit']).toBeFalsy();
    await slide(b, 1);
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-5-10a:slant-fit']).toBeTruthy();
  });

  test('on x/(x² + 1) turning every layer on ticks all-layers', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-10a');
    await fig.getByRole('button', { name: /x\/\(x² \+ 1\)/ }).click();
    for (const layer of ['asymptotes', 'fprime', 'fsecond', 'extrema', 'inflections']) {
      const chip = fig.locator(`[data-layer="${layer}"]`);
      if ((await chip.getAttribute('aria-pressed')) !== 'true') await chip.click();
    }
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-5-10a:all-layers']).toBeTruthy();
  });

  test('x³ − 3x + 1 = k: three solutions at k = 0, two at k = 3 and at k = −1, and finding both ticks count-edges', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-10b');
    const k = fig.getByLabel('k: גובה הקו');
    await slide(k, 0);
    await expect(fig.locator('[data-readout="count"]')).toContainText('3 פתרונות');
    await slide(k, 3);
    await expect(fig.locator('[data-readout="count"]')).toContainText('שני פתרונות');
    await slide(k, 4);
    await expect(fig.locator('[data-readout="count"]')).toContainText('פתרון אחד');
    await slide(k, -1);
    await expect(fig.locator('[data-readout="count"]')).toContainText('שני פתרונות');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-5-10b:count-edges']).toBeTruthy();
  });

  test('eˣ = ax: at a = e exactly one solution with x > 0 ticks count-threshold, below e there is none with x > 0', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-10b');
    await fig.getByRole('button', { name: /eˣ\/x/ }).click();
    const k = fig.getByLabel('k: גובה הקו');
    // k = 2.7 < e: no solution with x > 0 (the branch x < 0 gives none either, since k > 0)
    await slide(k, 2.7);
    await expect(fig.locator('[data-readout="count"]')).toContainText('אין פתרונות');
    expect((await progress(page))?.tasks?.['fig-5-10b:count-threshold']).toBeFalsy();
    // the slider snaps k within 0.006 of the minimum value e to e exactly
    await slide(k, 2.72);
    await expect(fig.locator('[data-readout="count"]')).toContainText('פתרון אחד');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-5-10b:count-threshold']).toBeTruthy();
  });

  test('a text step never ticks a task, even one that sets the figure near an answer', async ({ page }) => {
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig="fig-5-10a"], .step[data-fig="fig-5-10b"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['fig-5-10a:slant-fit', 'fig-5-10a:all-layers', 'fig-5-10b:count-threshold', 'fig-5-10b:count-edges']) {
      expect(tasks[t]).toBeFalsy();
    }
  });

  test('the Check has the five bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-5.10-vertical', 'Q-5.10-cross', 'Q-5.10-local-max', 'Q-5.10-cubic-roots', 'Q-5.10-continuity']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-5-10-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
