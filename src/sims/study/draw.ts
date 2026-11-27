/**
 * Canvas drawing of `FunctionStudy` (see the header of ../FunctionStudy.tsx). Colours come only from the palette
 * (readPalette); every marker differs in shape as well as colour: local max a filled ▲, local min a filled ▼, a
 * critical point that is not an extremum a hollow ○, an inflection point a hollow ◇, a marked point not yet classified a
 * hollow □. The graph is drawn one interval of the domain at a time, so no line ever joins the branches across a
 * vertical asymptote or a gap of the domain.
 */

import { PRESETS, inDomain, type Candidate, type CountResult, type Kind, type SignTable, type StudyId } from '~/math/study';
import type { Palette, View } from '../core/canvas';
import { drawAxes, insetBox, makePlot, type Plot } from '../core/plot';
import { lineText, num, type StudyState } from './model';

/** a point the student marked in mode extrema: the critical point's x, and its kind once classified correctly */
export interface Mark {
  x: number;
  kind: Kind | null;
}

/** mode interval: the rows the student picked, and whether each pick was right */
export interface Picks {
  max: number | null;
  maxOk: boolean;
  min: number | null;
  minOk: boolean;
}

export interface DrawExtra {
  marks: Mark[];
  picks: Picks;
  cands: Candidate[];
  count: CountResult | null;
  guessOk: boolean;
  slant: boolean;
}

const STRIP = 22;

export function drawStudy(ctx: CanvasRenderingContext2D, view: View, p: Palette, s: StudyState, ex: DrawExtra): Plot {
  const P = PRESETS[s.fn];
  const narrow = view.w < 420;
  const strips: [string, SignTable][] = [];
  if (s.layers.includes('fprime')) strips.push(['f′', P.d1Signs]);
  if (s.layers.includes('fsecond')) strips.push(['f″', P.d2Signs]);
  const box = insetBox({ x: 0, y: 0, w: view.w, h: view.h }, { l: narrow ? 38 : 48, r: 12, t: 12, b: 24 + strips.length * STRIP });
  const plot = makePlot(box, { min: P.view.x[0], max: P.view.x[1] }, { min: P.view.y[0], max: P.view.y[1] });
  drawAxes(ctx, plot, p);
  drawZeroAxes(ctx, plot, p);

  clipped(ctx, plot, () => {
    if (s.mode === 'interval') drawInterval(ctx, plot, p, s);
    if (s.layers.includes('asymptotes')) drawAsymptotes(ctx, plot, p, s.fn);
    if (s.mode === 'study' && ex.slant) drawGuess(ctx, plot, p, s, ex.guessOk);
    if (s.mode === 'count' && ex.count) drawPieceCuts(ctx, plot, p, ex.count);
    drawGraph(ctx, plot, p, s.fn);
    if (s.mode === 'count' && ex.count) drawCount(ctx, plot, p, s, ex.count);
    if (s.layers.includes('inflections')) for (const q of P.inflections) diamond(ctx, plot.px(q.x), plot.py(q.y), 6.5, p.delta, p.paper);
    if (s.layers.includes('extrema')) for (const c of P.critical) glyph(ctx, plot, p, c.x, c.y, c.kind);
    if (s.mode === 'extrema') drawMarks(ctx, plot, p, s.fn, ex.marks);
    if (s.mode === 'interval') drawCands(ctx, plot, p, ex.cands, ex.picks);
    if (s.mode === 'extrema' || s.mode === 'study') drawProbe(ctx, plot, p, s);
  });

  strips.forEach(([label, table], i) => drawStrip(ctx, plot, p, label, table, box.y + box.h + 24 + i * STRIP + STRIP / 2));
  return plot;
}

/* ------------------------------------------------------------------ shapes */

function clipped(ctx: CanvasRenderingContext2D, plot: Plot, fn: () => void) {
  const { box } = plot;
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y - 1, box.w, box.h + 2);
  ctx.clip();
  fn();
  ctx.restore();
}

