/**
 * MODEL SPECIFICATION
 *
 * System:        series of real numbers ∑aₙ from a start index n₀ ∈ {0, 1, 2} (chapter 3, lessons 3.2–3.11) and
 *                infinite products ∏pₙ (3.11). For each preset: the terms aₙ, the partial sums
 *                S_N = a_{n₀} + … + a_N, block sums a_{n+1} + … + a_m (3.3.1), grouped partial sums (3.3.3), the
 *                ratio and root sequences a_{n+1}/aₙ and ⁿ√aₙ (3.6), the partial sums Bₙ of a Dirichlet factor
 *                (3.8.5), Cauchy-product coefficients cₙ = ∑_{k=0}^n a_k b_{n−k} (3.10.1) and partial products
 *                P_N = p_{n₀}⋯p_N (3.11.1).
 * Dynamics:      none. Every quantity is a finite sum or product of the first terms, evaluated in double
 *                precision; sums use Neumaier's compensated (Kahan–Babuška) summation, so the rounding error of
 *                S_N stays of order 1e-16 relative instead of growing with N.
 * Boundary:      N ≤ N_MAX = 200 (the figure's largest window). A sum is "exact" (`sum`, drawn as the limit line)
 *                only when the course proves its value, and `sumBy` names the result; a value that is known but
 *                not proved in chapters 0–3 (π²/6, e, (π − 1)/2, …) is only the text `known`, never a number the
 *                figure draws. Where a closed form of the remainder S − S_N exists (`rem`), the band test
 *                |S − S_N| < ε uses it, so a boundary case such as 1/(N + 1) = 1/10 is decided exactly.
 * Ignored:       nothing in the exact parts (the closed forms `rem`, the exact ratio/root limits, the Dirichlet
 *                bounds M, which are proved in the lessons and quoted in the comment beside each). The doubles of
 *                the window are for drawing and readouts.
 * Valid when:    n ≥ n₀; aₙ > 0 for the ratio and root sequences (`positive` presets only); both series indexed
 *                from 0 for a Cauchy product.
 * Failure modes: a window of N terms is evidence, never proof: S_200 of ∑1/n is about 5.9 and says nothing about
 *                divergence (3.2.5 does); the sup/inf of a_{n+1}/aₙ over a window is not its lim sup / lim inf
 *                (those are the exact fields `ratio`, `root`). n! and nⁿ overflow past n ≈ 170, so n!/nⁿ, xⁿ/n!
 *                are computed as products of small factors and their logarithms (`logA`), and their ratios by
 *                closed forms.
 */

export const N_MAX = 200;

export type Mode = 'sums' | 'cauchy' | 'group' | 'compare' | 'tests' | 'alternating' | 'dirichlet' | 'product' | 'products';
export const MODES: Mode[] = ['sums', 'cauchy', 'group', 'compare', 'tests', 'alternating', 'dirichlet', 'product', 'products'];
export const isMode = (v: unknown): v is Mode => typeof v === 'string' && (MODES as string[]).includes(v);

export type SeriesId =
  | 'geom-half'
  | 'geom-neg'
  | 'telescoping'
  | 'tele-2'
  | 'harmonic'
  | 'p-half'
  | 'p2'
  | 'alt-p2'
  | 'alt-harmonic'
  | 'grandi'
  | 'blocks'
  | 'fact-pow'
  | 'fact-pow2'
  | 'fact-pow3'
  | 'n2-half'
  | 'ratio-fails'
  | 'exp1'
  | 'exp2'
  | 'sin-n'
  | 'cos-2n'
  | 'abs-sin-n'
  | 'alt-nonmono'
  | 'sqrt-alt'
  | 'prod-tele'
  | 'prod-harm'
  | 'prod-half'
  | 'prod-sq';

/** an exact lim sup / lim inf of a sequence, proved in the lesson named in the comment beside it */
export interface Limits {
  sup: number;
  inf: number;
  supText: string;
  infText: string;
}

