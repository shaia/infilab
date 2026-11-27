/**
 * MODEL SPECIFICATION
 *
 * System:        the tails of a sequence (lesson 6.1): sₙ = sup{a_k : k ≥ n} and iₙ = inf{a_k : k ≥ n} (in the
 *                extended sense, הגדרה 6.1.1, so sₙ = ∞ for a sequence not bounded above), the lim sup = lim sₙ and
 *                lim inf = lim iₙ (הגדרה 6.1.3), and, for an ε from a fixed ladder of rationals, the places n with
 *                aₙ > L + ε above the band around L = lim sup (משפט 6.1.6 (א): finitely many of them).
 * Dynamics:      none. Every quantity is a closed form of the preset, proved in the lesson or in the comment beside
 *                it: sₙ and iₙ are suprema over infinitely many terms, and are **never** computed from a window.
 * Boundary:      the presets are six sequences of lesson 6.1. ε is one of EPS_LADDER = 1/2, 3/10, 1/5, 1/10, 1/20,
 *                1/50, 1/100, held as a fraction p/q, so that "aₙ > L + ε" is decided by an integer inequality
 *                (for (−1)ⁿ(1 + 1/n), n even and pn < q), never by comparing two doubles that may be equal.
 * Ignored:       nothing in the exact parts. The doubles returned by `a`, `sup`, `inf` are for drawing; the text
 *                forms (`supText`, `infText`) are exact fractions or √3/2.
 * Valid when:    n ≥ 1. `lastAbove` is exact for every ε of the ladder: each preset proves a bound B(ε) beyond which
 *                no term lies above L + ε and scans 1 … B(ε) with the exact predicate.
 * Failure modes: a preset whose lim sup is ∞ (n^{(−1)ⁿ}) has no band: `lastAbove` returns null. A window of terms
 *                is evidence about sₙ, never its value: the tests compare the closed forms with a long window only as
 *                a check (the window maximum never exceeds sₙ, and equals it when the supremum is attained).
 */

export type TailId = 'alt' | 'sin3' | 'pow' | 'recip' | 'alt-shift' | 'alt-frac';

/** ε as a fraction p/q: the exact form used by every comparison */
export interface Eps {
  p: number;
  q: number;
}

export const EPS_LADDER: Eps[] = [
  { p: 1, q: 2 },
  { p: 3, q: 10 },
  { p: 1, q: 5 },
  { p: 1, q: 10 },
  { p: 1, q: 20 },
  { p: 1, q: 50 },
  { p: 1, q: 100 },
];
export const epsValue = (e: Eps) => e.p / e.q;

export interface TailPreset {
  /** chip label; a formula is wrapped in LRI … PDI so the RTL control panel does not reverse it */
  name: string;
  /** plain-text formula for the readout and the aria label */
  formula: string;
  a: (n: number) => number;
  /** sₙ = sup of the tail from n (Infinity when the sequence is not bounded above) */
  sup: (n: number) => number;
  /** iₙ = inf of the tail from n */
  inf: (n: number) => number;
  /** exact text of sₙ and iₙ */
  supText: (n: number) => string;
  infText: (n: number) => string;
  /** whether sₙ is a term of the tail (a maximum) for every n */
  supAttained: boolean;
  infAttained: boolean;
  limsup: number;
  liminf: number;
  limsupText: string;
  liminfText: string;
  /** exact: aₙ > lim sup + ε (only for a finite lim sup) */
  above: (n: number, e: Eps) => boolean;
  /** a proved bound: no n > bound(e) has aₙ > lim sup + ε */
  bound: (e: Eps) => number;
  /** the value axis of the graph */
  y: [number, number];
}

const R3 = Math.sqrt(3) / 2;
/** the smallest even (odd) integer ≥ n */
const evenFrom = (n: number) => (n % 2 === 0 ? n : n + 1);
const oddFrom = (n: number) => (n % 2 === 1 ? n : n + 1);
/** a typographic minus */
const neg = (s: string) => `−${s}`;

