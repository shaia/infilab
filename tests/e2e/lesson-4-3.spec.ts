import { expect, test, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/4-3/';

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

const task = async (page: Page, id: string) => (await progress(page))?.tasks?.[id];

test.describe('lesson 4.3: the intermediate value theorem', () => {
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

  test('x⁵ − 3x + 1 on [0, 1]: the first step keeps [0, 0.5], ten steps bring the bound below 0.001 and tick the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-4-3a');
    const step = fig.locator('[data-action="step"]');
    await step.click();
    await expect(fig.locator('[data-readout="interval"]')).toContainText('[0, 0.5]');
    for (let k = 1; k < 9; k++) await step.click();
    // after 9 steps the bound is 1/512 ≈ 0.00195: not yet
    await expect(fig.locator('[data-readout="bound"]')).not.toContainText('קטן מ-');
    expect(await task(page, 'fig-4-3a:bisect-accuracy')).toBeFalsy();
    await step.click();
    await expect(fig.locator('[data-readout="bound"]')).toContainText('קטן מ-');
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('משפט 4.3.2');
    await expect.poll(() => task(page, 'fig-4-3a:bisect-accuracy')).toBeTruthy();
  });

  test('a text step never ticks a task, even one that sets many bisection steps', async ({ page }) => {
    await page.goto(LESSON);
    for (const s of await page.locator('.step[data-fig="fig-4-3a"]').all()) {
      await s.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    for (const id of ['bisect-accuracy', 'choose-halves', 'jump-trap']) expect(await task(page, `fig-4-3a:${id}`)).toBeFalsy();
  });

  test('x³ − x: the rule heads for −1, and choosing halves reaches the zero 1 and ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-4-3a');
    await fig.getByRole('button', { name: /x³ − x/ }).click();
    await fig.locator('[data-action="step"]').click();
    await expect(fig.locator('[data-readout="interval"]')).toContainText('[−2, 0]');
    await fig.locator('[data-action="undo"]').click();
    // [−2, 2] → [0, 2] → [0, 1] → [0.5, 1] → [0.75, 1] → [0.875, 1]
    for (const a of ['right', 'left', 'right', 'right', 'right']) await fig.locator(`[data-action="${a}"]`).click();
    await expect(fig.locator('[data-readout="interval"]')).toContainText('[0.875, 1]');
    await expect.poll(() => task(page, 'fig-4-3a:choose-halves')).toBeTruthy();
  });

  test('the step function: eight steps close in on the jump at 1/3, no zero, and the task ticks', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-4-3a');
    await fig.getByRole('button', { name: 'פונקציית מדרגה' }).click();
    for (let k = 0; k < 8; k++) await fig.locator('[data-action="step"]').click();
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('1/3');
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('אין נקודה');
    await expect.poll(() => task(page, 'fig-4-3a:jump-trap')).toBeTruthy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-4.3-statement', 'Q-4.3-bisect', 'Q-4.3-bisect-continuity', 'Q-4.3-odd', 'Q-4.3-notcont', 'Q-4.3-union']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-4-3-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
