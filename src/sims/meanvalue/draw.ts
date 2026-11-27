/**
 * The canvas of `MeanValue` (../MeanValue.tsx). Math space: x grows to the right, y upwards, whatever the page
 * direction. Colours only from the palette (tokens.css); points that differ in meaning differ in shape as well.
 */

import { PRESETS, probe, viewOf, type CurvePreset, type GraphPreset } from '~/math/meanvalue';
import type { Palette, View } from '../core/canvas';
import { drawAxes, insetBox, makePlot, type Plot } from '../core/plot';
import type { MvState } from './model';

/** a number for canvas text: a typographic minus, at most `d` decimals */
export function num(v: number, d = 4): string {
  if (v === Infinity) return '∞';
  if (v === -Infinity) return '−∞';
  return Number(v.toFixed(d)).toString().replace(/^-/, '−');
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
}
function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, stroke: string, paper: string, w = 2) {
  ctx.fillStyle = paper;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
}
function diamond(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, edge: string) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}
/** a filled disc with a check mark: the probe where the tangent is parallel */
function checked(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, mark: string) {
  dot(ctx, x, y, r, fill);
  ctx.strokeStyle = mark;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.5, y + r * 0.02);
  ctx.lineTo(x - r * 0.12, y + r * 0.42);
  ctx.lineTo(x + r * 0.52, y - r * 0.38);
  ctx.stroke();
}
function clip(ctx: CanvasRenderingContext2D, plot: Plot) {
  const { box } = plot;
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
}
function label(ctx: CanvasRenderingContext2D, p: Palette, text: string, x: number, y: number, color: string, align: CanvasTextAlign = 'center', base: CanvasTextBaseline = 'bottom') {
  ctx.font = `600 12px ${p.fontUi}`;
  ctx.direction = /[\u0590-\u05ff]/.test(text) ? 'rtl' : 'ltr';
  ctx.textAlign = align;
  ctx.textBaseline = base;
  ctx.lineWidth = 3;
  ctx.strokeStyle = p.paper;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

/** an endpoint's name: above the dot, or below it in the top third (the buttons sit at the top right) */
function endLabel(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, text: string, sx: number, sy: number) {
  const below = sy < plot.box.y + plot.box.h / 3;
  const x = Math.min(Math.max(sx, plot.box.x + 18), plot.box.x + plot.box.w - 18);
  label(ctx, p, text, x, below ? sy + 9 : sy - 9, p.ink, 'center', below ? 'top' : 'bottom');
}

/** a line through the data point (x0, y0) with direction (dx, dy) in data units, across the whole plot (clipped) */
function lineThrough(ctx: CanvasRenderingContext2D, plot: Plot, x0: number, y0: number, dx: number, dy: number) {
  // in screen units, so a steep line is as long as a flat one
  const sx = plot.px(x0);
  const sy = plot.py(y0);
  const ux = plot.px(x0 + dx) - sx;
  const uy = plot.py(y0 + dy) - sy;
  const L = Math.hypot(ux, uy);
  if (!(L > 0)) return;
  const R = Math.hypot(plot.box.w, plot.box.h);
  ctx.beginPath();
  ctx.moveTo(sx - (ux / L) * R, sy - (uy / L) * R);
  ctx.lineTo(sx + (ux / L) * R, sy + (uy / L) * R);
  ctx.stroke();
}
/** a segment of half-length r (px) through a data point with direction (dx, dy) */
function stub(ctx: CanvasRenderingContext2D, plot: Plot, x0: number, y0: number, dx: number, dy: number, r: number) {
  const sx = plot.px(x0);
  const sy = plot.py(y0);
  const ux = plot.px(x0 + dx) - sx;
  const uy = plot.py(y0 + dy) - sy;
  const L = Math.hypot(ux, uy);
  if (!(L > 0)) return;
  ctx.beginPath();
  ctx.moveTo(sx - (ux / L) * r, sy - (uy / L) * r);
  ctx.lineTo(sx + (ux / L) * r, sy + (uy / L) * r);
  ctx.stroke();
}

/** Draw the figure; returns the plot (for the pointer). */
export function drawMeanValue(ctx: CanvasRenderingContext2D, view: View, p: Palette, s: MvState): Plot {
  const P = PRESETS[s.fn];
  const narrow = view.w < 420;
  const box = insetBox({ x: 0, y: 0, w: view.w, h: view.h }, { l: narrow ? 42 : 52, r: 14, t: 14, b: 42 });
  const v = viewOf(s.fn, s.a, s.b);
  const curve = P.kind === 'curve';
  const plot = makePlot(box, { min: v.x[0], max: v.x[1], label: curve ? 'g(t)' : 'x' }, { min: v.y[0], max: v.y[1], label: curve ? 'f(t)' : 'y' });
  drawAxes(ctx, plot, p);
  if (P.kind === 'graph') drawGraphMode(ctx, plot, p, s, P);
  else drawCurveMode(ctx, plot, p, s, P);
  return plot;
}

function drawGraphMode(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, s: MvState, P: GraphPreset) {
  const { box } = plot;
  const { a, b, c } = s;
  const fa = P.f(a);
  const fb = P.f(b);
  const info = probe(s.fn, a, b, c);

  // the reference line: y = f(a) (Rolle) or the chord (Lagrange), dashed
  ctx.save();
  clip(ctx, plot);
  ctx.strokeStyle = p.ink2;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  if (P.mode === 'rolle') {
    ctx.moveTo(box.x, plot.py(fa));
    ctx.lineTo(box.x + box.w, plot.py(fa));
  } else {
    ctx.moveTo(plot.px(a), plot.py(fa));
    ctx.lineTo(plot.px(b), plot.py(fb));
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  if (P.mode === 'rolle') {
    // at 0.6 of the width: clear of the reset and fullscreen buttons at the top right, and of the presets' graphs
    label(ctx, p, 'y = f(a)', box.x + 0.6 * box.w, plot.py(fa) - 4, p.ink2);
  } else {
    // on the side of the chord away from the graph
    const m = (a + b) / 2;
    const below = P.f(m) > (fa + fb) / 2;
    const my = (plot.py(fa) + plot.py(fb)) / 2;
    label(ctx, p, 'מיתר', (plot.px(a) + plot.px(b)) / 2, below ? my + 8 : my - 8, p.ink2, 'center', below ? 'top' : 'bottom');
  }

  // the graph on [a, b]; at a break the curve runs to its one-sided limit
  const breakAt = new Map(P.breaks.map((br) => [br.x, br.limit]));
  ctx.save();
  clip(ctx, plot);
  ctx.strokeStyle = p.curve;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  const n = 1200;
  for (let i = 0; i <= n; i++) {
    const x = i === n ? b : a + ((b - a) * i) / n;
    const y = breakAt.has(x) ? breakAt.get(x)! : P.f(x);
    if (i === 0) ctx.moveTo(plot.px(x), plot.py(y));
    else ctx.lineTo(plot.px(x), plot.py(y));
  }
  ctx.stroke();
  ctx.restore();

  // the theorem's points c (on demand): filled diamonds with a short tangent and a guide to the axis
  const cs = s.showC ? P.cs(a, b) : [];
  if (s.showC) {
    cs.forEach((cc, i) => {
      const y = P.f(cc);
      const d = P.df(cc);
      ctx.save();
      ctx.strokeStyle = p.limit;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([2, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.px(cc), plot.py(y));
      ctx.lineTo(plot.px(cc), box.y + box.h);
      ctx.stroke();
      ctx.setLineDash([]);
      if (d !== null) {
        ctx.lineWidth = 1.6;
        stub(ctx, plot, cc, y, 1, d, 34);
      }
      diamond(ctx, plot.px(cc), plot.py(y), 6, p.limit, p.paper);
      label(ctx, p, cs.length > 1 ? `c${'₁₂₃₄'[i] ?? ''}` : 'c', plot.px(cc), box.y + box.h - 4, p.limit);
      ctx.restore();
    });
  }

  // the endpoints: points of the graph filled, a limit that is not a value hollow
  ctx.save();
  dot(ctx, plot.px(a), plot.py(fa), 5, p.curve);
  dot(ctx, plot.px(b), plot.py(fb), 5, p.curve);
  for (const br of P.breaks) ring(ctx, plot.px(br.x), plot.py(br.limit), 5, p.curve, p.paper);
  endLabel(ctx, plot, p, 'a', plot.px(a), plot.py(fa));
  endLabel(ctx, plot, p, 'b', plot.px(b), plot.py(fb));
  ctx.restore();

  // the probe: a guide down to the axis, the tangent (when f is differentiable at c), the marker
  const yc = P.f(c);
  const sx = plot.px(c);
  const sy = plot.py(yc);
  ctx.save();
  ctx.strokeStyle = p.curve2;
  ctx.lineWidth = 1.2;
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(sx, box.y + box.h);
  ctx.stroke();
  ctx.setLineDash([]);
  if (info.d !== null) {
    ctx.save();
    clip(ctx, plot);
    ctx.strokeStyle = p.limit;
    ctx.lineWidth = 2.2;
    lineThrough(ctx, plot, c, yc, 1, info.d);
    ctx.restore();
  }
  if (info.parallel) checked(ctx, sx, sy, 8, p.pointIn, p.paper);
  else ring(ctx, sx, sy, 6.5, p.pointOut, p.paper, 2.5);
  // the probe's name sits at the foot of its guide; where a theorem point's name is there too (c₁ at x = −1), one
  // line higher, so the two never print on top of each other
  const crowded = cs.some((cc) => Math.abs(plot.px(cc) - sx) < 18);
  label(ctx, p, 'c', sx, box.y + box.h - (crowded ? 20 : 4), p.curve2);
  ctx.restore();
}

function drawCurveMode(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, s: MvState, P: CurvePreset) {
  const { a, b, c } = s;
  const A: [number, number] = [P.g(a), P.f(a)];
  const B: [number, number] = [P.g(b), P.f(b)];
  const info = probe(s.fn, a, b, c);

  // the chord, dashed
  ctx.save();
  ctx.strokeStyle = p.ink2;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.moveTo(plot.px(A[0]), plot.py(A[1]));
  ctx.lineTo(plot.px(B[0]), plot.py(B[1]));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  label(ctx, p, 'מיתר', (plot.px(A[0]) + plot.px(B[0])) / 2, (plot.py(A[1]) + plot.py(B[1])) / 2 + 16, p.ink2);

  // the curve t ↦ (g(t), f(t))
  ctx.save();
  clip(ctx, plot);
  ctx.strokeStyle = p.curve;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  const n = 800;
  for (let i = 0; i <= n; i++) {
    const t = a + ((b - a) * i) / n;
    if (i === 0) ctx.moveTo(plot.px(P.g(t)), plot.py(P.f(t)));
    else ctx.lineTo(plot.px(P.g(t)), plot.py(P.f(t)));
  }
  ctx.stroke();
  ctx.restore();

  if (s.showC) {
    for (const cc of P.cs(a, b)) {
      const X = P.g(cc);
      const Y = P.f(cc);
      ctx.save();
      ctx.strokeStyle = p.limit;
      ctx.lineWidth = 1.6;
      stub(ctx, plot, X, Y, P.dg(cc), P.df(cc), 34);
      diamond(ctx, plot.px(X), plot.py(Y), 6, p.limit, p.paper);
      ctx.restore();
    }
  }

  dot(ctx, plot.px(A[0]), plot.py(A[1]), 5, p.curve);
  dot(ctx, plot.px(B[0]), plot.py(B[1]), 5, p.curve);
  endLabel(ctx, plot, p, `t = ${P.aText}`, plot.px(A[0]), plot.py(A[1]));
  endLabel(ctx, plot, p, `t = ${P.bText}`, plot.px(B[0]), plot.py(B[1]));

  const X = P.g(c);
  const Y = P.f(c);
  ctx.save();
  clip(ctx, plot);
  ctx.strokeStyle = p.limit;
  ctx.lineWidth = 2.2;
  lineThrough(ctx, plot, X, Y, P.dg(c), P.df(c));
  ctx.restore();
  if (info.parallel) checked(ctx, plot.px(X), plot.py(Y), 8, p.pointIn, p.paper);
  else ring(ctx, plot.px(X), plot.py(Y), 6.5, p.pointOut, p.paper, 2.5);
  label(ctx, p, 't = c', plot.px(X) + 10, plot.py(Y) + 4, p.curve2, 'left', 'top');
}
