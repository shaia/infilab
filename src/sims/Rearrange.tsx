/**
 * Rearrange: lesson 3.9's figure, rearrangements of a series (הגדרה 3.9.1), Riemann's construction (משפט 3.9.4),
 * Dirichlet's theorem on absolutely convergent series (משפט 3.9.3) and the order "two positive, one negative"
 * (טענה 3.9.5). The partial sums S_n of the rearranged series are dots over n = 1 … N joined by a thin line (--curve);
 * a dot is **filled** when the term taken at that step is positive and **hollow** when it is negative (shape, not
 * colour). A dashed ghost dot at n = N + 1 is where the next term (readout "next") would take S.
 *
 * Lines (all --limit, green): the target L of the greedy construction (solid, "L"); for target ∞ / −∞ the levels
 * 1, 2, 3, … it has to pass (dashed); for 'osc' the two levels lo and hi (dashed); the sum the course proves for this
 * order (solid, "ln 2", "(3/2)·ln 2"); for abs-conv the reference sum S of the series (dashed, "S"), a computed value
 * (within 2.5·10⁻⁹ by מסקנה 3.7.2), never presented as exact (it is π²/12, which the course does not prove).
 * Greedy with a numeric L on a conditionally convergent series: the ε-colour band L ± b, where b is the proved
 * overshoot bound of `overshoot` (the last term of the sign that brings S back); it shrinks because the terms → 0.
 * Greedy on abs-conv: from the step at which the run is **certainly** stuck (`stuckAt`, a proved bound on the remaining
 * terms of the needed sign), a warm dashed curve n ↦ S_n + (bound on the positive terms not yet used) (or S_n − …)
 * stays on its side of the level: the run never crosses it again, never uses a term of the other sign again, and so is
 * not a rearrangement; 3.9.3 does not apply to it. That is the step of 3.9.4 that needs ∑aₙ⁺ = ∑aₙ⁻ = ∞ (3.8.3).
 *
 * Use:   <Spread figure={Rearrange} figureProps={{ preset: 'alt-harmonic', presets: ['alt-harmonic', 'alt-sqrt',
 *                 'abs-conv'], mode: 'greedy', modes: ['natural', 'greedy', 'two-one'], target: 1.5, targets: ['inf'],
 *                 N: 60, tasks: ['reach-two', 'to-infinity', 'abs-stuck'] }}>
 *        <Step fig="fig-3-9a" set={{ preset: 'alt-harmonic', mode: 'greedy', target: 2, N: 30 }} id="riemann">
 *
 * PROPS (all optional except `id`, which the .astro wrapper takes from the Spread)
 *   preset       'alt-harmonic' (1 − 1/2 + 1/3 − …) | 'alt-sqrt' (1 − 1/√2 + 1/√3 − …) | 'abs-conv' (1 − 1/2² + 1/3²
 *                − …). Default 'alt-harmonic'.
 *   presets      the presets offered as chips (none or one: no chips).
 *   mode         'natural' | 'greedy' | 'two-one' | 'blocks' (p positive, then q negative). Default 'greedy'.
 *   modes        the modes offered as chips (none or one: no chips).
 *   target       greedy: a number in [−2, 3] (snapped to 0.05) or 'inf' | '-inf' | 'osc'. Default 1.
 *   targets      the special targets offered as chips beside the target slider: any of 'inf', '-inf', 'osc'.
 *   lo, hi       the two levels of 'osc' (numbers, lo < hi). Default 0 and 1.
 *   N            the number of terms drawn, 10 … 600. Default 60.
 *   p, q         blocks: 1 … 5 each. Default 2 and 1.
 *   blocksExact  draw and state ln 2 + ½ ln(p/q) for alt-harmonic in blocks p:q (only when the lesson derives it).
 *                Default false: then only 1:1 (ln 2, 3.7.5) and 2:1 ((3/2) ln 2, 3.9.5) have a limit line.
 *   tasks        task ids below.
 * STEP KEYS  preset, mode, target, lo, hi, N, p, q (as the props). A step never ticks a task.
 * CONTROLS, in this order: preset chips, mode chips, [greedy] the target slider "L: היעד" (dir="ltr") and the special
 *   target chips "∞", "−∞", "מתנדנד"; [blocks] sliders p and q; the slider N; the button "הפעלה" (plays the run from
 *   n = 1 to N; in still mode, or with reduced motion, it shows the final state at once). Keyboard on the canvas:
 *   ← → change N by one (one more or one fewer term). Reset "איפוס" restores the props' state.
 * READOUTS (data-readout=…)
 *   state    hidden; data-preset, data-mode, data-target ("2", "inf", "-inf", "osc"), data-n.
 *   formula  the series and the order in words.
 *   sum      "S₆₀ = 1.95277"; [data-n] the number of terms shown, [data-sum] S_n to 5 decimals.
 *   next     [data-next] the signed next term ("+1/113"), and in greedy the reason.
 *   used     [data-pos] J, [data-neg] K: the positive terms used are exactly the first J (1, 1/3, …), the negative ones
 *            the first K.
 *   limit    [data-kind] exact | target | reference | none, [data-limit] its text ("ln 2", "(3/2)·ln 2", "L = 2",
 *            "∞", "S ≈ 0.8225", or "" for none).
 *   bound    greedy, numeric L, conditionally convergent preset, once defined: [data-bound] b to 5 decimals.
 *   stuck    greedy on abs-conv: [data-stuck] the step from which the run is certainly stuck (it may be beyond N: the
 *            text says so).
 * TASKS (ticked only by the learner's own change, never in the exact state the last text step produced)
 *   reach-two       preset alt-harmonic, mode greedy, the learner moved the target to L = 2.
 *   reach-negative  a conditionally convergent preset, greedy, the learner moved the target below 0.
 *   to-infinity     a conditionally convergent preset, greedy, the learner picked the chip ∞ (offer 'inf' in targets).
 *   two-one         preset alt-harmonic, the learner chose the order two-one (mode two-one, or blocks with p = 2,
 *                   q = 1) by a change of mode, p, q or preset.
 *   abs-stuck       preset abs-conv, greedy: the learner has set two different targets, each certainly stuck.
 *   abs-same        preset abs-conv: the learner has looked at two different orders among natural / two-one / blocks
 *                   p:q (blocks 1:1 is natural, 2:1 is two-one), by own changes; all end near the same S.
 * Motion: only the button "הפעלה" animates, and it checks motionAllowed() before every frame.
 */

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  HORIZON_MAX,
  PRESETS,
  PRESET_IDS,
  fmtTarget,
  knownLimit,
  overshoot,
  rearrange,
  termText,
  type Mode,
  type PresetId,
  type Run,
  type Target,
} from '~/math/rearrange';
import { motionAllowed } from '~/progress/settings';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo } from './core/canvas';
import { withAlpha } from './core/ink';
import { drawAxes, insetBox, makePlot } from './core/plot';
import SimShell, { Toggle, type TaskDef } from './core/SimShell';