export const PRESETS: Record<TailId, TailPreset> = {
  // (−1)ⁿ(1 + 1/n): the even terms 1 + 1/n > 0 decrease, the odd terms −(1 + 1/n) < 0 increase.
  // sₙ is the first even term of the tail, iₙ the first odd one; both are attained.
  alt: {
    name: '⁦(−1)ⁿ(1 + 1/n)⁩',
    formula: 'aₙ = (−1)ⁿ(1 + 1/n)',
    a: (n) => (n % 2 === 0 ? 1 + 1 / n : -(1 + 1 / n)),
    sup: (n) => 1 + 1 / evenFrom(n),
    inf: (n) => -(1 + 1 / oddFrom(n)),
    supText: (n) => `${evenFrom(n) + 1}/${evenFrom(n)}`,
    infText: (n) => (oddFrom(n) === 1 ? '−2' : neg(`${oddFrom(n) + 1}/${oddFrom(n)}`)),
    supAttained: true,
    infAttained: true,
    limsup: 1,
    liminf: -1,
    limsupText: '1',
    liminfText: '−1',
    // n even and 1/n > p/q, i.e. pn < q; odd terms are negative
    above: (n, e) => n % 2 === 0 && e.p * n < e.q,
    bound: (e) => Math.ceil(e.q / e.p),
    y: [-2.2, 1.8],
  },
  // sin(nπ/3) has period 6: √3/2, √3/2, 0, −√3/2, −√3/2, 0; every tail holds all three values.
  sin3: {
    name: '⁦sin(nπ/3)⁩',
    formula: 'aₙ = sin(nπ/3)',
    a: (n) => [0, R3, R3, 0, -R3, -R3][n % 6],
    sup: () => R3,
    inf: () => -R3,
    supText: () => '√3/2',
    infText: () => '−√3/2',
    supAttained: true,
    infAttained: true,
    limsup: R3,
    liminf: -R3,
    limsupText: '√3/2',
    liminfText: '−√3/2',
    above: () => false,
    bound: () => 0,
    y: [-1.2, 1.2],
  },
  // n^{(−1)ⁿ}: n on even places, 1/n on odd ones. Not bounded above, so every sₙ = ∞; iₙ = 0, not attained.
  pow: {
    name: '⁦n^((−1)ⁿ)⁩',
    formula: 'aₙ = n^((−1)ⁿ)',
    a: (n) => (n % 2 === 0 ? n : 1 / n),
    sup: () => Infinity,
    inf: () => 0,
    supText: () => '∞',
    infText: () => '0',
    supAttained: false,
    infAttained: false,
    limsup: Infinity,
    liminf: 0,
    limsupText: '∞',
    liminfText: '0',
    above: () => false,
    bound: () => 0,
    y: [-0.5, 8],
  },
  // 1/n decreases to 0: sₙ = 1/n (attained), iₙ = 0 (not attained).
  recip: {
    name: '⁦1/n⁩',
    formula: 'aₙ = 1/n',
    a: (n) => 1 / n,
    sup: (n) => 1 / n,
    inf: () => 0,
    supText: (n) => (n === 1 ? '1' : `1/${n}`),
    infText: () => '0',
    supAttained: true,
    infAttained: false,
    limsup: 0,
    liminf: 0,
    limsupText: '0',
    liminfText: '0',
    // 1/n > p/q, i.e. pn < q
    above: (n, e) => e.p * n < e.q,
    bound: (e) => Math.ceil(e.q / e.p),
    y: [-0.3, 1.2],
  },
  // (−1)ⁿ − 1/n: the even terms 1 − 1/n increase to 1 (sup 1, not attained), the odd terms −1 − 1/n increase,
  // so iₙ is the first odd term of the tail. Every term is < 1: none lies above 1 + ε.
  'alt-shift': {
    name: '⁦(−1)ⁿ − 1/n⁩',
    formula: 'aₙ = (−1)ⁿ − 1/n',
    a: (n) => (n % 2 === 0 ? 1 - 1 / n : -1 - 1 / n),
    sup: () => 1,
    inf: (n) => -1 - 1 / oddFrom(n),
    supText: () => '1',
    infText: (n) => (oddFrom(n) === 1 ? '−2' : neg(`${oddFrom(n) + 1}/${oddFrom(n)}`)),
    supAttained: false,
    infAttained: true,
    limsup: 1,
    liminf: -1,
    limsupText: '1',
    liminfText: '−1',
    above: () => false,
    bound: () => 0,
    y: [-2.2, 1.6],
  },
  // (−1)ⁿ n/(n + 1) + 1/n: even terms 1 + 1/(n(n + 1)) > 1 decrease to 1; odd terms −1 + 1/n + 1/(n + 1) ≤ 1/2
  // decrease to −1 (inf −1, not attained). sₙ is the first even term of the tail.
  'alt-frac': {
    name: '⁦(−1)ⁿ n/(n+1) + 1/n⁩',
    formula: 'aₙ = (−1)ⁿ n/(n+1) + 1/n',
    a: (n) => (n % 2 === 0 ? 1 + 1 / (n * (n + 1)) : -1 + 1 / n + 1 / (n + 1)),
    sup: (n) => {
      const m = evenFrom(n);
      return 1 + 1 / (m * (m + 1));
    },
    inf: () => -1,
    supText: (n) => {
      const m = evenFrom(n);
      return `${m * (m + 1) + 1}/${m * (m + 1)}`;
    },
    infText: () => '−1',
    supAttained: true,
    infAttained: false,
    limsup: 1,
    liminf: -1,
    limsupText: '1',
    liminfText: '−1',
    // n even and 1/(n(n + 1)) > p/q, i.e. p·n(n + 1) < q; odd terms are ≤ 1/2 < 1
    above: (n, e) => n % 2 === 0 && e.p * n * (n + 1) < e.q,
    bound: (e) => Math.ceil(Math.sqrt(e.q / e.p)),
    y: [-1.4, 1.6],
  },
};

export const IDS = Object.keys(PRESETS) as TailId[];

/** the last place n with aₙ > lim sup + ε (0: there is none); null when lim sup = ∞ (no band) */
export function lastAbove(id: TailId, e: Eps): number | null {
  const p = PRESETS[id];
  if (!Number.isFinite(p.limsup)) return null;
  let last = 0;
  for (let n = 1; n <= p.bound(e); n++) if (p.above(n, e)) last = n;
  return last;
}

/** the places n ≤ N with aₙ > lim sup + ε (hollow in the figure) */
export function aboveIn(id: TailId, e: Eps, N: number): number[] {
  const p = PRESETS[id];
  if (!Number.isFinite(p.limsup)) return [];
  const out: number[] = [];
  for (let n = 1; n <= N; n++) if (p.above(n, e)) out.push(n);
  return out;
}

/** max and min of a_k over n ≤ k ≤ n + W − 1: a window, evidence for sₙ and iₙ (tests only) */
export function windowExtremes(id: TailId, n: number, W: number): { max: number; min: number } {
  const a = PRESETS[id].a;
  let max = -Infinity;
  let min = Infinity;
  for (let k = n; k < n + W; k++) {
    const v = a(k);
    if (v > max) max = v;
    if (v < min) min = v;
  }
  return { max, min };
}