export interface SeriesPreset {
  /** 'product': the preset is ∏pₙ, `a` is pₙ − 1 and `factor` is pₙ */
  kind: 'series' | 'product';
  /** chip label: a formula wrapped in LRI … PDI so the RTL control panel does not reverse it */
  name: string;
  /** plain-text formula for the readout and the aria label */
  formula: string;
  /** the start index n₀ */
  start: number;
  /** the term aₙ (n ≥ start) */
  a: (n: number) => number;
  /** the factor pₙ (products only) */
  factor?: (n: number) => number;
  /** ln aₙ, for terms that overflow or underflow when computed directly (positive presets only) */
  logA?: (n: number) => number;
  /** the exact a_{n+1}/aₙ, where a closed form avoids dividing two tiny or huge numbers */
  ratioAt?: (n: number) => number;
  /**
   * The proved sum (series) or limit of P_N (products): a number, Infinity (S_N → ∞, or P_N → ∞), 0 for a product
   * that diverges to 0, or null when the course does not prove a value (or the series has none).
   */
  sum: number | null;
  sumText?: string;
  /** the result that proves `sum` or the behaviour (Hebrew) */
  sumBy?: string;
  /** the exact remainder S − S_N (or P − P_N), for presets with a finite proved sum */
  rem?: (N: number) => number;
  /** a proved index: |S − S_N| < ε for every N ≥ bandBound(ε) */
  bandBound?: (eps: number) => number;
  /** convergence status the course proves (true / false); for products, convergence to a nonzero limit */
  converges: boolean;
  /** a value that is known but not proved in the course: text only, never drawn */
  known?: string;
  /** every term > 0 (the ratio and root tests apply) */
  positive: boolean;
  /** exact lim sup / lim inf of a_{n+1}/aₙ and of ⁿ√aₙ (positive presets) */
  ratio?: Limits;
  root?: Limits;
  /** Dirichlet form aₙ = uₙ·vₙ: u monotone → 0, v with bounded partial sums |Bₙ| ≤ M (proved) */
  dirichlet?: { u: (n: number) => number; v: (n: number) => number; M: number; MText: string; vText: string };
}

const lim = (v: number, text: string): Limits => ({ sup: v, inf: v, supText: text, infText: text });

/** ∏_{k=1}^n (c·k/n) = cⁿ n!/nⁿ, as a product of factors near 1 so nothing overflows for n ≤ 200 */
function factPow(c: number, n: number): number {
  let p = 1;
  for (let k = 1; k <= n; k++) p *= (c * k) / n;
  return p;
}
function logFactPow(c: number, n: number): number {
  let s = 0;
  for (let k = 1; k <= n; k++) s += Math.log((c * k) / n);
  return s;
}
/** xⁿ/n! as ∏_{k=1}^n x/k */
function powOverFact(x: number, n: number): number {
  let p = 1;
  for (let k = 1; k <= n; k++) p *= x / k;
  return p;
}
function logPowOverFact(x: number, n: number): number {
  let s = 0;
  for (let k = 1; k <= n; k++) s += Math.log(x / k);
  return s;
}

/** the block k of the series of 3.3.5 that holds place n: k(k − 1) < n ≤ k(k + 1) */
export function blockOf(n: number): number {
  let k = Math.max(1, Math.floor((Math.sqrt(4 * n + 1) - 1) / 2));
  while (k * (k + 1) < n) k++;
  while (k > 1 && (k - 1) * k >= n) k--;
  return k;
}

const LN2 = Math.LN2;
const SIN_HALF = Math.sin(0.5);
const SIN_ONE = Math.sin(1);
const log2Ceil = (eps: number) => Math.ceil(Math.log2(1 / eps));

