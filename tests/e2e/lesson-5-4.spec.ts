import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/5-4/';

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

// Preset chips carry the formula wrapped in bidi isolates (U+2066 … U+2069); anchor on them.
const chip = (fig: Locator, formula: string) =>
  fig.getByRole('button', { name: new RegExp(`^⁦?${formula.replace(/[()|/]/g, (c) => `\\${c}`)}⁩?$`) });

test.describe('lesson 5.4: higher derivatives and continuous differentiability', () => {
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

  test('x² sin(1/x) zoomed ×100: f′ still spans −1 … 1, and zooming ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-4a');
    await expect(fig.locator('[data-readout="facts"]')).toContainText('אינה רציפה ב-0');
    const zoom = fig.locator('input[type=range]').first();
    // the zoom ladder is 1, 2, 5, 10, 20, 50, 100, …: index 6 is ×100
    await slide(zoom, 6);
    await expect(fig.locator('[data-readout="zoom"]')).toContainText('100');
    await expect(fig.locator('[data-readout="span"]')).toContainText('−1');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-5-4a:zoom-oscillate']).toBeTruthy();
  });

  test('x³ sin(1/x) at ×100: f′ is small and the function is C¹, which ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-4a');
    await slide(fig.locator('input[type=range]').first(), 6);
    await chip(fig, 'x³ sin(1/x)').click();
    await expect(fig.locator('[data-readout="facts"]')).toContainText('גזירה ברציפות');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-5-4a:c1-family']).toBeTruthy();
  });

  test('sin x: stepping the order to 4 returns to sin x, and ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-4a');
    await chip(fig, 'sin x').click();
    const order = fig.locator('input[type=range]').first();
    await slide(order, 3);
    await expect(fig.locator('[data-readout="order"]')).toContainText('−cos x');
    expect((await progress(page))?.tasks?.['fig-5-4a:sin-cycle']).toBeFalsy();
    await slide(order, 4);
    await expect(fig.locator('[data-readout="cycle"]')).toContainText('המחזור הוא 4');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-5-4a:sin-cycle']).toBeTruthy();
  });

  test('a text step never ticks a task, even one that sets the figure to ×1000', async ({ page }) => {
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig="fig-5-4a"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['zoom-oscillate', 'c1-family', 'sin-cycle']) expect(tasks[`fig-5-4a:${t}`]).toBeFalsy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-5.4-poly', 'Q-5.4-sin', 'Q-5.4-c1', 'Q-5.4-x2sin-cont', 'Q-5.4-xabs', 'Q-5.4-leibniz-num']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-5-4-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
