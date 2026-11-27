import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/7-4/';

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

/** Bring the figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

/** The order slider is the first range input ("n: הסדר"); in remainder mode x₁ and the tolerance follow the zoom. */
const nSlider = (fig: Locator) => fig.locator('input[type=range]').first();

test.describe('lesson 7.4: the Taylor remainder and error estimates', () => {
  test('the figure draws, in LTR math space, in remainder mode', async ({ page }) => {
    await page.goto(LESSON);
    const canvases = page.locator('.sim-stage canvas');
    await expect(canvases).toHaveCount(1);
    const c = canvases.first();
    await c.scrollIntoViewIfNeeded();
    await expect(c).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(c)).toBeGreaterThan(200);
    await expect(page.locator('#fig-7-4a [data-readout="bound"]')).toBeVisible();
  });

  test('for eˣ at x₁ = 1 the bound needs n = 7 for 10⁻⁴, and choosing it ticks reach-tol', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-7-4a');
    // the reset state is the Spread's: exp, n = 3, x₁ = 1, tol 10⁻⁴; the bound is 3/4! = 0.125
    await expect(fig.locator('[data-readout="bound"]')).toContainText('0.125');
    await expect(fig.locator('[data-readout="tol"]')).toContainText(/n\s=\s7/); // L() writes no-break spaces
    await slide(nSlider(fig), 7);
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-7-4a:reach-tol']).toBeTruthy();
  });

  test('for ln(1 + x) at x₁ = 0.5 and n = 6 the bound exceeds the true error, and arriving there ticks bound-vs-true', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-7-4a');
    await fig.getByRole('button', { name: 'ln(1 + x)' }).click();
    await slide(nSlider(fig), 6);
    // the preset's default x₁ is 0.5 (src/math/taylor.ts); bound 0.5⁷/7 ≈ 0.001116 (num() writes 6 decimals above 10⁻³),
    // true error ≈ 7.78·10⁻⁴ (scientific below 10⁻³)
    await expect(fig.locator('[data-readout="point"]')).toContainText('0.5');
    await expect(fig.locator('[data-readout="bound"]')).toContainText('0.001116');
    await expect(fig.locator('[data-readout="error"]')).toContainText('7.78');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-7-4a:bound-vs-true']).toBeTruthy();
  });

  test('a text step never ticks a task, even one that sets the figure near the answer', async ({ page }) => {
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig="fig-7-4a"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    expect(tasks['fig-7-4a:reach-tol']).toBeFalsy();
    expect(tasks['fig-7-4a:bound-vs-true']).toBeFalsy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-7.4-form', 'Q-7.4-c-depends', 'Q-7.4-sin-bound', 'Q-7.4-e-degree', 'Q-7.4-cos-ineq', 'Q-7.4-sinx']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-7-4-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
