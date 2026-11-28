/**
 * MODEL SPECIFICATION
 *
 * System:        Cauchy's condensation test (lesson 3.5, משפט 3.5.1) on six series of positive decreasing terms:
 *                ∑1/n, ∑1/n², ∑1/n^p, ∑1/(n ln n), ∑1/(n (ln n)²), ∑1/(n (ln n)^p). The terms are cut into dyadic
 *                blocks [2ᵏ, 2ᵏ⁺¹) of 2ᵏ terms each. Per block: its sum Bₖ, the lower bound 2ᵏa_{2ᵏ⁺¹} and the upper
 *                bound 2ᵏa_{2ᵏ} (every term of the block lies between a_{2ᵏ⁺¹} and a_{2ᵏ}, since (aₙ) decreases).
 *                The condensed terms cₖ = 2ᵏa_{2ᵏ} and the partial sums Tₖ = ∑_{j≤k} cⱼ, beside the partial sums
 *                S_{2ᵏ⁺¹−1} and 2S_{2ᵏ} of the series, so that the chain S_{2ᵏ⁺¹−1} ≤ Tₖ ≤ 2S_{2ᵏ} of the proof can
 *                be read off.
 * Dynamics:      none. Finite sums of at most 2⁹ terms, by Kahan (compensated) summation.
 * Boundary:      the 1/n^p presets start at n = 1, with blocks k = 0, 1, 2, … (block 0 is {1}). The ln presets
 *                start at n = 2 (ln 1 = 0), with blocks k = 1, 2, … (block 1 is {2, 3}): the blocks still tile the
 *                series from its first term, and the condensed series starts at k = 1. Then Tₖ = ∑_{j=1}^{k} cⱼ,
 *                S_N = a₂ + … + a_N, and the chain S_{2ᵏ⁺¹−1} ≤ Tₖ ≤ 2S_{2ᵏ} holds in the same form (for j ≥ 2,
 *                cⱼ ≤ 2(a_{2ʲ⁻¹+1} + … + a_{2ʲ}); for j = 1, c₁ = 2a₂ = 2S₂).
 *                p is held as an integer number of hundredths on the grid P_MIN … P_MAX step P_STEP (0.50 … 3.00 by
 *                0.05), so p is always rational and the closed forms rest on the laws of rational powers (משפט
 *                1.7.8): 2ᵏ(2ᵏ)^{−p} = (2^{1−p})ᵏ, (k ln 2)^p = k^p (ln 2)^p. Real-exponent laws come only in 5.6.
 * Ignored:       exact arithmetic. aₙ is a double (Math.pow, Math.log); cₖ is computed as 2ᵏ·a(2ᵏ), a product by a
 *                power of 2 (exact in doubles), so the drawn rectangles and the sums agree with the terms. The closed
 *                forms (`condensedClosed`) are for text and tests. For an integer p, a(2ᵏ) = 2^{−kp} is exact, so
 *                every bound of the p presets is an exact power of 2 and `pow2Text` prints it as a fraction.
 * Valid when:    1 ≤ K ≤ 9 blocks and p in the grid. Every term is positive and (aₙ) is strictly decreasing from
 *                its first index (n^p and n (ln n)^p increase for p > 0, n ≥ 2).
 * Failure modes: none in range. This module is evidence, never proof: a window of K blocks says nothing about the
 *                tail of a series. Convergence comes from 3.5.1 and the geometric series, not from these numbers.
 */

export type CondId = 'harmonic' | 'p2' | 'p-real' | 'nlog' | 'nlog2' | 'nlog-real';

/** the p grid, in hundredths */
export const P_MIN = 50;
export const P_MAX = 300;
export const P_STEP = 5;

/** a p (real) snapped to the grid, in hundredths */
export function snapP(p: number): number {
  const h = Math.round((p * 100) / P_STEP) * P_STEP;
  return Math.max(P_MIN, Math.min(P_MAX, h));
}
/** the text of p from hundredths: 150 → "1.5", 200 → "2", 105 → "1.05" */
export const pText = (ph: number) => String(ph / 100);

