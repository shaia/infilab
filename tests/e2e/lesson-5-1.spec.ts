import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/5-1/';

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

/** a preset chip: its label is an LTR isolate around the formula */
const chip = (fig: Locator, formula: string) => fig.getByRole('button', { name: `⁦${formula}⁩`, exact: true });

// slider values (src/math/continuity.ts): ε by ladder index 0.5 → 0, 0.3 → 1, 0.2 → 2, 0.1 → 3, …;
// δ by deltaIndex: 900·(e + 4) + 100·(m − 1) for δ = m·10^e, so 0.0488 → 2188, 0.0489 → 2189, 0.01 → 1800
const EPS_01 = 3;
const EPS_05 = 0;

test.describe('lesson 5.1: continuity at a point', () => {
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

  test('x² at 1 with ε = 0.1: δ = 0.0489 fails, δ = 0.0488 fits, and finding it ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-1a');
    const [eps, delta] = [fig.locator('input[type=range]').nth(0), fig.locator('input[type=range]').nth(1)];
    await slide(eps, EPS_01);
    await expect(fig.locator('[data-readout="eps"]')).toContainText('0.1');
    await slide(delta, 2189);
    await expect(fig.locator('[data-readout="delta"]')).toContainText('0.0489');
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('מחוץ לרצועה');
    await expect(fig.locator('[data-readout="verdict"]')).not.toContainText('מתאים');
    await slide(delta, 2188);
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('מתאים');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-5-1a:find-delta']).toBeTruthy();
  });

  test('a text step never ticks a task, even one that sets the figure to the answer', async ({ page }) => {
    await page.goto(LESSON);
    // the second step of 5.1א sets x² at 1 with ε = 0.1 and δ = 0.0488: exactly a find-delta answer
    for (const step of await page.locator('.step[data-fig="fig-5-1a"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    expect(tasks['fig-5-1a:find-delta']).toBeFalsy();
    expect(tasks['fig-5-1a:heine-break']).toBeFalsy();
  });

  test('sgn at 0: no δ fits ε = 0.5, down to δ = 0.01, and trying ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-1a');
    await chip(fig, 'sgn x').click();
    const [eps, delta] = [fig.locator('input[type=range]').nth(0), fig.locator('input[type=range]').nth(1)];
    await slide(eps, EPS_05);
    for (const v of [2700, 2200, 1800]) {
      await slide(delta, v);
      await expect(fig.locator('[data-readout="verdict"]')).toContainText('מחוץ לרצועה');
    }
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-5-1a:no-delta']).toBeTruthy();
  });

  test('the removable preset shows the value 3 apart from the limit 1, and no δ fits', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-1a');
    await chip(fig, 'x²⁩, ⁦f(1) = 3').click();
    await expect(fig.locator('[data-readout="value"]')).toContainText('f(a) = 3');
    await expect(fig.locator('[data-readout="value"]')).toContainText('1');
    await slide(fig.locator('input[type=range]').nth(1), 900);
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('מחוץ לרצועה');
  });

  test('sin(1/x): the zeros sequence agrees with f(0), the peaks sequence breaks Heine and ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-1a');
    await chip(fig, 'sin(1/x)').click();
    await fig.getByRole('button', { name: 'היינה: סדרה ששואפת ל-a' }).click();
    await expect(fig.locator('[data-readout="seq"]')).toContainText('אינה מכריעה');
    expect((await progress(page))?.tasks?.['fig-5-1a:heine-break']).toBeFalsy();
    await fig.getByRole('button', { name: 'דרך הפסגות' }).click();
    await expect(fig.locator('[data-readout="seq"]')).toContainText('אינה רציפה');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-5-1a:heine-break']).toBeTruthy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-5.1-def', 'Q-5.1-heine', 'Q-5.1-delta', 'Q-5.1-sum', 'Q-5.1-comp', 'Q-5.1-recip']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-5-1-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
