import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/5-5/';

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

test.describe('lesson 5.5: Fermat and Rolle', () => {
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

  test('on x³ − 3x the tangent is horizontal at c = 1 and at c = −1, and finding one ticks rolle-find', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-5a');
    const c = fig.locator('input[type=range]').first();
    await slide(c, 0.3);
    await expect(fig.locator('[data-readout="verdict"]')).not.toContainText('נמצאה c');
    await slide(c, 1);
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('נמצאה c');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-5-5a:rolle-find']).toBeTruthy();
    await slide(c, -1);
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('נמצאה c');
  });

  test('on |x| the probe finds no c anywhere, the corner says "not differentiable", and the sweep ticks rolle-break', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-5a');
    await fig.getByRole('button', { name: /\|x\|/ }).click();
    const c = fig.locator('input[type=range]').first();
    await slide(c, 0);
    await expect(fig.locator('[data-readout="deriv"]')).toContainText('לא גזירה');
    for (const v of [-0.9, -0.5, 0.1, 0.5, 0.9]) {
      await slide(c, v);
      await expect(fig.locator('[data-readout="verdict"]')).not.toContainText('נמצאה c');
    }
    await expect(fig.locator('[data-readout="sweep"]')).toContainText('אין c כזו');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-5-5a:rolle-break']).toBeTruthy();
  });

  test('a text step never ticks a task, even one that puts the probe on c = 1', async ({ page }) => {
    await page.goto(LESSON);
    // the second step of 5.5א sets c = 1 on x³ − 3x: exactly the rolle-find answer
    for (const step of await page.locator('#fig-5-5a ~ * .step, .step[data-fig="fig-5-5a"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    expect((await progress(page))?.tasks?.['fig-5-5a:rolle-find']).toBeFalsy();
    expect((await progress(page))?.tasks?.['fig-5-5a:rolle-break']).toBeFalsy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-5.5-converse', 'Q-5.5-endpoint', 'Q-5.5-rolle-statement', 'Q-5.5-abs', 'Q-5.5-jump', 'Q-5.5-count']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-5-5-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
