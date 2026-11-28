/**
 * MODEL SPECIFICATION
 *
 * System:        rearrangements (הגדרה 3.9.1) of three alternating series aₙ = (−1)ⁿ⁺¹ bₙ, n ≥ 1, whose positive terms
 *                sit at the odd places and negative terms at the even places:
 *                  alt-harmonic  bₙ = 1/n    (converges conditionally; sum ln 2, מסקנה 3.7.5)
 *                  alt-sqrt      bₙ = 1/√n   (converges conditionally, 3.7.1; its sum has no closed form here)
 *                  abs-conv      bₙ = 1/n²   (converges absolutely; its sum is π²/12, which the course does **not**
 *                                             prove: it is never shown as an exact value, see `REFERENCE`)
 *                An order is built term by term as an explicit sequence of natural indices σ(1), σ(2), …: the k-th
 *                positive term used is always the k-th positive term of the series (index 2k − 1) and the k-th
 *                negative term used is the k-th negative one (index 2k). So every order here is a prefix of an
 *                injection ℕ → ℕ, and the positive (negative) indices it has used are exactly 1, 3, …, 2J − 1
 *                (2, 4, …, 2K): no index below either frontier is ever skipped.
 * Dynamics:      the orders (`Mode`):
 *                  natural   σ(n) = n.
 *                  two-one   two positive terms, then one negative (טענה 3.9.5); for alt-harmonic its sum is
 *                            (3/2) ln 2.
 *                  blocks    p positive terms, then q negative ones (two-one is p = 2, q = 1).
 *                  greedy    the construction of משפט רימן 3.9.4 for a target:
 *                              L (a real number): the next term is positive iff the current partial sum S ≤ L;
 *                              'inf':  positive terms until S > 1, one negative; until S > 2, one negative; …
 *                              '-inf': negative terms until S < −1, one positive; until S < −2, one positive; …
 *                              'osc':  positive terms until S > hi, negative until S < lo, and again (a
 *                                      rearrangement whose partial sums have no limit, the end of 3.9.4).
 *                Partial sums are accumulated by Kahan summation.
 * Boundary:      a run has N terms (1 ≤ N ≤ N_MAX). S₀ = 0.
 * Ignored:       nothing in the order: the indices are exact integers. The partial sums are doubles (Kahan, error
 *                ~1e-16 relative per step), so a comparison S ≤ L that is decided by less than ~1e-15 may go either
 *                way; no preset or test depends on such a tie.
 * Valid when:    N ≤ N_MAX. The exact sums returned by `knownLimit` are only those the course proves: ln 2
 *                (alt-harmonic, natural, 3.7.5), (3/2) ln 2 (alt-harmonic, two-one, 3.9.5), the target L of a greedy
 *                run on a conditionally convergent series (3.9.4), and, only when the caller opts in, ln 2 + ½ ln(p/q)
 *                for alt-harmonic in blocks p:q (the 3.9.5 computation with H_n = ln n + γ + o(1), 3.7.4).
 * Failure modes: a finite run is evidence, never a proof: N terms say nothing about the terms after them. In
 *                particular, for abs-conv the greedy construction **cannot** reach a target L ≠ the sum: its positive
 *                terms have a finite sum (טענה 3.8.3), so from some step on it takes terms of one sign only and never
 *                uses the other sign's terms again; the result is not a rearrangement (σ is not onto). `stuckAt`
 *                reports the first step from which this is **certain**, by a proved bound on the remaining terms
 *                (`posTail`, `negTail`: comparison 3.4.2 with a telescoping series 3.2.3), never by watching the run.
 *                The overshoot bound (`overshoot`) is exact: if S_n > L then S_n − L ≤ the last positive term used,
 *                and if S_n ≤ L then L − S_n < the last negative term used (in absolute value), whenever that term
 *                exists; it does not say the run has converged.
 */

export type PresetId = 'alt-harmonic' | 'alt-sqrt' | 'abs-conv';
export type Mode = 'natural' | 'greedy' | 'two-one' | 'blocks';
export type Target = number | 'inf' | '-inf' | 'osc';

export const N_MAX = 2000;

export interface Preset {
  /** chip label; math wrapped in LRI … PDI so the RTL panel does not reverse it */
  name: string;
  /** plain-text formula of the series in its natural order */
  formula: string;
  /** bₙ = |aₙ| */
  b: (n: number) => number;
  /** the text of bₙ: "1/17", "1/√17", "1/17²" */
  bText: (n: number) => string;
  /** ∑|aₙ| < ∞ */
  absolute: boolean;
  /**
   * A proved upper bound on the sum of the positive terms not yet used, after the first J of them (Infinity when
   * that sum is infinite). abs-conv: ∑_{j>J} 1/(2j−1)² ≤ ½ ∑_{j>J} (1/(2j−3) − 1/(2j−1)) = 1/(2(2J − 1)) for J ≥ 1
   * (since (2j−1)² ≥ (2j−3)(2j−1)), and 1 + ½ = 3/2 for J = 0.
   */
  posTail: (J: number) => number;
  /**
   * The same for the negative terms after the first K of them. abs-conv: ∑_{k>K} 1/(4k²) < ¼ ∑_{k>K} (1/(k−1) − 1/k)
   * = 1/(4K) for K ≥ 1, and ¼(1 + 1) = ½ for K = 0.
   */
  negTail: (K: number) => number;
}

