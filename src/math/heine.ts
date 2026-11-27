/**
 * MODEL SPECIFICATION
 *
 * System:        lesson 4.4's probe of Heine's definition. A function f near a point a (sin(1/x), x·sin(1/x),
 *                sin(π/x), Heaviside's H, the spike "0 off 0 and 1 at 0", x·D(x) at 0 and at 1) and sequences
 *                xₙ given by formulas (1/n, 1/(nπ), 2/(4n + 1), …, and the family a + c/n, a − c/n, a + c/n²
 *                with c = k/10, k = 1, …, 30). For each pair (f, xₙ): the points xₙ, the values f(xₙ), whether
 *                the sequence is admissible in Heine's definition (xₙ → a and xₙ ≠ a for every n), and the
 *                limit of f(xₙ) as the lesson proves it.
 * Dynamics:      none: n = 1, …, K is a finite window of each sequence.
 * Boundary:      a window of K terms is **evidence**, never a proof: neither of xₙ → a nor of the behaviour of
 *                f(xₙ). The figure's verdicts come from `imageLimit`, which is analytic (each value is proved in
 *                lesson 4.4 or follows from the 4.2 list of trig facts), never from the window. Where no
 *                argument at the course's level is recorded, the verdict is 'open' and the figure says so.
 * Ignored:       exact arithmetic. f(xₙ) is a double: sin(nπ) evaluates to about 1e-16·n, not 0. Rationality
 *                is not decidable on doubles, so D(xₙ) is taken from how the sequence is built (`kind`): a + c/n
 *                with a and c rational is rational, a + √2/n with a rational is irrational. Points are never
 *                classified by their floating-point value.
 * Valid when:    a ∈ {0, 1}; c = k/10 with an integer k in 1..30 (the c slider works in whole steps k).
 * Failure modes: sin(1/x) and sin(π/x) oscillate infinitely often in every neighbourhood of 0: no sampling draws
 *                them honestly. The graph is drawn column by column from `envelope` (exact when the column
 *                contains a full period of the inner argument, sampled finely otherwise); near 0 the picture is
 *                a sketch, and the caption says so. D has no honest picture at all: x·D is drawn as two dotted
 *                lines, y = x (the rationals) and y = 0 (the irrationals).
 */

export type FnId = 'sin-recip' | 'x-sin-recip' | 'sin-pi' | 'heaviside' | 'spike' | 'x-dirichlet-0' | 'x-dirichlet-1';

export type SeqId =
  | 'recip'
  | 'neg-recip'
  | 'alt-recip'
  | 'inv-npi'
  | 'inv-2npi'
  | 'inv-half'
  | 'inv-3half'
  | 'inv-pi2n'
  | 'two-4n1'
  | 'two-4n3'
  | 'const-a'
  | 'half-a'
  | 'to-one'
  | 'q-right'
  | 'r-right'
  | 'plus-c'
  | 'minus-c'
  | 'plus-c2';

/** how a point of the sequence is built: decides D(xₙ) for x·D (never decided from a double) */
export type SeqKind = 'rational' | 'irrational' | 'unknown';

/** the limit of f(xₙ), as the lesson proves it: a number, 'none' (proved divergent), or 'open' (not claimed) */
export type ImageLimit = { kind: 'limit'; value: number } | { kind: 'none' } | { kind: 'open' };

/** the c slider: c = k/10 */
export const K_C_MIN = 1;
export const K_C_MAX = 30;
export const cOf = (k: number) => k / 10;

export interface SeqDef {
  id: SeqId;
  /** chip label; a formula is wrapped in LRI … PDI (⁦…⁩) so the RTL panel keeps it LTR */
  name: string;
  /** the term as text for readouts (xₙ = …), in math space */
  formula: (a: number, k: number) => string;
  /** the offset d(n): xₙ = a + d(n) */
  d: (n: number, k: number) => number;
  /** xₙ → a (false only for 'to-one') */
  toA: boolean;
  /** some term equals a ('const-a' at every n, 'half-a' at odd n): not allowed in Heine's definition */
  hitsA: boolean;
  /** rational or irrational points, for a rational a (x·D) */
  kind: SeqKind;
  /** uses the c slider */
  family: boolean;
}

const PI = Math.PI;

/** c = k/10 as text for formulas */
const cText = (k: number) => String(k / 10);

/** "a + t" in math space, with a dropped when it is 0 */
const plusA = (a: number, t: string) => (a === 0 ? t : `${a} + ${t}`);

