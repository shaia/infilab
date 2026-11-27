/**
 * MODEL SPECIFICATION
 *
 * System:        the functions the figure `UniformDelta` shows (lesson 6.2, uniform continuity), each f : D → ℝ on an
 *                interval D, and for a tolerance ε > 0 and a point x₀ ∈ D the **largest δ that works at x₀**:
 *                  δ(x₀) = sup{ δ > 0 : for all y ∈ D, |y − x₀| < δ ⇒ |f(y) − f(x₀)| < ε }.
 *                With the bad set B(x₀) = { y ∈ D : |f(y) − f(x₀)| ≥ ε }, a δ works at x₀ exactly when no point of B
 *                is closer than δ, so δ(x₀) = dist(x₀, B(x₀)) and the sup is attained (δ(x₀) itself works). When B is
 *                empty every δ works; the module then returns ∞ (`delta: Infinity`), and the figure caps the drawing
 *                at the length of D (any δ ≥ |D| reaches every point of D).
 *                f is uniformly continuous on D (הגדרה 6.2.1) iff for every ε the infimum of δ(x₀) over D is
 *                positive; one common δ works iff δ ≤ inf δ(x₀).
 *                Presets: sq1 x² on [0, 1] · sqR x² on [0, R] · recip 1/x on (0, 1] · sqrt √x on [0, 4] ·
 *                sinrecip sin(1/x) on (0, 1] · sin sin x on [0, 2π].
 * Dynamics:      none. A sequence of bad pairs (xₙ, yₙ) is listed by its index n.
 * Boundary:      δ(x₀) is **exact** (closed form) for every preset: B(x₀) is closed and x₀ ∉ B, so by continuity the
 *                nearest bad points are solutions of f(y) = f(x₀) ± ε, the nearest one on each side of x₀ inside D:
 *                  x² (y ≥ 0):   y = √(x₀² ± ε);          1/x:  y = x₀/(1 ± εx₀);
 *                  √x:           y = (√x₀ ± ε)²;          sin, sin(1/x): t = arcsin c + 2πk or π − arcsin c + 2πk
 *                                                          with c = sin t₀ ± ε ∈ [−1, 1] (t = y, or t = 1/y).
 *                The infimum over D (`infDelta`) is exact too, proved per preset in the test file's header:
 *                  sq1, sqR: R − √(R² − ε) when ε ≤ R² (attained at x₀ = R), ∞ otherwise;
 *                  recip, sinrecip: 0, not attained (δ(x₀) → 0 as x₀ → 0⁺);
 *                  sqrt on [0, 4]: ε² for ε ≤ 2 (attained at x₀ = 0);
 *                  sin on [0, 2π]: 2·arcsin(ε/2) for ε ≤ 2 (attained at x₀ = π ± arcsin(ε/2)).
 *                The figure's lower panel samples x₀ on a grid (`deltaCurve`): evidence of the shape, not a proof.
 * Ignored:       exact arithmetic: closed forms are evaluated in double precision (relative error ~1e-15, more for
 *                √(x₀² + ε) − x₀ when ε ≪ x₀², which the module writes as ε/(√(x₀² + ε) + x₀) to avoid cancellation).
 * Valid when:    ε ∈ (0, 2], x₀ ∈ D (for recip and sinrecip x₀ > 0), R ∈ [1, 10].
 * Failure modes: near 0, sin(1/x) oscillates faster than any grid: the lower panel's dots there are a sample of a wildly
 *                varying δ(x₀); each dot is still exact for its x₀.
 */

export type UdId = 'sq1' | 'sqR' | 'recip' | 'sqrt' | 'sinrecip' | 'sin';

/** the tolerances offered, wide → narrow */
export const EPS_LADDER = [1, 0.5, 0.3, 0.2, 0.1, 0.05, 0.02] as const;

/** δ at a nearby bad point on each side of x₀ (null: no bad point on that side), and δ(x₀) = their minimum */
export interface DeltaAt {
  delta: number;
  badLeft: number | null;
  badRight: number | null;
}