export interface CondPreset {
  /** chip label (formula wrapped in LRI … PDI) */
  name: string;
  /** plain-text formula of aₙ, for the readout and the aria label */
  formula: (ph: number) => string;
  /** plain-text closed form of the condensed term cₖ = 2ᵏa_{2ᵏ} */
  condensedFormula: (ph: number) => string;
  /** the first index of the series */
  n0: 1 | 2;
  /** the first dyadic block: block k is [2ᵏ, 2ᵏ⁺¹) */
  k0: 0 | 1;
  /** the 1/n^p family or the 1/(n (ln n)^p) family */
  family: 'p' | 'log';
  /** the exponent, in hundredths, when fixed by the preset; null: the slider's p */
  fixedP: number | null;
}

export const PRESETS: Record<CondId, CondPreset> = {
  harmonic: {
    name: '⁦1/n⁩',
    formula: () => 'aₙ = 1/n',
    condensedFormula: () => '2ᵏ·(1/2ᵏ) = 1',
    n0: 1,
    k0: 0,
    family: 'p',
    fixedP: 100,
  },
  p2: {
    name: '⁦1/n²⁩',
    formula: () => 'aₙ = 1/n²',
    condensedFormula: () => '2ᵏ·(1/4ᵏ) = (1/2)ᵏ',
    n0: 1,
    k0: 0,
    family: 'p',
    fixedP: 200,
  },
  'p-real': {
    name: '⁦1/nᵖ⁩',
    formula: (ph) => `aₙ = 1/n^${pText(ph)}`,
    condensedFormula: (ph) => `2ᵏ·(2ᵏ)^(−${pText(ph)}) = (2^(1−${pText(ph)}))ᵏ`,
    n0: 1,
    k0: 0,
    family: 'p',
    fixedP: null,
  },
  nlog: {
    name: '⁦1/(n ln n)⁩',
    formula: () => 'aₙ = 1/(n ln n), n ≥ 2',
    condensedFormula: () => '2ᵏ·1/(2ᵏ·k ln 2) = 1/(k ln 2)',
    n0: 2,
    k0: 1,
    family: 'log',
    fixedP: 100,
  },
  nlog2: {
    name: '⁦1/(n (ln n)²)⁩',
    formula: () => 'aₙ = 1/(n (ln n)²), n ≥ 2',
    condensedFormula: () => '2ᵏ·1/(2ᵏ·(k ln 2)²) = 1/(k ln 2)²',
    n0: 2,
    k0: 1,
    family: 'log',
    fixedP: 200,
  },
  'nlog-real': {
    name: '⁦1/(n (ln n)ᵖ)⁩',
    formula: (ph) => `aₙ = 1/(n (ln n)^${pText(ph)}), n ≥ 2`,
    condensedFormula: (ph) => `2ᵏ·1/(2ᵏ·(k ln 2)^${pText(ph)}) = 1/(k ln 2)^${pText(ph)}`,
    n0: 2,
    k0: 1,
    family: 'log',
    fixedP: null,
  },
};

export const IDS = Object.keys(PRESETS) as CondId[];
export const isCondId = (v: unknown): v is CondId => typeof v === 'string' && (IDS as string[]).includes(v);

/** the exponent in hundredths that the preset uses, given the slider's value */
export const effectiveP = (id: CondId, ph: number) => PRESETS[id].fixedP ?? ph;

/** aₙ for n ≥ n0 (ph: p in hundredths) */
export function term(id: CondId, ph: number, n: number): number {
  const pr = PRESETS[id];
  const p = effectiveP(id, ph) / 100;
  if (pr.family === 'p') return p === 1 ? 1 / n : p === 2 ? 1 / (n * n) : Math.pow(n, -p);
  const l = Math.log(n);
  return 1 / (n * (p === 1 ? l : p === 2 ? l * l : Math.pow(l, p)));
}

/** a Kahan (compensated) accumulator */
export class Kahan {
  sum = 0;
  private c = 0;
  add(x: number) {
    const y = x - this.c;
    const t = this.sum + y;
    this.c = t - this.sum - y;
    this.sum = t;
  }
}

/** a(from) + … + a(to), compensated */
export function rangeSum(a: (n: number) => number, from: number, to: number): number {
  const k = new Kahan();
  for (let n = from; n <= to; n++) k.add(a(n));
  return k.sum;
}

