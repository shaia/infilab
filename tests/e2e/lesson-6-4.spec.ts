import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/6-4/';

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

/** The order slider n is the first range input of TaylorFit in approx mode. */
const orderSlider = (fig: Locator) => fig.locator('input[type=range]').nth(0);

const task = async (page: Page, id: string) => (await progress(page))?.tasks?.[`fig-6-4a:${id}`];

test.describe('lesson 6.4: the Taylor polynomial', () => {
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

  test('sin on [−π, π]: n = 8 is not enough, n = 9 is the smallest order within 0.01, and it ticks match-sin', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-6-4a');
    await fig.getByRole('button', { name: 'sin x', exact: true }).click();
    await slide(orderSlider(fig), 8);
    await expect(fig.locator('[data-readout="maxerr"]')).toBeVisible();
    expect(await task(page, 'match-sin')).toBeFalsy();
    await slide(orderSlider(fig), 9);
    await expect.poll(() => task(page, 'match-sin')).toBeTruthy();
  });

  test('√x around 4: at n = 2 the readout shows the coefficient −1/64, and move-centre ticks', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-6-4a');
    await fig.getByRole('button', { name: '√x', exact: true }).click();
    await slide(orderSlider(fig), 2);
    await expect(fig.locator('[data-readout="poly"]')).toContainText('64');
    await expect.poll(() => task(page, 'move-centre')).toBeTruthy();
  });

  test('e^(−1/x²): raising n to 6 keeps every Tₙ at 0, and flat-trap ticks', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-6-4a');
    await fig.getByRole('button', { name: 'e^(−1/x²)', exact: true }).click();
    await slide(orderSlider(fig), 6);
    await expect(fig.locator('[data-readout="poly"]')).toContainText('= 0');
    await expect.poll(() => task(page, 'flat-trap')).toBeTruthy();
  });

  test('a text step never ticks a task', async ({ page }) => {
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig="fig-6-4a"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    for (const id of ['match-sin', 'move-centre', 'flat-trap']) expect(await task(page, id)).toBeFalsy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-6.4-sin3', 'Q-6.4-even', 'Q-6.4-little-o', 'Q-6.4-sqrt4', 'Q-6.4-extra-term', 'Q-6.4-order']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-6-4-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
