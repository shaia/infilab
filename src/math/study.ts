/**
 * MODEL SPECIFICATION
 *
 * System:        the figure FunctionStudy of lessons 5.8 (נקודות קיצון) and 5.10 (חקירת פונקציה): fourteen real
 *                functions, each given by a formula with f′ and f″ in closed form, together with the exact data of
 *                its study: the domain (a union of intervals), the critical points with their kind (local max / local
 *                min / neither) and whether f is differentiable there, the inflection points, the vertical asymptotes
 *                with their one-sided limits, the line asymptotes y = mx + b at +∞ and at −∞, the limits at the ends
 *                of the domain, and the sign tables of f′ and f″ (ordered cut points and the sign on each piece).
 * Dynamics:      none.
 * Boundary:      every datum above is exact, written from hand algebra (the factorisations are in the comments of
 *                each preset), and is not computed by the figure. tests/math/study.test.ts checks each one against
 *                an independent numerical probe (centralDiff, secondDiff, bisection on the numerical derivative, a
 *                dense grid of signs, values far out) and against the closed forms of the lesson. Two things are
 *                derived from the data at run time: the monotone pieces (the domain cut at the points where the sign
 *                of f′ changes, each piece strictly monotone by 5.7 and continuous up to its closed ends) and, in
 *                mode count, the solutions of f(x) = k: their **number** comes from the pieces (one per piece whose
 *                image contains k: 3.1.8, 4.3.6, 3.6.9/3.6.10), their **location** from bisection inside the piece.
 * Ignored:       exact arithmetic (doubles). The drawn graph is sampled.
 * Valid when:    x is in the preset's domain; the interval [a, b] of mode interval lies inside the preset's slider
 *                range `iv`, which lies inside one interval of the domain.
 * Failure modes: a solution of f(x) = k is located to the bisection tolerance only (1e-12); a value k equal to an
 *                extremum value counts the touching point once, and only when k equals that value exactly (the figure
 *                snaps k to the extremum values for this reason). A window shows evidence; the count is proved by
 *                monotonicity on each piece and the intermediate value theorem (טענה 5.10.4), and the caption says so.
 */

import { bisect } from './analysis';

export type StudyId =
  | 'cubic'
  | 'cube'
  | 'cuberoot'
  | 'quart'
  | 'quart8'
  | 'inv'
  | 'rat'
  | 'slant5'
  | 'witch'
  | 'x2e'
  | 'sqrt4'
  | 'cubic31'
  | 'expx'
  | 'lnx2';
export const STUDY_IDS: StudyId[] = ['cubic', 'cube', 'cuberoot', 'quart', 'quart8', 'inv', 'rat', 'slant5', 'witch', 'x2e', 'sqrt4', 'cubic31', 'expx', 'lnx2'];
export const isStudyId = (v: unknown): v is StudyId => typeof v === 'string' && (STUDY_IDS as string[]).includes(v);

export type StudyMode = 'extrema' | 'interval' | 'study' | 'count';
export const STUDY_MODES: StudyMode[] = ['extrema', 'interval', 'study', 'count'];
export const isStudyMode = (v: unknown): v is StudyMode => typeof v === 'string' && (STUDY_MODES as string[]).includes(v);

export type Fn = (x: number) => number;
export type Kind = 'max' | 'min' | 'neither';
export type Sign = '+' | '-';

/** an interval of the domain; lo may be −∞ and hi +∞ (then the end is never "in") */
export interface Interval {
  lo: number;
  hi: number;
  loIn: boolean;
  hiIn: boolean;
}

/** a critical point (f′ = 0) or an interior point where f is not differentiable (diff = false) */
export interface Critical {
  x: number;
  y: number;
  kind: Kind;
  diff: boolean;
  /** exact forms for readouts, when not a short decimal */
  xs?: string;
  ys?: string;
}

export interface Inflection {
  x: number;
  y: number;
  xs?: string;
  ys?: string;
}

/** a vertical asymptote x = a: the one-sided limits (±Infinity), null where f is not defined on that side */
export interface Vertical {
  x: number;
  left: number | null;
  right: number | null;
}

/** y = mx + b */
export interface Line {
  m: number;
  b: number;
}

/** a cut of a sign table: '0' the derivative is 0 there, '×' it is not defined there */
export interface Cut {
  x: number;
  mark: '0' | '×';
}

/** signs[i] is the sign on the open interval between cuts[i − 1] and cuts[i] (−∞ and +∞ at the ends); null = outside the domain */
export interface SignTable {
  cuts: Cut[];
  signs: (Sign | null)[];
}