export const PRESETS: Record<PresetId, Preset> = {
  'alt-harmonic': {
    name: '⁦1 − 1/2 + 1/3 − …⁩',
    formula: '1 − 1/2 + 1/3 − 1/4 + …',
    b: (n) => 1 / n,
    bText: (n) => `1/${n}`,
    absolute: false,
    // ∑ 1/(2j − 1) ≥ ½ ∑ 1/j = ∞ (3.2.5, 3.4.2); ∑ 1/(2k) = ½ ∑ 1/k = ∞
    posTail: () => Infinity,
    negTail: () => Infinity,
  },
  'alt-sqrt': {
    name: '⁦1 − 1/√2 + 1/√3 − …⁩',
    formula: '1 − 1/√2 + 1/√3 − 1/√4 + …',
    b: (n) => 1 / Math.sqrt(n),
    bText: (n) => `1/√${n}`,
    absolute: false,
    // 1/√m ≥ 1/m, so both halves diverge as the harmonic ones do
    posTail: () => Infinity,
    negTail: () => Infinity,
  },
  'abs-conv': {
    name: '⁦1 − 1/2² + 1/3² − …⁩',
    formula: '1 − 1/2² + 1/3² − 1/4² + …',
    b: (n) => 1 / (n * n),
    bText: (n) => `1/${n}²`,
    absolute: true,
    posTail: (J) => (J === 0 ? 1.5 : 1 / (2 * (2 * J - 1))),
    negTail: (K) => (K === 0 ? 0.5 : 1 / (4 * K)),
  },
};

export const PRESET_IDS = Object.keys(PRESETS) as PresetId[];
export const MODES: Mode[] = ['natural', 'greedy', 'two-one', 'blocks'];

/** aₙ in the natural order */
export const term = (id: PresetId, n: number) => (n % 2 === 1 ? 1 : -1) * PRESETS[id].b(n);
/** the signed text of aₙ: "+1/17", "−1/18" */
export const termText = (id: PresetId, n: number) => `${n % 2 === 1 ? '+' : '−'}${PRESETS[id].bText(n)}`;

/**
 * The sum of abs-conv in its natural order, as a computed reference, never as an exact value: S_M with M = 20000
 * (Kahan), within b_{M+1} = 1/20001² < 2.5·10⁻⁹ of the sum by מסקנה 3.7.2. Every rearrangement has this sum (3.9.3).
 */
export const REFERENCE: Partial<Record<PresetId, { value: number; error: number }>> = {
  'abs-conv': (() => {
    const M = 20000;
    let s = 0;
    let c = 0;
    for (let n = 1; n <= M; n++) {
      const y = term('abs-conv', n) - c;
      const t = s + y;
      c = t - s - y;
      s = t;
    }
    return { value: s, error: PRESETS['abs-conv'].b(M + 1) };
  })(),
};

export interface Options {
  /** greedy only; default 1 */
  target?: Target;
  /** blocks only: positives per block, negatives per block (1 … 9); default 2 and 1 */
  p?: number;
  q?: number;
  /** greedy 'osc' levels; default 0 and 1 */
  lo?: number;
  hi?: number;
  /**
   * greedy only: continue the run, undrawn, up to this step to find `stuckAt` (≤ HORIZON_MAX). Default 0: only the
   * N drawn steps are examined.
   */
  horizon?: number;
}

export const HORIZON_MAX = 200_000;

export interface Run {
  /** σ(1), …, σ(N): natural indices, in the order used */
  order: number[];
  /** a_{σ(n)} */
  terms: number[];
  /** sums[n] = S_n for n = 0 … N (sums[0] = 0) */
  sums: number[];
  /** positive (negative) terms used: the indices 1, 3, …, 2J − 1 and 2, 4, …, 2K */
  J: number;
  K: number;
  /** the natural index of the (N+1)-th term, as the same rule would choose it */
  next: number;
  /**
   * greedy only: the first n (0 ≤ n ≤ max(N, horizon)) from which the rule is certain to take terms of one sign
   * forever (a proved bound on the remaining terms of that sign cannot reach the level); null when not certain by
   * then. It may exceed N: the run is then certainly stuck after the drawn window.
   */
  stuckAt: number | null;
  /** the sign it is then stuck on */
  stuckSign: 1 | -1 | null;
  /** greedy, numeric target: the steps n at which S crossed L (S_{n−1} ≤ L < S_n or S_{n−1} > L ≥ S_n) */
  crossings: number[];
  /** greedy 'inf' / '-inf': the level the run is heading for after step N (1, 2, 3, …) */
  level: number;
}

