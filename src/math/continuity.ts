/**
 * MODEL SPECIFICATION
 *
 * System:        the functions the figure `ContinuityLens` shows (lesson 4.1), each f : D → ℝ with a point a ∈ D, its
 *                value f(a), the limit of f at a over the points of D other than a (a number, or none), and whether f
 *                is continuous at a (הגדרה 4.1.1). The bookkeeping of the definition it draws:
 *                - continuity (4.1.1):  x ∈ D, |x − a| < δ  ⇒  |f(x) − f(a)| < ε   (x = a is not excluded; the
 *                  centre of the ε-band is f(a), not a limit);
 *                - Heine's form (4.1.2): a sequence xₙ → a in D, and the values f(xₙ), against f(a).
 *                Presets: sq x² at 1 · xsin x sin(1/x), f(0) = 0, at 0 · sign sgn at 0 · removable x² for x ≠ 1,
 *                f(1) = 3, at 1 · sqrt0 √x on [0, ∞) at 0 · sin-recip sin(1/x), f(0) = 0, at 0.
 * Dynamics:      none. A sequence xₙ = a + tₙ is listed term by term (n = 1, 2, …).
 * Boundary:      "δ fits ε" is checked on a **finite sample** of D ∩ (a − δ, a + δ): 400 uniform points a side,
 *                points clustered geometrically at a (a ± δ·10⁻ʲ, j = 1..12) and at the ends (a ± δ(1 − 10⁻ʲ),
 *                j = 1..9), a itself, and each preset's **critical points** inside (the points 1/(π/2 + kπ) where
 *                |sin(1/x)| = 1, for xsin and sin-recip) with neighbours at a relative 10⁻⁹. `fitsAt` is evidence on
 *                that sample, never a proof that δ fits; the lesson's inequality is the proof (the caption says so).
 *                The limit of f(xₙ) for each offered sequence (`seqLimit`) is **not** computed: it is the value the
 *                lesson proves (polynomials, |x sin(1/x)| ≤ |x|, sgn = ±1 off 0, √ via 2.4.6, sin(nπ) = 0 and
 *                sin(π/2 + 2πn) = 1); the tests check each against a window of terms.
 * Ignored:       exact arithmetic. The definition's inequality is strict, so a value on the edge counts as failing:
 *                `inBand` asks |y − c| < ε(1 − 10⁻¹²). A point outside D (NaN) is not in the sample at all.
 * Valid when:    between two sampled points f does nothing the critical points do not list (true for every preset:
 *                x² and √x are monotone on each side of a, sgn and the removable preset are constant or monotone off
 *                a, and sin(1/x), x sin(1/x) reach their extreme |sin| = 1 exactly at the listed points).
 * Failure modes: a violation narrower than the sample spacing and not listed as critical is missed; near 0 the
 *                critical points of sin(1/x) are listed only down to x ≈ δ·10⁻⁶ (beyond that the sample has enough
 *                failing points already: one suffices for "δ fails").
 */

import type { Fn } from './analysis';

export type LensId = 'sq' | 'xsin' | 'sign' | 'removable' | 'sqrt0' | 'sin-recip';
export type SeqId = 'right' | 'left' | 'alt' | 'peaks';

/** critical points of a preset inside the open interval (lo, hi) */
export type Critical = (lo: number, hi: number) => number[];

export interface LensPreset {
  id: LensId;
  /** the chip label (plain text, LTR isolate) */
  name: string;
  /** the formula as plain text (math only, no words), for readouts and the canvas label */
  text: string;
  a: number;
  /** f(a) */
  fa: number;
  /** the limit of f(x) as x → a through D ∖ {a}; null where it does not exist */
  limit: number | null;
  /** continuous at a (הגדרה 4.1.1): proved in the lesson, not computed */
  continuous: boolean;
  /** f on D; NaN outside D */
  f: Fn;
  /** points where the drawn graph is cut (a jump, a lone value) */
  breaks: number[];
  /** the drawing window */
  xWin: [number, number];
  yWin: [number, number];
  crit?: Critical;
  /** the c of the sequences a ± c/n, (−1)ⁿc/n */
  seqScale: number;
  /** the sequences offered in Heine's mode, in order */
  seqs: SeqId[];
  /** the limit of f(xₙ) for each offered sequence (null: f(xₙ) has no limit); proved in the lesson */
  seqLimit: Partial<Record<SeqId, number | null>>;
  /** the graph near a is only a sketch (it oscillates infinitely often) */
  sketchy?: boolean;
}

