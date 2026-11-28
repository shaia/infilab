import { expect, test, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/3-4/';

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

/** Set a range input (slider 0 is N in every mode) and fire the input event the island listens to. */
async function slide(page: Page, fig: string, index: number, value: number) {
  await page.locator(`#${fig} input[type="range"]`).nth(index).evaluate((el: HTMLInputElement, v: number) => {
    el.value = String(v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
}

/** A preset chip in one of the two rows of the compare mode ("הטור aₙ" / "הטור bₙ"); labels are LRI … PDI formulas. */
const chip = (page: Page, fig: string, row: 'הטור aₙ' | 'הטור bₙ', formula: string) =>
  page
    .locator(`#${fig}`)
    .getByRole('group', { name: row })
    .getByRole('button', { name: new RegExp(`^\\u2066?${formula.replace(/[()^/+]/g, (c) => `\\${c}`)}\\u2069?$`) });

test.describe('lesson 3.4: the comparison tests', () => {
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
    for (const r of await page.locator('#fig-3-4a input[type="range"]').all()) await expect(r).toHaveAttribute('dir', 'ltr');
  });

  test('1/n² under 2/(n(n+1)): no place fails, and moving N to 50 ticks compare-converge', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-4a');
    await slide(page, 'fig-3-4a', 0, 50);
    // S₅₀ of 2/(n(n+1)) is 2 − 2/51
    await expect(fig.locator('[data-readout="compare"] [data-sb]')).toHaveText('1.96078');
    await expect(fig.locator('[data-readout="compare"] [data-fail]')).toBeHidden();
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-4a:compare-converge']).toBeTruthy();
  });

  test('1/n under 1/√n: S₁₁(a) = H₁₁ ≥ 3 ticks compare-diverge', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-4a');
    await chip(page, 'fig-3-4a', 'הטור aₙ', '1/n').click();
    await chip(page, 'fig-3-4a', 'הטור bₙ', '1/√n').click();
    await slide(page, 'fig-3-4a', 0, 11);
    await expect(fig.locator('[data-readout="compare"] [data-sa]')).toHaveText('3.01988');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-4a:compare-diverge']).toBeTruthy();
  });

  test('1/n against 1/n² fails at n = 2: the wrong direction is shown, and no task ticks', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-4a');
    await chip(page, 'fig-3-4a', 'הטור aₙ', '1/n').click();
    await chip(page, 'fig-3-4a', 'הטור bₙ', '1/n²').click();
    await expect(fig.locator('[data-readout="compare"] [data-fail]')).toHaveText('2');
    const tasks = (await progress(page))?.tasks ?? {};
    expect(tasks['fig-3-4a:compare-converge']).toBeFalsy();
    expect(tasks['fig-3-4a:compare-diverge']).toBeFalsy();
  });

  test('a text step never ticks a task', async ({ page }) => {
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig="fig-3-4a"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    expect(tasks['fig-3-4a:compare-converge']).toBeFalsy();
    expect(tasks['fig-3-4a:compare-diverge']).toBeFalsy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-3.4-bounded', 'Q-3.4-direction', 'Q-3.4-limit-zero', 'Q-3.4-degree', 'Q-3.4-orders', 'Q-3.4-three-halves']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-3-4-"]');
    await expect(examples).toHaveCount(6);
    await expect(examples.first().locator('details').first()).not.toHaveAttribute('open', '');
  });
});