export interface StudyPreset {
  id: StudyId;
  /** chip label: the formula wrapped in LRI … PDI */
  name: string;
  /** plain-text formula for aria labels and live text */
  text: string;
  /** TeX of the formula (rendered by FunctionStudy.astro at build time) */
  tex: string;
  /** the domain as plain text (LTR) */
  domainText: string;
  /** f, f′, f″: NaN outside the domain and wherever the derivative does not exist */
  f: Fn;
  d1: Fn;
  d2: Fn;
  domain: Interval[];
  critical: Critical[];
  inflections: Inflection[];
  vertical: Vertical[];
  plusInf: Line | null;
  minusInf: Line | null;
  /** lim f at +∞ / −∞ (±Infinity allowed); null where the domain is bounded on that side */
  limPlus: number | null;
  limMinus: number | null;
  d1Signs: SignTable;
  d2Signs: SignTable;
  view: { x: [number, number]; y: [number, number] };
  modes: StudyMode[];
  /** mode interval: the range of the a, b sliders (inside one interval of the domain) and their start */
  iv: [number, number] | null;
  iv0: [number, number] | null;
  /** mode count: the range and start of the k slider */
  kRange: [number, number];
  k0: number;
  /** the probe's start */
  x0: number;
}

/* ------------------------------------------------------------------ helpers */

const INF = Infinity;
const SQ2 = Math.SQRT2;
const SQ3 = Math.sqrt(3);
const E = Math.E;
const ALL: StudyMode[] = ['extrema', 'interval', 'study', 'count'];
const R: Interval[] = [{ lo: -INF, hi: INF, loIn: false, hiIn: false }];
const ltr = (s: string) => `⁦${s}⁩`;

export function inDomain(domain: Interval[], x: number): boolean {
  return domain.some((I) => (x > I.lo || (I.loIn && x === I.lo)) && (x < I.hi || (I.hiIn && x === I.hi)));
}

/** the closed forms, made NaN outside the domain and where they blow up (a derivative that does not exist) */
function guard(domain: Interval[], g: Fn): Fn {
  return (x) => {
    if (!inDomain(domain, x)) return NaN;
    const v = g(x);
    return Number.isFinite(v) ? v : NaN;
  };
}

const t = (cuts: [number, '0' | '×'][], signs: (Sign | null)[]): SignTable => ({ cuts: cuts.map(([x, mark]) => ({ x, mark })), signs });

interface Raw extends Omit<StudyPreset, 'f' | 'd1' | 'd2' | 'name'> {
  f: Fn;
  d1: Fn;
  d2: Fn;
}
const make = (r: Raw): StudyPreset => ({ ...r, name: ltr(r.text), f: guard(r.domain, r.f), d1: guard(r.domain, r.d1), d2: guard(r.domain, r.d2) });

/* ------------------------------------------------------------------ the presets */

const xNe1: Interval[] = [
  { lo: -INF, hi: 1, loIn: false, hiIn: false },
  { lo: 1, hi: INF, loIn: false, hiIn: false },
];
const xNe0: Interval[] = [
  { lo: -INF, hi: 0, loIn: false, hiIn: false },
  { lo: 0, hi: INF, loIn: false, hiIn: false },
];
const xPos: Interval[] = [{ lo: 0, hi: INF, loIn: false, hiIn: false }];
const sqrt4Domain: Interval[] = [
  { lo: -INF, hi: -4, loIn: false, hiIn: true },
  { lo: 0, hi: INF, loIn: true, hiIn: false },
];

