import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/6-3/';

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

/** The preset chips, in the order of figureProps.presets: x³ + x, x³, sin x, eˣ, tan x. */
const chip = (fig: Locator, k: number) => fig.locator('button.toggle').nth(k);

test.describe('lesson 6.3: the chain rule and the derivative of an inverse', () => {
  test('the figure draws, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    const canvases = page.locator('.sim-stage canvas');
    await expect(canvases).toHaveCount(1);
    const c = canvases.first();
    await c.scrollIntoViewIfNeeded();
    await expect(c).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(c)).toBeGreaterThan(200);
  });

  test('on x³ + x, moving x₀ to 1 puts P′ at (2, 1) with slope 1/4, and ticks mirror-slope', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-6-3a');
    const x = fig.locator('input[type=range]').first();
    await slide(x, 0.8);
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-6-3a:mirror-slope']).toBeFalsy();
    await slide(x, 1);
    await expect(fig.locator('[data-readout="point"]')).toContainText('P = (1, 2)');
    await expect(fig.locator('[data-readout="point"]')).toContainText('P′ = (2, 1)');
    await expect(fig.locator('[data-readout="slope"]')).toContainText('= 4');
    await expect(fig.locator('[data-readout="inverse"]')).toContainText('0.25');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-6-3a:mirror-slope']).toBeTruthy();
  });

  test('on x³, x₀ = 0 makes the mirrored line vertical (no derivative), and ticks vertical', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-6-3a');
    await chip(fig, 1).click();
    const x = fig.locator('input[type=range]').first();
    await slide(x, 0);
    await expect(fig.locator('[data-readout="inverse"]')).toContainText('אנכי');
    await expect(fig.locator('[data-readout="inverse"]')).toContainText('אינה גזירה');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-6-3a:vertical']).toBeTruthy();
  });

  test('on sin, sin x₀ ≈ 0.6 gives the slope of arcsin near 1.25, matching the closed form, and ticks arcsin-slope', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-6-3a');
    await chip(fig, 2).click();
    const x = fig.locator('input[type=range]').first();
    await slide(x, 0.64);
    // sin 0.64 ≈ 0.5972, 1/cos 0.64 ≈ 1.2467, and 1/√(1 − y₀²) gives the same number
    await expect(fig.locator('[data-readout="inverse"]')).toContainText('1.247');
    await expect(fig.locator('[data-readout="closed"]')).toContainText('1.247');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-6-3a:arcsin-slope']).toBeTruthy();
  });

  test('a chip alone never ticks a task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-6-3a');
    await chip(fig, 1).click();
    await chip(fig, 2).click();
    await page.waitForTimeout(300);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['mirror-slope', 'vertical', 'arcsin-slope']) expect(tasks[`fig-6-3a:${t}`]).toBeFalsy();
  });

  test('a text step never ticks a task, even one that sets the figure to the answer', async ({ page }) => {
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig="fig-6-3a"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['mirror-slope', 'vertical', 'arcsin-slope']) expect(tasks[`fig-6-3a:${t}`]).toBeFalsy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-6.3-chain-form', 'Q-6.3-nested', 'Q-6.3-inverse-proof', 'Q-6.3-cbrt', 'Q-6.3-arcsin', 'Q-6.3-xx']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-6-3-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
