/**
 * The state, the text-step handling, the snapping and the Hebrew strings of `FunctionStudy` (see the header of
 * ../FunctionStudy.tsx for the API). Pure: no DOM, no canvas. Every number comes from src/math/study.ts.
 */

import { PRESETS, fitsMode, isStudyId, isStudyMode, snapValues, type Piece, type StudyId, type StudyMode } from '~/math/study';
import type { StepState } from '~/ui/steps';
import { iso } from '../core/iso';

export type Layer = 'asymptotes' | 'fprime' | 'fsecond' | 'extrema' | 'inflections';
export const LAYERS: Layer[] = ['asymptotes', 'fprime', 'fsecond', 'extrema', 'inflections'];
const isLayer = (v: unknown): v is Layer => typeof v === 'string' && (LAYERS as string[]).includes(v);

export interface FunctionStudyProps {
  id: string;
  mode?: StudyMode;
  /** the modes offered in a picker (none or one: no picker) */
  modes?: StudyMode[];
  fn?: StudyId;
  /** the presets offered as chips; only those that fit the current mode are shown (none or one: no chips) */
  fns?: StudyId[];
  x?: number;
  a?: number;
  b?: number;
  k?: number;
  layers?: Layer[];
  m?: number;
  bSlant?: number;
  tasks?: string[];
  /** filled by FunctionStudy.astro: the KaTeX HTML of each preset's formula, by preset id */
  formulas?: Record<string, string>;
}

export interface StudyState {
  mode: StudyMode;
  fn: StudyId;
  x: number;
  a: number;
  b: number;
  k: number;
  layers: Layer[];
  m: number;
  bs: number;
}

export const DEFAULT_FN: Record<StudyMode, StudyId> = { extrema: 'cubic', interval: 'quart8', study: 'rat', count: 'cubic31' };
export const DEFAULT_LAYERS: Record<StudyMode, Layer[]> = { extrema: ['fprime'], interval: [], study: ['asymptotes'], count: [] };

/** the smallest b − a the interval sliders allow */
export const GAP = 0.1;
export const M_RANGE: [number, number] = [-3, 3];
export const B_RANGE: [number, number] = [-10, 10];
/** a k within this of a local extremum value snaps to it (the slider's step is 0.01, so only one grid value does) */
export const K_MAGNET = 0.006;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** to the 0.01 grid, without floating-point tails */
export const snap2 = (v: number) => Number((Math.round(v * 100) / 100).toFixed(2));

export const snapX = (fn: StudyId, x: number) => snap2(clamp(x, ...PRESETS[fn].view.x));
export const snapM = (m: number) => snap2(clamp(m, ...M_RANGE));
export const snapBs = (b: number) => snap2(clamp(b, ...B_RANGE));
export function snapK(fn: StudyId, k: number): number {
  const v = snap2(clamp(k, ...PRESETS[fn].kRange));
  for (const e of snapValues(fn)) if (Math.abs(v - e) < K_MAGNET) return e;
  return v;
}
/** a and b on the 0.01 grid inside the preset's range, b − a ≥ GAP; the end the student moved yields last */
export function snapAB(fn: StudyId, a: number, b: number, moved: 'a' | 'b' | null): [number, number] {
  const iv = PRESETS[fn].iv ?? [0, 1];
  let A = snap2(clamp(a, iv[0], iv[1] - GAP));
  let B = snap2(clamp(b, iv[0] + GAP, iv[1]));
  if (B - A < GAP - 1e-9) {
    if (moved === 'b') A = snap2(B - GAP);
    else B = snap2(A + GAP);
  }
  return [A, B];
}

export const slantOf = (fn: StudyId) => {
  const P = PRESETS[fn];
  return (!!P.plusInf && P.plusInf.m !== 0) || (!!P.minusInf && P.minusInf.m !== 0);
};

export function defaultFn(mode: StudyMode, fns?: StudyId[]): StudyId {
  return (fns ?? []).find((id) => isStudyId(id) && fitsMode(id, mode)) ?? DEFAULT_FN[mode];
}