export const PRESETS: Record<StudyId, StudyPreset> = {
  // f′ = 3x² − 6x − 9 = 3(x + 1)(x − 3); f″ = 6(x − 1). f(−1) = 6, f(3) = −26, f(1) = −10.
  cubic: make({
    id: 'cubic',
    text: 'x³ − 3x² − 9x + 1',
    tex: 'f(x)=x^3-3x^2-9x+1',
    domainText: 'ℝ',
    f: (x) => x ** 3 - 3 * x ** 2 - 9 * x + 1,
    d1: (x) => 3 * (x + 1) * (x - 3),
    d2: (x) => 6 * (x - 1),
    domain: R,
    critical: [
      { x: -1, y: 6, kind: 'max', diff: true },
      { x: 3, y: -26, kind: 'min', diff: true },
    ],
    inflections: [{ x: 1, y: -10 }],
    vertical: [],
    plusInf: null,
    minusInf: null,
    limPlus: INF,
    limMinus: -INF,
    d1Signs: t([[-1, '0'], [3, '0']], ['+', '-', '+']),
    d2Signs: t([[1, '0']], ['-', '+']),
    view: { x: [-3.5, 5.5], y: [-35, 15] },
    modes: ALL,
    iv: [-3, 5],
    iv0: [-2, 4],
    kRange: [-30, 12],
    k0: 0,
    x0: 0,
  }),
  // f′ = 3x² ≥ 0, zero only at 0; f″ = 6x.
  cube: make({
    id: 'cube',
    text: 'x³',
    tex: 'f(x)=x^3',
    domainText: 'ℝ',
    f: (x) => x ** 3,
    d1: (x) => 3 * x * x,
    d2: (x) => 6 * x,
    domain: R,
    critical: [{ x: 0, y: 0, kind: 'neither', diff: true }],
    inflections: [{ x: 0, y: 0 }],
    vertical: [],
    plusInf: null,
    minusInf: null,
    limPlus: INF,
    limMinus: -INF,
    d1Signs: t([[0, '0']], ['+', '+']),
    d2Signs: t([[0, '0']], ['-', '+']),
    view: { x: [-2, 2], y: [-6, 6] },
    modes: ALL,
    iv: [-2, 2],
    iv0: [-1, 1.5],
    kRange: [-6, 6],
    k0: 1,
    x0: 1,
  }),
  // f = ∛(x²)(x − 5) = x^{5/3} − 5x^{2/3}; f′ = 5(x − 2)/(3∛x) (none at 0: the quotients tend to +∞ from the left,
  // −∞ from the right); f″ = 10(x + 1)/(9∛x⁴), not defined at 0, positive on both sides of 0.
  cuberoot: make({
    id: 'cuberoot',
    text: '∛(x²)·(x − 5)',
    tex: 'f(x)=\\sqrt[3]{x^2}\\,(x-5)',
    domainText: 'ℝ',
    f: (x) => Math.cbrt(x) ** 2 * (x - 5),
    d1: (x) => (5 * (x - 2)) / (3 * Math.cbrt(x)),
    d2: (x) => (10 * (x + 1)) / (9 * Math.cbrt(x) ** 4),
    domain: R,
    critical: [
      { x: 0, y: 0, kind: 'max', diff: false },
      { x: 2, y: -3 * Math.cbrt(4), kind: 'min', diff: true, ys: '−3∛4' },
    ],
    inflections: [{ x: -1, y: -6 }],
    vertical: [],
    plusInf: null,
    minusInf: null,
    limPlus: INF,
    limMinus: -INF,
    d1Signs: t([[0, '×'], [2, '0']], ['+', '-', '+']),
    d2Signs: t([[-1, '0'], [0, '×']], ['-', '+', '+']),
    view: { x: [-2, 6], y: [-13, 5] },
    modes: ALL,
    iv: [-2, 6],
    iv0: [-1, 4],
    kRange: [-12, 4],
    k0: -2,
    x0: 1,
  }),
  // f′ = 4x³, f″ = 12x² ≥ 0: a minimum at 0 with f″(0) = 0, and no inflection.
  quart: make({
    id: 'quart',
    text: 'x⁴',
    tex: 'f(x)=x^4',
    domainText: 'ℝ',
    f: (x) => x ** 4,
    d1: (x) => 4 * x ** 3,
    d2: (x) => 12 * x * x,
    domain: R,
    critical: [{ x: 0, y: 0, kind: 'min', diff: true }],
    inflections: [],
    vertical: [],
    plusInf: null,
    minusInf: null,
    limPlus: INF,
    limMinus: INF,
    d1Signs: t([[0, '0']], ['-', '+']),
    d2Signs: t([[0, '0']], ['+', '+']),
    view: { x: [-1.5, 1.5], y: [-1, 5] },
    modes: ALL,
    iv: [-1.5, 1.5],
    iv0: [-1, 1],
    kRange: [-1, 5],
    k0: 1,
    x0: 0.5,
  }),
  // f′ = 4x³ − 16x = 4x(x − 2)(x + 2); f″ = 12x² − 16, zero at ±2/√3 where f = 16/9 − 32/3 = −80/9.
  quart8: make({
    id: 'quart8',
    text: 'x⁴ − 8x²',
    tex: 'f(x)=x^4-8x^2',
    domainText: 'ℝ',
    f: (x) => x ** 4 - 8 * x ** 2,
    d1: (x) => 4 * x * (x - 2) * (x + 2),
    d2: (x) => 12 * x * x - 16,
    domain: R,
    critical: [
      { x: -2, y: -16, kind: 'min', diff: true },
      { x: 0, y: 0, kind: 'max', diff: true },
      { x: 2, y: -16, kind: 'min', diff: true },
    ],
    inflections: [
      { x: -2 / SQ3, y: -80 / 9, xs: '−2/√3', ys: '−80/9' },
      { x: 2 / SQ3, y: -80 / 9, xs: '2/√3', ys: '−80/9' },
    ],
    vertical: [],
    plusInf: null,
    minusInf: null,
    limPlus: INF,
    limMinus: INF,
    d1Signs: t([[-2, '0'], [0, '0'], [2, '0']], ['-', '+', '-', '+']),
    d2Signs: t([[-2 / SQ3, '0'], [2 / SQ3, '0']], ['+', '-', '+']),
    view: { x: [-3.2, 3.2], y: [-20, 14] },
    modes: ALL,
    iv: [-3, 3],
    iv0: [-2.5, 1.5],
    kRange: [-20, 12],
    k0: -10,
    x0: 1,
  }),
  // on (0, ∞): f′ = 2x − 16/x² = 2(x³ − 8)/x², zero at 2 (f(2) = 12); f″ = 2 + 32/x³ > 0.
  inv: make({
    id: 'inv',
    text: 'x² + 16/x',
    tex: 'f(x)=x^2+\\dfrac{16}{x}',
    domainText: 'x > 0',
    f: (x) => x * x + 16 / x,
    d1: (x) => (2 * (x ** 3 - 8)) / (x * x),
    d2: (x) => 2 + 32 / x ** 3,
    domain: xPos,
    critical: [{ x: 2, y: 12, kind: 'min', diff: true }],
    inflections: [],
    vertical: [{ x: 0, left: null, right: INF }],
    plusInf: null,
    minusInf: null,
    limPlus: INF,
    limMinus: null,
    d1Signs: t([[0, '×'], [2, '0']], [null, '-', '+']),
    d2Signs: t([[0, '×']], [null, '+']),
    view: { x: [0, 8.5], y: [0, 70] },
    modes: ALL,
    iv: [0.5, 8],
    iv0: [1, 6],
    kRange: [5, 70],
    k0: 20,
    x0: 4,
  }),
  // x²/(x − 1) = x + 1 + 1/(x − 1); f′ = x(x − 2)/(x − 1)²; f″ = 2/(x − 1)³.
  rat: make({
    id: 'rat',
    text: 'x²/(x − 1)',
    tex: 'f(x)=\\dfrac{x^2}{x-1}',
    domainText: 'x ≠ 1',
    f: (x) => (x * x) / (x - 1),
    d1: (x) => (x * (x - 2)) / (x - 1) ** 2,
    d2: (x) => 2 / (x - 1) ** 3,
    domain: xNe1,
    critical: [
      { x: 0, y: 0, kind: 'max', diff: true },
      { x: 2, y: 4, kind: 'min', diff: true },
    ],
    inflections: [],
    vertical: [{ x: 1, left: -INF, right: INF }],
    plusInf: { m: 1, b: 1 },
    minusInf: { m: 1, b: 1 },
    limPlus: INF,
    limMinus: -INF,
    d1Signs: t([[0, '0'], [1, '×'], [2, '0']], ['+', '-', '-', '+']),
    d2Signs: t([[1, '×']], ['-', '+']),
    view: { x: [-4, 6], y: [-8, 12] },
    modes: ['extrema', 'study', 'count'],
    iv: null,
    iv0: null,
    kRange: [-8, 12],
    k0: 2,
    x0: 3,
  }),
  // (2x² + 3x − 1)/(x − 1) = 2x + 5 + 4/(x − 1); f′ = 2 − 4/(x − 1)², zero where (x − 1)² = 2; f″ = 8/(x − 1)³.
  // f(1 ∓ √2) = 7 ∓ 4√2.
  slant5: make({
    id: 'slant5',
    text: '(2x² + 3x − 1)/(x − 1)',
    tex: 'f(x)=\\dfrac{2x^2+3x-1}{x-1}',
    domainText: 'x ≠ 1',
    f: (x) => (2 * x * x + 3 * x - 1) / (x - 1),
    d1: (x) => 2 - 4 / (x - 1) ** 2,
    d2: (x) => 8 / (x - 1) ** 3,
    domain: xNe1,
    critical: [
      { x: 1 - SQ2, y: 7 - 4 * SQ2, kind: 'max', diff: true, xs: '1 − √2', ys: '7 − 4√2' },
      { x: 1 + SQ2, y: 7 + 4 * SQ2, kind: 'min', diff: true, xs: '1 + √2', ys: '7 + 4√2' },
    ],
    inflections: [],
    vertical: [{ x: 1, left: -INF, right: INF }],
    plusInf: { m: 2, b: 5 },
    minusInf: { m: 2, b: 5 },
    limPlus: INF,
    limMinus: -INF,
    d1Signs: t([[1 - SQ2, '0'], [1, '×'], [1 + SQ2, '0']], ['+', '-', '-', '+']),
    d2Signs: t([[1, '×']], ['-', '+']),
    view: { x: [-5, 7], y: [-12, 26] },
    modes: ['extrema', 'study', 'count'],
    iv: null,
    iv0: null,
    kRange: [-12, 26],
    k0: 5,
    x0: 3,
  }),
  // f′ = (1 − x²)/(x² + 1)²; f″ = 2x(x² − 3)/(x² + 1)³; f(±√3) = ±√3/4.
  witch: make({
    id: 'witch',
    text: 'x/(x² + 1)',
    tex: 'f(x)=\\dfrac{x}{x^2+1}',
    domainText: 'ℝ',
    f: (x) => x / (x * x + 1),
    d1: (x) => (1 - x * x) / (x * x + 1) ** 2,
    d2: (x) => (2 * x * (x * x - 3)) / (x * x + 1) ** 3,
    domain: R,
    critical: [
      { x: -1, y: -0.5, kind: 'min', diff: true, ys: '−1/2' },
      { x: 1, y: 0.5, kind: 'max', diff: true, ys: '1/2' },
    ],
    inflections: [
      { x: -SQ3, y: -SQ3 / 4, xs: '−√3', ys: '−√3/4' },
      { x: 0, y: 0 },
      { x: SQ3, y: SQ3 / 4, xs: '√3', ys: '√3/4' },
    ],
    vertical: [],
    plusInf: { m: 0, b: 0 },
    minusInf: { m: 0, b: 0 },
    limPlus: 0,
    limMinus: 0,
    d1Signs: t([[-1, '0'], [1, '0']], ['-', '+', '-']),
    d2Signs: t([[-SQ3, '0'], [0, '0'], [SQ3, '0']], ['-', '+', '-', '+']),
    view: { x: [-6, 6], y: [-0.8, 0.8] },
    modes: ALL,
    iv: [-6, 6],
    iv0: [-3, 3],
    kRange: [-0.8, 0.8],
    k0: 0.2,
    x0: 2,
  }),
  // f′ = x(2 − x)e^{−x}; f″ = (x² − 4x + 2)e^{−x}, zero at 2 ± √2 where f = (6 ± 4√2)e^{−2∓√2}.
  x2e: make({
    id: 'x2e',
    text: 'x²·e⁻ˣ',
    tex: 'f(x)=x^2e^{-x}',
    domainText: 'ℝ',
    f: (x) => x * x * Math.exp(-x),
    d1: (x) => x * (2 - x) * Math.exp(-x),
    d2: (x) => (x * x - 4 * x + 2) * Math.exp(-x),
    domain: R,
    critical: [
      { x: 0, y: 0, kind: 'min', diff: true },
      { x: 2, y: 4 / E ** 2, kind: 'max', diff: true, ys: '4/e²' },
    ],
    inflections: [
      { x: 2 - SQ2, y: (6 - 4 * SQ2) * Math.exp(SQ2 - 2), xs: '2 − √2' },
      { x: 2 + SQ2, y: (6 + 4 * SQ2) * Math.exp(-2 - SQ2), xs: '2 + √2' },
    ],
    vertical: [],
    plusInf: { m: 0, b: 0 },
    minusInf: null,
    limPlus: 0,
    limMinus: INF,
    d1Signs: t([[0, '0'], [2, '0']], ['-', '+', '-']),
    d2Signs: t([[2 - SQ2, '0'], [2 + SQ2, '0']], ['+', '-', '+']),
    view: { x: [-1, 9], y: [-0.25, 1.25] },
    modes: ALL,
    iv: [-0.5, 9],
    iv0: [-0.5, 4],
    kRange: [-0.2, 1.2],
    k0: 0.3,
    x0: 1,
  }),
  // on x ≤ −4 or x ≥ 0: f′ = (x + 2)/√(x² + 4x) (none at −4 and 0, the ends of the domain); f″ = −4/(x² + 4x)^{3/2}.
  // √(x² + 4x) − x = 4x/(√(x² + 4x) + x) → 2 at +∞; √(x² + 4x) + x = 4x/(√(x² + 4x) − x) → −2 at −∞.
  sqrt4: make({
    id: 'sqrt4',
    text: '√(x² + 4x)',
    tex: 'f(x)=\\sqrt{x^2+4x}',
    domainText: 'x ≤ −4 או x ≥ 0',
    f: (x) => Math.sqrt(x * x + 4 * x),
    d1: (x) => (x + 2) / Math.sqrt(x * x + 4 * x),
    d2: (x) => -4 / (x * x + 4 * x) ** 1.5,
    domain: sqrt4Domain,
    critical: [],
    inflections: [],
    vertical: [],
    plusInf: { m: 1, b: 2 },
    minusInf: { m: -1, b: -2 },
    limPlus: INF,
    limMinus: INF,
    d1Signs: t([[-4, '×'], [0, '×']], ['-', null, '+']),
    d2Signs: t([[-4, '×'], [0, '×']], ['-', null, '-']),
    view: { x: [-10, 6], y: [-1, 9] },
    modes: ['study', 'count'],
    iv: null,
    iv0: null,
    kRange: [-1, 8],
    k0: 3,
    x0: 2,
  }),
  // f′ = 3(x² − 1); f″ = 6x. f(−1) = 3, f(1) = −1, f(0) = 1.
  cubic31: make({
    id: 'cubic31',
    text: 'x³ − 3x + 1',
    tex: 'f(x)=x^3-3x+1',
    domainText: 'ℝ',
    f: (x) => x ** 3 - 3 * x + 1,
    d1: (x) => 3 * (x - 1) * (x + 1),
    d2: (x) => 6 * x,
    domain: R,
    critical: [
      { x: -1, y: 3, kind: 'max', diff: true },
      { x: 1, y: -1, kind: 'min', diff: true },
    ],
    inflections: [{ x: 0, y: 1 }],
    vertical: [],
    plusInf: null,
    minusInf: null,
    limPlus: INF,
    limMinus: -INF,
    d1Signs: t([[-1, '0'], [1, '0']], ['+', '-', '+']),
    d2Signs: t([[0, '0']], ['-', '+']),
    view: { x: [-2.5, 2.5], y: [-5, 7] },
    modes: ALL,
    iv: [-2.5, 2.5],
    iv0: [-2, 2],
    kRange: [-5, 7],
    k0: 0,
    x0: 0.5,
  }),
  // on x ≠ 0: f′ = eˣ(x − 1)/x²; f″ = eˣ(x² − 2x + 2)/x³ (x² − 2x + 2 = (x − 1)² + 1 > 0). f(1) = e.
  expx: make({
    id: 'expx',
    text: 'eˣ/x',
    tex: 'f(x)=\\dfrac{e^x}{x}',
    domainText: 'x ≠ 0',
    f: (x) => Math.exp(x) / x,
    d1: (x) => (Math.exp(x) * (x - 1)) / (x * x),
    d2: (x) => (Math.exp(x) * (x * x - 2 * x + 2)) / x ** 3,
    domain: xNe0,
    critical: [{ x: 1, y: E, kind: 'min', diff: true, ys: 'e' }],
    inflections: [],
    vertical: [{ x: 0, left: -INF, right: INF }],
    plusInf: null,
    minusInf: { m: 0, b: 0 },
    limPlus: INF,
    limMinus: 0,
    d1Signs: t([[0, '×'], [1, '0']], ['-', '-', '+']),
    d2Signs: t([[0, '×']], ['-', '+']),
    view: { x: [-4, 4], y: [-6, 12] },
    modes: ['extrema', 'study', 'count'],
    iv: null,
    iv0: null,
    kRange: [-5, 10],
    k0: 1,
    x0: 2,
  }),
  // on x > 0: f′ = 1/x − 1 = (1 − x)/x; f″ = −1/x². f(1) = −1.
  lnx2: make({
    id: 'lnx2',
    text: 'ln x − x',
    tex: 'f(x)=\\ln x-x',
    domainText: 'x > 0',
    f: (x) => Math.log(x) - x,
    d1: (x) => (1 - x) / x,
    d2: (x) => -1 / (x * x),
    domain: xPos,
    critical: [{ x: 1, y: -1, kind: 'max', diff: true }],
    inflections: [],
    vertical: [{ x: 0, left: null, right: -INF }],
    plusInf: null,
    minusInf: null,
    limPlus: -INF,
    limMinus: null,
    d1Signs: t([[0, '×'], [1, '0']], [null, '+', '-']),
    d2Signs: t([[0, '×']], [null, '-']),
    view: { x: [0, 6], y: [-7, 1] },
    modes: ALL,
    iv: [0.1, 6],
    iv0: [0.5, 4],
    kRange: [-6, 0.5],
    k0: -2,
    x0: 2,
  }),
};