export const SEQS: Record<SeqId, SeqDef> = {
  recip: { id: 'recip', name: '⁦1/n⁩', formula: (a) => plusA(a, '1/n'), d: (n) => 1 / n, toA: true, hitsA: false, kind: 'rational', family: false },
  'neg-recip': { id: 'neg-recip', name: '⁦−1/n⁩', formula: (a) => (a === 0 ? '−1/n' : `${a} − 1/n`), d: (n) => -1 / n, toA: true, hitsA: false, kind: 'rational', family: false },
  'alt-recip': { id: 'alt-recip', name: '⁦(−1)ⁿ/n⁩', formula: (a) => plusA(a, '(−1)ⁿ/n'), d: (n) => (n % 2 === 0 ? 1 : -1) / n, toA: true, hitsA: false, kind: 'rational', family: false },
  'inv-npi': { id: 'inv-npi', name: '⁦1/(nπ)⁩', formula: (a) => plusA(a, '1/(nπ)'), d: (n) => 1 / (n * PI), toA: true, hitsA: false, kind: 'unknown', family: false },
  'inv-2npi': { id: 'inv-2npi', name: '⁦1/(2nπ)⁩', formula: (a) => plusA(a, '1/(2nπ)'), d: (n) => 1 / (2 * n * PI), toA: true, hitsA: false, kind: 'unknown', family: false },
  'inv-half': { id: 'inv-half', name: '⁦1/(π/2 + 2nπ)⁩', formula: (a) => plusA(a, '1/(π/2 + 2nπ)'), d: (n) => 1 / (PI / 2 + 2 * n * PI), toA: true, hitsA: false, kind: 'unknown', family: false },
  'inv-3half': { id: 'inv-3half', name: '⁦1/(3π/2 + 2nπ)⁩', formula: (a) => plusA(a, '1/(3π/2 + 2nπ)'), d: (n) => 1 / ((3 * PI) / 2 + 2 * n * PI), toA: true, hitsA: false, kind: 'unknown', family: false },
  'inv-pi2n': { id: 'inv-pi2n', name: '⁦2/(nπ)⁩', formula: (a) => plusA(a, '2/(nπ)'), d: (n) => 2 / (n * PI), toA: true, hitsA: false, kind: 'unknown', family: false },
  'two-4n1': { id: 'two-4n1', name: '⁦2/(4n + 1)⁩', formula: (a) => plusA(a, '2/(4n + 1)'), d: (n) => 2 / (4 * n + 1), toA: true, hitsA: false, kind: 'rational', family: false },
  'two-4n3': { id: 'two-4n3', name: '⁦2/(4n + 3)⁩', formula: (a) => plusA(a, '2/(4n + 3)'), d: (n) => 2 / (4 * n + 3), toA: true, hitsA: false, kind: 'rational', family: false },
  'const-a': { id: 'const-a', name: 'הקבועה ⁦a⁩', formula: (a) => String(a), d: () => 0, toA: true, hitsA: true, kind: 'rational', family: false },
  'half-a': { id: 'half-a', name: '⁦a⁩ ו-⁦1/n⁩ לסירוגין', formula: (a) => (a === 0 ? '0 (n odd), 1/n (n even)' : `${a} (n odd), ${a} + 1/n (n even)`), d: (n) => (n % 2 === 1 ? 0 : 1 / n), toA: true, hitsA: true, kind: 'rational', family: false },
  'to-one': { id: 'to-one', name: '⁦a + 1 + 1/n⁩', formula: (a) => `${a + 1} + 1/n`, d: (n) => 1 + 1 / n, toA: false, hitsA: false, kind: 'rational', family: false },
  'q-right': { id: 'q-right', name: 'רציונליים ⁦a + 1/n⁩', formula: (a) => plusA(a, '1/n'), d: (n) => 1 / n, toA: true, hitsA: false, kind: 'rational', family: false },
  'r-right': { id: 'r-right', name: 'אי-רציונליים ⁦a + √2/n⁩', formula: (a) => plusA(a, '√2/n'), d: (n) => Math.SQRT2 / n, toA: true, hitsA: false, kind: 'irrational', family: false },
  'plus-c': { id: 'plus-c', name: '⁦a + c/n⁩', formula: (a, k) => plusA(a, `${cText(k)}/n`), d: (n, k) => cOf(k) / n, toA: true, hitsA: false, kind: 'rational', family: true },
  'minus-c': { id: 'minus-c', name: '⁦a − c/n⁩', formula: (a, k) => (a === 0 ? `−${cText(k)}/n` : `${a} − ${cText(k)}/n`), d: (n, k) => -cOf(k) / n, toA: true, hitsA: false, kind: 'rational', family: true },
  'plus-c2': { id: 'plus-c2', name: '⁦a + c/n²⁩', formula: (a, k) => plusA(a, `${cText(k)}/n²`), d: (n, k) => cOf(k) / (n * n), toA: true, hitsA: false, kind: 'rational', family: true },
};