/** the preset's start for every per-preset key */
export function withFn(prev: Pick<StudyState, 'layers'>, mode: StudyMode, fn: StudyId, layers?: Layer[]): StudyState {
  const P = PRESETS[fn];
  const [a, b] = P.iv0 ?? [0, 1];
  return { mode, fn, x: snapX(fn, P.x0), a, b, k: snapK(fn, P.k0), layers: layers ?? prev.layers, m: 0, bs: 0 };
}

export function fresh(p: FunctionStudyProps): StudyState {
  const mode = isStudyMode(p.mode) ? p.mode : 'extrema';
  const fn = isStudyId(p.fn) && fitsMode(p.fn, mode) ? p.fn : defaultFn(mode, p.fns);
  const layers = Array.isArray(p.layers) ? p.layers.filter(isLayer) : DEFAULT_LAYERS[mode];
  const s = withFn({ layers }, mode, fn);
  return over(s, { x: p.x, a: p.a, b: p.b, k: p.k, m: p.m, bSlant: p.bSlant }, null);
}

/** apply the numeric keys of a step or of the props on top of a state */
function over(s: StudyState, st: StepState, moved: 'a' | 'b' | null): StudyState {
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  const next = { ...s };
  const x = num(st.x);
  if (x !== null) next.x = snapX(s.fn, x);
  const a = num(st.a);
  const b = num(st.b);
  if (a !== null || b !== null) [next.a, next.b] = snapAB(s.fn, a ?? s.a, b ?? s.b, moved);
  const k = num(st.k);
  if (k !== null) next.k = snapK(s.fn, k);
  const m = num(st.m);
  if (m !== null) next.m = snapM(m);
  const bs = num(st.bSlant);
  if (bs !== null) next.bs = snapBs(bs);
  if (Array.isArray(st.layers)) next.layers = st.layers.filter(isLayer);
  return next;
}

/**
 * A text step. A new mode keeps the preset if it fits, else takes the first fitting one of `fns`; naming a preset or a
 * mode resets x, a, b, k, m, bSlant to the preset's start unless the same step gives them, and a new mode resets the
 * layers to the mode's default unless the step gives them. Unknown keys and values that do not fit are ignored.
 */
export function applyStep(prev: StudyState, st: StepState, props: FunctionStudyProps): StudyState {
  const mode = isStudyMode(st.mode) ? st.mode : prev.mode;
  let fn = isStudyId(st.fn) ? st.fn : prev.fn;
  if (!fitsMode(fn, mode)) fn = fitsMode(prev.fn, mode) ? prev.fn : defaultFn(mode, props.fns);
  const base = fn !== prev.fn || mode !== prev.mode ? withFn(prev, mode, fn, mode !== prev.mode ? DEFAULT_LAYERS[mode] : prev.layers) : prev;
  return over(base, st, null);
}

export const sameState = (a: StudyState | null, b: StudyState) =>
  !!a &&
  a.mode === b.mode &&
  a.fn === b.fn &&
  a.x === b.x &&
  a.a === b.a &&
  a.b === b.b &&
  a.k === b.k &&
  a.m === b.m &&
  a.bs === b.bs &&
  [...a.layers].sort().join() === [...b.layers].sort().join();

/* ------------------------------------------------------------------ Hebrew strings */

export const MODE_NAME: Record<StudyMode, string> = {
  extrema: 'נקודות קיצון',
  interval: 'קיצון בקטע',
  study: 'חקירה',
  count: 'מספר פתרונות',
};

/** LTR isolate for math inside Hebrew text (no-break spaces; a readout renders it through MathText) */
export { iso };

export const LAYER_NAME: Record<Layer, string> = {
  asymptotes: 'אסימפטוטות',
  fprime: `סימן ${iso('f′')}`,
  fsecond: `סימן ${iso('f″')}`,
  extrema: 'נקודות קיצון',
  inflections: 'נקודות פיתול',
};