/* ------------------------------------------------------------------ queries */

export const fitsMode = (id: StudyId, mode: StudyMode): boolean => PRESETS[id].modes.includes(mode) && (mode !== 'interval' || PRESETS[id].iv !== null);

/** equality up to rounding, for values that come from the same closed form along two paths */
export const same = (a: number, b: number): boolean => a === b || (Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(a), Math.abs(b)));

/** what a sign table says at x: a cut's mark, the sign of the piece, or null outside the domain */
export function signAt(table: SignTable, x: number): Sign | '0' | '×' | null {
  let i = 0;
  for (const c of table.cuts) {
    if (same(c.x, x)) return c.mark;
    if (c.x < x) i++;
  }
  return table.signs[i];
}

/** the signs just left and right of a cut at x (null when x is not a cut) */
export function signsAround(table: SignTable, x: number): { left: Sign | null; right: Sign | null } | null {
  const i = table.cuts.findIndex((c) => same(c.x, x));
  return i < 0 ? null : { left: table.signs[i], right: table.signs[i + 1] };
}

/** the critical point (or point of non-differentiability) nearest to x within tol */
export function nearCritical(id: StudyId, x: number, tol = 0.02): Critical | null {
  let best: Critical | null = null;
  for (const c of PRESETS[id].critical) if (Math.abs(c.x - x) <= tol && (!best || Math.abs(c.x - x) < Math.abs(best.x - x))) best = c;
  return best;
}

