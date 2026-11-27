import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/4-2/';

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

test.describe('lesson 4.2: the elementary functions', () => {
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

  test('on the unit circle the three areas keep their order, and tan x − x > 0.5 ticks the angle task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-4-2a');
    const x = fig.locator('input[type=range]').first();
    await slide(x, 0.6);
    await expect(fig.locator('[data-readout="areas"]')).toContainText('0.282');
    await expect(fig.locator('[data-readout="areas"]')).toContainText('0.342');
    expect((await progress(page))?.tasks?.['fig-4-2a:angle']).toBeFalsy();
    // tan x − x first exceeds 0.5 just above x ≈ 0.975 (src/math/zoo.ts); at 1.2 it is about 1.37
    await slide(x, 1.2);
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('tan x − x');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-4-2a:angle']).toBeTruthy();
    // outside (0, π/2) no areas are compared
    await slide(x, 2.5);
    await expect(fig.locator('[data-readout="areas"]')).toContainText('π/2');
  });

  test('sin(1/x) at δ = 0.01 has 32 zeros in (δ/2, δ), counted by formula, and zooming ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-4-2a');
    await fig.getByRole('button', { name: /סינוס של/ }).click();
    const delta = fig.locator('input[type=range]').first();
    // DELTAS = [1, 0.5, 0.3, 0.2, 0.1, 0.05, 0.03, 0.02, 0.01, …]: position 4 is 0.1, position 8 is 0.01
    await slide(delta, 4);
    await expect(fig.locator('[data-readout="count"]')).toContainText('3 אפסים');
    expect((await progress(page))?.tasks?.['fig-4-2a:zoom']).toBeFalsy();
    await slide(delta, 8);
    await expect(fig.locator('[data-readout="delta"]')).toContainText('0.01');
    await expect(fig.locator('[data-readout="count"]')).toContainText('32 אפסים');
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('n ≥ 32');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-4-2a:zoom']).toBeTruthy();
  });

  test('Riemann: ε = 0.30 leaves exactly 5 points of [0, 1] on or above the line (the task), ε = 0.25 leaves 7', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-4-2a');
    await fig.getByRole('button', { name: 'פונקציית רימן' }).click();
    const eps = fig.locator('input[type=range]').first();
    await slide(eps, 25);
    await expect(fig.locator('[data-readout="count"]')).toContainText('7 נקודות');
    await slide(eps, 30);
    await expect(fig.locator('[data-readout="count"]')).toContainText('5 נקודות');
    await expect(fig.locator('[data-readout="points"]')).toContainText('2/3');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-4-2a:riemann-eps']).toBeTruthy();
  });

  test('Dirichlet: every window, down to width 10⁻⁶, shows a rational and an irrational witness', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-4-2b');
    const w = fig.locator('input[type=range]').first();
    await slide(w, 6);
    await expect(fig.locator('[data-readout="window"]')).toContainText('10⁻⁶');
    await expect(fig.locator('[data-readout="rational"]')).toContainText('D = 1');
    await expect(fig.locator('[data-readout="irrational"]')).toContainText('√2');
  });

  test('a text step never ticks a task, even one that sets the figure near an answer', async ({ page }) => {
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig="fig-4-2a"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['angle', 'zoom', 'riemann-eps']) expect(tasks[`fig-4-2a:${t}`]).toBeFalsy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-4.2-period', 'Q-4.2-poly-roots', 'Q-4.2-sin-le-x', 'Q-4.2-sin-diff', 'Q-4.2-riemann', 'Q-4.2-sin-recip']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-4-2-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
