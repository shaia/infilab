/**
 * The canvas of `EpsDeltaBox`: the graph of f, the ε-band around L (or the level M), the punctured δ-strip around a
 * (or the ray beyond K), their rectangle, and the graph points the definition checks that fail. Colours only from
 * the palette (the analysis colour code of tokens.css); a failing point is also told by shape: a hollow ring (a hollow
 * triangle at the edge when it lies beyond the window), and
 * the outer functions of a squeeze change from filled to hollow triangles. Math space: x grows to the right.
 */

import type { Fn } from '~/math/analysis';
import { beyondLevel, inBand, type Jump } from '~/math/epsdelta';
import type { Palette } from '../core/canvas';
import { sci } from '../core/format';
import { withAlpha } from '../core/ink';
import { drawAxes, insetBox, makePlot, type Box, type Plot } from '../core/plot';
import { preset, triple, type BoxAnalysis, type BoxState } from './model';

/** a typographic minus sign in front of negative numbers */
export const minus = (t: string) => t.replace(/^-/, '−');
export const fmt = (v: number) => (v === Infinity ? '∞' : v === -Infinity ? '−∞' : minus(sci(v, 3)));
/** four significant figures, for a failing x or a largest δ */
export const fmt4 = (v: number) => minus(sci(v, 4));

type Ctx = CanvasRenderingContext2D;

function ring(ctx: Ctx, x: number, y: number, r: number, stroke: string, fill: string, width = 1.8) {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function dot(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();
}

/** a small triangle pointing up (lower function) or down (upper), filled or hollow */
function tri(ctx: Ctx, x: number, y: number, s: number, up: boolean, color: string, hollow: boolean, paper: string) {
  const d = up ? -1 : 1;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y + d * s * 1.2);
  ctx.lineTo(x + s * 1.1, y - d * s * 0.8);
  ctx.lineTo(x - s * 1.1, y - d * s * 0.8);
  ctx.closePath();
  if (hollow) {
    ctx.fillStyle = paper;
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.restore();
}

function hLine(ctx: Ctx, box: Box, y: number, color: string, width: number, dash: number[] = []) {
  if (y < box.y - 1 || y > box.y + box.h + 1) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(box.x, y);
  ctx.lineTo(box.x + box.w, y);
  ctx.stroke();
  ctx.restore();
}

function vLine(ctx: Ctx, box: Box, x: number, color: string, width: number, dash: number[] = []) {
  if (x < box.x - 1 || x > box.x + box.w + 1) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x, box.y);
  ctx.lineTo(x, box.y + box.h);
  ctx.stroke();
  ctx.restore();
}

/** a filled rectangle between two screen x's and two screen y's, clipped to the box */
function fillRect(ctx: Ctx, box: Box, x0: number, x1: number, y0: number, y1: number, fill: string) {
  const l = Math.max(box.x, Math.min(x0, x1));
  const r = Math.min(box.x + box.w, Math.max(x0, x1));
  const t = Math.max(box.y, Math.min(y0, y1));
  const b = Math.min(box.y + box.h, Math.max(y0, y1));
  if (r <= l || b <= t) return;
  ctx.fillStyle = fill;
  ctx.fillRect(l, t, r - l, b - t);
}

/**
 * y = f(x) over the window, cut at `breaks` (jumps, poles, the point a), each piece sampled at 1.5 points per pixel
 * and refined where the curve jumps by more than 3 px (x sin(1/x)), within a budget of points.
 */