export const SERIES: Record<SeriesId, SeriesPreset> = {
  // S_N = 2 − 2^{−N}, so S − S_N = 2^{−N} (3.2.2).
  'geom-half': {
    kind: 'series',
    name: '⁦(1/2)ⁿ⁩',
    formula: 'aₙ = (1/2)ⁿ, n ≥ 0',
    start: 0,
    a: (n) => 0.5 ** n,
    sum: 2,
    sumText: '2',
    sumBy: 'טענה 3.2.2',
    rem: (N) => 0.5 ** N,
    // 2^{−N} ≤ ε/2 < ε once N ≥ log₂(1/ε) + 1
    bandBound: (e) => log2Ceil(e) + 1,
    converges: true,
    positive: true,
    ratio: lim(0.5, '1/2'),
    root: lim(0.5, '1/2'),
  },
  // S_N = (1 − (−1/2)^{N+1})/(3/2), so S − S_N = (2/3)(−1/2)^{N+1}, |S − S_N| = 2^{−N}/3 (3.2.2).
  'geom-neg': {
    kind: 'series',
    name: '⁦(−1/2)ⁿ⁩',
    formula: 'aₙ = (−1/2)ⁿ, n ≥ 0',
    start: 0,
    a: (n) => (-0.5) ** n,
    sum: 2 / 3,
    sumText: '2/3',
    sumBy: 'טענה 3.2.2',
    rem: (N) => (2 / 3) * (-0.5) ** (N + 1),
    bandBound: (e) => log2Ceil(e) + 1,
    converges: true,
    positive: false,
  },
  // S_N = 1 − 1/(N + 1) (3.2.3).
  telescoping: {
    kind: 'series',
    name: '⁦1/(n(n+1))⁩',
    formula: 'aₙ = 1/(n(n+1))',
    start: 1,
    a: (n) => 1 / (n * (n + 1)),
    sum: 1,
    sumText: '1',
    sumBy: 'טענה 3.2.3',
    rem: (N) => 1 / (N + 1),
    // 1/(N + 1) < ε once N ≥ 1/ε
    bandBound: (e) => Math.ceil(1 / e),
    converges: true,
    positive: true,
    // a_{n+1}/aₙ = n/(n + 2) → 1; ⁿ√aₙ → 1 by 2.8.3 and the sandwich 2.5.3
    ratio: lim(1, '1'),
    root: lim(1, '1'),
    ratioAt: (n) => n / (n + 2),
  },
  // 2/(n(n+1)) = 2(1/n − 1/(n+1)): S_N = 2 − 2/(N + 1) (3.2.3, 3.2.6). 1/n² ≤ 2/(n(n+1)) ⇔ n + 1 ≤ 2n.
  'tele-2': {
    kind: 'series',
    name: '⁦2/(n(n+1))⁩',
    formula: 'bₙ = 2/(n(n+1))',
    start: 1,
    a: (n) => 2 / (n * (n + 1)),
    sum: 2,
    sumText: '2',
    sumBy: 'טענה 3.2.3 וטענה 3.2.6',
    rem: (N) => 2 / (N + 1),
    bandBound: (e) => Math.ceil(2 / e),
    converges: true,
    positive: true,
    ratio: lim(1, '1'),
    root: lim(1, '1'),
    ratioAt: (n) => n / (n + 2),
  },
  harmonic: {
    kind: 'series',
    name: '⁦1/n⁩',
    formula: 'aₙ = 1/n',
    start: 1,
    a: (n) => 1 / n,
    sum: Infinity,
    sumText: '∞',
    sumBy: 'טענה 3.2.5',
    converges: false,
    positive: true,
    // n/(n + 1) → 1; ⁿ√(1/n) = 1/ⁿ√n → 1 (2.8.3)
    ratio: lim(1, '1'),
    root: lim(1, '1'),
    ratioAt: (n) => n / (n + 1),
  },
  'p-half': {
    kind: 'series',
    name: '⁦1/√n⁩',
    formula: 'bₙ = 1/√n',
    start: 1,
    a: (n) => 1 / Math.sqrt(n),
    sum: Infinity,
    sumText: '∞',
    sumBy: 'טענה 3.4.4',
    converges: false,
    positive: true,
    ratio: lim(1, '1'),
    root: lim(1, '1'),
  },
  p2: {
    kind: 'series',
    name: '⁦1/n²⁩',
    formula: 'aₙ = 1/n²',
    start: 1,
    a: (n) => 1 / (n * n),
    sum: null,
    sumBy: 'טענה 3.4.4',
    converges: true,
    known: 'π²/6',
    positive: true,
    ratio: lim(1, '1'),
    root: lim(1, '1'),
    ratioAt: (n) => (n / (n + 1)) ** 2,
  },
  'alt-p2': {
    kind: 'series',
    name: '⁦(−1)ⁿ⁺¹/n²⁩',
    formula: 'aₙ = (−1)ⁿ⁺¹/n²',
    start: 1,
    a: (n) => (n % 2 === 1 ? 1 : -1) / (n * n),
    sum: null,
    sumBy: 'משפט 3.7.1',
    converges: true,
    known: 'π²/12',
    positive: false,
  },
  // ln 2 by 3.7.5; |S − S_N| ≤ a_{N+1} = 1/(N + 1) by 3.7.2.
  'alt-harmonic': {
    kind: 'series',
    name: '⁦(−1)ⁿ⁺¹/n⁩',
    formula: 'aₙ = (−1)ⁿ⁺¹/n',
    start: 1,
    a: (n) => (n % 2 === 1 ? 1 : -1) / n,
    sum: LN2,
    sumText: 'ln 2',
    sumBy: 'מסקנה 3.7.5',
    bandBound: (e) => Math.ceil(1 / e),
    converges: true,
    positive: false,
    // Leibniz as Dirichlet: uₙ = 1/n, vₙ = (−1)ⁿ⁺¹, Bₙ ∈ {0, 1}
    dirichlet: { u: (n) => 1 / n, v: (n) => (n % 2 === 1 ? 1 : -1), M: 1, MText: '1', vText: '(−1)ⁿ⁺¹' },
  },
  grandi: {
    kind: 'series',
    name: '⁦1 − 1 + 1 − …⁩',
    formula: 'aₙ = (−1)ⁿ⁺¹',
    start: 1,
    a: (n) => (n % 2 === 1 ? 1 : -1),
    sum: null,
    sumBy: 'משפט 3.2.4',
    converges: false,
    positive: false,
  },
  // 3.3.5: block k = k copies of +1/k, then k copies of −1/k, at places k(k−1)+1 … k(k+1).
  // S_N ∈ [0, 1], S_{k(k+1)} = 0 and S_{k²} = 1, so S_N diverges while aₙ → 0.
  blocks: {
    kind: 'series',
    name: 'בלוקים ⁦±1/k⁩',
    formula: 'k פעמים +1/k, ואחר כך k פעמים −1/k',
    start: 1,
    a: (n) => {
      const k = blockOf(n);
      const j = n - k * (k - 1);
      return (j <= k ? 1 : -1) / k;
    },
    sum: null,
    sumBy: 'טענה 3.3.5',
    converges: false,
    positive: false,
  },
  // n!/nⁿ: a_{n+1}/aₙ = (n/(n+1))ⁿ = 1/(1 + 1/n)ⁿ → 1/e (2.7); the root has the same limit (3.6.4).
  'fact-pow': {
    kind: 'series',
    name: '⁦n!/nⁿ⁩',
    formula: 'aₙ = n!/nⁿ',
    start: 1,
    a: (n) => factPow(1, n),
    logA: (n) => logFactPow(1, n),
    ratioAt: (n) => (n / (n + 1)) ** n,
    sum: null,
    sumBy: 'משפט 3.6.1',
    converges: true,
    positive: true,
    ratio: lim(1 / Math.E, '1/e'),
    root: lim(1 / Math.E, '1/e'),
  },
  'fact-pow2': {
    kind: 'series',
    name: '⁦2ⁿn!/nⁿ⁩',
    formula: 'aₙ = 2ⁿ n!/nⁿ',
    start: 1,
    a: (n) => factPow(2, n),
    logA: (n) => logFactPow(2, n),
    ratioAt: (n) => 2 * (n / (n + 1)) ** n,
    sum: null,
    sumBy: 'משפט 3.6.1',
    converges: true,
    positive: true,
    ratio: lim(2 / Math.E, '2/e'),
    root: lim(2 / Math.E, '2/e'),
  },
  'fact-pow3': {
    kind: 'series',
    name: '⁦3ⁿn!/nⁿ⁩',
    formula: 'aₙ = 3ⁿ n!/nⁿ',
    start: 1,
    a: (n) => factPow(3, n),
    logA: (n) => logFactPow(3, n),
    ratioAt: (n) => 3 * (n / (n + 1)) ** n,
    sum: Infinity,
    sumText: '∞',
    sumBy: 'משפט 3.6.1',
    converges: false,
    positive: true,
    ratio: lim(3 / Math.E, '3/e'),
    root: lim(3 / Math.E, '3/e'),
  },
  // n²/2ⁿ: ratio (1 + 1/n)²/2 → 1/2, root (ⁿ√n)²/2 → 1/2 (2.8.3).
  'n2-half': {
    kind: 'series',
    name: '⁦n²/2ⁿ⁩',
    formula: 'aₙ = n²/2ⁿ',
    start: 1,
    a: (n) => (n * n) / 2 ** n,
    ratioAt: (n) => ((n + 1) / n) ** 2 / 2,
    sum: null,
    sumBy: 'משפט 3.6.1',
    converges: true,
    known: '6',
    positive: true,
    ratio: lim(0.5, '1/2'),
    root: lim(0.5, '1/2'),
  },
  // 3.6.4: aₙ = 2^{−n+(−1)ⁿ}. a_{n+1}/aₙ = 2^{−1−2(−1)ⁿ}: 2 for n odd, 1/8 for n even.
  // ⁿ√aₙ = 2^{−1+(−1)ⁿ/n} → 1/2. The sum is 1/3 + 2/3 = 1 (odd and even places are two geometric series).
  'ratio-fails': {
    kind: 'series',
    name: '⁦2^(−n+(−1)ⁿ)⁩',
    formula: 'aₙ = 2^(−n+(−1)ⁿ)',
    start: 1,
    a: (n) => 2 ** (-n + (n % 2 === 0 ? 1 : -1)),
    ratioAt: (n) => (n % 2 === 1 ? 2 : 1 / 8),
    sum: null,
    sumBy: 'משפט 3.6.2',
    converges: true,
    known: '1',
    positive: true,
    ratio: { sup: 2, inf: 1 / 8, supText: '2', infText: '1/8' },
    root: lim(0.5, '1/2'),
  },
  // 1/n!: 2.7 proves only e ≤ ∑1/k! ≤ 3; the value e is 3.10's optional exam example.
  exp1: {
    kind: 'series',
    name: '⁦1/n!⁩',
    formula: 'aₙ = 1/n!, n ≥ 0',
    start: 0,
    a: (n) => powOverFact(1, n),
    logA: (n) => logPowOverFact(1, n),
    ratioAt: (n) => 1 / (n + 1),
    sum: null,
    sumBy: 'משפט 3.6.1',
    converges: true,
    known: 'e',
    positive: true,
    ratio: lim(0, '0'),
    root: lim(0, '0'),
  },
  exp2: {
    kind: 'series',
    name: '⁦2ⁿ/n!⁩',
    formula: 'aₙ = 2ⁿ/n!, n ≥ 0',
    start: 0,
    a: (n) => powOverFact(2, n),
    logA: (n) => logPowOverFact(2, n),
    ratioAt: (n) => 2 / (n + 1),
    sum: null,
    sumBy: 'משפט 3.6.1',
    converges: true,
    known: 'e²',
    positive: true,
    ratio: lim(0, '0'),
    root: lim(0, '0'),
  },
  // 3.8.7: |∑_{k≤n} sin k| ≤ 1/sin(1/2) (product-to-sum), 1/n decreases to 0: Dirichlet 3.8.5.
  'sin-n': {
    kind: 'series',
    name: '⁦sin n / n⁩',
    formula: 'aₙ = sin(n)/n',
    start: 1,
    a: (n) => Math.sin(n) / n,
    sum: null,
    sumBy: 'טענה 3.8.7',
    converges: true,
    known: '(π − 1)/2',
    positive: false,
    dirichlet: { u: (n) => 1 / n, v: (n) => Math.sin(n), M: 1 / SIN_HALF, MText: '1/sin(1/2)', vText: 'sin n' },
  },
  // ∑_{k≤n} cos(2k) = (sin((2n+1)) − sin 1)/(2 sin 1), so |Bₙ| ≤ 1/sin 1.
  'cos-2n': {
    kind: 'series',
    name: '⁦cos(2n)/n⁩',
    formula: 'aₙ = cos(2n)/n',
    start: 1,
    a: (n) => Math.cos(2 * n) / n,
    sum: null,
    sumBy: 'טענה 3.8.7',
    converges: true,
    positive: false,
    dirichlet: { u: (n) => 1 / n, v: (n) => Math.cos(2 * n), M: 1 / SIN_ONE, MText: '1/sin 1', vText: 'cos 2n' },
  },
  'abs-sin-n': {
    kind: 'series',
    name: '⁦|sin n| / n⁩',
    formula: 'aₙ = |sin(n)|/n',
    start: 1,
    a: (n) => Math.abs(Math.sin(n)) / n,
    sum: Infinity,
    sumText: '∞',
    sumBy: 'טענה 3.8.7',
    converges: false,
    positive: true,
  },
  // 3.7.3: +1/k at n = 2k − 1, −1/k² at n = 2k. S_{2K} = H_K − ∑_{k≤K} 1/k² → ∞.
  'alt-nonmono': {
    kind: 'series',
    name: '⁦1 − 1 + 1/2 − 1/4 + …⁩',
    formula: 'a₂ₖ₋₁ = 1/k, a₂ₖ = −1/k²',
    start: 1,
    a: (n) => (n % 2 === 1 ? 2 / (n + 1) : -4 / (n * n)),
    sum: Infinity,
    sumText: '∞',
    sumBy: 'טענה 3.7.3',
    converges: false,
    positive: false,
  },
  // Leibniz (3.7.1); its Cauchy square diverges (3.10.5).
  'sqrt-alt': {
    kind: 'series',
    name: '⁦(−1)ⁿ/√(n+1)⁩',
    formula: 'aₙ = (−1)ⁿ/√(n+1), n ≥ 0',
    start: 0,
    a: (n) => (n % 2 === 0 ? 1 : -1) / Math.sqrt(n + 1),
    sum: null,
    sumBy: 'משפט 3.7.1',
    converges: true,
    positive: false,
  },
  // ∏_{n=2}^N (1 − 1/n²) = ∏ (n−1)(n+1)/n² = (N + 1)/(2N), so P − P_N = −1/(2N) (3.11.2).
  'prod-tele': {
    kind: 'product',
    name: '⁦∏(1 − 1/n²)⁩',
    formula: 'pₙ = 1 − 1/n², n ≥ 2',
    start: 2,
    a: (n) => -1 / (n * n),
    factor: (n) => 1 - 1 / (n * n),
    sum: 0.5,
    sumText: '1/2',
    sumBy: 'טענה 3.11.2',
    rem: (N) => -1 / (2 * N),
    // 1/(2N) < ε once N > 1/(2ε)
    bandBound: (e) => Math.floor(1 / (2 * e)) + 1,
    converges: true,
    positive: false,
  },
  // ∏_{n=1}^N (1 + 1/n) = N + 1 → ∞ (3.11.2).
  'prod-harm': {
    kind: 'product',
    name: '⁦∏(1 + 1/n)⁩',
    formula: 'pₙ = 1 + 1/n',
    start: 1,
    a: (n) => 1 / n,
    factor: (n) => 1 + 1 / n,
    sum: Infinity,
    sumText: '∞',
    sumBy: 'טענה 3.11.2',
    converges: false,
    positive: true,
  },
  // ∏_{n=2}^N (1 − 1/n) = 1/N → 0: diverges to 0 (3.11.2).
  'prod-half': {
    kind: 'product',
    name: '⁦∏(1 − 1/n)⁩',
    formula: 'pₙ = 1 − 1/n, n ≥ 2',
    start: 2,
    a: (n) => -1 / n,
    factor: (n) => 1 - 1 / n,
    sum: 0,
    sumText: '0',
    sumBy: 'טענה 3.11.2',
    converges: false,
    positive: false,
  },
  // ∑1/n² converges, so ∏(1 + 1/n²) converges (3.11.4); its value is not proved here.
  'prod-sq': {
    kind: 'product',
    name: '⁦∏(1 + 1/n²)⁩',
    formula: 'pₙ = 1 + 1/n²',
    start: 1,
    a: (n) => 1 / (n * n),
    factor: (n) => 1 + 1 / (n * n),
    sum: null,
    sumBy: 'משפט 3.11.4',
    converges: true,
    positive: true,
  },
};