function poly(ctx: CanvasRenderingContext2D, pts: [number, number][]) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}
function triangle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, up: boolean, fill: string, paper: string) {
  const d = up ? -1 : 1;
  poly(ctx, [
    [x, y + d * r * 1.1],
    [x - r, y - d * r * 0.7],
    [x + r, y - d * r * 0.7],
  ]);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = paper;
  ctx.lineWidth = 1.2;
  ctx.stroke();
}
/** a hollow circle; `paper` null leaves the inside unpainted */
function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, stroke: string, paper: string | null, w = 2) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  if (paper) {
    ctx.fillStyle = paper;
    ctx.fill();
  }
  ctx.strokeStyle = stroke;
  ctx.lineWidth = w;
  ctx.stroke();
}
function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, paper: string) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = paper;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}
function diamond(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, stroke: string, paper: string) {
  poly(ctx, [
    [x, y - r],
    [x + r, y],
    [x, y + r],
    [x - r, y],
  ]);
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.stroke();
}
function square(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, stroke: string, paper: string) {
  ctx.fillStyle = paper;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.strokeRect(x - r, y - r, 2 * r, 2 * r);
}
/** the glyph of a critical point's kind: ▲ max, ▼ min (filled), ○ neither (hollow) */
function glyph(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, x: number, y: number, kind: Kind) {
  const sx = plot.px(x);
  const sy = plot.py(y);
  if (kind === 'max') triangle(ctx, sx, sy, 7, true, p.curve2, p.paper);
  else if (kind === 'min') triangle(ctx, sx, sy, 7, false, p.curve2, p.paper);
  else ring(ctx, sx, sy, 6, p.curve2, p.paper, 2.2);
}

function label(ctx: CanvasRenderingContext2D, p: Palette, text: string, x: number, y: number, color: string, align: CanvasTextAlign, base: CanvasTextBaseline) {
  ctx.font = `600 12px ${p.fontUi}`;
  ctx.direction = 'ltr';
  ctx.textAlign = align;
  ctx.textBaseline = base;
  const w = ctx.measureText(text).width;
  const x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
  const y0 = base === 'top' ? y : base === 'bottom' ? y - 14 : y - 7;
  ctx.fillStyle = p.paper;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(x0 - 2, y0 - 1, w + 4, 16);
  ctx.globalAlpha = 1;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

/* ------------------------------------------------------------------ layers */

function drawZeroAxes(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette) {
  const { box } = plot;
  ctx.save();
  ctx.strokeStyle = p.ink3;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  if (plot.y.min < 0 && plot.y.max > 0) {
    ctx.moveTo(box.x, plot.py(0));
    ctx.lineTo(box.x + box.w, plot.py(0));
  }
  if (plot.x.min < 0 && plot.x.max > 0) {
    ctx.moveTo(plot.px(0), box.y);
    ctx.lineTo(plot.px(0), box.y + box.h);
  }
  ctx.stroke();
  ctx.restore();
}

/** f on each interval of the domain separately: never a segment across an asymptote or a gap */
function drawGraph(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, fn: StudyId) {
  const P = PRESETS[fn];
  const [x0, x1] = [plot.x.min, plot.x.max];
  const span = plot.y.max - plot.y.min;
  const yLo = plot.y.min - span;
  const yHi = plot.y.max + span;
  ctx.save();
  ctx.strokeStyle = p.curve;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  for (const I of P.domain) {
    const lo = Math.max(I.lo, x0);
    const hi = Math.min(I.hi, x1);
    if (!(hi > lo)) continue;
    const n = Math.max(60, Math.round((1400 * (hi - lo)) / (x1 - x0)));
    const xs: number[] = [];
    for (let i = 0; i <= n; i++) xs.push(lo + ((hi - lo) * i) / n);
    // towards an open end the graph may be steep: add points closing in on it
    for (let j = 2; j <= 9; j++) {
      if (lo === I.lo && !I.loIn) xs.push(lo + 10 ** -j);
      if (hi === I.hi && !I.hiIn) xs.push(hi - 10 ** -j);
    }
    xs.sort((a, b) => a - b);
    ctx.beginPath();
    let started = false;
    for (const x of xs) {
      if (!inDomain(P.domain, x)) continue;
      const y = P.f(x);
      if (!Number.isFinite(y)) {
        started = false;
        continue;
      }
      const sy = plot.py(Math.min(yHi, Math.max(yLo, y)));
      if (started) ctx.lineTo(plot.px(x), sy);
      else ctx.moveTo(plot.px(x), sy);
      started = true;
    }
    ctx.stroke();
    // a closed end of the domain inside the window: a filled dot (the point belongs to the graph)
    for (const [e, inn] of [
      [I.lo, I.loIn],
      [I.hi, I.hiIn],
    ] as const)
      if (inn && e >= x0 && e <= x1) dot(ctx, plot.px(e), plot.py(P.f(e)), 4, p.curve, p.paper);
  }
  ctx.restore();
}

function dashed(ctx: CanvasRenderingContext2D, color: string, w: number, dash: number[], seg: () => void) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.setLineDash(dash);
  ctx.beginPath();
  seg();
  ctx.stroke();
  ctx.restore();
}