type Special = 'inf' | '-inf' | 'osc';

const TASK_LABEL: Record<string, string> = {
  'reach-two': 'גרמו לטור ⁦1 − 1/2 + 1/3 − …⁩ להתכנס ל-⁦2⁩: הזיזו בעצמכם את היעד ל-⁦L = 2⁩.',
  'reach-negative': 'בחרו בעצמכם יעד שלילי, וראו את אותם איברים מתכנסים למספר שלילי.',
  'to-infinity': 'בחרו את היעד ∞: סידור של אותם איברים שהסכומים החלקיים שלו שואפים לאינסוף.',
  'two-one': 'עברו לסדר "שני חיוביים ואחריהם שלילי אחד", והשוו את הסכום ל-⁦(3/2)·ln 2⁩.',
  'abs-stuck': 'בטור ⁦1 − 1/2² + 1/3² − …⁩, נסו שני יעדים שונים וראו שהבנייה נתקעת בשניהם.',
  'abs-same': 'בטור ⁦1 − 1/2² + 1/3² − …⁩, הסתכלו על שני סדרים שונים וראו שהסכום לא זז.',
};

const MODE_LABEL: Record<Mode, string> = {
  natural: 'הסדר הרגיל',
  greedy: 'הבנייה של רימן',
  'two-one': 'שניים ואחד',
  blocks: 'בלוקים',
};
/** a count with its noun in Hebrew: 1 → "חיובי אחד", k → "k חיוביים" */
const countWord = (k: number, one: string, many: string) => (k === 1 ? `${one} אחד` : `${k} ${many}`);
const SPECIAL_LABEL: Record<Special, string> = { inf: '∞', '-inf': '−∞', osc: 'מתנדנד' };
const MODES_ALL: Mode[] = ['natural', 'greedy', 'two-one', 'blocks'];
const SPECIALS: Special[] = ['inf', '-inf', 'osc'];

const N_MIN = 10;
const N_MAX = 600;
const L_MIN = -2;
const L_MAX = 3;
const L_STEP = 0.05;

