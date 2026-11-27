import { expect, test, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/3-1/';

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

/** Set a range input (the n₀, N and ε sliders) and fire the input event the island listens to. */
async function slide(page: Page, fig: string, index: number, value: number) {
  await page.locator(`#${fig} input[type="range"]`).nth(index).evaluate((el: HTMLInputElement, v: number) => {
    el.value = String(v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
}

test.describe('lesson 3.1: lim sup and lim inf', () => {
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
    for (const r of await page.locator('#fig-3-1a input[type="range"]').all()) await expect(r).toHaveAttribute('dir', 'ltr');
  });

  test('(−1)ⁿ(1 + 1/n): s₁ = 3/2, and moving n₀ to 3 reads s₃ = 5/4 and ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-1a');
    await expect(fig.locator('[data-readout="tail"] [data-s]')).toContainText('3/2');
    await expect(fig.locator('[data-readout="tail"] [data-i]')).toContainText('−2');
    await expect(fig.locator('[data-readout="limits"]')).toContainText('lim sup = 1');
    await slide(page, 'fig-3-1a', 0, 3);
    await expect(fig.locator('[data-readout="tail"] [data-s]')).toContainText('5/4');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-1a:tail-sup']).toBeTruthy();
    await slide(page, 'fig-3-1a', 0, 5);
    await expect(fig.locator('[data-readout="tail"] [data-s]')).toContainText('7/6');
  });

  test('with the band at ε = 0.1 the last term above lim sup + ε is a₈, and moving n₀ past it ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-1a');
    await fig.getByRole('button', { name: 'רצועה ברוחב ε' }).click();
    await expect(fig.locator('[data-readout="band"] [data-last]')).toHaveText('8');
    await slide(page, 'fig-3-1a', 0, 8);
    expect((await progress(page))?.tasks?.['fig-3-1a:finite-above']).toBeFalsy();
    await slide(page, 'fig-3-1a', 0, 9);
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-1a:finite-above']).toBeTruthy();
  });

  test('1/n: s₁ = 1 beside lim sup 0 ticks sup-vs-limsup; n^((−1)ⁿ) has s₁ = ∞', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-1a');
    await fig.getByRole('button', { name: /^\W*1\/n\W*$/ }).click();
    await expect(fig.locator('[data-readout="tail"] [data-s]')).toContainText('1');
    await expect(fig.locator('[data-readout="limits"]')).toContainText('lim sup = 0');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-1a:sup-vs-limsup']).toBeTruthy();
    await fig.getByRole('button', { name: /n\^/ }).click();
    await expect(fig.locator('[data-readout="tail"] [data-s]')).toContainText('∞');
    await expect(fig.locator('[data-readout="limits"]')).toContainText('lim inf = 0');
  });

  test('a text step never ticks a task', async ({ page }) => {
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig="fig-3-1a"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['tail-sup', 'finite-above', 'sup-vs-limsup']) expect(tasks[`fig-3-1a:${t}`]).toBeFalsy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-3.1-alt', 'Q-3.1-sin', 'Q-3.1-tailsup', 'Q-3.1-power', 'Q-3.1-squeeze', 'Q-3.1-eventual']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-3-1-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