function drawAsymptotes(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, fn: StudyId) {
  const P = PRESETS[fn];
  const { box } = plot;
  for (const v of P.vertical) {
    const sx = plot.px(v.x);
    dashed(ctx, p.limit, 1.8, [7, 5], () => {
      ctx.moveTo(sx, box.y);
      ctx.lineTo(sx, box.y + box.h);
    });
    label(ctx, p, `x = ${num(v.x)}`, sx + 4, box.y + 4, p.limit, 'left', 'top');
  }
  const first = P.domain[0];
  const last = P.domain[P.domain.length - 1];
  const both = P.plusInf && P.minusInf && P.plusInf.m === P.minusInf.m && P.plusInf.b === P.minusInf.b;
  const lines: [{ m: number; b: number }, number, number, 1 | -1][] = [];
  if (both) lines.push([P.plusInf!, plot.x.min, plot.x.max, 1]);
  else {
    if (P.plusInf) lines.push([P.plusInf, Math.max(plot.x.min, last.lo), plot.x.max, 1]);
    if (P.minusInf) lines.push([P.minusInf, plot.x.min, Math.min(plot.x.max, first.hi), -1]);
  }
  for (const [L, a, b, side] of lines) {
    dashed(ctx, p.limit, 1.8, [7, 5], () => {
      ctx.moveTo(plot.px(a), plot.py(L.m * a + L.b));
      ctx.lineTo(plot.px(b), plot.py(L.m * b + L.b));
    });
    const xl = side > 0 ? b : a;
    const yl = Math.min(plot.y.max, Math.max(plot.y.min, L.m * xl + L.b));
    const sy = Math.min(box.y + box.h - 18, Math.max(box.y + 18, plot.py(yl)));
    label(ctx, p, lineText(L.m, L.b), side > 0 ? box.x + box.w - 4 : box.x + 4, sy - 4, p.limit, side > 0 ? 'right' : 'left', 'bottom');
  }
}

/** the student's line y = mx + b: dotted while it is not the asymptote, solid and thicker once it is */
function drawGuess(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, s: StudyState, ok: boolean) {
  const [a, b] = [plot.x.min, plot.x.max];
  dashed(ctx, p.eps, ok ? 3 : 1.8, ok ? [] : [3, 4], () => {
    ctx.moveTo(plot.px(a), plot.py(s.m * a + s.bs));
    ctx.lineTo(plot.px(b), plot.py(s.m * b + s.bs));
  });
}

function drawInterval(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, s: StudyState) {
  const { box } = plot;
  const xa = plot.px(s.a);
  const xb = plot.px(s.b);
  ctx.save();
  ctx.fillStyle = p.deltaBand;
  ctx.fillRect(xa, box.y, xb - xa, box.h);
  ctx.strokeStyle = p.delta;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(xa, box.y);
  ctx.lineTo(xa, box.y + box.h);
  ctx.moveTo(xb, box.y);
  ctx.lineTo(xb, box.y + box.h);
  ctx.stroke();
  ctx.restore();
  label(ctx, p, 'a', xa, box.y + box.h - 4, p.delta, 'center', 'bottom');
  label(ctx, p, 'b', xb, box.y + box.h - 4, p.delta, 'center', 'bottom');
}

/** the candidates: hollow ○ in the δ colour; a right pick becomes ▲ (max) or ▼ (min), a wrong one gets a wide ring */
function drawCands(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, cands: Candidate[], picks: Picks) {
  for (const c of cands) {
    const sx = plot.px(c.x);
    const sy = plot.py(c.y);
    ring(ctx, sx, sy, 5, p.delta, p.paper);
    if (picks.max === c.x) {
      if (picks.maxOk) triangle(ctx, sx, sy, 8, true, p.curve2, p.paper);
      else ring(ctx, sx, sy, 10, p.pointOut, null, 2.5);
    }
    if (picks.min === c.x) {
      if (picks.minOk) triangle(ctx, sx, sy, 8, false, p.curve2, p.paper);
      else ring(ctx, sx, sy, 10, p.pointOut, null, 2.5);
    }
  }
}

function drawMarks(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, fn: StudyId, marks: Mark[]) {
  const P = PRESETS[fn];
  for (const m of marks) {
    const c = P.critical.find((c) => c.x === m.x);
    if (!c) continue;
    if (m.kind) glyph(ctx, plot, p, c.x, c.y, m.kind);
    else square(ctx, plot.px(c.x), plot.py(c.y), 6, p.curve2, p.paper);
  }
}

