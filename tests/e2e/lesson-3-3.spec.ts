import { expect, test, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/3-3/';

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

/**
 * Bring a figure into view and let one text step set it (a click on a step applies its state, steps.ts), then stop
 * the steps. The group mode is reached only through a step: the reset returns the figure to its cauchy props.
 */
async function fromStep(page: Page, fig: string, text: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  const step = page.locator(`.step[data-fig="${fig}"]`, { hasText: text }).first();
  await step.scrollIntoViewIfNeeded();
  await step.click();
  await page.waitForTimeout(200);
  await freezeSteps(page);
  return f;
}

/** Set a range input and fire the input event the island listens to. Slider 0 is N; cauchy: 1 = n, 2 = m, 3 = ε; group: 1 = g. */
async function slide(page: Page, fig: string, index: number, value: number) {
  await page.locator(`#${fig} input[type="range"]`).nth(index).evaluate((el: HTMLInputElement, v: number) => {
    el.value = String(v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
}

/** A preset chip; labels are formulas wrapped in LRI … PDI. */
const chip = (page: Page, fig: string, formula: string) =>
  page
    .locator(`#${fig}`)
    .getByRole('group', { name: 'הטור' })
    .getByRole('button', { name: new RegExp(`^\\u2066?${formula.replace(/[()^/+]/g, (c) => `\\${c}`)}\\u2069?$`) });

test.describe('lesson 3.3: the Cauchy criterion for series, grouping', () => {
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
    for (const r of await page.locator('#fig-3-3a input[type="range"]').all()) await expect(r).toHaveAttribute('dir', 'ltr');
  });

  test('harmonic: the block from 11 to 20 is ≥ 1/2, and moving m to 2n ticks cauchy-double', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-3a');
    // props: harmonic, N = 60, ε = 0.5, n = 10, m = 15; slider 2 is m
    await slide(page, 'fig-3-3a', 2, 20);
    // 1/11 + … + 1/20 ≈ 0.668771 (corollary 3.3.2 (ב): at least 1/2)
    await expect(fig.locator('[data-readout="block"] [data-block]')).toHaveText('0.668771');
    await expect(fig.locator('[data-readout="block"] [data-verdict]')).toHaveText('≥');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-3a:cauchy-double']).toBeTruthy();
  });

  test('1/n²: from n = 20 a window of ten terms stays within ε = 0.05, and that ticks cauchy-small', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-3a');
    await chip(page, 'fig-3-3a', '1/n²').click();
    // the ε slider holds the ladder index: 0.5, 0.3, 0.2, 0.1, 0.05, … → 0.05 is 4
    await slide(page, 'fig-3-3a', 3, 4);
    await slide(page, 'fig-3-3a', 2, 30);
    await slide(page, 'fig-3-3a', 1, 20);
    // S₃₀ − S₂₀ = 1/21² + … + 1/30² ≈ 0.0159869 < 1/20 (the bound S_m − S_n < 1/n)
    await expect(fig.locator('[data-readout="block"] [data-block]')).toHaveText('0.0159869');
    await expect(fig.locator('[data-readout="block"] [data-verdict]')).toHaveText('<');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-3a:cauchy-small']).toBeTruthy();
  });

  test('1 − 1 + 1 − …: groups of two give grouped sums 0, and that ticks group-grandi', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await fromStep(page, 'fig-3-3a', 'במצב הקיבוץ. כשאורך הקבוצה');
    await slide(page, 'fig-3-3a', 1, 2);
    await expect(fig.locator('[data-readout="group"] [data-gsum]')).toHaveText('0');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-3a:group-grandi']).toBeTruthy();
  });

  test('blocks: groups of constant sign give 1, −1, 1, …, and choosing them ticks group-sign', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await fromStep(page, 'fig-3-3a', 'כאן הקבוצות בזוגות');
    await slide(page, 'fig-3-3a', 1, 0);
    // N = 110 = 10·11 ends block 10; the runs of one sign end there with S = 0
    await expect(fig.locator('[data-readout="group"] [data-gsum]')).toHaveText('0');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-3a:group-sign']).toBeTruthy();
  });

  test('a text step never ticks a task, even one that sets the figure next to an answer', async ({ page }) => {
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig="fig-3-3a"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['cauchy-double', 'cauchy-small', 'group-grandi', 'group-sign']) expect(tasks[`fig-3-3a:${t}`]).toBeFalsy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-3.3-statement', 'Q-3.3-grandi', 'Q-3.3-three-notions', 'Q-3.3-fixed-p', 'Q-3.3-ungroup', 'Q-3.3-bounded-zero-diverge']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-3-3-"]');
    await expect(examples).toHaveCount(6);
    await expect(examples.first().locator('details').first()).not.toHaveAttribute('open', '');
  });
});
