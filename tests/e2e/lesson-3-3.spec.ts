import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/3-3/';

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

/** A preset chip of EpsDeltaBox, by its Hebrew/LTR name (the names carry U+2066/U+2069 isolates). */
const chip = (fig: Locator, name: RegExp) => fig.getByRole('group', { name: 'הפונקציה' }).getByRole('button', { name });

// EpsDeltaBox header: the ε slider is the ladder index (0.5 → 0, 0.3 → 1, 0.2 → 2, 0.1 → 3, 0.05 → 4, 0.02 → 5,
// 0.01 → 6); the δ slider is k = 900·d + 100·(m − 1) for δ = m·10^(d−4) (0.01 → 1800, 0.016 → 1860, 0.0166 → 1866,
// 0.02 → 1900); the L slider takes its value directly.
const EPS_01 = 3;
const EPS_05 = 0;

test.describe('lesson 3.3: the limit of a function, Cauchy', () => {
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

  test('for x² at 3 and ε = 0.1, δ = 0.02 fails, δ = 0.016 fits, and 0.0166 is near the largest δ (0.01662…)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-3a');
    await chip(fig, /^⁦x²⁩$/).click();
    const [eps, delta] = [fig.locator('input[type=range]').nth(0), fig.locator('input[type=range]').nth(1)];
    await slide(eps, EPS_01);
    await expect(fig.locator('[data-readout="eps"]')).toContainText('0.1');
    await slide(delta, 1900);
    await expect(fig.locator('[data-readout="verdict"]')).not.toContainText('מתאים');
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('מחוץ');
    await slide(delta, 1860);
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('מתאים');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-3a:fit-delta']).toBeTruthy();
    await slide(delta, 1866);
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('מתאים');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-3a:largest-delta']).toBeTruthy();
  });

  test('the value f(3) = 100 does not break a fitting δ, and finding one ticks the hole task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-3a');
    await chip(fig, /f\(3\) = 100/).click();
    const [eps, delta] = [fig.locator('input[type=range]').nth(0), fig.locator('input[type=range]').nth(1)];
    await slide(eps, EPS_01);
    await slide(delta, 1860);
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('מתאים');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-3a:hole']).toBeTruthy();
  });

  test('a text step never ticks a task, even one that sets the figure to a fitting δ', async ({ page }) => {
    await page.goto(LESSON);
    // the fourth step of 3.3א sets x² at 3 with ε = 0.1 and δ = 0.0166: a fitting δ within 2% of the largest
    for (const step of await page.locator('.step[data-fig="fig-3-3a"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['fit-delta', 'largest-delta', 'hole']) expect(tasks[`fig-3-3a:${t}`]).toBeFalsy();
  });

  test('for H at 0 and ε = 1/2 no δ ≤ 0.01 fits any L, and trying three L ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-3b');
    await chip(fig, /H\(x\)/).click();
    const ranges = fig.locator('input[type=range]');
    await expect(ranges).toHaveCount(3);
    const [eps, delta, L] = [ranges.nth(0), ranges.nth(1), ranges.nth(2)];
    await slide(eps, EPS_05);
    await slide(delta, 1800);
    for (const v of [0, 0.5, 1]) {
      await slide(L, v);
      await expect(fig.locator('[data-readout="verdict"]')).not.toContainText('מתאים');
      await expect(fig.locator('[data-readout="verdict"]')).toContainText('מחוץ');
    }
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-3b:no-delta']).toBeTruthy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-3.3-def', 'Q-3.3-rect', 'Q-3.3-smaller-delta', 'Q-3.3-delta-square', 'Q-3.3-value', 'Q-3.3-negation']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-3-3-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
