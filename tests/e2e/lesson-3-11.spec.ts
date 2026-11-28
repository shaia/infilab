import { expect, test, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/3-11/';

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

/** Set a range input (index 0 = N; index 1 = ε when the limit is drawn) and fire the input event the island listens to. */
async function slide(page: Page, fig: string, index: number, value: number) {
  await page.locator(`#${fig} input[type="range"]`).nth(index).evaluate((el: HTMLInputElement, v: number) => {
    el.value = String(v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
}

test.describe('lesson 3.11: infinite products', () => {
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
    for (const r of await page.locator('#fig-3-11a input[type="range"]').all()) await expect(r).toHaveAttribute('dir', 'ltr');
  });

  test('∏(1 − 1/n²): P_N = (N+1)/(2N); N = 10 sits on the edge of the 0.05 band, N = 11 is inside and ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-11a');
    // the figure's own state after reset: prod-tele, N = 6, ε = 0.05
    await expect(fig.locator('[data-readout="products"] [data-pn]')).toHaveText('0.583333'); // 7/12
    await slide(page, 'fig-3-11a', 0, 10);
    await expect(fig.locator('[data-readout="products"] [data-pn]')).toHaveText('0.55'); // 11/20, |P − P_N| = 0.05, not < ε
    expect((await progress(page))?.tasks?.['fig-3-11a:prod-limit']).toBeFalsy();
    await slide(page, 'fig-3-11a', 0, 11);
    await expect(fig.locator('[data-readout="products"] [data-pn]')).toHaveText('0.545455'); // 12/22
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-11a:prod-limit']).toBeTruthy();
  });

  test('∏(1 − 1/n): P_N = 1/N, and choosing it ticks prod-zero; ∏(1 + 1/n): P_N = N + 1', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-11a');
    const chips = fig.getByRole('group', { name: 'המכפלה' });
    await chips.getByRole('button', { name: /∏\(1 − 1\/n\)/ }).click();
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-11a:prod-zero']).toBeTruthy();
    await slide(page, 'fig-3-11a', 0, 20);
    await expect(fig.locator('[data-readout="products"] [data-pn]')).toHaveText('0.05');
    await chips.getByRole('button', { name: /∏\(1 \+ 1\/n\)/ }).click();
    await slide(page, 'fig-3-11a', 0, 20);
    await expect(fig.locator('[data-readout="products"] [data-pn]')).toHaveText('21');
  });

  test('a text step never ticks a task', async ({ page }) => {
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig="fig-3-11a"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['prod-limit', 'prod-zero']) expect(tasks[`fig-3-11a:${t}`]).toBeFalsy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-3.11-def', 'Q-3.11-telescoping', 'Q-3.11-zero', 'Q-3.11-thm', 'Q-3.11-apply', 'Q-3.11-log-twotier']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-3-11-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