/** the sides (+∞, −∞) at which y = mx + b is within tol (in m and in b) of the line asymptote */
export function lineMatches(id: StudyId, m: number, b: number, tol = 0.01): ('plus' | 'minus')[] {
  const P = PRESETS[id];
  const out: ('plus' | 'minus')[] = [];
  const near = (L: Line | null) => !!L && Math.abs(L.m - m) <= tol + 1e-12 && Math.abs(L.b - b) <= tol + 1e-12;
  if (near(P.plusInf)) out.push('plus');
  if (near(P.minusInf)) out.push('minus');
  return out;
}

/** the value of f at x, taken from the exact data when x is a critical point */
export function valueAt(id: StudyId, x: number): number {
  const c = PRESETS[id].critical.find((c) => c.x === x);
  return c ? c.y : PRESETS[id].f(x);
}

/* ------------------------------------------------------------------ mode interval */

export interface Candidate {
  x: number;
  y: number;
  /** an end of [a, b], a critical point inside, or a point inside where f is not differentiable */
  role: 'end' | 'critical' | 'nondiff';
  c?: Critical;
}

/** the candidate list of משפט 5.8.4 on [a, b] (inside the preset's `iv`), sorted by x */
export function candidates(id: StudyId, a: number, b: number): Candidate[] {
  const P = PRESETS[id];
  const out: Candidate[] = [{ x: a, y: valueAt(id, a), role: 'end' }];
  for (const c of P.critical) if (c.x > a && c.x < b) out.push({ x: c.x, y: c.y, role: c.diff ? 'critical' : 'nondiff', c });
  out.push({ x: b, y: valueAt(id, b), role: 'end' });
  return out;
}

