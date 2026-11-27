import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/6-2/';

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

test.describe('lesson 6.2: the rules of differentiation', () => {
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

  test('x² | ax + b at 2: a jump, then a corner, then a = 4, b = −4 is differentiable and ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-6-2a');
    const [a, b] = [fig.locator('input[type=range]').nth(0), fig.locator('input[type=range]').nth(1)];
    // the default a = 2, b = 1 jumps from 4 to 5
    await expect(fig.locator('[data-readout="cont"]')).toContainText('לא');
    await slide(b, 0);
    await expect(fig.locator('[data-readout="cont"]')).toContainText('כן');
    await expect(fig.locator('[data-readout="diff"]')).toContainText('לא');
    await slide(a, 4);
    await slide(b, -4);
    await expect(fig.locator('[data-readout="diff"]')).toContainText('כן');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-6-2a:fit-params']).toBeTruthy();
  });

  test('x³ + ax | b/x at 1: a = −2, b = −1 is differentiable and ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-6-2a');
    await fig.getByRole('button', { name: 'x³ + ax | b/x' }).click();
    const [a, b] = [fig.locator('input[type=range]').nth(0), fig.locator('input[type=range]').nth(1)];
    await slide(a, -2);
    await slide(b, -1);
    await expect(fig.locator('[data-readout="diff"]')).toContainText('כן');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-6-2a:fit-exam']).toBeTruthy();
  });

  test('the trap x² | 2x: no left derivative, the left quotients blow up, and opening the table ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-6-2a');
    await fig.getByRole('button', { name: 'x² | 2x' }).click();
    await expect(fig.locator('[data-readout="left"]')).toContainText('לא קיימת');
    await expect(fig.locator('[data-readout="diff"]')).toContainText('לא');
    await fig.getByRole('button', { name: 'טבלת מנות ההפרשים' }).click();
    await expect(fig.locator('[data-readout="table"]')).toContainText('101.99');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-6-2a:trap']).toBeTruthy();
  });

  test('a text step never ticks a task, even one that sets the figure to an answer', async ({ page }) => {
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig="fig-6-2a"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['fit-params', 'fit-exam', 'trap']) expect(tasks[`fig-6-2a:${t}`]).toBeFalsy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-6.2-product-naive', 'Q-6.2-quotient-hyp', 'Q-6.2-rational', 'Q-6.2-sums', 'Q-6.2-seam-trap', 'Q-6.2-params']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-6-2-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