export interface HeineFn {
  id: FnId;
  /** chip label */
  name: string;
  /** the rule as text, for the readout and the aria label */
  formula: string;
  /** the point the limit is taken at */
  a: number;
  /** f at a point whose kind is known (x·D needs the kind; the others ignore it); NaN outside the domain */
  value: (x: number, kind: SeqKind) => number;
  /** f(a), or null when a is outside the domain */
  fa: number | null;
  /** lim_{x→a} f(x), or null when it does not exist (proved in lesson 4.4) */
  limit: number | null;
  /** the drawn window */
  x: [number, number];
  y: [number, number];
  /** the sequences offered, in chip order; the first two are the default slots */
  seqs: SeqId[];
  /** the inner argument u(x) of an oscillating sin(u(x)) (for `envelope`), and the amplitude factor */
  osc?: { u: (x: number) => number; amp: (x: number) => number };
}

const H = (x: number) => (x > 0 ? 1 : 0);

export const FNS: Record<FnId, HeineFn> = {
  'sin-recip': {
    id: 'sin-recip',
    name: '⁦sin(1/x)⁩',
    formula: 'f(x) = sin(1/x)',
    a: 0,
    value: (x) => (x === 0 ? Number.NaN : Math.sin(1 / x)),
    fa: null,
    limit: null,
    x: [-0.4, 0.4],
    y: [-1.35, 1.35],
    seqs: ['inv-npi', 'inv-half', 'inv-3half', 'inv-2npi', 'inv-pi2n', 'to-one', 'plus-c'],
    osc: { u: (x) => 1 / x, amp: () => 1 },
  },
  'x-sin-recip': {
    id: 'x-sin-recip',
    name: '⁦x·sin(1/x)⁩',
    formula: 'f(x) = x·sin(1/x)',
    a: 0,
    value: (x) => (x === 0 ? Number.NaN : x * Math.sin(1 / x)),
    fa: null,
    limit: 0,
    x: [-0.4, 0.4],
    y: [-0.45, 0.45],
    seqs: ['inv-npi', 'inv-half', 'recip', 'alt-recip', 'plus-c'],
    osc: { u: (x) => 1 / x, amp: (x) => Math.abs(x) },
  },
  'sin-pi': {
    id: 'sin-pi',
    name: '⁦sin(π/x)⁩',
    formula: 'f(x) = sin(π/x)',
    a: 0,
    value: (x) => (x === 0 ? Number.NaN : Math.sin(PI / x)),
    fa: null,
    limit: null,
    x: [-1.05, 1.05],
    y: [-1.35, 1.35],
    seqs: ['recip', 'two-4n1', 'two-4n3', 'neg-recip', 'plus-c', 'plus-c2'],
    osc: { u: (x) => PI / x, amp: () => 1 },
  },
  heaviside: {
    id: 'heaviside',
    name: '⁦H(x)⁩',
    formula: 'H(x) = 1 (x > 0), 0 (x ≤ 0)',
    a: 0,
    value: (x) => H(x),
    fa: 0,
    limit: null,
    x: [-1.05, 1.05],
    y: [-0.4, 1.4],
    seqs: ['recip', 'neg-recip', 'alt-recip', 'plus-c', 'minus-c'],
  },
  spike: {
    id: 'spike',
    name: '0 מחוץ ל-0, 1 ב-0',
    formula: 'f(x) = 0 (x ≠ 0), f(0) = 1',
    a: 0,
    value: (x) => (x === 0 ? 1 : 0),
    fa: 1,
    limit: 0,
    x: [-1.05, 1.05],
    y: [-0.4, 1.4],
    seqs: ['recip', 'neg-recip', 'const-a', 'half-a', 'plus-c'],
  },
  'x-dirichlet-0': {
    id: 'x-dirichlet-0',
    name: '⁦x·D(x)⁩ ב-0',
    formula: 'f(x) = x·D(x), a = 0',
    a: 0,
    value: (x, kind) => (kind === 'rational' ? x : kind === 'irrational' ? 0 : Number.NaN),
    fa: 0,
    limit: 0,
    x: [-1.05, 1.05],
    y: [-1.1, 1.1],
    seqs: ['q-right', 'r-right', 'plus-c', 'minus-c'],
  },
  'x-dirichlet-1': {
    id: 'x-dirichlet-1',
    name: '⁦x·D(x)⁩ ב-1',
    formula: 'f(x) = x·D(x), a = 1',
    a: 1,
    value: (x, kind) => (kind === 'rational' ? x : kind === 'irrational' ? 0 : Number.NaN),
    fa: 1,
    limit: null,
    x: [-0.1, 2.6],
    y: [-0.35, 2.6],
    seqs: ['q-right', 'r-right', 'plus-c', 'minus-c', 'plus-c2', 'const-a'],
  },
};