export interface UdPreset {
  id: UdId;
  /** chip label: plain text in an LTR isolate */
  name: string;
  /** the formula as plain text */
  text: string;
  /** the domain in words-free math, for readouts: "[0, 1]", "(0, 1]" */
  domainText: (R: number) => string;
  /** the domain's ends and whether each is included */
  lo: number;
  hi: (R: number) => number;
  loClosed: boolean;
  /** the x₀ slider's range (inside D) */
  x0Range: (R: number) => [number, number];
  f: (x: number) => number;
  yWin: (R: number) => [number, number];
  /** proved in the lesson (6.2.5, 6.2.8): uniformly continuous on D */
  uc: boolean;
  /** bad pairs (xₙ, yₙ) with xₙ − yₙ → 0 and |f(xₙ) − f(yₙ)| ≥ the preset's gap; null when the pair leaves D */
  pair?: (n: number, R: number) => [number, number] | null;
  /** the largest pair index offered */
  pairMax?: number;
  /** the graph near 0 is only a sketch */
  sketchy?: boolean;
}

const TWO_PI = 2 * Math.PI;

/** √(a + e) − √a without cancellation, a ≥ 0, e > −a */
const sqrtStep = (a: number, e: number) => e / (Math.sqrt(a + e) + Math.sqrt(a));

/** the bad points nearest to x₀ from a list of candidate solutions of f(y) = f(x₀) ± ε inside D */
function nearest(x0: number, left: number[], right: number[]): DeltaAt {
  const l = left.filter((y) => y < x0);
  const r = right.filter((y) => y > x0);
  const badLeft = l.length ? Math.max(...l) : null;
  const badRight = r.length ? Math.min(...r) : null;
  const dl = badLeft === null ? Infinity : x0 - badLeft;
  const dr = badRight === null ? Infinity : badRight - x0;
  return { delta: Math.min(dl, dr), badLeft, badRight };
}

/**
 * The solutions of sin t = c nearest to t₀ on each side, inside [tLo, tHi]: the largest one below t₀ and the smallest
 * one above. Both families t = arcsin c + 2πk and t = π − arcsin c + 2πk.
 */
function sinSolutions(c: number, t0: number, tLo: number, tHi: number): { below: number | null; above: number | null } {
  if (!(c >= -1 && c <= 1)) return { below: null, above: null };
  const a = Math.asin(c);
  let below: number | null = null;
  let above: number | null = null;
  for (const b of [a, Math.PI - a]) {
    const kUp = Math.floor((t0 - b) / TWO_PI) + 1; // smallest k with b + 2πk > t0
    for (const k of [kUp - 1, kUp, kUp + 1]) {
      const t = b + TWO_PI * k;
      if (t > t0 && t <= tHi && (above === null || t < above)) above = t;
      if (t < t0 && t >= tLo && (below === null || t > below)) below = t;
    }
  }
  return { below, above };
}

/** δ(x₀) for the preset, exactly (see the header). */
export function deltaAt(id: UdId, eps: number, x0: number, R = 1): DeltaAt {
  switch (id) {
    case 'sq1':
    case 'sqR': {
      const hi = id === 'sq1' ? 1 : R;
      // distances written without cancellation: √(x₀² + ε) − x₀ and x₀ − √(x₀² − ε)
      const dr = sqrtStep(x0 * x0, eps);
      const badRight = x0 + dr <= hi ? x0 + dr : null;
      const dl = x0 * x0 >= eps ? -sqrtStep(x0 * x0, -eps) : Infinity;
      const badLeft = dl < Infinity ? Math.sqrt(x0 * x0 - eps) : null;
      return { delta: Math.min(badRight === null ? Infinity : dr, dl), badLeft, badRight };
    }
    case 'recip': {
      const left = [x0 / (1 + eps * x0)];
      const right = eps * x0 < 1 && x0 / (1 - eps * x0) <= 1 ? [x0 / (1 - eps * x0)] : [];
      return nearest(x0, left, right);
    }
    case 'sqrt': {
      const s = Math.sqrt(x0);
      const left = s >= eps ? [(s - eps) ** 2] : [];
      const right = (s + eps) ** 2 <= 4 ? [(s + eps) ** 2] : [];
      return nearest(x0, left, right);
    }
    case 'sin': {
      const s0 = Math.sin(x0);
      const left: number[] = [];
      const right: number[] = [];
      for (const c of [s0 + eps, s0 - eps]) {
        const { below, above } = sinSolutions(c, x0, 0, TWO_PI);
        if (below !== null) left.push(below);
        if (above !== null) right.push(above);
      }
      return nearest(x0, left, right);
    }
    case 'sinrecip': {
      // t = 1/y ∈ [1, ∞): a solution t above t₀ is a point y below x₀
      const t0 = 1 / x0;
      const s0 = Math.sin(t0);
      const left: number[] = [];
      const right: number[] = [];
      for (const c of [s0 + eps, s0 - eps]) {
        const { below, above } = sinSolutions(c, t0, 1, Infinity);
        if (above !== null) left.push(1 / above);
        if (below !== null) right.push(1 / below);
      }
      return nearest(x0, left, right);
    }
  }
}