export const SERIES_IDS = Object.keys(SERIES) as SeriesId[];
export const isSeriesId = (v: unknown): v is SeriesId => typeof v === 'string' && (SERIES_IDS as string[]).includes(v);

/** the default preset (and second preset) of each mode */
export const DEFAULT_PRESET: Record<Mode, SeriesId> = {
  sums: 'geom-half',
  cauchy: 'harmonic',
  group: 'grandi',
  compare: 'p2',
  tests: 'fact-pow',
  alternating: 'alt-harmonic',
  dirichlet: 'sin-n',
  product: 'geom-half',
  products: 'prod-tele',
};
export const DEFAULT_PRESET2: Partial<Record<Mode, SeriesId>> = { compare: 'tele-2', product: 'geom-half' };

/** whether a preset can be shown in a mode (the wrapper fails the build otherwise) */
export function fitsMode(mode: Mode, id: SeriesId): boolean {
  const p = SERIES[id];
  if (mode === 'products') return p.kind === 'product';
  if (p.kind === 'product') return false;
  if (mode === 'tests') return p.positive && !!p.ratio && !!p.root;
  if (mode === 'compare') return p.positive;
  if (mode === 'dirichlet') return !!p.dirichlet;
  if (mode === 'product') return p.start === 0;
  return true;
}

