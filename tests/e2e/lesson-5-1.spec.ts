import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/5-1/';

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

/** The h slider positions (src/math/derivative.ts, hAt): ±101 is h = ±0.01, 1 is 0.001, 301 is 1. */
test.describe('lesson 5.1: the definition of the derivative', () => {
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

  test('x³ at 1: the quotient at h = 0.01 is 3.0301, at h = −0.01 it is 2.9701, and both sides tick tangent-slope', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-1a');
    const h = fig.locator('input[type=range]').first();
    await slide(h, 101);
    await expect(fig.locator('[data-readout="h"]')).toContainText('0.01');
    await expect(fig.locator('[data-readout="quotient"]')).toContainText('3.0301');
    expect((await progress(page))?.tasks?.['fig-5-1a:tangent-slope']).toBeFalsy();
    await slide(h, -101);
    await expect(fig.locator('[data-readout="quotient"]')).toContainText('2.9701');
    await expect(fig.locator('[data-readout="derivative"]')).toContainText('3');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-5-1a:tangent-slope']).toBeTruthy();
  });

  test('|x| at 0: the quotient is 1 from the right and −1 from the left, there is no derivative, and both sides tick corner', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-1a');
    await fig.locator('button', { hasText: '|x|' }).click();
    const h = fig.locator('input[type=range]').first();
    await slide(h, 1);
    await expect(fig.locator('[data-readout="quotient"]')).toHaveText(/^\D*1\D*$/);
    await slide(h, -1);
    await expect(fig.locator('[data-readout="quotient"]')).toContainText('−1');
    await expect(fig.locator('[data-readout="derivative"]')).toContainText('אינה גזירה');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-5-1a:corner']).toBeTruthy();
  });

  test('x sin(1/x): three small h with quotients far apart tick oscillate', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-1a');
    await fig.locator('button', { hasText: 'sin(1/x)' }).click();
    const h = fig.locator('input[type=range]').first();
    // h = 0.0309, 0.0339, 0.049: quotients sin(1/h) ≈ 0.81, −0.94, 1.00
    for (const p of [150, 154, 170]) await slide(h, p);
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-5-1a:oscillate']).toBeTruthy();
  });

  test('∛x: the tangent toggle shows the vertical-line note, not a derivative', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-1a');
    await fig.locator('button', { hasText: '∛x' }).click();
    await fig.getByRole('button', { name: 'משיק' }).click();
    await expect(fig.locator('[data-readout="tangent"]')).toContainText('אין נגזרת');
    await fig.getByRole('button', { name: 'טבלת מנות' }).click();
    await expect(fig.locator('[data-readout="table"]')).toContainText('464.159');
  });

  test('a text step never ticks a task, even one that sets the figure to the answer', async ({ page }) => {
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig="fig-5-1a"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['tangent-slope', 'corner', 'oscillate']) expect(tasks[`fig-5-1a:${t}`]).toBeFalsy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-5.1-def', 'Q-5.1-quot', 'Q-5.1-tangent', 'Q-5.1-touch', 'Q-5.1-cont', 'Q-5.1-abs']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-5-1-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
