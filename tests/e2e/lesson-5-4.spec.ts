import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/5-4/';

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

test.describe('lesson 5.4: the Weierstrass theorems', () => {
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

  test('x² − 2x on [0, 3]: the maximum 3 is at x = 3, marking it ticks the task, and opening the end loses it', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-4a');
    await expect(fig.locator('[data-readout="sup"]')).toContainText('זה המקסימום');
    await expect(fig.locator('[data-readout="inf"]')).toContainText('−1');
    const x = fig.locator('input[type=range]').first();
    // far from the maximum: not accepted
    await slide(x, 2);
    await fig.locator('[data-action="mark-max"]').click();
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('עדיין לא');
    expect((await progress(page))?.tasks?.['fig-5-4a:attain-closed']).toBeFalsy();
    // at x = 3 (the slider runs over [0, 3] in steps of 0.003)
    await slide(x, 3);
    await fig.locator('[data-action="mark-max"]').click();
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('נכון');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-5-4a:attain-closed']).toBeTruthy();
    // open the right end: sup 3 stays, the maximum is gone
    await fig.locator('[data-end="right-open"]').click();
    await expect(fig.locator('[data-readout="sup"]')).toContainText('אינו מתקבל');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-5-4a:break-open']).toBeTruthy();
  });

  test('the jump on [0, 1]: closed interval, sup 1 not attained, and saying so near x = 1 ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-4a');
    await fig.getByRole('button', { name: 'קפיצה' }).click();
    await expect(fig.locator('[data-readout="domain"]')).toContainText('[0, 1]');
    await expect(fig.locator('[data-readout="sup"]')).toContainText('אינו מתקבל');
    const x = fig.locator('input[type=range]').first();
    await slide(x, 0.995);
    await fig.locator('[data-action="no-max"]').click();
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('נכון');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-5-4a:break-jump']).toBeTruthy();
  });

  test('the proof overlay on 1/x over (0, 1] says the limit of the subsequence is not in the domain', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-4b');
    // Preset labels are wrapped in bidi isolates (U+2066 … U+2069); anchor on them so 'x·sin(1/x)' does not match.
    await fig.getByRole('button', { name: /^⁦?1\/x⁩?$/ }).click();
    await expect(fig.locator('[data-readout="sup"]')).toContainText('אינם חסומים');
    await expect(fig.locator('[data-readout="bw"]')).toContainText('אינו בתחום');
  });

  test('a text step never ticks a task', async ({ page }) => {
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig="fig-5-4a"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['attain-closed', 'break-open', 'break-jump']) expect(tasks[`fig-5-4a:${t}`]).toBeFalsy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-5.4-statement', 'Q-5.4-where-closed', 'Q-5.4-open', 'Q-5.4-noncont', 'Q-5.4-image', 'Q-5.4-image-length']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-5-4-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
