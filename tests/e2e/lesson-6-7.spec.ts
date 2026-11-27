import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/6-7/';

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

test.describe('lesson 6.7: monotonicity and Darboux’s theorem', () => {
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

  test('x³ − 12x: markers at −2 and 2 read "strictly decreasing" and tick the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-6-7a');
    // the default markers −3 and 0.5 straddle a zero of f′
    await expect(fig.locator('[data-readout="between"]')).toContainText('אינה מונוטונית');
    expect((await progress(page))?.tasks?.['fig-6-7a:mark-decreasing']).toBeFalsy();
    const [m1, m2] = [fig.locator('input[type=range]').nth(0), fig.locator('input[type=range]').nth(1)];
    await slide(m1, -2);
    await slide(m2, 2);
    await expect(fig.locator('[data-readout="between"]')).toContainText('יורדת ממש');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-6-7a:mark-decreasing']).toBeTruthy();
  });

  test('x³: a marker at 0, where f′ = 0, still reads "strictly increasing" and ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-6-7a');
    // preset labels are wrapped in bidi isolates (U+2066 … U+2069)
    await fig.getByRole('button', { name: /^⁦?x³⁩?$/ }).click();
    await slide(fig.locator('input[type=range]').nth(0), 0);
    await expect(fig.locator('[data-readout="flat"]')).toContainText('עולה ממש');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-6-7a:flat-cube']).toBeTruthy();
  });

  test('Darboux mode: two targets y, each met by f′(c) = y at the minimum of g, tick the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-6-7a');
    await fig.getByRole('button', { name: 'משפט דרבו' }).click();
    await expect(fig.locator('[data-readout="ends"]')).toContainText('−12');
    await expect(fig.locator('[data-readout="ends"]')).toContainText('15');
    const y = fig.locator('input[type=range]').first();
    await slide(y, 0);
    await expect(fig.locator('[data-readout="c"]')).toContainText('אכן');
    expect((await progress(page))?.tasks?.['fig-6-7a:darboux-hit']).toBeFalsy();
    await slide(y, 6);
    await expect(fig.locator('[data-readout="c"]')).toContainText('אכן');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-6-7a:darboux-hit']).toBeTruthy();
  });

  test('a text step never ticks a task', async ({ page }) => {
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig="fig-6-7a"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['mark-decreasing', 'flat-cube', 'darboux-hit']) expect(tasks[`fig-6-7a:${t}`]).toBeFalsy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-6.7-cubic', 'Q-6.7-decreasing', 'Q-6.7-ineq-start', 'Q-6.7-darboux-apply', 'Q-6.7-sign-function', 'Q-6.7-glue']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-6-7-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