// ---------------------------------------------------------------------------------------------------------------
// the strict inequality

/** |y − c| < ε, a value on the edge (up to rounding) counted outside; NaN is outside. */
export const inBand = (y: number, c: number, eps: number): boolean => Math.abs(y - c) < eps * (1 - 1e-12);

// ---------------------------------------------------------------------------------------------------------------
// critical points

/** the points 1/(π/2 + kπ), k ≥ 0, and their negatives, inside (lo, hi): where |sin(1/x)| = 1 */
export const sinRecipPeaks: Critical = (lo, hi) => {
  const out: number[] = [];
  const side = (L: number, H: number, sign: 1 | -1) => {
    // positive x in (L, H), L ≥ 0: 1/(π/2 + kπ) < H ⇔ k > 1/(Hπ) − 1/2
    if (!(H > 0)) return;
    const k0 = Math.max(0, Math.ceil(1 / (H * Math.PI) - 0.5));
    const floor = Math.max(L, H * 1e-6);
    for (let k = k0; k < k0 + 4000; k++) {
      const x = 1 / (Math.PI / 2 + k * Math.PI);
      if (x <= floor) break;
      if (x < H) out.push(sign * x);
    }
  };
  side(Math.max(0, lo), hi, 1);
  side(Math.max(0, -hi), -lo, -1);
  return out;
};

// ---------------------------------------------------------------------------------------------------------------
// presets

const sgn = (x: number) => (x > 0 ? 1 : x < 0 ? -1 : 0);

export const PRESETS: Record<LensId, LensPreset> = {
  sq: {
    id: 'sq',
    name: '⁦x²⁩',
    text: 'f(x) = x²',
    a: 1,
    fa: 1,
    limit: 1,
    continuous: true,
    f: (x) => x * x,
    breaks: [],
    xWin: [-0.5, 2.5],
    yWin: [-0.5, 4.5],
    seqScale: 0.8,
    seqs: ['right', 'left', 'alt'],
    seqLimit: { right: 1, left: 1, alt: 1 },
  },
  xsin: {
    id: 'xsin',
    name: '⁦x sin(1/x)⁩',
    text: 'f(x) = x sin(1/x), f(0) = 0',
    a: 0,
    fa: 0,
    limit: 0,
    continuous: true,
    f: (x) => (x === 0 ? 0 : x * Math.sin(1 / x)),
    breaks: [],
    xWin: [-0.5, 0.5],
    yWin: [-0.45, 0.55],
    crit: sinRecipPeaks,
    seqScale: 0.4,
    seqs: ['right', 'left', 'alt', 'peaks'],
    seqLimit: { right: 0, left: 0, alt: 0, peaks: 0 },
    sketchy: true,
  },
  sign: {
    id: 'sign',
    name: '⁦sgn x⁩',
    text: 'f(x) = sgn x',
    a: 0,
    fa: 0,
    limit: null,
    continuous: false,
    f: sgn,
    breaks: [0],
    xWin: [-1, 1],
    yWin: [-1.5, 1.5],
    seqScale: 0.8,
    seqs: ['right', 'left', 'alt'],
    seqLimit: { right: 1, left: -1, alt: null },
  },
  removable: {
    id: 'removable',
    name: '⁦x²⁩, ⁦f(1) = 3⁩',
    text: 'f(x) = x² (x ≠ 1), f(1) = 3',
    a: 1,
    fa: 3,
    limit: 1,
    continuous: false,
    f: (x) => (x === 1 ? 3 : x * x),
    breaks: [1],
    xWin: [-0.5, 2.5],
    yWin: [-0.5, 4.5],
    seqScale: 0.8,
    seqs: ['right', 'left', 'alt'],
    seqLimit: { right: 1, left: 1, alt: 1 },
  },
  sqrt0: {
    id: 'sqrt0',
    name: '⁦√x⁩',
    text: 'f(x) = √x (x ≥ 0)',
    a: 0,
    fa: 0,
    limit: 0,
    continuous: true,
    f: (x) => (x >= 0 ? Math.sqrt(x) : NaN),
    breaks: [],
    xWin: [-0.5, 1.5],
    yWin: [-0.4, 1.3],
    seqScale: 0.8,
    seqs: ['right'],
    seqLimit: { right: 0 },
  },
  'sin-recip': {
    id: 'sin-recip',
    name: '⁦sin(1/x)⁩',
    text: 'f(x) = sin(1/x), f(0) = 0',
    a: 0,
    fa: 0,
    limit: null,
    continuous: false,
    f: (x) => (x === 0 ? 0 : Math.sin(1 / x)),
    breaks: [0],
    xWin: [-0.5, 0.5],
    yWin: [-1.5, 1.5],
    crit: sinRecipPeaks,
    seqScale: 1 / Math.PI,
    seqs: ['right', 'left', 'alt', 'peaks'],
    seqLimit: { right: 0, left: 0, alt: 0, peaks: 1 },
    sketchy: true,
  },
};

