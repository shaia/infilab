import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/4-6/';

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

const task = async (page: Page, id: string) => (await progress(page))?.tasks?.[`fig-4-6a:${id}`];

// EpsDeltaBox slider positions (header of src/sims/EpsDeltaBox.tsx): ε is the ladder index (0.1 → 3, 0.05 → 4);
// δ is k = 900·d + 100·(m − 1) for δ = m·10^(d−4) (0.9 → 3500, 2 → 3700, 0.05 → 2200, 0.2 → 2800); M and K direct.
test.describe('lesson 4.6: one-sided limits, limits at infinity, infinite limits', () => {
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

  test('a text step never ticks a task, even one that sets the figure near an answer', async ({ page }) => {
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig="fig-4-6a"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    for (const id of ['one-side', 'sides-differ', 'find-K', 'find-delta-M', 'no-K-M']) expect(await task(page, id)).toBeFalsy();
  });

  test('⌊x⌋ at 2: δ ≤ 1 fits from the left with L = 1, δ = 2 does not, and the other side has its own L', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-4-6a');
    const delta = fig.locator('input[type=range]').nth(1);
    await expect(fig.locator('[data-readout="L"]')).toContainText('1');
    await slide(delta, 3700); // δ = 2: the strip reaches below 1, where ⌊x⌋ = 0
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('מחוץ');
    await slide(delta, 3500); // δ = 0.9
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('מתאים');
    await expect.poll(() => task(page, 'one-side')).toBeTruthy();
    await fig.getByRole('button', { name: 'מימין' }).click();
    await expect(fig.locator('[data-readout="L"]')).toContainText('2');
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('מתאים');
    await expect.poll(() => task(page, 'sides-differ')).toBeTruthy();
  });

  test('at infinity: for (3x² + 1)/(2x² − x) and ε = 0.05, K = 10 fails and K = 20 fits', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-4-6a');
    await fig.getByRole('button', { name: 'גבול באינסוף' }).click();
    const [eps, K] = [fig.locator('input[type=range]').nth(0), fig.locator('input[type=range]').nth(1)];
    await slide(eps, 4);
    await expect(fig.locator('[data-readout="eps"]')).toContainText('0.05');
    await slide(K, 10);
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('מחוץ');
    await slide(K, 20); // the smallest K is about 16.12
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('מתאים');
    await expect.poll(() => task(page, 'find-K')).toBeTruthy();
  });

  test('infinite limits: 1/x² passes M = 100 for δ = 0.05, not for δ = 0.2; x sin x passes no M = 10 for any K', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-4-6a');
    await fig.getByRole('button', { name: 'גבול אינסופי' }).click();
    await fig.getByRole('button', { name: /1\/x²/ }).click();
    const [M, delta] = [fig.locator('input[type=range]').nth(0), fig.locator('input[type=range]').nth(1)];
    await slide(M, 100);
    await slide(delta, 2800); // δ = 0.2 > 1/√100
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('אינו');
    await slide(delta, 2200); // δ = 0.05
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('מתאים');
    await expect.poll(() => task(page, 'find-delta-M')).toBeTruthy();

    await fig.getByRole('button', { name: /x sin x/ }).click();
    const [M2, K] = [fig.locator('input[type=range]').nth(0), fig.locator('input[type=range]').nth(1)];
    await slide(M2, 10);
    for (const k of [30, 40, 50]) {
      await slide(K, k);
      await expect(fig.locator('[data-readout="verdict"]')).toContainText('אינו');
    }
    await expect.poll(() => task(page, 'no-K-M')).toBeTruthy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-4.6-floor', 'Q-4.6-iff', 'Q-4.6-one-side', 'Q-4.6-rational-infinity', 'Q-4.6-one-over-x', 'Q-4.6-monotone']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-4-6-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