const isPreset = (v: unknown): v is PresetId => typeof v === 'string' && (PRESET_IDS as string[]).includes(v);
const isMode = (v: unknown): v is Mode => typeof v === 'string' && (MODES_ALL as string[]).includes(v);
const isSpecial = (v: unknown): v is Special => typeof v === 'string' && (SPECIALS as string[]).includes(v);
const clampInt = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)));
const snapL = (v: number) => Number((Math.max(L_MIN, Math.min(L_MAX, Math.round(v / L_STEP) * L_STEP))).toFixed(2));

interface State {
  preset: PresetId;
  mode: Mode;
  target: Target;
  /** the last numeric target, kept for the slider while a special target is on */
  lastL: number;
  lo: number;
  hi: number;
  N: number;
  p: number;
  q: number;
}

export interface RearrangeProps {
  id: string;
  preset?: PresetId;
  presets?: PresetId[];
  mode?: Mode;
  modes?: Mode[];
  target?: Target;
  targets?: Special[];
  lo?: number;
  hi?: number;
  N?: number;
  p?: number;
  q?: number;
  blocksExact?: boolean;
  tasks?: string[];
}

function normTarget(v: unknown, fallback: Target): Target {
  if (typeof v === 'number' && Number.isFinite(v)) return snapL(v);
  if (isSpecial(v)) return v;
  return fallback;
}

function fresh(p: RearrangeProps): State {
  const target = normTarget(p.target, 1);
  const lo = typeof p.lo === 'number' ? p.lo : 0;
  const hi = typeof p.hi === 'number' && p.hi > lo ? p.hi : lo + 1;
  return {
    preset: isPreset(p.preset) ? p.preset : 'alt-harmonic',
    mode: isMode(p.mode) ? p.mode : 'greedy',
    target,
    lastL: typeof target === 'number' ? target : 1,
    lo,
    hi,
    N: clampInt(p.N ?? 60, N_MIN, N_MAX),
    p: clampInt(p.p ?? 2, 1, 5),
    q: clampInt(p.q ?? 1, 1, 5),
  };
}

function applyStep(prev: State, st: StepState): State {
  const next = { ...prev };
  if (isPreset(st.preset)) next.preset = st.preset;
  if (isMode(st.mode)) next.mode = st.mode;
  if ('target' in st) next.target = normTarget(st.target, next.target);
  if (typeof next.target === 'number') next.lastL = next.target;
  if (typeof st.lo === 'number') next.lo = st.lo;
  if (typeof st.hi === 'number') next.hi = st.hi;
  if (!(next.hi > next.lo)) next.hi = next.lo + 1;
  if (typeof st.N === 'number') next.N = clampInt(st.N, N_MIN, N_MAX);
  if (typeof st.p === 'number') next.p = clampInt(st.p, 1, 5);
  if (typeof st.q === 'number') next.q = clampInt(st.q, 1, 5);
  return next;
}

const keyOf = (s: State) => `${s.preset}|${s.mode}|${String(s.target)}|${s.lo}|${s.hi}|${s.N}|${s.p}|${s.q}`;
/** the order as a block pattern (natural = 1:1, two-one = 2:1), for the task abs-same */
const orderKey = (s: State) => (s.mode === 'natural' ? '1:1' : s.mode === 'two-one' ? '2:1' : s.mode === 'blocks' ? `${s.p}:${s.q}` : null);

function runOf(s: State): Run {
  const absolute = PRESETS[s.preset].absolute;
  return rearrange(s.preset, s.mode, s.N, {
    target: s.target,
    p: s.p,
    q: s.q,
    lo: s.lo,
    hi: s.hi,
    horizon: absolute && s.mode === 'greedy' ? HORIZON_MAX : 0,
  });
}

const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sub = (k: number) => String(k).split('').map((d) => SUB[Number(d)]).join('');
/** LTR-isolated text (LRI … PDI) for formulas inside Hebrew */
const ltr = (t: string) => `⁦${t}⁩`;
const fx = (v: number) => {
  const t = v.toFixed(5);
  return t.startsWith('-') ? `−${t.slice(1)}` : t;
};
/** the exact text of the proved tail bounds of abs-conv (src/math/rearrange.ts) */
const posTailText = (J: number) => (J === 0 ? '3/2' : `1/${2 * (2 * J - 1)}`);
const negTailText = (K: number) => (K === 0 ? '1/2' : `1/${4 * K}`);
const CITE_WORD: Record<string, string> = { '3.7.5': 'מסקנה', '3.9.5': 'טענה', '3.9.4': 'משפט', '3.9.3': 'משפט' };

