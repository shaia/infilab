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

/** The preset chips, in the order of the Spread's `presets` prop. */
const PRESETS = ['floor', 'removable', 'sign', 'sin-recip', 'recip', 'xsin', 'piecewise'];
const KIND: Record<string, string> = { floor: 'jump', removable: 'removable', sign: 'jump', 'sin-recip': 'second', recip: 'second', xsin: 'continuous' };
const chip = (fig: Locator, id: string) => fig.locator('[role=group][aria-label="הפונקציה"] button').nth(PRESETS.indexOf(id));

test.describe('lesson 4.2: points of discontinuity', () => {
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

  test('a wrong classification is refused; classifying every preset correctly ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-4-2a');
    // ⌊x⌋ at 1 is not removable
    await fig.locator('button[data-kind="removable"]').click();
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('לא');
    expect((await progress(page))?.tasks?.['fig-4-2a:classify-all']).toBeFalsy();
    for (const id of Object.keys(KIND)) {
      await chip(fig, id).click();
      await fig.locator(`button[data-kind="${KIND[id]}"]`).click();
      await expect(fig.locator('[data-readout="verdict"]')).toContainText('נכון');
    }
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-4-2a:classify-all']).toBeTruthy();
  });

  test('the piecewise preset is continuous at both seams only for a = 1, b = 3, and finding it ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-4-2a');
    await chip(fig, 'piecewise').click();
    const [a, b] = [fig.locator('input[type=range]').nth(0), fig.locator('input[type=range]').nth(1)];
    await slide(a, 1);
    await expect(fig.locator('[data-readout="seam0"]')).toContainText('רציפה');
    await expect(fig.locator('[data-readout="seam1"]')).toContainText('קפיצה');
    await slide(b, 3);
    await expect(fig.locator('[data-readout="fit"]')).toContainText('רציפה בשתי נקודות התפר');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-4-2a:fit-params']).toBeTruthy();
  });

  test('text steps never tick a task', async ({ page }) => {
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig="fig-4-2a"], .step[data-fig="fig-4-2b"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['fig-4-2a:classify-all', 'fig-4-2a:fit-params', 'fig-4-2b:riemann-count']) expect(tasks[t]).toBeFalsy();
  });

  test('Riemann mode: with ε = 0.1 there are 33 points on or above the line, and typing it ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-4-2b');
    await fig.locator('[role=group][aria-label="מצב"] button').nth(1).click();
    const eps = fig.locator('input[type=range]').nth(0);
    await slide(eps, 10);
    await expect(fig.locator('[data-readout="riemann"]')).toContainText('0.1');
    const field = fig.locator('[data-input="count"]');
    await field.fill('32');
    await fig.locator('[data-action="check-count"]').click();
    await expect(fig.locator('[data-readout="count"]')).toContainText('לא בדיוק');
    expect((await progress(page))?.tasks?.['fig-4-2b:riemann-count']).toBeFalsy();
    await field.fill('33');
    await fig.locator('[data-action="check-count"]').click();
    await expect(fig.locator('[data-readout="count"]')).toContainText('33');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-4-2b:riemann-count']).toBeTruthy();
  });

  test('the Check has its five bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-4.2-sinc', 'Q-4.2-sign', 'Q-4.2-recip', 'Q-4.2-removable', 'Q-4.2-dirichlet']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-4-2-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