export const isDirichlet = (fn: FnId) => fn === 'x-dirichlet-0' || fn === 'x-dirichlet-1';

/** the n-th term xₙ (n ≥ 1) */
export const term = (fn: FnId, seq: SeqId, n: number, k: number) => FNS[fn].a + SEQS[seq].d(n, k);

/** f(xₙ), with D decided by how the sequence is built */
export const imageTerm = (fn: FnId, seq: SeqId, n: number, k: number) => {
  const s = SEQS[seq];
  const x = term(fn, seq, n, k);
  // a hit of a itself is a rational point for a ∈ {0, 1}
  const kind: SeqKind = s.hitsA && s.d(n, k) === 0 ? 'rational' : s.kind;
  return FNS[fn].value(x, kind);
};

/** the first K terms as [n, xₙ, f(xₙ)] */
export function window(fn: FnId, seq: SeqId, K: number, k: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let n = 1; n <= K; n++) out.push([n, term(fn, seq, n, k), imageTerm(fn, seq, n, k)]);
  return out;
}

/** Heine's definition admits the sequence: xₙ → a, and xₙ ≠ a for every n (every sequence here is in the domain) */
export const admissible = (seq: SeqId) => SEQS[seq].toA && !SEQS[seq].hitsA;

/** the integers k in 1..30 with k | 10, i.e. c = k/10 with 1/c an integer */
const divides10 = (k: number) => 10 % k === 0;

/**
 * The limit of f(xₙ), from the argument the lesson gives (never from the window).
 *   sin(1/x):  1/(nπ), 1/(2nπ) → sin(nπ) = 0; 1/(π/2 + 2nπ) → 1; 1/(3π/2 + 2nπ) → −1; 2/(nπ) → sin(nπ/2) =
 *              1, 0, −1, 0, …: none; 1 + 1/n (not → 0): open (its limit sin 1 needs lesson 4.5, and the sequence is
 *              irrelevant to the limit at 0 anyway); c/n → sin(n/c): open (no argument at this level).
 *   x·sin(1/x): every admissible sequence → 0 (|f(xₙ)| ≤ |xₙ| → 0, 2.5.4).
 *   sin(π/x):  ±1/n → sin(±nπ) = 0; 2/(4n + 1) → 1; 2/(4n + 3) → −1; c/n, c/n² with c = k/10 → sin(10nπ/k),
 *              sin(10n²π/k): 0 when k | 10, otherwise periodic in n (period 2k) with the value 0 at n = 2k and
 *              sin(10π/k) ≠ 0 at n = 1, so none (2.9.3א); −c/n is the negative of c/n.
 *   H:         right of 0 → 1, left of 0 → 0, (−1)ⁿ/n → 0, 1, 0, 1, …: none.
 *   spike:     every sequence with xₙ ≠ 0 → 0; the constant 0 → f(0) = 1; 0 and 1/n alternating → 1, 0, …: none.
 *   x·D:       rational points → f(xₙ) = xₙ → a; irrational points → 0; the constant a → f(a) = a.
 */