/**
 * Pairs (a, b) with 0 ≤ aₙ ≤ bₙ for every n ≥ 1, proved: 1/n² ≤ 2/(n(n+1)) (n + 1 ≤ 2n), 1/(n(n+1)) ≤ 1/n²,
 * 1/n ≤ 1/√n (√n ≤ n). `converges`: the comparison test 3.4.2 proves ∑a converges; otherwise it proves ∑b = ∞.
 */
export const DOMINATED: { a: SeriesId; b: SeriesId; converges: boolean }[] = [
  { a: 'p2', b: 'tele-2', converges: true },
  { a: 'telescoping', b: 'p2', converges: true },
  { a: 'harmonic', b: 'p-half', converges: false },
];

/* ---------- sums ---------- */

/** Neumaier's compensated running sum: out[i] = x₀ + … + xᵢ */
export function compensatedRunning(xs: number[]): number[] {
  const out: number[] = new Array(xs.length);
  let s = 0;
  let c = 0;
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    const t = s + x;
    c += Math.abs(s) >= Math.abs(x) ? s - t + x : x - t + s;
    s = t;
    out[i] = s + c;
  }
  return out;
}

/** compensated sum of a list */
export function compensatedSum(xs: number[]): number {
  return xs.length === 0 ? 0 : compensatedRunning(xs)[xs.length - 1];
}

