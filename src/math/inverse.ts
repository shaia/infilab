/**
 * MODEL SPECIFICATION — the inverse of a strictly monotone function, for lesson 4.5 (figure InverseMirror).
 *
 * System      A function f given as one or more pieces, each a continuous strictly monotone formula on an interval
 *             (open or closed at each end), all pieces monotone in the same direction and listed left to right, with
 *             their images in the same order. The domain I is the union of the pieces; it is an interval exactly when
 *             consecutive pieces touch (the right end of one is the left end of the next, closed on one side only).
 * Dynamics    None: the module evaluates. f(x); the image f(I) as a list of disjoint intervals (each piece's image is
 *             the interval between its end values, open or closed as the end of the piece is, by 4.3.6 and the
 *             strict monotonicity; touching images are merged); the gaps of f(I) inside its hull; f⁻¹(y) for y in
 *             f(I), found by bisection on the one piece whose image holds y (the bracket is the piece itself).
 * Boundary    An open end of a piece is moved in by 1e-12·span before bisecting: that end itself is never evaluated
 *             (tan at ±π/2 is not a number). The figure clips values to its view.
 * Ignored     Pieces that are not continuous or not strictly monotone; the module trusts the preset table, and the
 *             tests check every preset on a grid.
 * Valid when  f(lo) and f(hi) of each piece are finite or its open end tends to ±∞ (tan): `endValue` then returns
 *             the limit ±Infinity, and the image interval is unbounded on that side.
 * Failure     f⁻¹ is returned to the bisection tolerance (1e-12 relative to the piece, default), never exactly; a
 *   modes     value of y that lies outside f(I) returns null, never a nearest point. The grid checks of the tests are
 *             evidence for the preset table; the lesson proves every claim (4.5.1–4.5.7).
 */

import { bisect } from './analysis';

export interface Piece {
  lo: number;
  hi: number;
  loClosed: boolean;
  hiClosed: boolean;
  f: (x: number) => number;
}

export interface Span {
  lo: number;
  hi: number;
  loClosed: boolean;
  hiClosed: boolean;
}

export type InverseId = 'cubic' | 'square' | 'sin' | 'tan' | 'jump' | 'twopiece';

export interface MonoFn {
  id: InverseId;
  /** the formula, LTR plain text */
  formula: string;
  /** the domain in words of math, LTR plain text */
  domain: string;
  increasing: boolean;
  pieces: Piece[];
  /** the square view [min, max] on both axes (same scale, so the mirror is a true reflection) */
  view: [number, number];
  /** the x slider's range when the domain runs out of the view (tan) */
  xRange?: [number, number];
}

const HALF_PI = Math.PI / 2;

export const PRESETS: Record<InverseId, MonoFn> = {
  cubic: {
    id: 'cubic',
    formula: 'f(x) = x³ + x',
    domain: '[−1.5, 1.5]',
    increasing: true,
    pieces: [{ lo: -1.5, hi: 1.5, loClosed: true, hiClosed: true, f: (x) => x ** 3 + x }],
    view: [-5, 5],
  },
  square: {
    id: 'square',
    formula: 'f(x) = x²',
    domain: '[0, 2]',
    increasing: true,
    pieces: [{ lo: 0, hi: 2, loClosed: true, hiClosed: true, f: (x) => x * x }],
    view: [-0.5, 4.5],
  },
  sin: {
    id: 'sin',
    formula: 'f(x) = sin x',
    domain: '[−π/2, π/2]',
    increasing: true,
    pieces: [{ lo: -HALF_PI, hi: HALF_PI, loClosed: true, hiClosed: true, f: Math.sin }],
    view: [-2, 2],
  },
  tan: {
    id: 'tan',
    formula: 'f(x) = tan x',
    domain: '(−π/2, π/2)',
    increasing: true,
    pieces: [{ lo: -HALF_PI, hi: HALF_PI, loClosed: false, hiClosed: false, f: Math.tan }],
    view: [-4.5, 4.5],
    xRange: [-1.35, 1.35],
  },
  jump: {
    id: 'jump',
    formula: 'f(x) = x  (x < 1),  x + 1  (x ≥ 1)',
    domain: '[0, 2]',
    increasing: true,
    pieces: [
      { lo: 0, hi: 1, loClosed: true, hiClosed: false, f: (x) => x },
      { lo: 1, hi: 2, loClosed: true, hiClosed: true, f: (x) => x + 1 },
    ],
    view: [-0.5, 3.5],
  },
  twopiece: {
    id: 'twopiece',
    formula: 'f(x) = x  (0 ≤ x ≤ 1),  x − 1  (2 < x ≤ 3)',
    domain: '[0, 1] ∪ (2, 3]',
    increasing: true,
    pieces: [
      { lo: 0, hi: 1, loClosed: true, hiClosed: true, f: (x) => x },
      { lo: 2, hi: 3, loClosed: false, hiClosed: true, f: (x) => x - 1 },
    ],
    view: [-0.5, 3.5],
  },
};

export const PRESET_IDS = Object.keys(PRESETS) as InverseId[];

const inPiece = (p: Piece, x: number) => (p.loClosed ? x >= p.lo : x > p.lo) && (p.hiClosed ? x <= p.hi : x < p.hi);

/** f(x), or NaN when x is not in the domain. */
export function evalAt(fn: MonoFn, x: number): number {
  const p = fn.pieces.find((q) => inPiece(q, x));
  return p ? p.f(x) : NaN;
}

export const inDomain = (fn: MonoFn, x: number) => fn.pieces.some((p) => inPiece(p, x));