/** Kahan accumulator */
function kahan() {
  let s = 0;
  let c = 0;
  return {
    add(x: number) {
      const y = x - c;
      const t = s + y;
      c = t - s - y;
      s = t;
      return s;
    },
  };
}

const clampInt = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)));

/**
 * Build the first N terms of the order `mode` on the preset `id`. Pure; O(N).
 */
export function rearrange(id: PresetId, mode: Mode, N: number, o: Options = {}): Run {
  const P = PRESETS[id];
  const n = clampInt(N, 0, N_MAX);
  const p = clampInt(o.p ?? 2, 1, 9);
  const q = clampInt(o.q ?? 1, 1, 9);
  const target: Target = o.target ?? 1;
  const lo = o.lo ?? 0;
  const hi = o.hi ?? 1;

  const order: number[] = [];
  const terms: number[] = [];
  const sums: number[] = [0];
  const crossings: number[] = [];
  const acc = kahan();
  let J = 0;
  let K = 0;
  let S = 0;
  let level = 1;
  let up = true;
  let stuckAt: number | null = null;
  let stuckSign: 1 | -1 | null = null;

  /** the sign of the next term (and the state change it implies, applied only when `commit`) */
  const nextSign = (step: number, commit: boolean): 1 | -1 => {
    if (mode === 'natural') return step % 2 === 1 ? 1 : -1;
    if (mode === 'two-one' || mode === 'blocks') {
      const pp = mode === 'two-one' ? 2 : p;
      const qq = mode === 'two-one' ? 1 : q;
      return (step - 1) % (pp + qq) < pp ? 1 : -1;
    }
    // greedy
    if (typeof target === 'number') return S <= target ? 1 : -1;
    if (target === 'inf') {
      if (S > level) {
        if (commit) level++;
        return -1;
      }
      return 1;
    }
    if (target === '-inf') {
      if (S < -level) {
        if (commit) level++;
        return 1;
      }
      return -1;
    }
    // 'osc'
    if (up && S > hi) {
      if (commit) up = false;
      return -1;
    }
    if (!up && S < lo) {
      if (commit) up = true;
      return 1;
    }
    return up ? 1 : -1;
  };

  /** the stuck certificate at the current state (greedy only) */
  const certify = (): 1 | -1 | null => {
    if (mode !== 'greedy') return null;
    const PT = P.posTail(J);
    const NT = P.negTail(K);
    if (typeof target === 'number') {
      if (S <= target && S + PT <= target) return 1;
      if (S > target && S - NT > target) return -1;
      return null;
    }
    if (target === 'inf') return S <= level && S + PT <= level ? 1 : null;
    if (target === '-inf') return S >= -level && S - NT >= -level ? -1 : null;
    if (up) return S <= hi && S + PT <= hi ? 1 : null;
    return S >= lo && S - NT >= lo ? -1 : null;
  };

  const check = (step: number) => {
    if (stuckAt !== null) return;
    const c = certify();
    if (c !== null) {
      stuckAt = step;
      stuckSign = c;
    }
  };

  check(0);
  let next = 0;
  let JN = 0;
  let KN = 0;
  let levelN = 1;
  // beyond N the run continues (state only, nothing recorded) up to the horizon, to find the step at which it is
  // certainly stuck even when that step is not drawn
  // (only when some tail is finite: with both tails infinite the certificate can never hold)
  const certifiable = Number.isFinite(P.posTail(0)) || Number.isFinite(P.negTail(0));
  const horizon = mode === 'greedy' && certifiable ? Math.max(n, clampInt(o.horizon ?? 0, 0, HORIZON_MAX)) : n;
  for (let step = 1; step <= horizon + 1; step++) {
    if (step === n + 1) {
      const ns = nextSign(step, false);
      next = ns === 1 ? 2 * (J + 1) - 1 : 2 * (K + 1);
      JN = J;
      KN = K;
      levelN = level;
      if (step > horizon || stuckAt !== null) break;
    }
    if (step > horizon) break;
    const sign = nextSign(step, true);
    const idx = sign === 1 ? 2 * ++J - 1 : 2 * ++K;
    const a = sign * P.b(idx);
    const before = S;
    S = acc.add(a);
    if (step <= n) {
      order.push(idx);
      terms.push(a);
      sums.push(S);
      if (mode === 'greedy' && typeof target === 'number' && before <= target !== S <= target) crossings.push(step);
    }
    check(step);
  }
  return { order, terms, sums, J: JN, K: KN, next, stuckAt, stuckSign, crossings, level: levelN };
}

