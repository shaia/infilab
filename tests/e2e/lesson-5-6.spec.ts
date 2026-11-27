import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/5-6/';

/** Set a range input as a student would: the value, then an input event (the browser clamps it to [min, max]). */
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

test.describe('lesson 5.6: the exponential and the logarithm', () => {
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

  test('2^√2 from below: with Q = 5 the best is 7/5 (gap 0.02613), with Q = 20 it is 24/17 (gap 0.00452) and the task ticks', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-6a');
    await expect(fig.locator('[data-readout="sup"]')).toContainText('2.66514');
    await expect(fig.locator('[data-readout="best"]')).toContainText('7/5');
    await expect(fig.locator('[data-readout="best"]')).toContainText('0.02613');
    const [, Q, cand] = [0, 1, 2].map((i) => fig.locator('input[type=range]').nth(i));
    // the best power with Q = 5 is not close enough: no tick
    await slide(cand, 1000);
    await expect(fig.locator('[data-readout="cand"]')).toContainText('7/5');
    expect((await progress(page))?.tasks?.['fig-5-6a:sup-approach']).toBeFalsy();
    await slide(Q, 20);
    await expect(fig.locator('[data-readout="best"]')).toContainText('24/17');
    await slide(cand, 1000);
    await expect(fig.locator('[data-readout="cand"]')).toContainText('24/17');
    await expect(fig.locator('[data-readout="cand"]')).toContainText('0.00452');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-5-6a:sup-approach']).toBeTruthy();
  });

  test('the mirror: t = 1.585 puts the mirror point over x = 3 and reads log₂3; base 1 has no logarithm', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-6a');
    await fig.getByRole('button', { name: 'המעריכית והלוגריתם' }).click();
    const t = fig.locator('input[type=range]').first();
    await slide(t, 1.585);
    await expect(fig.locator('[data-readout="mirror"]')).toContainText('3.0001');
    await expect(fig.locator('[data-readout="mirror"]')).toContainText('= 1.585');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-5-6a:mirror-log']).toBeTruthy();
    // the base chips read "⁦a = 2⁩", "⁦a = 1/2⁩", "⁦a = 1⁩" (LTR isolates); pick exactly the last
    await fig.locator('button.toggle').filter({ hasText: /^⁦?a = 1⁩?$/ }).click();
    await expect(fig.locator('[data-readout="mirror"]')).toContainText('אין לוגריתם בבסיס 1');
  });

  test('1^∞: a = 2, b = 1 gives the line e² ≈ 7.38906 and ticks the task; a = −3 is undefined up to n = 3', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-6b');
    const [a, b] = [0, 1].map((i) => fig.locator('input[type=range]').nth(i));
    await expect(fig.locator('[data-readout="limit"]')).toContainText('2.71828');
    await slide(a, 2);
    await expect(fig.locator('[data-readout="limit"]')).toContainText('7.38906');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-5-6b:one-inf']).toBeTruthy();
    await slide(a, -3);
    await slide(b, -1);
    await expect(fig.locator('[data-readout="seq"]')).toContainText('n = 4');
    await expect(fig.locator('[data-readout="limit"]')).toContainText('20.08554');
  });

  test('a text step never ticks a task', async ({ page }) => {
    await page.goto(LESSON);
    for (const fig of ['fig-5-6a', 'fig-5-6b']) {
      for (const step of await page.locator(`.step[data-fig="${fig}"]`).all()) {
        await step.scrollIntoViewIfNeeded();
        await page.waitForTimeout(120);
      }
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['fig-5-6a:sup-approach', 'fig-5-6a:mirror-log', 'fig-5-6b:one-inf']) expect(tasks[t]).toBeFalsy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-5.6-def-sup', 'Q-5.6-monotone', 'Q-5.6-image', 'Q-5.6-ln-prop', 'Q-5.6-lim-e3', 'Q-5.6-lim-log']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-5-6-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
