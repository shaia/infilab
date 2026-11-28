import { expect, test, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/3-6/';

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

/** Set a range input (in mode `tests`: 0 = N, 1 = n₀) and fire the input event the island listens to. */
async function slide(page: Page, fig: string, index: number, value: number) {
  await page.locator(`#${fig} input[type="range"]`).nth(index).evaluate((el: HTMLInputElement, v: number) => {
    el.value = String(v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
}

/** A preset chip in the row "הטור"; labels are formulas wrapped in LRI … PDI. */
const chip = (page: Page, fig: string, formula: string) =>
  page
    .locator(`#${fig}`)
    .getByRole('group', { name: 'הטור' })
    .getByRole('button', { name: new RegExp(`^\\u2066?${formula.replace(/[()^/+]/g, (c) => `\\${c}`)}\\u2069?$`) });

const readout = (page: Page, fig: string, key: string) => page.locator(`#${fig} [data-readout="tests"] [data-${key}]`);

test.describe('lesson 3.6: the ratio and root tests', () => {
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
    for (const r of await page.locator('#fig-3-6a input[type="range"]').all()) await expect(r).toHaveAttribute('dir', 'ltr');
  });

  test('n!/nⁿ: the window sup of the ratios falls toward 1/e as n₀ moves right, and no task ticks', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page, 'fig-3-6a');
    // N = 30, n₀ = 1: the ratios 1/e_n decrease from 1/2; the roots start at 1
    await expect(readout(page, 'fig-3-6a', 'ratio-sup')).toHaveText('0.5');
    await expect(readout(page, 'fig-3-6a', 'ratio-inf')).toHaveText('0.374133');
    await expect(readout(page, 'fig-3-6a', 'root-sup')).toHaveText('1');
    await slide(page, 'fig-3-6a', 1, 10);
    // 1/e₁₀ = 0.385543
    await expect(readout(page, 'fig-3-6a', 'ratio-sup')).toHaveText('0.385543');
    await expect(readout(page, 'fig-3-6a', 'root-sup')).toHaveText('0.452873');
    const tasks = (await progress(page))?.tasks ?? {};
    expect(tasks['fig-3-6a:tests-diverge']).toBeFalsy();
    expect(tasks['fig-3-6a:tests-ratio-fails']).toBeFalsy();
  });

  test('picking 3ⁿn!/nⁿ ticks tests-diverge: every ratio in the window is above 1', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page, 'fig-3-6a');
    await chip(page, 'fig-3-6a', '3ⁿn!/nⁿ').click();
    await expect(readout(page, 'fig-3-6a', 'ratio-inf')).toHaveText('1.1224');
    await expect(readout(page, 'fig-3-6a', 'ratio-sup')).toHaveText('1.5');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-6a:tests-diverge']).toBeTruthy();
  });

  test('2^(−n+(−1)ⁿ): the ratios jump between 2 and 1/8, the roots close in on 1/2, and tests-ratio-fails ticks', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page, 'fig-3-6a');
    await chip(page, 'fig-3-6a', '2^(−n+(−1)ⁿ)').click();
    await expect(readout(page, 'fig-3-6a', 'ratio-sup')).toHaveText('2');
    await expect(readout(page, 'fig-3-6a', 'ratio-inf')).toHaveText('0.125');
    // n = 2: ⁿ√(1/2) = 0.707107; n = 1: a₁ = 1/4
    await expect(readout(page, 'fig-3-6a', 'root-sup')).toHaveText('0.707107');
    await expect(readout(page, 'fig-3-6a', 'root-inf')).toHaveText('0.25');
    await slide(page, 'fig-3-6a', 1, 10);
    await expect(readout(page, 'fig-3-6a', 'ratio-sup')).toHaveText('2');
    await expect(readout(page, 'fig-3-6a', 'ratio-inf')).toHaveText('0.125');
    await expect(readout(page, 'fig-3-6a', 'root-sup')).toHaveText('0.535887');
    await expect(readout(page, 'fig-3-6a', 'root-inf')).toHaveText('0.469465');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-6a:tests-ratio-fails']).toBeTruthy();
  });

  test('a text step never ticks a task', async ({ page }) => {
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig="fig-3-6a"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    expect(tasks['fig-3-6a:tests-diverge']).toBeFalsy();
    expect(tasks['fig-3-6a:tests-ratio-fails']).toBeFalsy();
  });

  test('the Check has the five bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-3.6-nfact', 'Q-3.6-limit-one', 'Q-3.6-pointwise', 'Q-3.6-limsup-root', 'Q-3.6-root-not-ratio']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-3-6-"]');
    await expect(examples).toHaveCount(6);
    await expect(examples.first().locator('details').first()).not.toHaveAttribute('open', '');
  });
});
