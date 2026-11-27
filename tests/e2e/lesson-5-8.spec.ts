import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/5-8/';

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

/** Move the probe to x, mark it, and classify it (FunctionStudy, mode extrema). */
async function classify(fig: Locator, x: number, kind: 'max' | 'min' | 'neither') {
  await slide(fig.getByLabel('x: הנקודה'), x);
  await fig.locator('[data-action="mark"]').click();
  await fig.locator(`[data-kind="${kind}"]`).click();
}

test.describe('lesson 5.8: extreme points', () => {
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

  test('x³ − 3x² − 9x + 1: −1 is a maximum and 3 a minimum, a wrong kind is refused, and both right ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-8a');
    // a point where f′ ≠ 0 is not a candidate: the kind buttons stay disabled
    await slide(fig.getByLabel('x: הנקודה'), 1);
    await fig.locator('[data-action="mark"]').click();
    await expect(fig.locator('[data-readout="mark"]')).toContainText('אין כאן נקודה קריטית');
    await expect(fig.locator('[data-kind="max"]')).toBeDisabled();
    // the first derivative test read backwards: + then − is not a minimum
    await classify(fig, -1, 'min');
    await expect(fig.locator('[data-readout="mark"]')).toContainText('לא');
    expect((await progress(page))?.tasks?.['fig-5-8a:classify-cubic']).toBeFalsy();
    await fig.locator('[data-kind="max"]').click();
    await expect(fig.locator('[data-readout="mark"]')).toContainText('נכון');
    await classify(fig, 3, 'min');
    await expect(fig.locator('[data-readout="mark"]')).toContainText('נכון');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-5-8a:classify-cubic']).toBeTruthy();
  });

  test('x³ at 0: f′(0) = 0 and the point is not an extremum, which ticks flat-not-extremum', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-8a');
    // preset labels are wrapped in bidi isolates (U+2066 … U+2069): anchor on them so that x³ − 3x² … does not match
    await fig.getByRole('button', { name: /^⁦?x³⁩?$/ }).click();
    await classify(fig, 0, 'neither');
    await expect(fig.locator('[data-readout="mark"]')).toContainText('נכון');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-5-8a:flat-not-extremum']).toBeTruthy();
  });

  test('∛(x²)(x − 5): 0 is a candidate although f is not differentiable there, and it is a maximum', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-8a');
    await fig.getByRole('button', { name: /^⁦?∛\(x²\)·\(x − 5\)⁩?$/ }).click();
    await slide(fig.getByLabel('x: הנקודה'), 0);
    await fig.locator('[data-action="mark"]').click();
    await expect(fig.locator('[data-readout="mark"]')).toContainText('אינה גזירה');
    await fig.locator('[data-kind="max"]').click();
    await expect(fig.locator('[data-readout="mark"]')).toContainText('נכון');
  });

  test('x⁴ − 8x² on [−1, 3]: the maximum 9 is at the end 3 and the minimum −16 at 2, which ticks closed-max', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-5-8b');
    await slide(fig.getByLabel('a: הקצה השמאלי'), -1);
    await slide(fig.getByLabel('b: הקצה הימני'), 3);
    const rows = fig.locator('[data-readout="candidates"] [data-candidate]');
    // −1 and 3 (ends), 0 and 2 (critical): −2 is outside the interval
    await expect(rows).toHaveCount(4);
    // the local maximum at 0 is not the absolute maximum
    await fig.locator('[data-candidate="0"]').click();
    await expect(fig.locator('[data-readout="pick"]')).toContainText('לא');
    await fig.locator('[data-candidate="3"]').click();
    await expect(fig.locator('[data-readout="pick"]')).toContainText('נכון');
    await fig.locator('[data-candidate="2"]').click();
    await expect(fig.locator('[data-readout="pick"]')).toContainText('נכון');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-5-8b:closed-max']).toBeTruthy();
  });

  test('a text step never ticks a task', async ({ page }) => {
    await page.goto(LESSON);
    for (const fig of ['fig-5-8a', 'fig-5-8b']) {
      for (const step of await page.locator(`.step[data-fig="${fig}"]`).all()) {
        await step.scrollIntoViewIfNeeded();
        await page.waitForTimeout(120);
      }
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of ['fig-5-8a:classify-cubic', 'fig-5-8a:flat-not-extremum', 'fig-5-8b:closed-max']) expect(tasks[t]).toBeFalsy();
  });

  test('the Check has the six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-5.8-critical', 'Q-5.8-first-test', 'Q-5.8-second-zero', 'Q-5.8-why-candidates', 'Q-5.8-open', 'Q-5.8-fence']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-5-8-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