function drawFn(ctx: Ctx, plot: Plot, f: Fn, breaks: number[], color: string, width: number, dash: number[] = []) {
  const { box, x } = plot;
  const cuts = [x.min, ...breaks.filter((b) => b > x.min && b < x.max).sort((p, q) => p - q), x.max];
  const span = x.max - x.min;
  const yClamp = (sy: number) => Math.max(box.y - 4000, Math.min(box.y + box.h + 4000, sy));
  let budget = 30_000;
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y - 2, box.w, box.h + 4);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.setLineDash(dash);
  for (let i = 0; i + 1 < cuts.length; i++) {
    // stay off the cuts, the window's edges too: a jump at an edge (⌊x⌋ at x = 4) would otherwise draw a riser
    const eta = 1e-9 * span;
    const lo = cuts[i] + eta;
    const hi = cuts[i + 1] - eta;
    if (!(hi > lo)) continue;
    const n = Math.max(40, Math.ceil(((hi - lo) / span) * box.w * 1.5));
    ctx.beginPath();
    let started = false;
    let prev: [number, number] | null = null;
    const emit = (xv: number, yv: number) => {
      if (!Number.isFinite(yv)) {
        started = false;
        prev = null;
        return;
      }
      const sx = plot.px(xv);
      const sy = yClamp(plot.py(yv));
      if (started) ctx.lineTo(sx, sy);
      else ctx.moveTo(sx, sy);
      started = true;
      prev = [xv, yv];
    };
    const refine = (x0: number, y0: number, x1: number, y1: number, depth: number) => {
      if (depth <= 0 || budget <= 0 || !Number.isFinite(y0) || !Number.isFinite(y1)) return;
      if (Math.abs(plot.py(y1) - plot.py(y0)) <= 3) return;
      const xm = (x0 + x1) / 2;
      const ym = f(xm);
      budget--;
      refine(x0, y0, xm, ym, depth - 1);
      emit(xm, ym);
      refine(xm, ym, x1, y1, depth - 1);
    };
    for (let k = 0; k <= n; k++) {
      const xv = lo + ((hi - lo) * k) / n;
      const yv = f(xv);
      const p0 = prev as [number, number] | null;
      if (p0) refine(p0[0], p0[1], xv, yv, 7);
      emit(xv, yv);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** labels in the right margin, dropped when they would overlap one already placed */
function marginLabels(ctx: Ctx, box: Box, p: Palette, narrow: boolean, items: { text: string; y: number; color: string }[]) {
  ctx.save();
  ctx.font = `600 ${narrow ? 12 : 13}px ${p.fontUi}`;
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const placed: number[] = [];
  for (const it of items) {
    if (it.y < box.y - 6 || it.y > box.y + box.h + 6) continue;
    if (placed.some((y) => Math.abs(y - it.y) < 15)) continue;
    placed.push(it.y);
    ctx.fillStyle = it.color;
    ctx.fillText(it.text, box.x + box.w + 5, it.y);
  }
  ctx.restore();
}

/** labels above the plot at given screen x's, dropped when they would overlap */
function topLabels(ctx: Ctx, box: Box, p: Palette, items: { text: string; x: number; color: string }[]) {
  ctx.save();
  ctx.font = `600 12px ${p.fontUi}`;
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  const placed: [number, number][] = [];
  for (const it of items) {
    if (it.x < box.x - 2 || it.x > box.x + box.w + 2) continue;
    const w = ctx.measureText(it.text).width;
    const x = Math.max(box.x + w / 2, Math.min(box.x + box.w - w / 2, it.x));
    if (placed.some(([a, b]) => x + w / 2 > a - 4 && x - w / 2 < b + 4)) continue;
    placed.push([x - w / 2, x + w / 2]);
    ctx.fillStyle = it.color;
    ctx.fillText(it.text, x, box.y - 5);
  }
  ctx.restore();
}

/** Draw the figure; returns the plot (the pointer maps x back to δ or K through it). */
export function drawBox(ctx: Ctx, view: { w: number; h: number }, p: Palette, s: BoxState, an: BoxAnalysis): Plot {
  const narrow = view.w < 420;
  const box = insetBox({ x: 0, y: 0, w: view.w, h: view.h }, { l: narrow ? 50 : 58, r: narrow ? 40 : 50, t: 24, b: 44 });
  const plot = makePlot(box, { min: an.xw[0], max: an.xw[1], label: 'x' }, { min: an.yw[0], max: an.yw[1], label: 'y' });
  const px = plot.px;
  const py = plot.py;
  const clampY = (v: number) => Math.max(box.y, Math.min(box.y + box.h, py(v)));
  const sq = s.mode === 'squeeze';
  const band = !an.infinite;
  const f: Fn = sq ? triple(s.fn).middle : preset(s.fn).f;
  const pr = sq ? null : preset(s.fn);
  const breaks = sq ? (triple(s.fn).breaks ?? []) : (pr!.breaks ?? []);
  const a = an.a;

  /** the checked x-intervals inside the window, in data units */
  const checked: [number, number][] = [];
  if (an.ray) {
    if (an.toward > 0) checked.push([s.K, an.xw[1]]);
    else checked.push([an.xw[0], s.K]);
  } else {
    if (an.side !== 'right') checked.push([a - an.delta, a]);
    if (an.side !== 'left') checked.push([a, a + an.delta]);
  }
  const ok = (y: number) => (band ? inBand(y, an.L, an.eps) : beyondLevel(y, an.level, an.dir));

  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();

  // the side the definition does not look at, greyed
  if (s.mode === 'one-sided') {
    const grey = withAlpha(p.ink3, 0.12);
    if (an.side === 'left') fillRect(ctx, box, px(a), box.x + box.w, box.y, box.y + box.h, grey);
    else fillRect(ctx, box, box.x, px(a), box.y, box.y + box.h, grey);
  }

  // the δ-strip (or the ray beyond K), over the whole height
  for (const [lo, hi] of checked) fillRect(ctx, box, px(lo), px(hi), box.y, box.y + box.h, p.deltaBand);
  if (an.ray) vLine(ctx, box, px(s.K), p.delta, 1.8);
  else {
    if (an.side !== 'right') vLine(ctx, box, px(a - an.delta), p.delta, 1.2, [5, 4]);
    if (an.side !== 'left') vLine(ctx, box, px(a + an.delta), p.delta, 1.2, [5, 4]);
  }

  const labels: { text: string; y: number; color: string }[] = [];
  if (band) {
    // the ε-band and the (candidate) limit
    const yTop = py(an.L + an.eps);
    const yBot = py(an.L - an.eps);
    fillRect(ctx, box, box.x, box.x + box.w, yTop, yBot, p.epsBand);
    hLine(ctx, box, yTop, p.eps, 1, [5, 4]);
    hLine(ctx, box, yBot, p.eps, 1, [5, 4]);
    hLine(ctx, box, py(an.L), p.limit, 2);
    labels.push({ text: 'L', y: py(an.L), color: p.limit });
    if (yBot - yTop > 30) labels.push({ text: 'L+ε', y: yTop, color: p.eps }, { text: 'L−ε', y: yBot, color: p.eps });
    // the rectangle: the strip × the band
    if (!an.ray) {
      ctx.save();
      ctx.strokeStyle = p.ink;
      ctx.lineWidth = 1.2;
      for (const [lo, hi] of checked) {
        const l = px(lo);
        const r = px(hi);
        ctx.strokeRect(Math.min(l, r), yTop, Math.abs(r - l), yBot - yTop);
      }
      ctx.restore();
    }
  } else {
    // the level M and the region beyond it
    const yM = py(an.level);
    fillRect(ctx, box, box.x, box.x + box.w, yM, an.dir > 0 ? box.y : box.y + box.h, p.epsBand);
    hLine(ctx, box, yM, p.eps, 2);
    labels.push({ text: an.dir > 0 ? 'M' : '−M', y: yM, color: p.eps });
  }
  ctx.restore();

  drawAxes(ctx, plot, p);

  // the graph (and, for a squeeze, the outer functions with ▲ / ▼, hollow where they fail in the strip)
  if (sq) {
    const t = triple(s.fn);
    drawFn(ctx, plot, t.lower, t.breaks ?? [], p.ink2, 1.3);
    drawFn(ctx, plot, t.upper, t.breaks ?? [], p.ink2, 1.3);
    const step = narrow ? 22 : 28;
    for (let sx = box.x + step / 2; sx < box.x + box.w; sx += step) {
      const xv = an.xw[0] + ((sx - box.x) / box.w) * (an.xw[1] - an.xw[0]);
      if (xv === a) continue;
      const inStrip = Math.abs(xv - a) < an.delta;
      for (const [g, up] of [
        [t.lower, true],
        [t.upper, false],
      ] as [Fn, boolean][]) {
        const y = g(xv);
        if (!Number.isFinite(y) || py(y) < box.y - 2 || py(y) > box.y + box.h + 2) continue;
        tri(ctx, sx, py(y), narrow ? 3.6 : 4.2, up, inStrip && !inBand(y, an.L, an.eps) ? p.pointOut : p.ink2, inStrip && !inBand(y, an.L, an.eps), p.paper);
      }
    }
  }
  drawFn(ctx, plot, f, breaks, p.curve, 2.2);

  // jumps: hollow rings at the open ends, a filled dot at the value
  const jumps: Jump[] = pr?.jumps ?? [];
  for (const j of jumps) {
    if (j.x < an.xw[0] || j.x > an.xw[1]) continue;
    if (j.value !== j.left) ring(ctx, px(j.x), py(j.left), 4, p.curve, p.paper);
    if (j.value !== j.right) ring(ctx, px(j.x), py(j.right), 4, p.curve, p.paper);
  }
  for (const j of jumps) {
    if (j.x < an.xw[0] || j.x > an.xw[1] || j.value === null || j.x === a) continue;
    dot(ctx, px(j.x), py(j.value), 4, p.curve);
  }

  if (!an.ray && Number.isFinite(a)) {
    // the graph's hole at (a, limit), where the two-sided limit exists and f(a) is not it
    const lim = sq ? triple(s.fn).limit : pr!.limit;
    const jumpAtA = jumps.some((j) => j.x === a);
    if (lim !== null && Number.isFinite(lim) && !jumpAtA && (an.fa === null || an.fa !== lim)) ring(ctx, px(a), py(lim), 4.2, p.curve, p.paper);
    // f(a): a separate filled dot (clamped to the edge, with an arrow, when outside the window)
    if (an.fa !== null && (an.faIgnored || jumpAtA || pr?.sides)) {
      const sy = py(an.fa);
      const out = sy < box.y || sy > box.y + box.h;
      const cy = clampY(an.fa);
      const x0 = px(a);
      dot(ctx, x0, cy, an.faIgnored ? 5 : 4, p.curve);
      if (an.faIgnored) {
        ctx.save();
        ctx.fillStyle = p.curve;
        ctx.font = `600 12px ${p.fontUi}`;
        ctx.direction = 'ltr';
        ctx.textAlign = 'left';
        ctx.textBaseline = sy < box.y ? 'top' : 'bottom';
        const text = out ? `${sy < box.y ? '↑' : '↓'} f(a) = ${fmt(an.fa)}` : 'f(a)';
        const tx = Math.min(x0 + 8, box.x + box.w - ctx.measureText(text).width - 2);
        ctx.fillText(text, tx, sy < box.y ? cy + 4 : cy - 6);
        ctx.restore();
      }
    }
    // the point a on the x-axis: a hollow ring (the punctured neighbourhood leaves it out)
    const axisY = an.yw[0] <= 0 && an.yw[1] >= 0 ? py(0) : box.y + box.h;
    ring(ctx, px(a), axisY, 5, p.delta, p.paper, 2);
  }

  // the checked graph points that fail: hollow rings, every ~7 px across the strip or the ray (hollow triangles at the
  // edge for those beyond the window)
  for (const [lo, hi] of checked) {
    const l = Math.max(box.x, Math.min(px(lo), px(hi)));
    const r = Math.min(box.x + box.w, Math.max(px(lo), px(hi)));
    if (r - l < 1) continue;
    const n = Math.max(6, Math.min(240, Math.round((r - l) / 7)));
    for (let k = 0; k < n; k++) {
      const sx = l + ((k + 0.5) / n) * (r - l);
      const xv = an.xw[0] + ((sx - box.x) / box.w) * (an.xw[1] - an.xw[0]);
      if (xv <= lo || xv >= hi) continue;
      const y = f(xv);
      if (!Number.isFinite(y) || ok(y)) continue;
      const sy = py(y);
      // a failing point beyond the window: a hollow triangle at the edge, pointing to where the graph went (a ring
      // clamped to the edge would draw a flat graph that is not there)
      if (sy < box.y) tri(ctx, sx, box.y + 5, 3.4, true, p.pointOut, true, p.paper);
      else if (sy > box.y + box.h) tri(ctx, sx, box.y + box.h - 5, 3.4, false, p.pointOut, true, p.paper);
      else ring(ctx, sx, sy, 3.2, p.pointOut, p.paper, 1.7);
    }
  }

  // the helper: the sampled largest δ (or extreme K), dashed
  const top: { text: string; x: number; color: string }[] = [];
  if (an.best && an.best.value !== null) {
    const v = an.best.value;
    if (an.ray) vLine(ctx, box, px(v), p.ink, 1.6, [8, 5]);
    else {
      if (an.side !== 'right') vLine(ctx, box, px(a - v), p.ink, 1.6, [8, 5]);
      if (an.side !== 'left') vLine(ctx, box, px(a + v), p.ink, 1.6, [8, 5]);
    }
  }
  if (an.ray) top.push({ text: 'K', x: px(s.K), color: p.delta });
  else {
    top.push({ text: 'a', x: px(a), color: p.delta });
    if (an.side !== 'right') top.push({ text: 'a−δ', x: px(a - an.delta), color: p.delta });
    if (an.side !== 'left') top.push({ text: 'a+δ', x: px(a + an.delta), color: p.delta });
  }
  topLabels(ctx, box, p, top);
  marginLabels(ctx, box, p, narrow, labels);
  return plot;
}
