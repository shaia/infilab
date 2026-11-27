import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/3-1/';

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

test.describe('lesson 3.1: real functions', () => {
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

  test('(x² − 1)/(x − 1): the vertical line at 1 misses the graph, at −1 it meets it at 0', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-1a');
    await fig.getByRole('button', { name: '(x² − 1)/(x − 1)' }).click();
    const x0 = fig.locator('input[type=range]').nth(0);
    await slide(x0, 1);
    await expect(fig.locator('[data-readout="value"]')).toContainText('אינו בתחום');
    await expect(fig.locator('[data-readout="domain"]')).toContainText('ℝ ∖ {1}');
    await slide(x0, -1);
    await expect(fig.locator('[data-readout="value"]')).toContainText('f(x₀) = 0');
  });

  test('visiting both seams of the piecewise function ticks the task, one seam does not', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-1a');
    await fig.getByRole('button', { name: 'למקוטעין' }).click();
    const x0 = fig.locator('input[type=range]').nth(0);
    await slide(x0, 0);
    await expect(fig.locator('[data-readout="value"]')).toContainText('f(x₀) = 3');
    expect((await progress(page))?.tasks?.['fig-3-1a:seams']).toBeFalsy();
    await slide(x0, 2);
    await expect(fig.locator('[data-readout="value"]')).toContainText('f(x₀) = 7');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-1a:seams']).toBeTruthy();
  });

  test('x + x²: at x₀ = 0 both identities hold, at x₀ = 1 both fail, and that ticks "neither"', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-1a');
    await fig.getByRole('button', { name: 'שיקופים' }).click();
    await fig.getByRole('button', { name: 'x + x²' }).click();
    const x0 = fig.locator('input[type=range]').nth(0);
    await slide(x0, 0);
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('f(−x₀) = f(x₀)');
    await slide(x0, 1);
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('f(−x₀) ≠ f(x₀)');
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('f(−x₀) ≠ −f(x₀)');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-1a:neither']).toBeTruthy();
  });

  test('marking [−1, 1] for √(1 − x²) ticks compose-domain; x² on [0, 2] has an inverse and on [−2, 2] does not', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-1b');
    await fig.getByRole('button', { name: '√(1 − x²)' }).click();
    const [a, b] = [fig.locator('input[type=range]').nth(0), fig.locator('input[type=range]').nth(1)];
    await slide(a, -1);
    await slide(b, 1);
    await expect(fig.locator('[data-readout="interval"]')).toContainText('זה בדיוק התחום');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-1b:compose-domain']).toBeTruthy();

    await fig.getByRole('button', { name: 'צמצום והפוכה' }).click();
    await fig.getByRole('button', { name: /^⁦?x²⁩?$/ }).click();
    const [lo, hi] = [fig.locator('input[type=range]').nth(0), fig.locator('input[type=range]').nth(1)];
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('אינו חד-חד-ערכי');
    await slide(lo, 0);
    await slide(hi, 2);
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('חד-חד-ערכי: השיקוף הוא גרף');
    await expect(fig.locator('[data-readout="inverse"]')).toContainText('√y');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-1b:restrict']).toBeTruthy();
  });

  test('a text step never ticks a task', async ({ page }) => {
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig="fig-3-1a"], .step[data-fig="fig-3-1b"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(80);
    }
    await page.waitForTimeout(400);
    const t = (await progress(page))?.tasks ?? {};
    for (const k of ['fig-3-1a:seams', 'fig-3-1a:neither', 'fig-3-1b:compose-domain', 'fig-3-1b:restrict']) expect(t[k]).toBeFalsy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-3.1-domain', 'Q-3.1-piecewise', 'Q-3.1-bounded', 'Q-3.1-even-or-odd', 'Q-3.1-compose-domain', 'Q-3.1-inverse']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-3-1-"]');
    await expect(examples).toHaveCount(6);
    await expect(examples.first().locator('details').first()).not.toHaveAttribute('open', '');
  });
});
