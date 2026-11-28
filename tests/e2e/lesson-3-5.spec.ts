import { expect, test, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/3-5/';

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

/** Set a range input by its data-control ("p" in hundredths, "k" the absolute block index, "K") and fire input. */
async function slide(page: Page, fig: string, control: 'p' | 'k' | 'K', value: number) {
  await page.locator(`#${fig} input[type="range"][data-control="${control}"]`).evaluate((el: HTMLInputElement, v: number) => {
    el.value = String(v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
}

/** A preset chip in the group "הטור"; its label is an LRI … PDI formula. */
const chip = (page: Page, fig: string, formula: string) =>
  page
    .locator(`#${fig}`)
    .getByRole('group', { name: 'הטור' })
    .getByRole('button', { name: new RegExp(`^\\u2066?${formula.replace(/[()^/+]/g, (c) => `\\${c}`)}\\u2069?$`) });

const tasksOf = async (page: Page) => (await progress(page))?.tasks ?? {};

test.describe('lesson 3.5: the condensation test and the p-series', () => {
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
    for (const r of await page.locator('#fig-3-5a input[type="range"]').all()) await expect(r).toHaveAttribute('dir', 'ltr');
  });

  test('1/n, block k = 3: n = 8 … 15, lower bound 1/2, upper 1, T₃ = 4; moving to it ticks harmonic-half', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-5a');
    await slide(page, 'fig-3-5a', 'k', 3);
    const block = fig.locator('[data-readout="block"]');
    await expect(block.locator('[data-k]')).toHaveText('3');
    await expect(block.locator('[data-from]')).toHaveText('8');
    await expect(block.locator('[data-to]')).toHaveText('15');
    await expect(block.locator('[data-lower]')).toContainText('1/2');
    await expect(block.locator('[data-upper]')).toContainText('1');
    // the chain S₁₅ ≤ T₃ ≤ 2S₈ of 3.5.1 (א): 3.318 ≤ 4 ≤ 5.436
    const sums = fig.locator('[data-readout="sums"]');
    await expect(sums.locator('[data-S]')).toContainText('3.318');
    await expect(sums.locator('[data-T]')).toContainText('4');
    await expect(sums.locator('[data-2S]')).toContainText('5.436');
    await expect.poll(async () => (await tasksOf(page))['fig-3-5a:harmonic-half']).toBeTruthy();
  });

  test('1/nᵖ: p = 2 gives ratio 1/2 and ticks ratio-half; p = 1 gives ratio 1 and ticks ratio-one', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-5a');
    await chip(page, 'fig-3-5a', '1/nᵖ').click();
    const cond = fig.locator('[data-readout="condensed"]');
    await slide(page, 'fig-3-5a', 'p', 200);
    await expect(fig.locator('[data-readout="formula"] [data-p]')).toHaveText('2');
    await expect(cond.locator('[data-q]')).toContainText('1/2');
    await expect(cond.locator('[data-cmp]')).toHaveText('<');
    await expect.poll(async () => (await tasksOf(page))['fig-3-5a:ratio-half']).toBeTruthy();
    await slide(page, 'fig-3-5a', 'p', 100);
    await expect(cond.locator('[data-q]')).toContainText('1');
    await expect(cond.locator('[data-cmp]')).toHaveText('=');
    await expect.poll(async () => (await tasksOf(page))['fig-3-5a:ratio-one']).toBeTruthy();
    await slide(page, 'fig-3-5a', 'p', 95);
    await expect(cond.locator('[data-cmp]')).toHaveText('>');
  });

  test('1/(n ln n), block k = 3: the condensed term is 1/(3 ln 2) ≈ 0.4809, and moving to it ticks nlog-condensed', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-5a');
    await chip(page, 'fig-3-5a', '1/(n ln n)').click();
    await expect(fig.locator('[data-readout="formula"]')).toHaveAttribute('data-preset', 'nlog');
    expect((await tasksOf(page))['fig-3-5a:nlog-condensed']).toBeFalsy(); // a chip alone ticks nothing
    await slide(page, 'fig-3-5a', 'k', 3);
    await expect(fig.locator('[data-readout="condensed"] [data-cterm]')).toContainText('0.4809');
    await expect.poll(async () => (await tasksOf(page))['fig-3-5a:nlog-condensed']).toBeTruthy();
  });

  test('a text step never ticks a task', async ({ page }) => {
    await page.goto(LESSON);
    for (const fig of ['fig-3-5a', 'fig-3-5b']) {
      for (const step of await page.locator(`.step[data-fig="${fig}"]`).all()) {
        await step.scrollIntoViewIfNeeded();
        await page.waitForTimeout(120);
      }
    }
    await page.waitForTimeout(400);
    const tasks = await tasksOf(page);
    for (const t of ['fig-3-5a:harmonic-half', 'fig-3-5a:ratio-half', 'fig-3-5a:ratio-one', 'fig-3-5a:nlog-condensed']) {
      expect(tasks[t]).toBeFalsy();
    }
  });

  test('the Check has the five bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-3.5-condensed-form', 'Q-3.5-pseries', 'Q-3.5-monotone-needed', 'Q-3.5-log-p', 'Q-3.5-faster']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-3-5-"]');
    await expect(examples).toHaveCount(6);
    await expect(examples.first().locator('details').first()).not.toHaveAttribute('open', '');
  });
});
