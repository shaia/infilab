import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/6-11/';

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

test.describe("lesson 6.11: L'Hôpital's rule", () => {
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

  test('(1 − cos x)/x²: moving x toward 0 keeps c between 0 and x and ticks both tasks', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-6-11a');
    // the reset state is x = 1: f/g = 0.459698, f′/g′ = 0.420735, c = 0.704112 (src/math/lhopital.ts)
    await expect(fig.locator('[data-readout="ratio"]')).toContainText('0.459698');
    await expect(fig.locator('[data-readout="dratio"]')).toContainText('0.420735');
    await expect(fig.locator('[data-readout="c"]')).toContainText('0.704112');
    // the slider's value is log₁₀(x − a): −1.3 is x ≈ 0.0501, below 0.1
    const x = fig.locator('input[type=range]').first();
    await slide(x, -1.3);
    await expect(fig.locator('[data-readout="c"]')).toContainText('0 <');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-6-11a:parallel']).toBeTruthy();
    expect((await progress(page))?.tasks?.['fig-6-11a:squeeze-c']).toBeFalsy();
    // −2 is x = 0.01: c is squeezed between 0 and x
    await slide(x, -2);
    await expect(fig.locator('[data-readout="ratio"]')).toContainText('0.499996');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-6-11a:squeeze-c']).toBeTruthy();
  });

  test('(x² + 1)/(x + 1) at 1: the two readouts settle near 1 and 2, and comparing them ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-6-11a');
    await fig.getByRole('button', { name: '(x² + 1)/(x + 1)' }).click();
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('הכלל לא חל');
    const x = fig.locator('input[type=range]').first();
    // −1.31 is x − 1 ≈ 0.04898 (the task needs x − 1 ≤ 0.05; −1.3 gives 0.0501): f/g ≈ 1.025074, f′/g′ ≈ 2.097956
    await slide(x, -1.31);
    await expect(fig.locator('[data-readout="ratio"]')).toContainText('1.0250');
    await expect(fig.locator('[data-readout="dratio"]')).toContainText('2.0979');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-6-11a:not-indeterminate']).toBeTruthy();
  });

  test('(x + sin x)/x at ∞: no Cauchy point, and the derivative ratio 1 + cos x is far from 1', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-6-11a');
    await fig.getByRole('button', { name: '(x + sin x)/x' }).click();
    await expect(fig.locator('[data-readout="c"]')).toContainText('אין נקודת קושי');
    // log₁₀ x = 2 is x = 100: f/g = 0.994936, f′/g′ = 1.86232
    await slide(fig.locator('input[type=range]').first(), 2);
    await expect(fig.locator('[data-readout="ratio"]')).toContainText('0.994936');
    await expect(fig.locator('[data-readout="dratio"]')).toContainText('1.86232');
  });

  test('a text step never ticks a task, even one that sets the figure near the answer', async ({ page }) => {
    await page.goto(LESSON);
    // the third step of 6.11א sets x = 0.1 on (1 − cos x)/x²; later steps set the other presets
    for (const step of await page.locator('.step[data-fig="fig-6-11a"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['parallel', 'squeeze-c', 'not-indeterminate']) expect(tasks[`fig-6-11a:${t}`]).toBeFalsy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-6.11-statement', 'Q-6.11-hyps', 'Q-6.11-cx', 'Q-6.11-cos', 'Q-6.11-not-indet', 'Q-6.11-cycle']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-6-11-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