/** A slider whose label has a line of its own (the shared Slider squeezes the range input at 390 px). */
function WideSlider(p: { label: string; value: number; min: number; max: number; step: number; format: (v: number) => string; onChange: (v: number) => void }) {
  return (
    <label class="slider" style={{ gridTemplateColumns: 'minmax(0, 1fr) auto', rowGap: '2px' }}>
      <span class="slider-label" style={{ gridColumn: '1 / -1', whiteSpace: 'normal' }}>
        {p.label}
      </span>
      <input
        type="range"
        dir="ltr"
        min={p.min}
        max={p.max}
        step={p.step}
        value={p.value}
        aria-valuetext={p.format(p.value)}
        onInput={(e) => p.onChange(Number((e.target as HTMLInputElement).value))}
      />
      <output class="q">{p.format(p.value)}</output>
    </label>
  );
}

export default function Rearrange(props: RearrangeProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  /** the number of terms shown while "הפעלה" plays; null = all N */
  const [shown, setShown] = useState<number | null>(null);
  const [live, setLive] = useState('');
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const stepKey = useRef<string | null>(null);
  const stuckTargets = useRef(new Set<string>());
  const seenOrders = useRef(new Set<string>());

  const run = useMemo(() => runOf(s), [keyOf(s)]);
  const P = PRESETS[s.preset];
  const n = shown === null ? s.N : Math.max(1, Math.min(s.N, shown));
  const S = run.sums[n];
  const order = run.order.slice(0, n);
  const J = order.filter((i) => i % 2 === 1).length;
  const K = n - J;
  const nextIdx = n < s.N ? run.order[n] : run.next;
  const nextText = termText(s.preset, nextIdx);
  const limit = knownLimit(s.preset, s.mode, { target: s.target, p: s.p, q: s.q, blocksExact: props.blocksExact });
  const numericL = s.mode === 'greedy' && typeof s.target === 'number' ? s.target : null;
  const bound = numericL !== null && !P.absolute ? overshoot(run, numericL, n) : null;
  const stuck = s.mode === 'greedy' && P.absolute ? run.stuckAt : null;

  /** The student's own change: the only path that can tick a task (see the header). */
  const userSet = (patch: Partial<State>) => {
    const next = { ...s, ...patch };
    if (typeof next.target === 'number') next.lastL = next.target;
    next.N = clampInt(next.N, N_MIN, N_MAX);
    setS(next);
    setShown(null);
    if (keyOf(next) === stepKey.current) return;
    const has = (t: string) => props.tasks?.includes(t);
    const mark = (t: string) => markTask(`${props.id}:${t}`);
    const absolute = PRESETS[next.preset].absolute;
    const greedy = next.mode === 'greedy';
    const movedTarget = 'target' in patch && patch.target !== s.target;
    if (has('reach-two') && movedTarget && greedy && next.preset === 'alt-harmonic' && next.target === 2) mark('reach-two');
    if (has('reach-negative') && movedTarget && greedy && !absolute && typeof next.target === 'number' && next.target < 0) mark('reach-negative');
    if (has('to-infinity') && movedTarget && greedy && !absolute && next.target === 'inf') mark('to-infinity');
    const orderChanged = 'mode' in patch || 'p' in patch || 'q' in patch || 'preset' in patch;
    if (has('two-one') && orderChanged && next.preset === 'alt-harmonic' && orderKey(next) === '2:1') mark('two-one');
    if (has('abs-stuck') && movedTarget && greedy && next.preset === 'abs-conv' && runOf(next).stuckAt !== null) {
      stuckTargets.current.add(String(next.target));
      if (stuckTargets.current.size >= 2) mark('abs-stuck');
    }
    if (has('abs-same') && orderChanged && next.preset === 'abs-conv') {
      const before = s.preset === 'abs-conv' ? orderKey(s) : null;
      const after = orderKey(next);
      if (before && after && before !== after) seenOrders.current.add(before);
      if (after) seenOrders.current.add(after);
      if (seenOrders.current.size >= 2) mark('abs-same');
    }
  };

  useEffect(
    () =>
      subscribeSteps(props.id, (st) => {
        setShown(null);
        setS((prev) => {
          const next = applyStep(prev, st);
          stepKey.current = keyOf(next);
          return next;
        });
      }),
    [props.id],
  );

  // "הפעלה": n grows from 1 to N, about 40 terms a second, at most 6 seconds; nothing moves without motionAllowed()
  useEffect(() => {
    if (shown === null) return;
    if (!motionAllowed()) {
      setShown(null);
      return;
    }
    const perSec = Math.max(40, s.N / 6);
    let raf = 0;
    let last = performance.now();
    let acc = shown;
    const frame = (now: number) => {
      if (!motionAllowed()) {
        setShown(null);
        return;
      }
      acc += ((now - last) / 1000) * perSec;
      last = now;
      if (acc >= s.N) {
        setShown(null);
        return;
      }
      setShown(Math.floor(acc));
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // the loop owns `shown` once started: restart only when a run starts or the run changes
  }, [shown === null, keyOf(s)]);

  const play = () => {
    if (!motionAllowed()) {
      setShown(null);
      setLive('מצב שקט: הציור מראה את כל האיברים מיד.');
      return;
    }
    setShown(1);
  };

  // ----- texts -----
  const Ltext = typeof s.target === 'number' ? fmtTarget(s.target) : SPECIAL_LABEL[s.target];
  const orderText =
    s.mode === 'natural'
      ? 'בסדר הרגיל'
      : s.mode === 'two-one'
        ? 'שני חיוביים ואחריהם שלילי אחד, וחוזר חלילה'
        : s.mode === 'blocks'
          ? `${countWord(s.p, 'חיובי', 'חיוביים')} ${s.p === 1 ? 'ואחריו' : 'ואחריהם'} ${countWord(s.q, 'שלילי', 'שליליים')}, וחוזר חלילה`
          : s.target === 'inf'
            ? 'הבנייה של רימן אל ∞: חיוביים עד שהסכום עובר את 1, שלילי אחד; עד שעובר את 2, שלילי אחד; וכן הלאה'
            : s.target === '-inf'
              ? 'הבנייה של רימן אל −∞: שליליים עד שהסכום יורד מתחת ל-(−1), חיובי אחד; עד מתחת ל-(−2), חיובי אחד; וכן הלאה'
              : s.target === 'osc'
                ? `חיוביים עד שהסכום עובר את ${ltr(fmtTarget(s.hi))}, שליליים עד שהוא יורד מתחת ל-${ltr(fmtTarget(s.lo))}, וחוזר חלילה`
                : `הבנייה של רימן אל ${ltr(`L = ${Ltext}`)}: איבר חיובי כל עוד ${ltr('S ≤ L')}, ואחרת שלילי`;
  const nextReason =
    numericL !== null ? (S <= numericL ? `(חיובי, כי ${ltr(`S${sub(n)} ≤ L`)})` : `(שלילי, כי ${ltr(`S${sub(n)} > L`)})`) : '';

  const limitText = (() => {
    if (limit.kind === 'exact') return `הסכום של הסידור הזה הוא ${ltr(limit.text)}${limit.cite ? ` (${CITE_WORD[limit.cite] ?? ''} ${limit.cite})` : ''}.`;
    if (limit.kind === 'target')
      return limit.text === '∞' || limit.text === '−∞'
        ? `לפי משפט רימן 3.9.4 הסכומים החלקיים של הסידור הזה שואפים ל-${ltr(limit.text)}.`
        : `לפי משפט רימן 3.9.4 הסידור הזה מתכנס ל-${ltr(limit.text)}.`;
    if (limit.kind === 'reference')
      return `הטור מתכנס בהחלט: לפי משפט 3.9.3 לכל סידור מחדש שלו אותו סכום ${ltr(limit.text)} (ערך מחושב, לא נוסחה מדויקת).`;
    if (s.mode === 'greedy' && s.target === 'osc')
      return `לסכומים החלקיים אין גבול: הם עוברים שוב ושוב מעל ${ltr(fmtTarget(s.hi))} ומתחת ל-${ltr(fmtTarget(s.lo))} (3.9.4).`;
    if (s.preset === 'alt-sqrt' && s.mode === 'natural') return 'הטור מתכנס לפי משפט לייבניץ 3.7.1; את סכומו אין לנו בנוסחה.';
    return 'את הסכום של הסידור הזה הקורס אינו מחשב; הציור הוא עדות בלבד.';
  })();

  const boundText = (() => {
    if (bound === null || numericL === null) return '';
    const above = S > numericL;
    let m = n;
    while (m >= 1 && Math.sign(run.terms[m - 1]) !== (above ? 1 : -1)) m--;
    const bt = P.bText(run.order[m - 1]);
    return above
      ? `${ltr(`S${sub(n)} > L`)}, ולכן ${ltr(`0 < S${sub(n)} − L ≤ ${bt}`)}: האיבר החיובי האחרון שנלקח.`
      : `${ltr(`S${sub(n)} ≤ L`)}, ולכן ${ltr(`0 ≤ L − S${sub(n)} < ${bt}`)}: השלילי האחרון שנלקח, בערכו המוחלט.`;
  })();

  const upTo = s.target === 'inf' ? 'את הרמה הבאה' : s.target === 'osc' ? `את ${ltr(fmtTarget(s.hi))}` : `את ${ltr('L')}`;
  const downTo = s.target === '-inf' ? 'מתחת לרמה הבאה' : s.target === 'osc' ? `מתחת ל-${ltr(fmtTarget(s.lo))}` : `מתחת ל-${ltr('L')}`;
  const stuckText = (() => {
    if (stuck === null) return s.mode === 'greedy' && P.absolute ? `הבנייה לא נתקעה בוודאות עד הצעד ${ltr(String(HORIZON_MAX))}.` : '';
    if (stuck > n) return `עד ${ltr(`n = ${n}`)} הבנייה עוד לא נתקעה, אבל מהצעד ${ltr(String(stuck))} היא תקועה בוודאות (מעבר לחלון).`;
    const from = stuck === 0 ? 'כבר מההתחלה' : `מהצעד ${ltr(String(stuck))}`;
    const Js = run.order.slice(0, stuck).filter((i) => i % 2 === 1).length;
    const Ks = stuck - Js;
    return run.stuckSign === 1
      ? `${from} הבנייה תקועה: כל האיברים החיוביים שנותרו יחד קטנים מ-${ltr(posTailText(Js))}, וזה לא מספיק כדי לעבור ${upTo}. מעכשיו היא לוקחת רק חיוביים, ואת השלילי ${ltr(P.bText(2 * Ks + 2))} לא תיקח לעולם: זה לא סידור מחדש.`
      : `${from} הבנייה תקועה: כל האיברים השליליים שנותרו יחד קטנים בערכם המוחלט מ-${ltr(negTailText(Ks))}, וזה לא מספיק כדי לרדת ${downTo}. מעכשיו היא לוקחת רק שליליים, ואת החיובי ${ltr(P.bText(2 * Js + 1))} לא תיקח לעולם: זה לא סידור מחדש.`;
  })();

  useEffect(() => {
    if (shown !== null) return;
    const id = setTimeout(() => {
      setLive(
        [
          `${P.formula}, ${orderText.replace(/[⁦⁩]/g, '')}.`,
          `אחרי ${s.N} איברים הסכום החלקי ${fx(run.sums[s.N])}.`,
          `האיבר הבא ${termText(s.preset, run.next)}.`,
          limitText.replace(/[⁦⁩]/g, ''),
          stuckText.replace(/[⁦⁩]/g, ''),
        ].join(' '),
      );
    }, 300);
    return () => clearTimeout(id);
  }, [keyOf(s), shown === null]);

  // ----- drawing -----
  const draw = ({ ctx, view, palette: c }: FrameInfo) => {
    const narrow = view.w < 420;
    const box = insetBox({ x: 0, y: 0, w: view.w, h: view.h }, { l: narrow ? 40 : 50, r: narrow ? 52 : 70, t: 46, b: 44 });
    const sums = run.sums.slice(0, n + 1);
    const ghost = S + (nextIdx % 2 === 1 ? 1 : -1) * P.b(nextIdx);
    const vals = [...sums, ghost];
    if (numericL !== null) vals.push(numericL);
    if (s.mode === 'greedy' && s.target === 'osc') vals.push(s.lo, s.hi);
    if (limit.value !== null && Number.isFinite(limit.value)) vals.push(limit.value);
    let yLo = Math.min(...vals);
    let yHi = Math.max(...vals);
    const pad = Math.max(0.1, (yHi - yLo) * 0.08);
    yLo -= pad;
    yHi += pad;
    const plot = makePlot(box, { min: 0, max: n + 1, label: 'n' }, { min: yLo, max: yHi, label: 'Sₙ' });
    const { px, py } = plot;
    const xEnd = box.x + box.w;
    const inView = (v: number) => v >= yLo && v <= yHi;

    // the overshoot band L ± b (greedy, conditionally convergent)
    if (bound !== null && numericL !== null) {
      const yt = py(Math.min(yHi, numericL + bound));
      const yb = py(Math.max(yLo, numericL - bound));
      ctx.save();
      ctx.fillStyle = c.epsBand;
      ctx.fillRect(box.x, yt, box.w, yb - yt);
      ctx.restore();
    }
    drawAxes(ctx, plot, c);

    const hline = (v: number, color: string, width: number, dash: number[]) => {
      if (!inView(v)) return;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(box.x, py(v));
      ctx.lineTo(xEnd, py(v));
      ctx.stroke();
      ctx.restore();
    };
    const label = (text: string, v: number, color: string, dy = 0) => {
      if (!inView(v)) return;
      ctx.save();
      ctx.font = `600 11px ${c.fontUi}`;
      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = color;
      ctx.fillText(text, xEnd + 4, py(v) + dy);
      ctx.restore();
    };

    // green lines: the target / levels, the proved sum, the reference sum
    if (numericL !== null) {
      hline(numericL, c.limit, 2, []);
      label(`L = ${Ltext}`, numericL, c.limit, limit.kind === 'reference' && Math.abs(py(numericL) - py(limit.value ?? 0)) < 12 ? -7 : 0);
    }
    if (s.mode === 'greedy' && (s.target === 'inf' || s.target === '-inf')) {
      const sg = s.target === 'inf' ? 1 : -1;
      for (let k = 1; k <= run.level + 1; k++) {
        hline(sg * k, withAlpha(c.limit, 0.7), 1.3, [6, 4]);
        label(String(sg * k).replace('-', '−'), sg * k, c.limit);
      }
    }
    if (s.mode === 'greedy' && s.target === 'osc') {
      hline(s.lo, withAlpha(c.limit, 0.8), 1.5, [6, 4]);
      hline(s.hi, withAlpha(c.limit, 0.8), 1.5, [6, 4]);
      label(fmtTarget(s.lo), s.lo, c.limit);
      label(fmtTarget(s.hi), s.hi, c.limit);
    }
    if (limit.kind === 'exact' && limit.value !== null) {
      hline(limit.value, c.limit, 2, []);
      label(limit.text, limit.value, c.limit);
    }
    if (limit.kind === 'reference' && limit.value !== null) {
      hline(limit.value, c.limit, 1.6, [8, 4]);
      label('S', limit.value, c.limit, numericL !== null && Math.abs(py(numericL) - py(limit.value)) < 12 ? 7 : 0);
    }

    // abs-conv, greedy: from the stuck step, the proved ceiling (floor) of everything still reachable
    if (stuck !== null && stuck <= n) {
      ctx.save();
      ctx.fillStyle = withAlpha(c.ink3, 0.07);
      ctx.fillRect(px(stuck), box.y, xEnd - px(stuck), box.h);
      ctx.strokeStyle = c.eps;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      let Jm = run.order.slice(0, stuck).filter((i) => i % 2 === 1).length;
      let Km = stuck - Jm;
      for (let m = stuck; m <= n; m++) {
        if (m > stuck) {
          if (run.order[m - 1] % 2 === 1) Jm++;
          else Km++;
        }
        const y = run.stuckSign === 1 ? run.sums[m] + P.posTail(Jm) : run.sums[m] - P.negTail(Km);
        const sy = py(Math.max(yLo, Math.min(yHi, y)));
        if (m === stuck) ctx.moveTo(px(m), sy);
        else ctx.lineTo(px(m), sy);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = c.ink2;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px(stuck), box.y);
      ctx.lineTo(px(stuck), box.y + box.h);
      ctx.stroke();
      ctx.restore();
    }

    // the partial sums: a thin line from S₀ = 0, then filled (positive term) or hollow (negative term) dots
    ctx.save();
    ctx.strokeStyle = withAlpha(c.curve, 0.55);
    ctx.lineWidth = 1.2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(px(0), py(0));
    for (let m = 1; m <= n; m++) ctx.lineTo(px(m), py(sums[m]));
    ctx.stroke();
    ctx.restore();
    const r = Math.max(1.6, Math.min(4.4, (box.w / (n + 1)) * 0.3));
    for (let m = 1; m <= n; m++) {
      const x = px(m);
      const y = py(sums[m]);
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      if (run.terms[m - 1] > 0) {
        ctx.fillStyle = c.curve;
        ctx.fill();
      } else {
        ctx.fillStyle = c.paper;
        ctx.strokeStyle = c.curve;
        ctx.lineWidth = Math.max(1.1, r * 0.4);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
    // the next term: a dashed ghost at n + 1 (just past the window's last tick)
    ctx.save();
    ctx.strokeStyle = c.ink3;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(px(n), py(S));
    ctx.lineTo(px(n + 1), py(ghost));
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px(n + 1), py(ghost), Math.max(r, 3), 0, 2 * Math.PI);
    ctx.stroke();
    ctx.restore();
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.5, worldHeight: 1, animate: false });
  useEffect(invalidate, [keyOf(s), n, props.blocksExact]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      userSet({ N: Math.min(N_MAX, s.N + 1) });
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      userSet({ N: Math.max(N_MIN, s.N - 1) });
    }
  };

  const presets = props.presets ?? [];
  const modes = props.modes ?? [];
  const specials = (props.targets ?? []).filter(isSpecial);
  const targetAttr = typeof s.target === 'number' ? String(s.target) : s.target;

  return (
    <SimShell
      fig={props.id}
      label={`איור חי: הסכומים החלקיים של הטור ${P.formula}, ${orderText.replace(/[⁦⁩]/g, '')}, כנקודות מעל n עד n = ${n}. נקודה מלאה: האיבר שנוסף בצעד הזה חיובי; נקודה חלולה: שלילי. ${limitText.replace(/[⁦⁩]/g, '')} ${stuckText.replace(/[⁦⁩]/g, '')} במקלדת: חץ ימינה ושמאלה מוסיפים או מורידים איבר.`}
      canvasRef={canvasRef}
      aspect={1.5}
      live={live}
      tasks={tasks}
      onKeyDown={onKeyDown}
      onReset={() => {
        setS(fresh(props));
        setShown(null);
        setLive('האיור אופס.');
      }}
      readout={
        <>
          <span data-readout="state" hidden data-preset={s.preset} data-mode={s.mode} data-target={targetAttr} data-n={String(n)} />
          <span data-readout="formula">
            <b class="q">{ltr(P.formula)}</b>, {orderText}
          </span>
          <span data-readout="sum">
            אחרי <b class="q">{ltr('N = ')}<span data-n>{String(n)}</span></b> איברים:{' '}
            <b class="q">
              {ltr(`S${sub(n)} = `)}
              <span data-sum>{ltr(fx(S))}</span>
            </b>
          </span>
          <span data-readout="next">
            האיבר הבא: <b class="q" data-next>{ltr(nextText)}</b> {nextReason}
          </span>
          <span data-readout="used">
            נלקחו <b class="q" data-pos>{String(J)}</b> {J === 1 ? 'איבר חיובי' : 'איברים חיוביים'}{J > 0 ? ` (עד ${ltr(P.bText(2 * J - 1))})` : ''} ו-
            <b class="q" data-neg>{String(K)}</b> {K === 1 ? 'שלילי' : 'שליליים'}{K > 0 ? ` (עד ${ltr(P.bText(2 * K))})` : ''}, כל אחד מהם פעם אחת ובלי לדלג.
          </span>
          <span data-readout="limit" data-kind={limit.kind} data-limit={limit.text}>
            {limitText}
          </span>
          {bound !== null && (
            <span data-readout="bound" data-bound={bound.toFixed(5)}>
              {boundText}
            </span>
          )}
          {s.mode === 'greedy' && P.absolute && (
            <span data-readout="stuck" data-stuck={stuck === null ? '' : String(stuck)}>
              {stuckText}
            </span>
          )}
        </>
      }
      controls={
        <>
          {presets.length > 1 && (
            <div class="group" role="group" aria-label="הטור">
              {presets.map((id) => (
                <Toggle key={id} label={PRESETS[id].name} on={s.preset === id} onChange={() => id !== s.preset && userSet({ preset: id })} />
              ))}
            </div>
          )}
          {modes.length > 1 && (
            <div class="group" role="group" aria-label="הסדר">
              {modes.map((m) => (
                <Toggle key={m} label={MODE_LABEL[m]} on={s.mode === m} onChange={() => m !== s.mode && userSet({ mode: m })} />
              ))}
            </div>
          )}
          {s.mode === 'greedy' && (
            <>
              <WideSlider
                label="L: היעד של הבנייה"
                value={s.lastL}
                min={L_MIN}
                max={L_MAX}
                step={L_STEP}
                format={(v) => (typeof s.target === 'number' ? fmtTarget(v) : SPECIAL_LABEL[s.target])}
                onChange={(v) => userSet({ target: snapL(v) })}
              />
              {specials.length > 0 && (
                <div class="group" role="group" aria-label="יעד מיוחד">
                  {specials.map((t) => (
                    <Toggle
                      key={t}
                      label={SPECIAL_LABEL[t]}
                      on={s.target === t}
                      onChange={(on) => userSet({ target: on ? t : s.lastL })}
                    />
                  ))}
                </div>
              )}
            </>
          )}
          {s.mode === 'blocks' && (
            <>
              <WideSlider label="p: כמה חיוביים בכל בלוק" value={s.p} min={1} max={5} step={1} format={(v) => String(v)} onChange={(v) => userSet({ p: Math.round(v) })} />
              <WideSlider label="q: כמה שליליים בכל בלוק" value={s.q} min={1} max={5} step={1} format={(v) => String(v)} onChange={(v) => userSet({ q: Math.round(v) })} />
            </>
          )}
          <WideSlider label="N: כמה איברים של הסידור מצוירים" value={s.N} min={N_MIN} max={N_MAX} step={1} format={(v) => String(v)} onChange={(v) => userSet({ N: Math.round(v) })} />
          <div class="group">
            <button type="button" class="toggle" onClick={play} aria-label="הפעלה: הוספת האיברים אחד אחד">
              הפעלה
            </button>
          </div>
        </>
      }
    />
  );
}