/**
 * The exact overshoot bound of the greedy construction at step n (numeric target L): S_n − L ≤ (last positive term
 * used) when S_n > L, and L − S_n < |last negative term used| when S_n ≤ L. Null when that term does not exist yet
 * (the run has not crossed L from that side). Proof: let m ≤ n be the last step with a term of the needed sign; the
 * rule took it because S_{m−1} was on the other side of L, and every term after it has the other sign and moves S
 * back towards L without crossing it.
 */
export function overshoot(run: Run, L: number, n = run.terms.length): number | null {
  const S = run.sums[n];
  const want = S > L ? 1 : -1;
  for (let m = n; m >= 1; m--) if (Math.sign(run.terms[m - 1]) === want) return Math.abs(run.terms[m - 1]);
  return null;
}

export type LimitKind = 'exact' | 'target' | 'reference' | 'none';

export interface KnownLimit {
  kind: LimitKind;
  value: number | null;
  /** plain text for the readout and the canvas label ("ln 2", "(3/2)·ln 2", "L = 2") */
  text: string;
  /** where the course proves it ("3.7.5", "3.9.5", "3.9.4", "3.9.3"), or '' */
  cite: string;
}

const LN2 = Math.LN2;

/**
 * What the course proves about the sum of this order, never more. `blocksExact` opts in to ln 2 + ½ ln(p/q) for
 * alt-harmonic in blocks p:q (a lesson that derives it, as the 3.9 bank does for 1:2 and 1:4).
 */
export function knownLimit(id: PresetId, mode: Mode, o: Options & { blocksExact?: boolean } = {}): KnownLimit {
  const none: KnownLimit = { kind: 'none', value: null, text: '', cite: '' };
  const ref = REFERENCE[id];
  if (PRESETS[id].absolute) {
    // 3.9.3: every rearrangement has the natural sum; a stuck greedy run is not a rearrangement
    return ref ? { kind: 'reference', value: ref.value, text: `S ≈ ${ref.value.toFixed(4)}`, cite: '3.9.3' } : none;
  }
  if (mode === 'greedy') {
    const t = o.target ?? 1;
    if (typeof t === 'number') return { kind: 'target', value: t, text: `L = ${fmtTarget(t)}`, cite: '3.9.4' };
    if (t === 'inf') return { kind: 'target', value: Infinity, text: '∞', cite: '3.9.4' };
    if (t === '-inf') return { kind: 'target', value: -Infinity, text: '−∞', cite: '3.9.4' };
    return none;
  }
  if (id !== 'alt-harmonic') return none;
  if (mode === 'natural') return { kind: 'exact', value: LN2, text: 'ln 2', cite: '3.7.5' };
  const p = mode === 'two-one' ? 2 : clampInt(o.p ?? 2, 1, 9);
  const q = mode === 'two-one' ? 1 : clampInt(o.q ?? 1, 1, 9);
  if (mode === 'two-one' || (p === 2 && q === 1)) return { kind: 'exact', value: 1.5 * LN2, text: '(3/2)·ln 2', cite: '3.9.5' };
  // blocks 1:1 is the natural order itself
  if (p === 1 && q === 1) return { kind: 'exact', value: LN2, text: 'ln 2', cite: '3.7.5' };
  if (!o.blocksExact) return none;
  return { kind: 'exact', value: LN2 + 0.5 * Math.log(p / q), text: blocksText(p, q), cite: '' };
}

/** "ln 2 + ½·ln(p/q)" with the bank's simplifications */
export function blocksText(p: number, q: number): string {
  const r = p / q;
  if (r === 4) return '2·ln 2';
  if (r === 1 / 4) return '0';
  if (r === 1 / 2) return '½·ln 2';
  if (r === 2) return '(3/2)·ln 2';
  if (r === 1) return 'ln 2';
  return `ln 2 + ½·ln(${p}/${q})`;
}

/** a target as text: "2", "−0.5", "1.25" */
export function fmtTarget(t: number): string {
  const s = String(Number(t.toFixed(2)));
  return s.startsWith('-') ? `−${s.slice(1)}` : s;
}

/** Is σ(1 … N) a prefix of an injection that skips no positive (negative) index below its frontier? */
export function isFrontierPrefix(run: Run): boolean {
  const seen = new Set<number>();
  let J = 0;
  let K = 0;
  for (const i of run.order) {
    if (seen.has(i)) return false;
    seen.add(i);
    if (i % 2 === 1) {
      if (i !== 2 * J + 1) return false;
      J++;
    } else {
      if (i !== 2 * K + 2) return false;
      K++;
    }
  }
  return J === run.J && K === run.K;
}
