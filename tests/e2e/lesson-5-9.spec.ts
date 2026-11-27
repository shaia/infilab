import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/5-9/';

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

const slider = (fig: Locator, name: string) => fig.locator(`[data-slider="${name}"] input[type=range]`);

test.describe('lesson 5.9: convexity and inflection points', () => {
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

  test('x² with x = 0, y = 4, t = 1/4: z = 3 and the gap is 3, which ticks chord-gap', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-9a');
    expect((await progress(page))?.tasks?.['fig-5-9a:chord-gap']).toBeFalsy();
    await slide(slider(fig, 'x'), 0);
    await slide(slider(fig, 'y'), 4);
    await slide(slider(fig, 't'), 0.25);
    await expect(fig.locator('[data-readout="point"]')).toContainText('z = 3');
    await expect(fig.locator('[data-readout="gap"]')).toContainText('המיתר מעל הגרף');
    await expect(fig.locator('[data-readout="gap"]')).toContainText('3');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-5-9a:chord-gap']).toBeTruthy();
  });

  test('x³ with x = −2, y = 0, t = 1/2: the chord is below the graph, which ticks break-convex', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-9a');
    // Preset labels are wrapped in bidi isolates (U+2066 … U+2069)
    await fig.getByRole('button', { name: /^⁦?x³⁩?$/ }).click();
    await slide(slider(fig, 'x'), -2);
    await slide(slider(fig, 'y'), 0);
    await slide(slider(fig, 't'), 0.5);
    await expect(fig.locator('[data-readout="gap"]')).toContainText('המיתר מתחת לגרף');
    await expect(fig.locator('[data-readout="gap"]')).toContainText('−3');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-5-9a:break-convex']).toBeTruthy();
  });

  test('x·e⁻ˣ: the tangent at x₀ = 2 has f″(x₀) = 0, and moving x₀ there ticks find-inflection', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-9b');
    await fig.getByRole('button', { name: /^⁦?x·e⁻ˣ⁩?$/ }).click();
    await fig.getByRole('button', { name: 'משיק' }).click();
    await fig.getByRole('button', { name: /סימן ⁦?f″/ }).click();
    await expect(fig.locator('[data-readout="inflection"]')).toContainText('x = 2');
    await slide(slider(fig, 'x₀'), 2);
    await expect(fig.locator('[data-readout="tangent"]')).toContainText('f″(x₀) = 0');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-5-9b:find-inflection']).toBeTruthy();
  });

  test('|x| at x₀ = 0 has no tangent', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-9b');
    await fig.getByRole('button', { name: /^⁦?\|x\|⁩?$/ }).click();
    await fig.getByRole('button', { name: 'משיק' }).click();
    await slide(slider(fig, 'x₀'), 0);
    await expect(fig.locator('[data-readout="tangent"]')).toContainText('אינה גזירה');
  });

  test('a text step never ticks a task', async ({ page }) => {
    await page.goto(LESSON);
    for (const fig of ['fig-5-9a', 'fig-5-9b']) {
      for (const step of await page.locator(`.step[data-fig="${fig}"]`).all()) {
        await step.scrollIntoViewIfNeeded();
        await page.waitForTimeout(120);
      }
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['fig-5-9a:chord-gap', 'fig-5-9a:break-convex', 'fig-5-9b:find-inflection']) expect(tasks[t]).toBeFalsy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-5.9-chord', 'Q-5.9-gap', 'Q-5.9-where-convex', 'Q-5.9-x4', 'Q-5.9-inflection', 'Q-5.9-bound']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-5-9-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
