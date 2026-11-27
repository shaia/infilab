import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/6-6/';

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

test.describe('lesson 6.6: the mean value theorem', () => {
  test('all three figures draw, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    const canvases = page.locator('.sim-stage canvas');
    await expect(canvases).toHaveCount(3);
    for (let i = 0; i < 3; i++) {
      const c = canvases.nth(i);
      await c.scrollIntoViewIfNeeded();
      await expect(c).toHaveCSS('direction', 'ltr');
      await expect.poll(() => inked(c)).toBeGreaterThan(200);
    }
  });

  test('on x³ over [0, 2] the tangent is parallel to the chord at 2/√3 ≈ 1.155, not at the midpoint, and finding it ticks mvt-find', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-6-6a');
    await expect(fig.locator('[data-readout="slope"]')).toContainText('4');
    const c = fig.locator('input[type=range]').first();
    await slide(c, 1);
    await expect(fig.locator('[data-readout="verdict"]')).not.toContainText('נמצאה c');
    await slide(c, 1.155);
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('נמצאה c');
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('מקביל');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-6-6a:mvt-find']).toBeTruthy();
  });

  test('on |x| over [−1, 2] no c exists, the corner is not differentiable, and the sweep ticks mvt-abs', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-6-6a');
    await fig.getByRole('button', { name: /\|x\|/ }).click();
    const c = fig.locator('input[type=range]').first();
    await slide(c, 0);
    await expect(fig.locator('[data-readout="deriv"]')).toContainText('לא גזירה');
    // one value in each fifth of (−1, 2)
    for (const v of [-0.8, -0.1, 0.5, 1.1, 1.7]) {
      await slide(c, v);
      await expect(fig.locator('[data-readout="verdict"]')).not.toContainText('נמצאה c');
    }
    await expect(fig.locator('[data-readout="sweep"]')).toContainText('אין c כזו');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-6-6a:mvt-abs']).toBeTruthy();
  });

  test('on ln(1 + x) the point c moves with b: c = b/ln(1 + b) − 1, found for two values of b ticks mvt-move', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-6-6a');
    await fig.getByRole('button', { name: /ln\(1 \+ x\)/ }).click();
    const [c, b] = [fig.locator('input[type=range]').nth(0), fig.locator('input[type=range]').nth(1)];
    // b = 1: c = 1/ln 2 − 1 ≈ 0.4427 (not the midpoint 0.5)
    await slide(b, 1);
    await slide(c, 0.5);
    await expect(fig.locator('[data-readout="verdict"]')).not.toContainText('נמצאה c');
    await slide(c, 0.443);
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('נמצאה c');
    // b = 3: c = 3/ln 4 − 1 ≈ 1.1640
    await slide(b, 3);
    await slide(c, 1.164);
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('נמצאה c');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-6-6a:mvt-move']).toBeTruthy();
  });

  test("Cauchy's point for t², t³ on [1, 2] is 14/9, and finding it ticks cauchy-find", async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-6-6b');
    const c = fig.locator('input[type=range]').first();
    // 3/2 is Lagrange's point for f = t² alone: not Cauchy's
    await slide(c, 1.5);
    await expect(fig.locator('[data-readout="verdict"]')).not.toContainText('נמצאה c');
    await slide(c, 1.556);
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('נמצאה c');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-6-6b:cauchy-find']).toBeTruthy();
  });

  test('a text step never ticks a task, even one that sets the figure to the answer', async ({ page }) => {
    await page.goto(LESSON);
    // the step "lagrange-statement" sets x³ with c = 1.155: exactly the mvt-find answer
    for (const step of await page.locator('.step[data-fig="fig-6-6a"], .step[data-fig="fig-6-6b"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    expect(tasks['fig-6-6a:mvt-find']).toBeFalsy();
    expect(tasks['fig-6-6b:cauchy-find']).toBeFalsy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-6.6-statement', 'Q-6.6-proof', 'Q-6.6-cauchy-c', 'Q-6.6-sqrt', 'Q-6.6-const-where', 'Q-6.6-deriv-limit']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-6-6-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