/** cₖ = 2ᵏ·a(2ᵏ), computed from the term (multiplication by 2ᵏ is exact) */
export const condensed = (id: CondId, ph: number, k: number) => 2 ** k * term(id, ph, 2 ** k);

/** the closed form of cₖ: (2^{1−p})ᵏ, or 1/(k ln 2)^p (text and tests; the figure draws `condensed`) */
export function condensedClosed(id: CondId, ph: number, k: number): number {
  const p = effectiveP(id, ph) / 100;
  if (PRESETS[id].family === 'p') return Math.pow(2, k * (1 - p));
  return 1 / Math.pow(k * Math.LN2, p);
}

/** the ratio q = 2^{1−p} of the condensed series of the 1/n^p family (null for the ln family) */
export const condensedRatio = (id: CondId, ph: number): number | null =>
  PRESETS[id].family === 'p' ? Math.pow(2, 1 - effectiveP(id, ph) / 100) : null;

export interface Block {
  k: number;
  /** first and last n of the block: 2ᵏ and 2ᵏ⁺¹ − 1 */
  from: number;
  to: number;
  /** Bₖ = a(2ᵏ) + … + a(2ᵏ⁺¹ − 1) */
  sum: number;
  /** 2ᵏ a(2ᵏ⁺¹) */
  lower: number;
  /** 2ᵏ a(2ᵏ) = cₖ */
  upper: number;
}

export interface Row {
  k: number;
  /** S_{2ᵏ⁺¹−1}: the series summed through block k */
  S: number;
  /** Tₖ = c_{k0} + … + cₖ */
  T: number;
  /** 2S_{2ᵏ} */
  S2: number;
}

export interface Table {
  blocks: Block[];
  rows: Row[];
}

/** K blocks from the preset's first block k0: k = k0 … k0 + K − 1 */
export function table(id: CondId, ph: number, K: number): Table {
  const pr = PRESETS[id];
  const a = (n: number) => term(id, ph, n);
  const blocks: Block[] = [];
  const rows: Row[] = [];
  const S = new Kahan(); // running S_N
  const T = new Kahan();
  let n = pr.n0; // next n to add to S
  for (let k = pr.k0; k < pr.k0 + K; k++) {
    const from = 2 ** k;
    const to = 2 ** (k + 1) - 1;
    // S_{2ᵏ}: the sum up to n = 2ᵏ, the first term of this block
    while (n <= from) S.add(a(n++));
    const S2k = S.sum;
    while (n <= to) S.add(a(n++));
    T.add(condensed(id, ph, k));
    blocks.push({ k, from, to, sum: rangeSum(a, from, to), lower: 2 ** k * a(2 * from), upper: condensed(id, ph, k) });
    rows.push({ k, S: S.sum, T: T.sum, S2: 2 * S2k });
  }
  return { blocks, rows };
}

/** a text for 2^e (e an integer): "8", "1", "1/16"; null when it would be long */
export function pow2Text(e: number): string | null {
  if (!Number.isInteger(e) || Math.abs(e) > 30) return null;
  return e >= 0 ? String(2 ** e) : `1/${2 ** -e}`;
}

/**
 * Exact text of the block bounds and of Tₖ when p is an integer (1, 2, 3) in the 1/n^p family: then
 * lower = 2^{k−(k+1)p}, upper = 2^{k(1−p)}, and Tₖ = ∑_{j=0}^{k} 2^{−j(p−1)} = M/2^{k(p−1)} with M = ∑_{i=0}^{k} 2^{i(p−1)}.
 * null otherwise (the figure then prints a decimal).
 */
export function exactTexts(id: CondId, ph: number, k: number): { lower: string; upper: string; T: string } | null {
  const P = effectiveP(id, ph);
  if (PRESETS[id].family !== 'p' || P % 100 !== 0) return null;
  const p = P / 100;
  const lower = pow2Text(k - (k + 1) * p);
  const upper = pow2Text(k * (1 - p));
  let T: string;
  if (p === 1) T = String(k + 1);
  else {
    let M = 0;
    for (let i = 0; i <= k; i++) M += 2 ** (i * (p - 1));
    const D = 2 ** (k * (p - 1));
    T = D === 1 ? String(M) : `${M}/${D}`;
  }
  if (lower === null || upper === null) return null;
  return { lower, upper, T };
}