export function absExtrema(cands: Candidate[]): { max: number; min: number } {
  return { max: Math.max(...cands.map((c) => c.y)), min: Math.min(...cands.map((c) => c.y)) };
}

/* ------------------------------------------------------------------ monotone pieces and mode count */

export interface Piece {
  lo: number;
  hi: number;
  loIn: boolean;
  hiIn: boolean;
  /** the value or the one-sided limit of f at lo and at hi (±Infinity allowed) */
  from: number;
  to: number;
  dir: 1 | -1;
}

function endValue(P: StudyPreset, x: number, closed: boolean, approach: 'right' | 'left'): number {
  if (x === -INF) return P.limMinus ?? NaN;
  if (x === INF) return P.limPlus ?? NaN;
  if (closed) return valueAt(P.id, x);
  const v = P.vertical.find((v) => v.x === x);
  const lim = v ? (approach === 'right' ? v.right : v.left) : null;
  if (lim === null) throw new Error(`study: ${P.id} has no limit data at the open end ${x}`);
  return lim;
}

/**
 * The domain cut where f′ changes sign: on each piece f is continuous and f′ has one sign inside, so f is strictly
 * monotone on it (5.7, with continuity at the closed ends). Neighbouring parts with the same sign are merged (x³).
 */
export function pieces(id: StudyId): Piece[] {
  const P = PRESETS[id];
  const out: Piece[] = [];
  for (const I of P.domain) {
    const cuts = P.d1Signs.cuts.map((c) => c.x).filter((x) => x > I.lo && x < I.hi);
    const ends = [I.lo, ...cuts, I.hi];
    const parts: { lo: number; hi: number; sign: Sign }[] = [];
    for (let i = 0; i + 1 < ends.length; i++) {
      const lo = ends[i];
      const hi = ends[i + 1];
      const mid = lo === -INF ? hi - 1 : hi === INF ? lo + 1 : (lo + hi) / 2;
      const s = signAt(P.d1Signs, mid);
      if (s !== '+' && s !== '-') throw new Error(`study: ${id} has no sign of f′ at ${mid}`);
      const last = parts[parts.length - 1];
      if (last && last.sign === s) last.hi = hi;
      else parts.push({ lo, hi, sign: s });
    }
    for (const [i, p] of parts.entries()) {
      const loIn = i > 0 || I.loIn;
      const hiIn = i < parts.length - 1 || I.hiIn;
      out.push({ lo: p.lo, hi: p.hi, loIn, hiIn, from: endValue(P, p.lo, loIn, 'right'), to: endValue(P, p.hi, hiIn, 'left'), dir: p.sign === '+' ? 1 : -1 });
    }
  }
  return out;
}