export const TASK_LABEL: Record<string, string> = {
  'classify-cubic': `בפונקציה ${iso('x³ − 3x² − 9x + 1')}, סמנו את שתי הנקודות הקריטיות וקבעו לכל אחת: מקסימום, מינימום או לא קיצון.`,
  'flat-not-extremum': `בפונקציה ${iso('x³')}, סמנו את הנקודה שבה ${iso('f′ = 0')} וקבעו אם היא נקודת קיצון.`,
  'closed-max': `בפונקציה ${iso('x⁴ − 8x²')}, קבעו במחוונים את הקטע ${iso('[−1, 3]')}, ובחרו ברשימת המועמדים את המקסימום ואחריו את המינימום.`,
  'slant-fit': `בפונקציה ${iso('x²/(x − 1)')}, הזיזו את m ואת b עד שהקו ${iso('y = mx + b')} יהיה האסימפטוטה המשופעת.`,
  'all-layers': `בפונקציה ${iso('x/(x² + 1)')}, הדליקו את כל השכבות, ובדקו שהגרף מתאים לכל אחת מהן.`,
  'count-threshold': `בפונקציה ${iso('eˣ/x')}, הזיזו את k לערך שבו למשוואה ${iso('f(x) = k')} יש בדיוק פתרון חיובי אחד.`,
  'count-edges': `בפונקציה ${iso('x³ − 3x + 1')}, מצאו את שני הערכים של k שבהם למשוואה ${iso('f(x) = k')} יש בדיוק שני פתרונות.`,
};

export const KIND_NAME = { max: 'מקסימום', min: 'מינימום', neither: 'לא קיצון' } as const;

/** a number for a readout: a typographic minus, at most `d` decimals, ∞ */
export function num(v: number, d = 4): string {
  if (v === Infinity) return '∞';
  if (v === -Infinity) return '−∞';
  if (Number.isNaN(v)) return '—';
  const r = Number(v.toFixed(d));
  return (Object.is(r, -0) ? 0 : r).toString().replace(/^-/, '−');
}

/** an exact form when the data has one, with its decimal: "7 − 4√2 ≈ 1.3431" */
export const exact = (v: number, s?: string, d = 4) => (s ? (Number.isInteger(v) ? s : `${s} ≈ ${num(v, d)}`) : num(v, d));

/** y = mx + b as text */
export function lineText(m: number, b: number): string {
  const mx = m === 0 ? '' : m === 1 ? 'x' : m === -1 ? '−x' : `${num(m, 2)}x`;
  if (!mx) return `y = ${num(b, 2)}`;
  if (b === 0) return `y = ${mx}`;
  return `y = ${mx} ${b < 0 ? '−' : '+'} ${num(Math.abs(b), 2)}`;
}

/** an interval of x as text, from a piece */
export function pieceText(pc: Piece): string {
  const lo = pc.lo === -Infinity ? '(−∞' : `${pc.loIn ? '[' : '('}${num(pc.lo, 3)}`;
  const hi = pc.hi === Infinity ? '∞)' : `${num(pc.hi, 3)}${pc.hiIn ? ']' : ')'}`;
  return `${lo}, ${hi}`;
}

/** the values a piece takes, as an interval of y */
export function imageText(pc: Piece): string {
  const [loV, loIn, hiV, hiIn] = pc.dir > 0 ? [pc.from, pc.loIn, pc.to, pc.hiIn] : [pc.to, pc.hiIn, pc.from, pc.loIn];
  const l = loV === -Infinity ? '(−∞' : `${loIn ? '[' : '('}${num(loV, 3)}`;
  const r = hiV === Infinity ? '∞)' : `${num(hiV, 3)}${hiIn ? ']' : ')'}`;
  return `${l}, ${r}`;
}

/** mode interval: what the whole domain says, where it is not a closed interval (טענה 5.8.5) */
export const INTERVAL_NOTE: Partial<Record<StudyId, string>> = {
  inv: `התחום של f הוא ${iso('(0, ∞)')}, קטע פתוח: האיור מראה רק את ${iso('[0.5, 8]')}. על קטע סגור ${iso('[a, b]')} בתוכו מובטחים מקסימום ומינימום (משפט 4.4.2); על התחום כולו אין מקסימום (f שואפת ל-∞ בשני הקצוות), והמינימום הוא ${iso('12')}, ב-${iso('x = 2')} (טענה 5.8.5).`,
  lnx2: `התחום של f הוא ${iso('(0, ∞)')}, קטע פתוח: על קטע סגור ${iso('[a, b]')} בתוכו מובטחים מקסימום ומינימום (משפט 4.4.2); על התחום כולו אין מינימום (f שואפת ל-${iso('−∞')} בשני הקצוות), והמקסימום הוא ${iso('−1')}, ב-${iso('x = 1')}.`,
};
