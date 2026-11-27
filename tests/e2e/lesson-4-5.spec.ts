import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/4-5/';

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

test.describe('lesson 4.5: continuity of monotone and inverse functions', () => {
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

  test('on x³ + x, moving P to x = 1 reaches f(x) = 2, so f⁻¹(2) = 1, and ticks mirror-point', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-4-5a');
    const x = fig.locator('input[type=range]').nth(0);
    await slide(x, 0.8);
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-4-5a:mirror-point']).toBeFalsy();
    await slide(x, 1);
    await expect(fig.locator('[data-readout="point"]')).toContainText('P = (1, 2)');
    await expect(fig.locator('[data-readout="point"]')).toContainText('P′ = (2, 1)');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-4-5a:mirror-point']).toBeTruthy();
  });

  test('on the jump preset, a level in the gap [1, 2) has no preimage, and finding one ticks find-gap', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-4-5a');
    await fig.getByRole('button', { name: 'קפיצה' }).click();
    await expect(fig.locator('[data-readout="image"]')).toContainText('[0, 1) ∪ [2, 3]');
    const y = fig.locator('input[type=range]').nth(1);
    await slide(y, 2.5);
    // the formula is an LTR isolate (LRI … PDI) inside the Hebrew sentence
    await expect(fig.locator('[data-readout="level"]')).toContainText('בתמונה: \u2066f⁻¹(2.5) = 1.5\u2069');
    await slide(y, 1.5);
    await expect(fig.locator('[data-readout="level"]')).toContainText('אינו בתמונה');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-4-5a:find-gap']).toBeTruthy();
  });

  test('on the two-piece example the image is [0, 2] and f⁻¹ jumps at 1, which ticks inverse-jump', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-4-5a');
    await fig.getByRole('button', { name: 'שני חלקים' }).click();
    await expect(fig.locator('[data-readout="image"]')).toContainText('f(I) = [0, 2]');
    const y = fig.locator('input[type=range]').nth(1);
    await slide(y, 1);
    await expect(fig.locator('[data-readout="jump"]')).toContainText('קופצת');
    await expect(fig.locator('[data-readout="jump"]')).toContainText('f⁻¹(1.01) = 2.01');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-4-5a:inverse-jump']).toBeTruthy();
  });

  test('a text step never ticks a task, even one that sets the figure to the answer', async ({ page }) => {
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig="fig-4-5a"], .step[data-fig="fig-4-5b"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['mirror-point', 'find-gap', 'inverse-jump']) expect(tasks[`fig-4-5a:${t}`]).toBeFalsy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-4.5-monotone-jump', 'Q-4.5-monotone-image', 'Q-4.5-injective-mono', 'Q-4.5-inverse-cont', 'Q-4.5-sqrt', 'Q-4.5-arctan']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-4-5-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