/** inf of δ(x₀) over D, exactly (see the header), and a point where it is attained (null: not attained). */
export function infDelta(id: UdId, eps: number, R = 1): { value: number; at: number | null } {
  switch (id) {
    case 'sq1':
    case 'sqR': {
      const hi = id === 'sq1' ? 1 : R;
      if (eps > hi * hi) return { value: Infinity, at: null };
      return { value: sqrtStep(hi * hi - eps, eps), at: hi };
    }
    case 'recip':
    case 'sinrecip':
      return { value: 0, at: null };
    case 'sqrt':
      return eps <= 2 ? { value: eps * eps, at: 0 } : { value: Infinity, at: null };
    case 'sin':
      return eps <= 2 ? { value: 2 * Math.asin(eps / 2), at: Math.PI - Math.asin(eps / 2) } : { value: Infinity, at: null };
  }
}

/** a common δ works on all of D (הגדרה 6.2.1 for this ε) iff δ ≤ inf δ(x₀); with inf 0 not attained, no δ works */
export const commonDeltaWorks = (id: UdId, eps: number, delta: number, R = 1): boolean => {
  const inf = infDelta(id, eps, R);
  return delta > 0 && delta <= inf.value && (inf.value > 0 || inf.at !== null);
};

export const PRESETS: Record<UdId, UdPreset> = {
  sq1: {
    id: 'sq1',
    name: '⁦x²⁩ על ⁦[0, 1]⁩',
    text: 'f(x) = x²',
    domainText: () => '[0, 1]',
    lo: 0,
    hi: () => 1,
    loClosed: true,
    x0Range: () => [0, 1],
    f: (x) => x * x,
    yWin: () => [-0.25, 1.35],
    uc: true,
  },
  sqR: {
    id: 'sqR',
    name: '⁦x²⁩ על ⁦[0, R]⁩',
    text: 'f(x) = x²',
    domainText: (R) => `[0, ${R}]`,
    lo: 0,
    hi: (R) => R,
    loClosed: true,
    x0Range: (R) => [0, R],
    f: (x) => x * x,
    yWin: (R) => [-0.2 * R * R, 1.3 * R * R],
    uc: true,
    // n + 1/n and n: distance 1/n, gap 2 + 1/n²; inside [0, R] only while n + 1/n ≤ R
    pair: (n, R) => (n + 1 / n <= R ? [n + 1 / n, n] : null),
    pairMax: 9,
  },
  recip: {
    id: 'recip',
    name: '⁦1/x⁩ על ⁦(0, 1]⁩',
    text: 'f(x) = 1/x',
    domainText: () => '(0, 1]',
    lo: 0,
    hi: () => 1,
    loClosed: false,
    x0Range: () => [0.1, 1],
    f: (x) => (x > 0 ? 1 / x : NaN),
    yWin: () => [-0.8, 12],
    uc: false,
    // 1/(n + 1) and 1/n: distance 1/(n(n + 1)), gap exactly 1
    pair: (n) => [1 / (n + 1), 1 / n],
    pairMax: 30,
  },
  sqrt: {
    id: 'sqrt',
    name: '⁦√x⁩ על ⁦[0, 4]⁩',
    text: 'f(x) = √x',
    domainText: () => '[0, 4]',
    lo: 0,
    hi: () => 4,
    loClosed: true,
    x0Range: () => [0, 4],
    f: (x) => (x >= 0 ? Math.sqrt(x) : NaN),
    yWin: () => [-0.4, 2.6],
    uc: true,
  },
  sinrecip: {
    id: 'sinrecip',
    name: '⁦sin(1/x)⁩ על ⁦(0, 1]⁩',
    text: 'f(x) = sin(1/x)',
    domainText: () => '(0, 1]',
    lo: 0,
    hi: () => 1,
    loClosed: false,
    x0Range: () => [0.05, 1],
    f: (x) => (x > 0 ? Math.sin(1 / x) : NaN),
    yWin: () => [-1.7, 1.7],
    uc: false,
    // 1/(2πn + π/2) and 1/(2πn): values 1 and 0
    pair: (n) => [1 / (TWO_PI * n + Math.PI / 2), 1 / (TWO_PI * n)],
    pairMax: 30,
    sketchy: true,
  },
  sin: {
    id: 'sin',
    name: '⁦sin x⁩ על ⁦[0, 2π]⁩',
    text: 'f(x) = sin x',
    domainText: () => '[0, 2π]',
    lo: 0,
    hi: () => TWO_PI,
    loClosed: true,
    x0Range: () => [0, TWO_PI],
    f: (x) => Math.sin(x),
    yWin: () => [-1.7, 1.7],
    uc: true,
  },
};