export const LENS_IDS = Object.keys(PRESETS) as LensId[];
export const isLensId = (v: unknown): v is LensId => typeof v === 'string' && v in PRESETS;
export const isSeqId = (v: unknown): v is SeqId => v === 'right' || v === 'left' || v === 'alt' || v === 'peaks';

// ---------------------------------------------------------------------------------------------------------------
// ladders for the sliders

/** ε from wide to narrow: the slider runs forward as the band narrows */
export const EPS_LADDER = [0.5, 0.3, 0.2, 0.1, 0.05, 0.02, 0.01] as const;

/**
 * δ on a ladder of 3 significant digits from 0.0001 up: index k = 900·e + 100·(m − 1) ↦ m·10^(e−4), with
 * m = 1.00, 1.01, …, 9.99 inside each decade e = 0, 1, 2, … (0.0001 → 0, 0.001 → 900, 0.01 → 1800, 0.1 → 2700,
 * 1 → 3600, 0.05 → 2200, 0.0479 → 2079).
 */
export const deltaAt = (k: number): number => {
  const e = Math.floor(k / 900);
  const m = 1 + (k - 900 * e) / 100;
  return Number((m * 10 ** (e - 4)).toPrecision(3));
};
export function deltaIndex(d: number): number {
  const e = Math.floor(Math.log10(d) + 1e-12);
  const m = Number((d / 10 ** e).toPrecision(3));
  const k = 900 * (e + 4) + Math.round(100 * (m - 1));
  return Math.max(0, k);
}
/** the largest δ index the window shows on both sides of a */
export const deltaMaxIndex = (p: LensPreset): number => {
  const half = Math.min(p.a - p.xWin[0], p.xWin[1] - p.a);
  let k = deltaIndex(half);
  while (deltaAt(k) > half) k--;
  return k;
};

// ---------------------------------------------------------------------------------------------------------------
// the ε-δ check on a sample

/** Sample points of D ∩ (a − δ, a + δ), with a itself. Points outside D (f = NaN) are dropped. */
export function ballSample(f: Fn, a: number, delta: number, crit?: Critical, uniform = 400): number[] {
  const xs: number[] = [a];
  if (!(delta > 0)) return xs;
  for (let k = 1; k < uniform; k++) xs.push(a - delta + (delta * k) / uniform, a + (delta * k) / uniform);
  for (let j = 1; j <= 12; j++) xs.push(a - delta * 10 ** -j, a + delta * 10 ** -j);
  for (let j = 1; j <= 9; j++) xs.push(a - delta * (1 - 10 ** -j), a + delta * (1 - 10 ** -j));
  if (crit) {
    for (const c of crit(a - delta, a + delta)) {
      const eta = 1e-9 * Math.max(1e-6, Math.abs(c));
      for (const x of [c - eta, c, c + eta]) if (Math.abs(x - a) < delta) xs.push(x);
    }
  }
  return xs.filter((x) => Number.isFinite(f(x)));
}