function drawProbe(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, s: StudyState) {
  const P = PRESETS[s.fn];
  const { box } = plot;
  const sx = plot.px(s.x);
  dashed(ctx, p.ink3, 1.2, [3, 4], () => {
    ctx.moveTo(sx, box.y);
    ctx.lineTo(sx, box.y + box.h);
  });
  const y = P.f(s.x);
  if (Number.isFinite(y)) {
    const sy = plot.py(y);
    if (sy >= box.y && sy <= box.y + box.h) dot(ctx, sx, sy, 5, p.accent, p.paper);
  } else ring(ctx, sx, box.y + box.h - 7, 4.5, p.accent, p.paper);
}

/** the line y = k and the solutions of f(x) = k: filled dots with a drop line to the x axis */
function drawCount(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, s: StudyState, r: CountResult) {
  const { box } = plot;
  const sy = plot.py(s.k);
  ctx.save();
  ctx.strokeStyle = p.eps;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(box.x, sy);
  ctx.lineTo(box.x + box.w, sy);
  ctx.stroke();
  ctx.restore();
  label(ctx, p, 'y = k', box.x + box.w - 4, sy - 3, p.eps, 'right', 'bottom');
  const yAxis = Math.min(box.y + box.h, Math.max(box.y, plot.py(0)));
  for (const x of r.xs) {
    const sx = plot.px(x);
    dashed(ctx, p.pointIn, 1.2, [3, 3], () => {
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, yAxis);
    });
    dot(ctx, sx, sy, 6, p.pointIn, p.paper);
  }
}

/** the ends of the monotone pieces: thin dotted verticals */
function drawPieceCuts(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, r: CountResult) {
  const { box } = plot;
  const cuts = new Set<number>();
  for (const pc of r.pieces) for (const e of [pc.lo, pc.hi]) if (Number.isFinite(e) && e > plot.x.min && e < plot.x.max) cuts.add(e);
  for (const e of cuts)
    dashed(ctx, p.ink3, 1, [1, 4], () => {
      ctx.moveTo(plot.px(e), box.y);
      ctx.lineTo(plot.px(e), box.y + box.h);
    });
}

/**
 * A sign strip under the plot: "+" on a solid line, "−" on a dashed line, nothing outside the domain; at each cut a
 * tick with "0" (the derivative vanishes) or "×" (it does not exist). Text and line style, not colour alone.
 */
function drawStrip(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, name: string, T: SignTable, y: number) {
  const { box } = plot;
  const [x0, x1] = [plot.x.min, plot.x.max];
  ctx.save();
  ctx.font = `600 12px ${p.fontUi}`;
  ctx.direction = 'ltr';
  ctx.fillStyle = p.ink;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, box.x - 8, y);
  const ends = [-Infinity, ...T.cuts.map((c) => c.x), Infinity];
  T.signs.forEach((sg, i) => {
    const a = Math.max(ends[i], x0);
    const b = Math.min(ends[i + 1], x1);
    if (!(b > a) || sg === null) return;
    const color = sg === '+' ? p.limit : p.pointOut;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash(sg === '+' ? [] : [5, 4]);
    ctx.beginPath();
    ctx.moveTo(plot.px(a), y);
    ctx.lineTo(plot.px(b), y);
    ctx.stroke();
    ctx.setLineDash([]);
    const w = plot.px(b) - plot.px(a);
    if (w < 16) return;
    const cx = (plot.px(a) + plot.px(b)) / 2;
    ctx.fillStyle = p.paper;
    ctx.fillRect(cx - 7, y - 8, 14, 16);
    ctx.fillStyle = color;
    ctx.font = `700 14px ${p.fontUi}`;
    ctx.textAlign = 'center';
    ctx.fillText(sg === '+' ? '+' : '−', cx, y);
  });
  ctx.font = `600 11px ${p.fontUi}`;
  for (const c of T.cuts) {
    if (c.x < x0 || c.x > x1) continue;
    const sx = plot.px(c.x);
    ctx.strokeStyle = p.ink2;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(sx, y - 8);
    ctx.lineTo(sx, y + 8);
    ctx.stroke();
    ctx.fillStyle = p.paper;
    ctx.beginPath();
    ctx.arc(sx, y, 6.5, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = p.ink;
    ctx.textAlign = 'center';
    ctx.fillText(c.mark, sx, y + 0.5);
  }
  ctx.restore();
}