export const isUdId = (s: unknown): s is UdId => typeof s === 'string' && s in PRESETS;

/** distance and value gap of the n-th bad pair, or null */
export function pairInfo(id: UdId, n: number, R = 1): { x: number; y: number; dist: number; gap: number } | null {
  const p = PRESETS[id];
  const xy = p.pair?.(n, R);
  if (!xy) return null;
  const [x, y] = xy;
  return { x, y, dist: Math.abs(x - y), gap: Math.abs(p.f(x) - p.f(y)) };
}

/** δ(x₀) on a grid of x₀ across the domain (the lower panel): evidence of its shape, each value exact */
export function deltaCurve(id: UdId, eps: number, R = 1, samples = 300): [number, number][] {
  const p = PRESETS[id];
  const hi = p.hi(R);
  const lo = p.loClosed ? p.lo : p.lo + (hi - p.lo) * 0.002;
  const out: [number, number][] = [];
  for (let i = 0; i < samples; i++) {
    const x0 = lo + ((hi - lo) * i) / (samples - 1);
    out.push([x0, deltaAt(id, eps, x0, R).delta]);
  }
  return out;
}

/**
 * Brute force (tests only): the distance from x₀ to the nearest grid point y of D with |f(y) − f(x₀)| ≥ ε. A grid
 * finds a bad point a little farther than the true nearest one, so the true δ(x₀) is at most this, by at most a step.
 */
export function bruteDelta(id: UdId, eps: number, x0: number, R = 1, steps = 200_000): number {
  const p = PRESETS[id];
  const hi = p.hi(R);
  const lo = p.lo;
  const f0 = p.f(x0);
  let best = Infinity;
  for (let i = 0; i <= steps; i++) {
    const y = lo + ((hi - lo) * i) / steps;
    if (!p.loClosed && y <= lo) continue;
    if (Math.abs(p.f(y) - f0) >= eps) best = Math.min(best, Math.abs(y - x0));
  }
  return best;
}

// ---------------------------------------------------------------------------------------------------------------
// the δ slider: two significant digits, 0.0001 … 1

/** δ = m·10ᵉ with m = 1.0, 1.1, …, 9.9 and e = −4, …, 0; index 90·(e + 4) + 10·(m − 1) */
export const deltaOfIndex = (i: number): number => {
  const e = -4 + Math.floor(i / 90);
  const m = 1 + (i % 90) / 10;
  return Number((m * 10 ** e).toPrecision(2));
};
export const DELTA_MAX_INDEX = 360; // δ = 1
export function indexOfDelta(d: number): number {
  let best = 0;
  for (let i = 0; i <= DELTA_MAX_INDEX; i++) if (Math.abs(Math.log(deltaOfIndex(i) / d)) < Math.abs(Math.log(deltaOfIndex(best) / d))) best = i;
  return best;
}
