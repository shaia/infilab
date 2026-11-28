import { expect, test, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/3-8/';
/** The proved bound of 3.8.7 (א) for x = 1: 1/sin(1/2) = 2.085829643 (npx tsx, 2026-11-27). */
const M_SIN = 1 / Math.sin(0.5);

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

/** Set a range input (slider 0 is N in every PartialSums mode) and fire the input event the island listens to. */
async function slide(page: Page, fig: string, index: number, value: number) {
  await page.locator(`#${fig} input[type="range"]`).nth(index).evaluate((el: HTMLInputElement, v: number) => {
    el.value = String(v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
}

/** A readout number as the figure prints it ("−" for minus). */
const num = (s: string | null) => Number((s ?? '').replace('−', '-').trim());

test.describe('lesson 3.8: absolute and conditional convergence, Dirichlet and Abel', () => {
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
    for (const r of await page.locator('#fig-3-8a input[type="range"]').all()) await expect(r).toHaveAttribute('dir', 'ltr');
  });

  test('sin n: at N = 100 the partial sums stay inside the proved bound 1/sin(1/2), and moving N there ticks dir-bound', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-8a');
    await slide(page, 'fig-3-8a', 0, 100);
    const bmax = fig.locator('[data-readout="dirichlet"] [data-bmax]');
    // the figure agent's checked value: max |B_k| for k ≤ 100 is 1.95733 (recomputed: 1.9573321)
    await expect(bmax).toHaveText('1.95733');
    expect(num(await bmax.textContent())).toBeLessThan(M_SIN);
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-8a:dir-bound']).toBeTruthy();
  });

  test('turning on the absolute-value sums is the learner’s own act and ticks dir-abs', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-8a');
    await fig.getByRole('button', { name: 'גם הסכומים של הערכים המוחלטים' }).click();
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-8a:dir-abs']).toBeTruthy();
  });

  test('a text step never ticks a task, even one that sets N = 200', async ({ page }) => {
    await page.goto(LESSON);
    // the second Explore step sets N = 200 on sin n: past the dir-bound threshold
    for (const step of await page.locator('.step[data-fig="fig-3-8a"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    expect(tasks['fig-3-8a:dir-bound']).toBeFalsy();
    expect(tasks['fig-3-8a:dir-abs']).toBeFalsy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-3.8-abs-implies', 'Q-3.8-converse', 'Q-3.8-parts', 'Q-3.8-dirichlet-statement', 'Q-3.8-sin-n-over-n', 'Q-3.8-abel-test']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-3-8-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