/** the terms a_start … a_N, indexed by n (entries below `start` are NaN) */
export function termsOf(id: SeriesId, N: number): number[] {
  const p = SERIES[id];
  const out: number[] = new Array(N + 1).fill(NaN);
  for (let n = p.start; n <= N; n++) out[n] = p.a(n);
  return out;
}

/** S_n for n = start … N, indexed by n (entries below `start` are NaN) */
export function partialSums(id: SeriesId, N: number): number[] {
  const p = SERIES[id];
  const xs: number[] = [];
  for (let n = p.start; n <= N; n++) xs.push(p.a(n));
  const run = compensatedRunning(xs);
  const out: number[] = new Array(N + 1).fill(NaN);
  for (let n = p.start; n <= N; n++) out[n] = run[n - p.start];
  return out;
}

/** S − S_N: the closed form where the preset has one, otherwise the proved sum minus the computed S_N */
export function remainder(id: SeriesId, N: number): number | null {
  const p = SERIES[id];
  if (p.sum === null || !Number.isFinite(p.sum)) return null;
  if (p.rem) return p.rem(N);
  if (p.kind === 'product') return p.sum - partialProducts(id, N)[N];
  return p.sum - partialSums(id, N)[N];
}

/**
 * The last place N ≥ start with |S − S_N| ≥ ε (start − 1: none), for a preset with a finite proved sum; null
 * otherwise. Exact: it scans start … bandBound(ε), beyond which the preset proves |S − S_N| < ε.
 */
