import { expect, test, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/3-10/';

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

/** Set a range input (0 = N; in mode product with the table, 1 = the diagonal) and fire the input event. */
async function slide(page: Page, fig: string, index: number, value: number) {
  await page.locator(`#${fig} input[type="range"]`).nth(index).evaluate((el: HTMLInputElement, v: number) => {
    el.value = String(v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
}

/** A preset chip in one of the two rows of the product mode ("הטור" / "הטור השני"); labels are LRI … PDI formulas. */
const chip = (page: Page, fig: string, row: 'הטור' | 'הטור השני', formula: string) =>
  page
    .locator(`#${fig}`)
    .getByRole('group', { name: row, exact: true })
    .getByRole('button', { name: new RegExp(`^\\u2066?${formula.replace(/[()^/+]/g, (c) => `\\${c}`)}\\u2069?$`) });

const readout = (page: Page, fig: string, key: 'cn' | 'csum' | 'ab') => page.locator(`#${fig} [data-readout="product"] [data-${key}]`);

test.describe('lesson 3.10: the Cauchy product', () => {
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
    for (const r of await page.locator('#fig-3-10a input[type="range"]').all()) await expect(r).toHaveAttribute('dir', 'ltr');
  });

  test('(1/2)ⁿ with itself: c₃ = 1/2, C₁₀ = 4 − 13/1024, AB = 4; moving the diagonal to 4 ticks prod-diag', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page, 'fig-3-10a');
    await expect(readout(page, 'fig-3-10a', 'cn')).toHaveText('0.5');
    await expect(readout(page, 'fig-3-10a', 'csum')).toHaveText('3.9873');
    await expect(readout(page, 'fig-3-10a', 'ab')).toHaveText('4');
    await slide(page, 'fig-3-10a', 1, 4);
    // c₄ = (4 + 1)/2⁴
    await expect(readout(page, 'fig-3-10a', 'cn')).toHaveText('0.3125');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-10a:prod-diag']).toBeTruthy();
  });

  test('(1/2)ⁿ with (−1/2)ⁿ: the odd diagonals cancel, and AB = 4/3', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page, 'fig-3-10a');
    await chip(page, 'fig-3-10a', 'הטור השני', '(−1/2)ⁿ').click();
    await expect(readout(page, 'fig-3-10a', 'cn')).toHaveText('0');
    // C₁₀ = 1 + 1/4 + … + 1/4⁵
    await expect(readout(page, 'fig-3-10a', 'csum')).toHaveText('1.33301');
    await expect(readout(page, 'fig-3-10a', 'ab')).toHaveText('1.33333');
    const tasks = (await progress(page))?.tasks ?? {};
    expect(tasks['fig-3-10a:prod-diverge']).toBeFalsy();
  });

  test('(−1)ⁿ/√(n+1) in both rows: |c₃| = 1 + 2/√6, no AB line, and prod-diverge ticks', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page, 'fig-3-10a');
    await chip(page, 'fig-3-10a', 'הטור', '(−1)ⁿ/√(n+1)').click();
    await chip(page, 'fig-3-10a', 'הטור השני', '(−1)ⁿ/√(n+1)').click();
    await expect(readout(page, 'fig-3-10a', 'cn')).toHaveText('−1.8165');
    await expect(readout(page, 'fig-3-10a', 'csum')).toHaveText('1.52153');
    await expect(readout(page, 'fig-3-10a', 'ab')).toHaveCount(0);
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-10a:prod-diverge']).toBeTruthy();
  });

  test('a text step never ticks a task', async ({ page }) => {
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig="fig-3-10a"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    expect(tasks['fig-3-10a:prod-diag']).toBeFalsy();
    expect(tasks['fig-3-10a:prod-diverge']).toBeFalsy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-3.10-def', 'Q-3.10-coef', 'Q-3.10-mertens', 'Q-3.10-counter', 'Q-3.10-which-pair', 'Q-3.10-not-necessary']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-3-10-"]');
    await expect(examples).toHaveCount(6);
    await expect(examples.first().locator('details').first()).not.toHaveAttribute('open', '');
  });
});
