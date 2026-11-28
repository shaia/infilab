import { expect, test, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/3-9/';

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it to its props. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

/** Set a range input and fire input. In greedy mode slider 0 is the target L, the last one is N. */
async function slide(page: Page, fig: string, index: number, value: number) {
  await page.locator(`#${fig} input[type="range"]`).nth(index).evaluate((el: HTMLInputElement, v: number) => {
    el.value = String(v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
}

/** A chip in one of the figure's groups ("הטור", "הסדר", "יעד מיוחד"). Preset labels are formulas in U+2066 … U+2069. */
const chip = (page: Page, fig: string, group: string, name: string | RegExp) =>
  page.locator(`#${fig}`).getByRole('group', { name: group }).getByRole('button', { name, exact: typeof name === 'string' });

const task = async (page: Page, id: string) => (await progress(page))?.tasks?.[id];

test.describe('lesson 3.9: rearrangements of series', () => {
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
    for (const r of await page.locator('#fig-3-9a input[type="range"]').all()) await expect(r).toHaveAttribute('dir', 'ltr');
  });

  test('natural order sums toward ln 2; choosing "two and one" moves it to (3/2)·ln 2 and ticks two-one', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-9a');
    // props: alt-harmonic, natural, N = 60: S₆₀ = 0.68488, limit line ln 2 (3.7.5)
    await expect(fig.locator('[data-readout="state"]')).toHaveAttribute('data-mode', 'natural');
    await expect(fig.locator('[data-readout="sum"] [data-sum]')).toContainText('0.68488');
    await expect(fig.locator('[data-readout="limit"]')).toHaveAttribute('data-limit', 'ln 2');
    expect(await task(page, 'fig-3-9a:two-one')).toBeFalsy();
    await chip(page, 'fig-3-9a', 'הסדר', 'שניים ואחד').click();
    // T₆₀ = 1.02734 (40 positive, 20 negative); the proved sum of 3.9.5
    await expect(fig.locator('[data-readout="sum"] [data-sum]')).toContainText('1.02734');
    await expect(fig.locator('[data-readout="used"] [data-pos]')).toHaveText('40');
    await expect(fig.locator('[data-readout="used"] [data-neg]')).toHaveText('20');
    await expect(fig.locator('[data-readout="limit"]')).toHaveAttribute('data-kind', 'exact');
    await expect.poll(() => task(page, 'fig-3-9a:two-one')).toBeTruthy();
  });

  test('Riemann construction with L = 2: 8 positive terms before the first crossing, S₆₀ = 1.95277, ticks reach-two', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-9a');
    await chip(page, 'fig-3-9a', 'הסדר', 'הבנייה של רימן').click();
    // the target opens at the props' L = 1.5
    await expect(fig.locator('[data-readout="state"]')).toHaveAttribute('data-target', '1.5');
    expect(await task(page, 'fig-3-9a:reach-two')).toBeFalsy();
    await slide(page, 'fig-3-9a', 0, 2);
    await expect(fig.locator('[data-readout="state"]')).toHaveAttribute('data-target', '2');
    await expect(fig.locator('[data-readout="sum"] [data-sum]')).toContainText('1.95277');
    await expect(fig.locator('[data-readout="used"] [data-pos]')).toHaveText('56');
    await expect(fig.locator('[data-readout="used"] [data-neg]')).toHaveText('4');
    await expect(fig.locator('[data-readout="next"] [data-next]')).toContainText('1/113');
    await expect.poll(() => task(page, 'fig-3-9a:reach-two')).toBeTruthy();
    // first crossing at step 8 (Q-3.9-greedy): with N = 10, S₈ ≈ 2.022 > 2 and the 9th term is the first negative one
    await slide(page, 'fig-3-9a', 1, 10);
    await expect(fig.locator('[data-readout="used"] [data-pos]')).toHaveText('9');
    await expect(fig.locator('[data-readout="used"] [data-neg]')).toHaveText('1');
  });

  test('the chip ∞ drives the sums up and ticks to-infinity', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-9a');
    await chip(page, 'fig-3-9a', 'הסדר', 'הבנייה של רימן').click();
    expect(await task(page, 'fig-3-9a:to-infinity')).toBeFalsy();
    await chip(page, 'fig-3-9a', 'יעד מיוחד', '∞').click();
    await expect(fig.locator('[data-readout="state"]')).toHaveAttribute('data-target', 'inf');
    await expect(fig.locator('[data-readout="sum"] [data-sum]')).toContainText('2.26198');
    await expect.poll(() => task(page, 'fig-3-9a:to-infinity')).toBeTruthy();
  });

  test('absolutely convergent series: the construction is stuck (step 5 for L = 1, step 0 for L = 2), ticks abs-stuck', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-9b');
    await chip(page, 'fig-3-9b', 'הטור', /1\/2²/).click();
    await chip(page, 'fig-3-9b', 'הסדר', 'הבנייה של רימן').click();
    // the props' target is L = 1: stuck from step 5 (1, 1/3², −1/2², 1/5², 1/7²), never uses −1/4²
    await expect(fig.locator('[data-readout="stuck"]')).toHaveAttribute('data-stuck', '5');
    await expect(fig.locator('[data-readout="used"] [data-neg]')).toHaveText('1');
    await slide(page, 'fig-3-9b', 0, 2);
    await expect(fig.locator('[data-readout="stuck"]')).toHaveAttribute('data-stuck', '0');
    await expect(fig.locator('[data-readout="used"] [data-neg]')).toHaveText('0');
    expect(await task(page, 'fig-3-9b:abs-stuck')).toBeFalsy(); // one moved target is not enough
    await slide(page, 'fig-3-9b', 0, 1);
    await expect(fig.locator('[data-readout="stuck"]')).toHaveAttribute('data-stuck', '5');
    await expect.poll(() => task(page, 'fig-3-9b:abs-stuck')).toBeTruthy();
  });

  test('absolutely convergent series: two orders end near the same computed sum S, ticks abs-same', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-9b');
    await chip(page, 'fig-3-9b', 'הטור', /1\/2²/).click();
    await chip(page, 'fig-3-9b', 'הסדר', 'הסדר הרגיל').click();
    await expect(fig.locator('[data-readout="limit"]')).toHaveAttribute('data-kind', 'reference');
    await chip(page, 'fig-3-9b', 'הסדר', 'שניים ואחד').click();
    await expect(fig.locator('[data-readout="limit"]')).toHaveAttribute('data-limit', 'S ≈ 0.8225');
    await expect.poll(() => task(page, 'fig-3-9b:abs-same')).toBeTruthy();
  });

  test('a text step never ticks a task', async ({ page }) => {
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig="fig-3-9a"], .step[data-fig="fig-3-9b"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const id of ['fig-3-9a:two-one', 'fig-3-9a:reach-two', 'fig-3-9a:to-infinity', 'fig-3-9b:abs-same', 'fig-3-9b:abs-stuck']) {
      expect(tasks[id]).toBeFalsy();
    }
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-3.9-abs-rearr', 'Q-3.9-cond-rearr', 'Q-3.9-finite', 'Q-3.9-why-diverge', 'Q-3.9-greedy', 'Q-3.9-three-halves']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-3-9-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