export function lastOutside(id: SeriesId, eps: number): number | null {
  const p = SERIES[id];
  if (p.sum === null || !Number.isFinite(p.sum) || !p.bandBound) return null;
  const B = p.bandBound(eps);
  let last = p.start - 1;
  if (p.kind === 'product') {
    const P = partialProducts(id, Math.max(B, p.start));
    for (let N = p.start; N <= B; N++) if (Math.abs(p.rem ? p.rem(N) : p.sum - P[N]) >= eps) last = N;
    return last;
  }
  const S = partialSums(id, Math.max(B, p.start));
  for (let N = p.start; N <= B; N++) if (Math.abs(p.rem ? p.rem(N) : p.sum - S[N]) >= eps) last = N;
  return last;
}

/** a_{n+1} + … + a_m (n < m), summed directly (not S_m − S_n) */
export function blockSum(id: SeriesId, n: number, m: number): number {
  const p = SERIES[id];
  const xs: number[] = [];
  for (let k = Math.max(n + 1, p.start); k <= m; k++) xs.push(p.a(k));
  return compensatedSum(xs);
}

/** max over n < k ≤ m of |a_{n+1} + … + a_k|: the worst block of the window that starts after n */
export function worstBlock(id: SeriesId, n: number, m: number): number {
  const p = SERIES[id];
  const xs: number[] = [];
  for (let k = Math.max(n + 1, p.start); k <= m; k++) xs.push(p.a(k));
  let w = 0;
  for (const v of compensatedRunning(xs)) w = Math.max(w, Math.abs(v));
  return w;
}

/* ---------- grouping (3.3.3, 3.3.4) ---------- */

/**
 * The last index of each group, up to N. g ≥ 1: groups of g consecutive terms from the start; g = 0: maximal runs
 * of terms of one sign. A last group cut by N is not listed (its end is past the window).
 */
export function groupEnds(id: SeriesId, N: number, g: number): number[] {
  const p = SERIES[id];
  const ends: number[] = [];
  if (g >= 1) {
    for (let e = p.start + g - 1; e <= N; e += g) ends.push(e);
    return ends;
  }
  const sign = (n: number) => Math.sign(p.a(n));
  for (let n = p.start; n <= N; n++) if (sign(n) !== sign(n + 1)) ends.push(n);
  return ends;
}

/** the grouped terms: sums of the groups ending at `ends` (3.3.3: their partial sums are S at the ends) */
export function groupedTerms(id: SeriesId, ends: number[]): number[] {
  const p = SERIES[id];
  const out: number[] = [];
  let from = p.start;
  for (const e of ends) {
    const xs: number[] = [];
    for (let k = from; k <= e; k++) xs.push(p.a(k));
    out.push(compensatedSum(xs));
    from = e + 1;
  }
  return out;
}

/* ---------- ratio and root (3.6) ---------- */

/** a_{n+1}/aₙ for n = start … N − 1, indexed by n (NaN elsewhere); positive presets */
export function ratioSeq(id: SeriesId, N: number): number[] {
  const p = SERIES[id];
  const out: number[] = new Array(N + 1).fill(NaN);
  for (let n = p.start; n < N; n++) out[n] = p.ratioAt ? p.ratioAt(n) : p.a(n + 1) / p.a(n);
  return out;
}

/** ⁿ√aₙ for n = max(1, start) … N, indexed by n (NaN elsewhere); positive presets */
export function rootSeq(id: SeriesId, N: number): number[] {
  const p = SERIES[id];
  const out: number[] = new Array(N + 1).fill(NaN);
  for (let n = Math.max(1, p.start); n <= N; n++) out[n] = p.logA ? Math.exp(p.logA(n) / n) : p.a(n) ** (1 / n);
  return out;
}

/**
 * sup and inf of the entries from..to of a sequence (NaN entries skipped): the tail's sup/inf **over a window**,
 * evidence about lim sup / lim inf and never their value.
 */