/**
 * A sampled x ∈ D with |x − a| < δ and |f(x) − f(a)| ≥ ε: the one nearest to a among those at a distance ≥ δ/100
 * (a readable example), else the nearest of all; null when every sampled point is inside the band (δ "fits" on the
 * sample). Evidence, not proof.
 */
export function failingPoint(f: Fn, a: number, fa: number, eps: number, delta: number, crit?: Critical): number | null {
  let near: number | null = null;
  let far: number | null = null;
  for (const x of ballSample(f, a, delta, crit)) {
    if (inBand(f(x), fa, eps)) continue;
    const d = Math.abs(x - a);
    if (d >= delta / 100) {
      if (far === null || d < Math.abs(far - a)) far = x;
    } else if (near === null || d < Math.abs(near - a)) near = x;
  }
  return far ?? near;
}

export const fitsAt = (f: Fn, a: number, fa: number, eps: number, delta: number, crit?: Critical): boolean =>
  failingPoint(f, a, fa, eps, delta, crit) === null;

export const presetFails = (p: LensPreset, eps: number, delta: number): number | null => failingPoint(p.f, p.a, p.fa, eps, delta, p.crit);
export const presetFits = (p: LensPreset, eps: number, delta: number): boolean => presetFails(p, eps, delta) === null;

/**
 * The largest δ ≤ max that fits ε on the sample, by bisection on "fits" (monotone in δ by the definition: a smaller
 * δ checks fewer points). null when not even max·10⁻⁹ fits. Evidence for a closed form, never a proof of one.
 */
export function largestDelta(f: Fn, a: number, fa: number, eps: number, max: number, crit?: Critical): number | null {
  const fits = (d: number) => fitsAt(f, a, fa, eps, d, crit);
  if (fits(max)) return max;
  let lo = max * 1e-9;
  if (!fits(lo)) return null;
  let hi = max;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) lo = mid;
    else hi = mid;
  }
  return lo;
}

// ---------------------------------------------------------------------------------------------------------------
// Heine's form: sequences xₙ → a

/** tₙ of the sequence xₙ = a + tₙ */
export function seqOffset(p: LensPreset, s: SeqId, n: number): number {
  const c = p.seqScale;
  switch (s) {
    case 'right':
      return c / n;
    case 'left':
      return -c / n;
    case 'alt':
      return ((n % 2 === 0 ? 1 : -1) * c) / n;
    case 'peaks':
      return 1 / (Math.PI / 2 + 2 * Math.PI * n);
  }
}

export const seqTerm = (p: LensPreset, s: SeqId, n: number): number => p.a + seqOffset(p, s, n);

/** the formula of xₙ as plain text */
export function seqFormula(p: LensPreset, s: SeqId): string {
  const shift = p.a === 0 ? '' : `${p.a} `;
  const plus = p.a === 0 ? '' : '+ ';
  const minus = p.a === 0 ? '−' : '− ';
  const c = p.id === 'sin-recip' ? '' : String(p.seqScale);
  const over = p.id === 'sin-recip' ? '1/(nπ)' : `${c}/n`;
  switch (s) {
    case 'right':
      return `xₙ = ${shift}${plus}${over}`;
    case 'left':
      return `xₙ = ${shift}${minus}${over}`;
    case 'alt':
      return `xₙ = ${shift}${plus}(−1)ⁿ·${over}`;
    case 'peaks':
      return 'xₙ = 1/(π/2 + 2πn)';
  }
}

export const SEQ_NAME: Record<SeqId, string> = {
  right: 'מימין',
  left: 'משמאל',
  alt: 'לסירוגין',
  peaks: 'דרך הפסגות',
};

/** [xₙ, f(xₙ)] for n = 1..N */
export function seqPoints(p: LensPreset, s: SeqId, N: number): [number, number][] {
  const out: [number, number][] = [];
  for (let n = 1; n <= N; n++) {
    const x = seqTerm(p, s, n);
    out.push([x, p.f(x)]);
  }
  return out;
}

/** Heine's verdict for one sequence, from the proved limit: does f(xₙ) → f(a)? */
export function seqApproaches(p: LensPreset, s: SeqId): boolean {
  const L = p.seqLimit[s];
  return L !== undefined && L !== null && L === p.fa;
}
