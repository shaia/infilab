import { expect, test, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/3-2/';

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

/** Set a range input (slider 0 = N; slider 1 = ε, present only when the preset's sum is drawn) and fire input. */
async function slide(page: Page, fig: string, index: number, value: number) {
  await page.locator(`#${fig} input[type="range"]`).nth(index).evaluate((el: HTMLInputElement, v: number) => {
    el.value = String(v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
}

/** A preset chip: labels are formulas wrapped in U+2066 … U+2069, so match the bare formula between non-word chars. */
const chip = (page: Page, fig: string, formula: RegExp) =>
  page.locator(`#${fig}`).getByRole('group', { name: 'הטור' }).getByRole('button', { name: formula });

test.describe('lesson 3.2: series and partial sums', () => {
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
    for (const r of await page.locator('#fig-3-2a input[type="range"]').all()) await expect(r).toHaveAttribute('dir', 'ltr');
  });

  test('∑(1/2)ⁿ from n = 0: with ε = 0.1 the last place outside is N = 3, and moving N to 4 ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-2a');
    await expect(fig.locator('[data-readout="band"] [data-last]')).toHaveText('3');
    await slide(page, 'fig-3-2a', 0, 4);
    await expect(fig.locator('[data-readout="partial"] [data-n]')).toHaveText('4');
    // S₄ = 1 + 1/2 + 1/4 + 1/8 + 1/16 = 1.9375 (five terms: N is the last index), and 2 − S₄ = 2⁻⁴
    await expect(fig.locator('[data-readout="partial"] [data-sn]')).toHaveText('1.9375');
    await expect(fig.locator('[data-readout="error"] [data-rem]')).toHaveText('0.0625');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-2a:band-from']).toBeTruthy();
    // ε = 0.01 (ladder index 6): the last place outside moves to N = 6 (2⁻⁶ = 0.015625 ≥ 0.01 > 2⁻⁷)
    await slide(page, 'fig-3-2a', 1, 6);
    await expect(fig.locator('[data-readout="band"] [data-last]')).toHaveText('6');
  });

  test('1/(n(n+1)) with ε = 0.01: the last place outside is 99, where 1 − S₉₉ = 1/100 sits on the edge', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-2a');
    await chip(page, 'fig-3-2a', /^\W*1\/\(n\(n\+1\)\)\W*$/).click();
    await slide(page, 'fig-3-2a', 1, 6);
    await expect(fig.locator('[data-readout="band"] [data-last]')).toHaveText('99');
    await slide(page, 'fig-3-2a', 0, 30);
    await expect(fig.locator('[data-readout="partial"] [data-sn]')).toHaveText('0.967742');
  });

  test('the harmonic series passes 3 at N = 11, not before, and finding it ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-2a');
    await chip(page, 'fig-3-2a', /^\W*1\/n\W*$/).click();
    // no proved sum: no ε slider, no error readout
    await expect(page.locator('#fig-3-2a input[type="range"]')).toHaveCount(1);
    await slide(page, 'fig-3-2a', 0, 10);
    await expect(fig.locator('[data-readout="partial"] [data-sn]')).toHaveText('2.92897');
    await slide(page, 'fig-3-2a', 0, 11);
    await expect(fig.locator('[data-readout="partial"] [data-sn]')).toHaveText('3.01988');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-2a:harmonic-3']).toBeTruthy();
  });

  test('a text step never ticks a task', async ({ page }) => {
    await page.goto(LESSON);
    // the steps of 3.2א set geom-half at N = 10 (past the band) and harmonic at N = 10
    for (const step of await page.locator('.step[data-fig="fig-3-2a"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    expect(tasks['fig-3-2a:band-from']).toBeFalsy();
    expect(tasks['fig-3-2a:harmonic-3']).toBeFalsy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-3.2-def', 'Q-3.2-geometric', 'Q-3.2-partial-sum', 'Q-3.2-necessary', 'Q-3.2-linearity', 'Q-3.2-drop-terms']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-3-2-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