/** The value (or the one-sided limit, possibly ±∞) of a piece at one of its ends. */
export function endValue(fn: MonoFn, p: Piece, end: 'lo' | 'hi'): number {
  const x = end === 'lo' ? p.lo : p.hi;
  if (Math.abs(Math.abs(x) - HALF_PI) < 1e-15 && fn.id === 'tan') return end === 'lo' ? -Infinity : Infinity;
  return p.f(x);
}

/** The image of one piece: the interval between its end values, open at an open end (strictly monotone, 4.3.6). */
export function pieceImage(fn: MonoFn, p: Piece): Span {
  const a = endValue(fn, p, 'lo');
  const b = endValue(fn, p, 'hi');
  return fn.increasing
    ? { lo: a, hi: b, loClosed: p.loClosed && Number.isFinite(a), hiClosed: p.hiClosed && Number.isFinite(b) }
    : { lo: b, hi: a, loClosed: p.hiClosed && Number.isFinite(b), hiClosed: p.loClosed && Number.isFinite(a) };
}

/** f(I) as disjoint intervals, left to right: touching piece images are merged into one interval. */
export function image(fn: MonoFn): Span[] {
  const spans = fn.pieces.map((p) => pieceImage(fn, p)).sort((s, t) => s.lo - t.lo);
  const out: Span[] = [];
  for (const s of spans) {
    const last = out[out.length - 1];
    if (last && last.hi === s.lo && (last.hiClosed || s.loClosed)) {
      last.hi = s.hi;
      last.hiClosed = s.hiClosed;
    } else out.push({ ...s });
  }
  return out;
}

const inSpan = (s: Span, y: number) => (s.loClosed ? y >= s.lo : y > s.lo) && (s.hiClosed ? y <= s.hi : y < s.hi);

export const inImage = (fn: MonoFn, y: number) => image(fn).some((s) => inSpan(s, y));

/** The gaps of f(I) between its smallest and largest value: the values no x reaches. */
export function gaps(fn: MonoFn): Span[] {
  const im = image(fn);
  const out: Span[] = [];
  for (let i = 0; i + 1 < im.length; i++) {
    out.push({ lo: im[i].hi, hi: im[i + 1].lo, loClosed: !im[i].hiClosed, hiClosed: !im[i + 1].loClosed });
  }
  return out;
}

/** f⁻¹(y) to the bisection tolerance, or null when y ∉ f(I). */
export function inverseAt(fn: MonoFn, y: number, tol = 1e-12): number | null {
  for (const p of fn.pieces) {
    if (!inSpan(pieceImage(fn, p), y)) continue;
    const a = endValue(fn, p, 'lo');
    const b = endValue(fn, p, 'hi');
    if (p.loClosed && a === y) return p.lo;
    if (p.hiClosed && b === y) return p.hi;
    const span = p.hi - p.lo;
    const lo = p.loClosed ? p.lo : p.lo + span * 1e-12;
    const hi = p.hiClosed ? p.hi : p.hi - span * 1e-12;
    return bisect((x) => p.f(x) - y, lo, hi, tol * Math.max(1, span));
  }
  return null;
}

/**
 * The values y at which f⁻¹ jumps: where the images of two consecutive pieces touch while their domains do not
 * (a gap in the domain becomes a jump of the inverse, as in the example after 4.5.4).
 */
export function inverseJumps(fn: MonoFn): number[] {
  const out: number[] = [];
  for (let i = 0; i + 1 < fn.pieces.length; i++) {
    const p = fn.pieces[i];
    const q = fn.pieces[i + 1];
    const a = pieceImage(fn, p);
    const b = pieceImage(fn, q);
    const imagesTouch = fn.increasing ? a.hi === b.lo : b.hi === a.lo;
    const domainGap = q.lo > p.hi;
    if (imagesTouch && domainGap) out.push(fn.increasing ? a.hi : a.lo);
  }
  return out;
}

/** The domain I as intervals, left to right (for drawing it on the x axis). */
export const domainSpans = (fn: MonoFn): Span[] => {
  const out: Span[] = [];
  for (const p of fn.pieces) {
    const last = out[out.length - 1];
    if (last && last.hi === p.lo && (last.hiClosed || p.loClosed)) {
      last.hi = p.hi;
      last.hiClosed = p.hiClosed;
    } else out.push({ lo: p.lo, hi: p.hi, loClosed: p.loClosed, hiClosed: p.hiClosed });
  }
  return out;
};

/** The slider grid for x of a preset: step 0.01 over the domain hull (or xRange); `snapToDomain` moves a grid point off a gap. */
export function xGrid(fn: MonoFn): { min: number; max: number; step: number } {
  const lo = fn.xRange?.[0] ?? fn.pieces[0].lo;
  const hi = fn.xRange?.[1] ?? fn.pieces[fn.pieces.length - 1].hi;
  return { min: Math.ceil(lo * 100) / 100, max: Math.floor(hi * 100) / 100, step: 0.01 };
}

/** The grid point nearest to x that lies in the domain (the x slider skips the gap of a two-piece domain). */
export function snapToDomain(fn: MonoFn, x: number): number {
  const g = xGrid(fn);
  const at = (k: number) => Math.round((g.min + k * g.step) * 100) / 100;
  const n = Math.round((g.max - g.min) / g.step);
  const k0 = Math.max(0, Math.min(n, Math.round((x - g.min) / g.step)));
  for (let d = 0; d <= n; d++) {
    for (const k of [k0 - d, k0 + d]) if (k >= 0 && k <= n && inDomain(fn, at(k))) return at(k);
  }
  return at(k0);
}
