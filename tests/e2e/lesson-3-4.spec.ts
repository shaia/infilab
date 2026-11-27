import { expect, test, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/3-4/';

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas'));
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

const slotA = (fig: ReturnType<Page['locator']>) => fig.getByRole('group', { name: 'הסדרה הראשונה, בעיגולים' });
const slotB = (fig: ReturnType<Page['locator']>) => fig.getByRole('group', { name: 'הסדרה השנייה, בריבועים' });

test.describe('lesson 3.4: Heine’s definition', () => {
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

  test('sin(π/x): 1/n gives 0, 2/(4n + 1) gives 1, the verdict cites 3.4.3 (א), and choosing it ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-4a');
    await expect(fig.locator('[data-readout="seqA"]')).toContainText('f(xₙ) → 0');
    await slotB(fig).getByRole('button', { name: '2/(4n + 1)' }).click();
    await expect(fig.locator('[data-readout="seqB"]')).toContainText('f(xₙ) → 1');
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('3.4.3 (א)');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-4a:one-not-enough']).toBeTruthy();
  });

  test('the spike: the constant sequence 0 is flagged as not allowed, and choosing it ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-4a');
    await fig.getByRole('button', { name: '0 מחוץ ל-0, 1 ב-0' }).click();
    await slotA(fig).getByRole('button', { name: 'הקבועה' }).click();
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('אסורה');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-4a:xn-eq-a']).toBeTruthy();
  });

  test('a text step never ticks a task, even one that sets the figure to an answer', async ({ page }) => {
    await page.goto(LESSON);
    // the third step of 3.4א sets 1/n and 2/(4n + 1) on sin(π/x): exactly a one-not-enough answer
    for (const step of await page.locator('.step[data-fig="fig-3-4a"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    expect(tasks['fig-3-4a:one-not-enough']).toBeFalsy();
    expect(tasks['fig-3-4a:two-limits']).toBeFalsy();
    expect(tasks['fig-3-4a:xn-eq-a']).toBeFalsy();
  });

  test('x·D at 1: rationals give 1, irrationals give 0, and the student’s own choice ticks the task', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-3-4b');
    await expect(fig.locator('[data-readout="seqB"]')).toContainText('f(xₙ) → 0');
    // the chip of a + c/n, not of a + c/n² (the label is wrapped in LRI … PDI)
    await slotA(fig).getByRole('button', { name: /^⁦?a \+ c\/n⁩?$/ }).click();
    await expect(fig.locator('[data-readout="seqA"]')).toContainText('f(xₙ) → 1');
    await expect(fig.locator('[data-readout="verdict"]')).toContainText('3.4.3 (א)');
    await expect.poll(async () => (await progress(page))?.tasks?.['fig-3-4b:xd-split']).toBeTruthy();
  });

  test('the Check has its six bank questions, and worked solutions stay closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-3.4-def', 'Q-3.4-candidate', 'Q-3.4-one-sequence', 'Q-3.4-xn-ne-a', 'Q-3.4-sin-recip', 'Q-3.4-limit-of-image']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const examples = page.locator('[id^="ex-3-4-"]');
    await expect(examples).toHaveCount(6);
    const sol = examples.first().locator('details').first();
    await expect(sol).not.toHaveAttribute('open', '');
  });
});
