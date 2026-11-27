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

/** a preset chip: its label is LTR isolates around the formula and the domain */
const chip = (fig: Locator, formula: string, domain: string) => fig.getByRole('button', { name: `⁦${formula}⁩ על ⁦${domain}⁩`, exact: true });

// slider values (src/math/uniform.ts): ε by ladder index 1 → 0, 0.5 → 1, 0.3 → 2, 0.2 → 3, 0.1 → 4, …;
// δ by index 90·(e + 4) + 10·(m − 1) for δ = m·10ᵉ, so 0.1 → 270, 0.11 → 271; R by index 2·(R − 1).
// Sliders in order: ε, x₀, δ, then R (x² on [0, R] only), then n (when the pairs are on).
const D_010 = 270;
const D_011 = 271;

test.describe('lesson 6.2: uniform continuity', () => {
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

  test('x² on [0, 1] with ε = 0.2: δ = 0.11 is too large, δ = 0.10 fits every point, and finding it ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-6-2a');
    await expect(fig.locator('[data-readout="eps"]')).toContainText('0.2');
    await expect(fig.locator('[data-readout="inf"]')).toContainText('0.1056');
    const delta = fig.locator('input[type=range]').nth(2);
    await slide(delta, D_011);
    await expect(fig.locator('[data-readout="delta"]')).toContainText('0.11');
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('גדול מדי');
    await expect(fig.locator('[data-readout="verdict"]')).not.toContainText('מתאים');
    expect((await progress(page))?.tasks?.['fig-6-2a:one-delta']).toBeFalsy();
    await slide(delta, D_010);
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('מתאים לכל נקודה');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-6-2a:one-delta']).toBeTruthy();
  });

  test('a text step never ticks a task, even one that sets the figure to the answer', async ({ page }) => {
    await page.goto(LESSON);
    // the second step of 6.2א sets x² on [0, 1] with ε = 0.2 and δ = 0.1: exactly a one-delta answer
    for (const step of await page.locator('.step[data-fig="fig-6-2a"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    expect(tasks['fig-6-2a:one-delta']).toBeFalsy();
    expect(tasks['fig-6-2a:shrink-R']).toBeFalsy();
    expect(tasks['fig-6-2a:bad-pair']).toBeFalsy();
  });

  test('x² on [0, R]: raising R to 2 more than halves the common δ, and ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-6-2a');
    await chip(fig, 'x²', '[0, R]').click();
    await expect(fig.locator('[data-readout="inf"]')).toContainText('0.1056');
    await slide(fig.locator('input[type=range]').nth(3), 2);
    await expect(fig.locator('[data-readout="formula"]')).toContainText('[0, 2]');
    await expect(fig.locator('[data-readout="inf"]')).toContainText('0.05064');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-6-2a:shrink-R']).toBeTruthy();
  });

  test('1/x on (0, 1]: no δ works, and the tenth bad pair is closer than 0.01 with gap 1, which ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-6-2a');
    await chip(fig, '1/x', '(0, 1]').click();
    await expect(fig.locator('[data-readout="inf"]')).toContainText('inf δ(x₀) = 0');
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('גדול מדי');
    await fig.getByRole('button', { name: 'זוג נקודות רע' }).click();
    const n = fig.locator('input[type=range]').nth(3);
    await slide(n, 9);
    await expect(fig.locator('[data-readout="pair"]')).toContainText('0.01111');
    expect((await progress(page))?.tasks?.['fig-6-2a:bad-pair']).toBeFalsy();
    await slide(n, 10);
    await expect(fig.locator('[data-readout="pair"]')).toContainText('0.009091');
    await expect(fig.locator('[data-readout="pair"]')).toContainText('|f(x) − f(y)| = 1');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-6-2a:bad-pair']).toBeTruthy();
  });

  test('√x on [0, 4] with ε = 0.1: the common δ is ε² = 0.01, attained at 0', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-6-2a');
    await chip(fig, '√x', '[0, 4]').click();
    await slide(fig.locator('input[type=range]').nth(0), 4);
    await expect(fig.locator('[data-readout="inf"]')).toContainText('inf δ(x₀) = 0.01');
    await expect(fig.locator('[data-readout="inf"]')).toContainText('x₀ = 0');
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-6.2-def', 'Q-6.2-negation', 'Q-6.2-pointwise', 'Q-6.2-square-pair', 'Q-6.2-sqrt-delta', 'Q-6.2-which-hyp']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-6-2-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
