import { expect, test, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/3-7/';

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

/** Set a range input (slider 0 = N, the last index; slider 1 = ε, only when the sum is drawn) and fire input. */
async function slide(page: Page, fig: string, index: number, value: number) {
  await page.locator(`#${fig} input[type="range"]`).nth(index).evaluate((el: HTMLInputElement, v: number) => {
    el.value = String(v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
}

/** A preset chip: labels are formulas wrapped in U+2066 … U+2069, so match the bare formula between non-word chars. */
const chip = (page: Page, fig: string, formula: RegExp) =>
  page.locator(`#${fig}`).getByRole('group', { name: 'הטור' }).getByRole('button', { name: formula });

test.describe('lesson 3.7: alternating series and the Leibniz test', () => {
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
    for (const r of await page.locator('#fig-3-7a input[type="range"]').all()) await expect(r).toHaveAttribute('dir', 'ltr');
  });

  test('alternating harmonic: at N = 9 the next term is 1/10 = ε, at N = 10 it is below ε, and that ticks alt-error', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-7a');
    // the figure opens on N = 6: S₆ = 37/60, next term 1/7
    await expect(fig.locator('[data-readout="partial"] [data-sn]')).toHaveText('0.616667');
    await expect(fig.locator('[data-readout="alternating"] [data-next]')).toHaveText('0.142857');
    await slide(page, 'fig-3-7a', 0, 9);
    await expect(fig.locator('[data-readout="alternating"] [data-next]')).toHaveText('0.1');
    expect((await progress(page))?.tasks?.['fig-3-7a:alt-error']).toBeFalsy();
    await slide(page, 'fig-3-7a', 0, 10);
    // S₁₀ = H₁₀ − H₅ (3.7.5) ≈ 0.645635; ln 2 − S₁₀ ≈ 0.0475123 < a₁₁ = 1/11 (3.7.2)
    await expect(fig.locator('[data-readout="partial"] [data-sn]')).toHaveText('0.645635');
    await expect(fig.locator('[data-readout="error"] [data-rem]')).toHaveText('0.0475123');
    await expect(fig.locator('[data-readout="alternating"] [data-next]')).toHaveText('0.0909091');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-7a:alt-error']).toBeTruthy();
  });

  test('the series of 3.7.3 climbs: S₃₈ < 2 < S₃₉, and passing 2 ticks alt-nonmono', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-7a');
    await chip(page, 'fig-3-7a', /1 − 1 \+ 1\/2/).click();
    // no proved finite sum: no ε slider, no error readout
    await expect(page.locator('#fig-3-7a input[type="range"]')).toHaveCount(1);
    await slide(page, 'fig-3-7a', 0, 38);
    await expect(fig.locator('[data-readout="partial"] [data-sn]')).toHaveText('1.95408');
    expect((await progress(page))?.tasks?.['fig-3-7a:alt-nonmono']).toBeFalsy();
    await slide(page, 'fig-3-7a', 0, 39);
    await expect(fig.locator('[data-readout="partial"] [data-sn]')).toHaveText('2.00408');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-7a:alt-nonmono']).toBeTruthy();
  });

  test('a text step never ticks a task', async ({ page }) => {
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig="fig-3-7a"], .step[data-fig="fig-3-7b"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    expect(tasks['fig-3-7a:alt-error']).toBeFalsy();
    expect(tasks['fig-3-7a:alt-nonmono']).toBeFalsy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-3.7-statement', 'Q-3.7-bounds', 'Q-3.7-error-n', 'Q-3.7-monotone-needed', 'Q-3.7-error-sign', 'Q-3.7-counter']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-3-7-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