export function windowSupInf(xs: number[], from: number, to: number): { sup: number; inf: number } {
  let sup = -Infinity;
  let inf = Infinity;
  for (let n = Math.max(0, from); n <= Math.min(to, xs.length - 1); n++) {
    const v = xs[n];
    if (Number.isNaN(v)) continue;
    if (v > sup) sup = v;
    if (v < inf) inf = v;
  }
  return { sup, inf };
}

/* ---------- Dirichlet (3.8) ---------- */

/** Bₙ = v₁ + … + vₙ of the preset's Dirichlet factor, n = start … N, indexed by n */
export function dirichletB(id: SeriesId, N: number): number[] {
  const d = SERIES[id].dirichlet;
  const p = SERIES[id];
  const out: number[] = new Array(N + 1).fill(NaN);
  if (!d) return out;
  const xs: number[] = [];
  for (let n = p.start; n <= N; n++) xs.push(d.v(n));
  const run = compensatedRunning(xs);
  for (let n = p.start; n <= N; n++) out[n] = run[n - p.start];
  return out;
}

/** partial sums of ∑|aₙ| */
export function absPartialSums(id: SeriesId, N: number): number[] {
  const p = SERIES[id];
  const xs: number[] = [];
  for (let n = p.start; n <= N; n++) xs.push(Math.abs(p.a(n)));
  const run = compensatedRunning(xs);
  const out: number[] = new Array(N + 1).fill(NaN);
  for (let n = p.start; n <= N; n++) out[n] = run[n - p.start];
  return out;
}

/* ---------- Cauchy product (3.10) ---------- */

/** cₙ = ∑_{k=0}^n a_k b_{n−k}, n = 0 … N, for two series indexed from 0 */
export function cauchyCoeffs(idA: SeriesId, idB: SeriesId, N: number): number[] {
  const a = SERIES[idA].a;
  const b = SERIES[idB].a;
  const A = Array.from({ length: N + 1 }, (_, k) => a(k));
  const B = Array.from({ length: N + 1 }, (_, k) => b(k));
  const out: number[] = [];
  for (let n = 0; n <= N; n++) {
    const xs: number[] = [];
    for (let k = 0; k <= n; k++) xs.push(A[k] * B[n - k]);
    out.push(compensatedSum(xs));
  }
  return out;
}

/** the table a_k b_l, k, l = 0 … G (rows k, columns l) */
export function productGrid(idA: SeriesId, idB: SeriesId, G: number): number[][] {
  const a = SERIES[idA].a;
  const b = SERIES[idB].a;
  return Array.from({ length: G + 1 }, (_, k) => Array.from({ length: G + 1 }, (_, l) => a(k) * b(l)));
}

/** A·B when both sums are proved and finite (the line the Cauchy product's partial sums approach, 3.10.3) */
export function productOfSums(idA: SeriesId, idB: SeriesId): number | null {
  const A = SERIES[idA].sum;
  const B = SERIES[idB].sum;
  if (A === null || B === null || !Number.isFinite(A) || !Number.isFinite(B)) return null;
  return A * B;
}

/* ---------- infinite products (3.11) ---------- */

/** P_N = p_start ⋯ p_N, indexed by N (NaN below start) */
export function partialProducts(id: SeriesId, N: number): number[] {
  const p = SERIES[id];
  const out: number[] = new Array(N + 1).fill(NaN);
  const f = p.factor ?? ((n: number) => 1 + p.a(n));
  let P = 1;
  for (let n = p.start; n <= N; n++) {
    P *= f(n);
    out[n] = P;
  }
  return out;
}

/* ---------- ε and text ---------- */

export const EPS_LADDER = [0.5, 0.3, 0.2, 0.1, 0.05, 0.02, 0.01];

/** the ladder index of the ε closest to v */
export function epsIndex(v: number): number {
  let best = 0;
  EPS_LADDER.forEach((e, i) => {
    if (Math.abs(e - v) < Math.abs(EPS_LADDER[best] - v)) best = i;
  });
  return best;
}

const SUPER: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };

/**
 * A readout number: 6 significant digits and a typographic minus; outside [10⁻⁴, 10⁷) the form m·10ᵏ (4 digits);
 * ∞ for an infinite value.
 */
export function fmt(x: number): string {
  if (Number.isNaN(x)) return '—';
  if (!Number.isFinite(x)) return x > 0 ? '∞' : '−∞';
  if (x === 0) return '0';
  const ax = Math.abs(x);
  if (ax >= 1e-4 && ax < 1e7) return String(Number(x.toPrecision(6))).replace('-', '−');
  const [m, e] = x.toExponential(3).split('e');
  const mant = String(Number(m)).replace('-', '−');
  const exp = String(Number(e)).split('').map((ch) => SUPER[ch] ?? ch).join('');
  return `${mant}·10${exp}`;
}