/** the solution of f(x) = k in a piece, or null when k is not in the piece's image */
export function solveInPiece(id: StudyId, pc: Piece, k: number): number | null {
  const f = PRESETS[id].f;
  if (pc.loIn && same(k, pc.from)) return pc.lo;
  if (pc.hiIn && same(k, pc.to)) return pc.hi;
  const low = Math.min(pc.from, pc.to);
  const high = Math.max(pc.from, pc.to);
  if (!(k > low && k < high) || same(k, low) || same(k, high)) return null;
  const g = (x: number) => f(x) - k;
  const sLo = Math.sign(pc.from - k);
  const sHi = Math.sign(pc.to - k);
  /** a point of the piece near its end where g has the sign of the end's value (or limit) minus k */
  const near = (end: number, closed: boolean, other: number, want: number, inward: 1 | -1): number => {
    if (closed) return end;
    if (!Number.isFinite(end)) {
      const ref = Number.isFinite(other) ? other : 0;
      for (let span = 1; span < 1e12; span *= 2) {
        const x = ref - inward * span;
        if (Math.sign(g(x)) === want) return x;
      }
    } else {
      for (let d = Number.isFinite(other) ? Math.abs(other - end) / 2 : 1; d > 1e-300; d /= 4) {
        const x = end + inward * d;
        if (Math.sign(g(x)) === want) return x;
      }
    }
    throw new Error(`study: ${id}: no bracket for k = ${k} near ${end}`);
  };
  const p = near(pc.lo, pc.loIn, pc.hi, sLo, 1);
  const q = near(pc.hi, pc.hiIn, pc.lo, sHi, -1);
  return bisect(g, p, q, 1e-12);
}

export interface CountResult {
  /** distinct solutions, sorted */
  xs: number[];
  /** per piece: its solution or null */
  per: (number | null)[];
  pieces: Piece[];
}

/** the solutions of f(x) = k: at most one per monotone piece, exactly one when k is in its image */
export function solveCount(id: StudyId, k: number): CountResult {
  const ps = pieces(id);
  const per = ps.map((pc) => solveInPiece(id, pc, k));
  const xs = [...new Set(per.filter((x): x is number => x !== null))].sort((a, b) => a - b);
  return { xs, per, pieces: ps };
}

/** the values a k slider snaps to: the local extremum values, where the count changes */
export function snapValues(id: StudyId): number[] {
  return PRESETS[id].critical.filter((c) => c.kind !== 'neither').map((c) => c.y);
}