export function imageLimit(fn: FnId, seq: SeqId, k: number): ImageLimit {
  const lim = (value: number): ImageLimit => ({ kind: 'limit', value });
  const none: ImageLimit = { kind: 'none' };
  const open: ImageLimit = { kind: 'open' };
  switch (fn) {
    case 'sin-recip':
      if (seq === 'inv-npi' || seq === 'inv-2npi') return lim(0);
      if (seq === 'inv-half') return lim(1);
      if (seq === 'inv-3half') return lim(-1);
      if (seq === 'inv-pi2n') return none;
      return open;
    case 'x-sin-recip':
      return SEQS[seq].toA && !SEQS[seq].hitsA ? lim(0) : open;
    case 'sin-pi':
      if (seq === 'recip' || seq === 'neg-recip') return lim(0);
      if (seq === 'two-4n1') return lim(1);
      if (seq === 'two-4n3') return lim(-1);
      if (seq === 'plus-c' || seq === 'minus-c' || seq === 'plus-c2') return divides10(k) ? lim(0) : none;
      return open;
    case 'heaviside':
      if (seq === 'alt-recip') return none;
      if (seq === 'recip' || seq === 'plus-c' || seq === 'plus-c2') return lim(1);
      if (seq === 'neg-recip' || seq === 'minus-c') return lim(0);
      return open;
    case 'spike':
      if (seq === 'const-a') return lim(1);
      if (seq === 'half-a') return none;
      return SEQS[seq].toA ? lim(0) : open;
    case 'x-dirichlet-0':
    case 'x-dirichlet-1': {
      const a = FNS[fn].a;
      const s = SEQS[seq];
      if (!s.toA) return open;
      if (seq === 'const-a') return lim(a);
      if (s.kind === 'rational') return lim(a);
      if (s.kind === 'irrational') return lim(0);
      return open;
    }
  }
}

/** Two limits of f(xₙ) told apart by the figure's verdict (exact claims, so a plain comparison suffices). */
export const differ = (p: ImageLimit, q: ImageLimit) => p.kind === 'limit' && q.kind === 'limit' && Math.abs(p.value - q.value) > 1e-12;

export type Verdict =
  | { kind: 'inadmissible'; slot: 'A' | 'B'; why: 'not-to-a' | 'hits-a' }
  | { kind: 'two-limits' } // 4.4.3 (א): no limit
  | { kind: 'divergent'; slot: 'A' | 'B' } // 4.4.3 (ב): no limit
  | { kind: 'agree' } // the same limit: no conclusion
  | { kind: 'open' };

/** What the chosen sequences prove about lim_{x→a} f(x), by corollary 4.4.3. */
export function verdict(fn: FnId, seqA: SeqId, seqB: SeqId | null, k: number): Verdict {
  const slots: ['A' | 'B', SeqId][] = seqB ? [['A', seqA], ['B', seqB]] : [['A', seqA]];
  for (const [slot, s] of slots) {
    if (!SEQS[s].toA) return { kind: 'inadmissible', slot, why: 'not-to-a' };
    if (SEQS[s].hitsA) return { kind: 'inadmissible', slot, why: 'hits-a' };
  }
  for (const [slot, s] of slots) if (imageLimit(fn, s, k).kind === 'none') return { kind: 'divergent', slot };
  if (seqB && differ(imageLimit(fn, seqA, k), imageLimit(fn, seqB, k))) return { kind: 'two-limits' };
  if (slots.every(([, s]) => imageLimit(fn, s, k).kind === 'limit')) return { kind: 'agree' };
  return { kind: 'open' };
}

/**
 * The range [min, max] of f over the screen column [x1, x2] (x1 < x2, the column not containing 0), for drawing an
 * oscillating graph honestly: when the inner argument u sweeps at least a full period 2π over the column, the range
 * is the whole amplitude band (exact for sin(1/x), sin(π/x); for x·sin(1/x) the band ±max|x| is the sup over the
 * column up to the factor min|x|/max|x|, which is close to 1 on a narrow column). Otherwise f is sampled at steps of
 * at most 0.05 in u (between 2 and 400 samples) with both ends included.
 */
export function envelope(fn: FnId, x1: number, x2: number): [number, number] {
  const F = FNS[fn];
  const f = (x: number) => F.value(x, 'unknown');
  if (!F.osc) {
    const a = f(x1);
    const b = f(x2);
    return [Math.min(a, b), Math.max(a, b)];
  }
  const { u, amp } = F.osc;
  const span = Math.abs(u(x2) - u(x1));
  const A = Math.max(amp(x1), amp(x2));
  if (span >= 2 * PI) return [-A, A];
  const m = Math.max(2, Math.min(400, Math.ceil(span / 0.05) + 1));
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i <= m; i++) {
    const v = f(x1 + ((x2 - x1) * i) / m);
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return [lo, hi];
}

/** sequences that fit a function's chips (only those it offers) */
export const seqsOf = (fn: FnId) => FNS[fn].seqs;

/** snap c to a whole k in 1..30 */
export const kOf = (c: number) => Math.max(K_C_MIN, Math.min(K_C_MAX, Math.round(c * 10)));
