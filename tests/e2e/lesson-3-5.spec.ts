import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/3-5/';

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

// EpsDeltaBox slider values (header of src/sims/EpsDeltaBox.tsx): ε is the ladder index
// (0.5 → 0, 0.3 → 1, 0.2 → 2, 0.1 → 3, 0.05 → 4, 0.02 → 5, 0.01 → 6); δ is k = 900·d + 100·(m − 1) for δ = m·10^(d−4)
// (0.04 → 2100, 0.1 → 2700, 0.3 → 2900).
const EPS_005 = 4;
const EPS_001 = 6;
const DELTA_004 = 2100;
const DELTA_01 = 2700;
const DELTA_03 = 2900;

test.describe('lesson 3.5: limit arithmetic, the squeeze rule, sin x / x, composition', () => {
  test('the figure draws, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    const c = page.locator('#fig-3-5a .sim-stage canvas');
    await expect(c).toHaveCount(1);
    await c.scrollIntoViewIfNeeded();
    await expect(c).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(c)).toBeGreaterThan(200);
  });

  test('squeeze on x sin(1/x): δ = 0.3 fails ε = 0.05, δ = 0.04 fits both outer functions and ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-5a');
    const [eps, delta] = [fig.locator('input[type=range]').nth(0), fig.locator('input[type=range]').nth(1)];
    await slide(eps, EPS_005);
    await expect(fig.locator('[data-readout="eps"]')).toContainText('0.05');
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('מחוץ');
    await slide(delta, DELTA_004);
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('מתאים');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-5a:squeeze-delta']).toBeTruthy();
  });

  test('sin x / x in mode limit: at ε = 0.01, δ = 0.3 fails and δ = 0.1 fits (largest ≈ 0.2453), ticking sinc-delta', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-5a');
    await fig.getByRole('button', { name: 'גבול', exact: true }).click();
    const [eps, delta] = [fig.locator('input[type=range]').nth(0), fig.locator('input[type=range]').nth(1)];
    await slide(eps, EPS_001);
    await slide(delta, DELTA_03);
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('מחוץ');
    await slide(delta, DELTA_01);
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('מתאים');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-5a:sinc-delta']).toBeTruthy();
  });

  test('a text step never ticks a task, even one that sets a fitting state', async ({ page }) => {
    await page.goto(LESSON);
    // the step of 3.5.5 sets xsin-squeeze with ε = δ = 0.05: a fitting state for squeeze-delta
    for (const step of await page.locator('.step[data-fig="fig-3-5a"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    expect(tasks['fig-3-5a:squeeze-delta']).toBeFalsy();
    expect(tasks['fig-3-5a:sinc-delta']).toBeFalsy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-3.5-rational', 'Q-3.5-squeeze', 'Q-3.5-product-bounded', 'Q-3.5-sin3x', 'Q-3.5-at-pi', 'Q-3.5-composition-which']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-3-5-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
