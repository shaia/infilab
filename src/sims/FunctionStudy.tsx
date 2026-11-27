/**
 * FunctionStudy: the shared live figure of lessons 5.8 (נקודות קיצון) and 5.10 (חקירת פונקציה). The graph of a function
 * on a window, drawn one interval of its domain at a time (never a line across a vertical asymptote), with, per mode,
 * what the lesson asks of it: classify the critical points (extrema), list the candidates of a closed interval and
 * pick the absolute max and min (interval), switch on the layers of a full study and fit the slant asymptote (study),
 * or count the solutions of f(x) = k (count). Two sign strips under the plot give the signs of f′ and f″.
 *
 * Every critical point, kind, inflection point, asymptote, limit and sign table is exact data in src/math/study.ts
 * (checked in tests/math/study.test.ts); the figure computes none of them. In mode count the *number* of solutions comes
 * from the monotone pieces of the data, their *location* from bisection inside each piece: a window shows evidence, the
 * count is proved by monotonicity on each piece and the intermediate value theorem (טענה 5.10.4). The caption says so.
 *
 * Use:   <Spread figure={FunctionStudy} figureProps={{ mode: 'extrema', fn: 'cubic', fns: ['cubic', 'cube', 'cuberoot', 'quart'],
 *                                                     tasks: ['classify-cubic', 'flat-not-extremum'] }}>
 *        <Step fig="fig-5-8a" set={{ fn: 'cube', x: 0.5, layers: ['fprime', 'fsecond'] }}>
 *
 * ---------------------------------------------------------------------------------------------------------------
 * PROPS (all optional except `id`, which the .astro wrapper takes from the Spread)
 *   mode      'extrema' | 'interval' | 'study' | 'count'. Default 'extrema'.
 *   modes     the modes offered in a picker (none or one: no picker).
 *   fn        the preset (below). One that does not fit the mode is replaced by the first of `fns` that does, else the
 *             mode's default: extrema 'cubic', interval 'quart8', study 'rat', count 'cubic31'.
 *   fns       the presets offered as chips; only those that fit the current mode are shown (none or one: no chips).
 *   x         the probe (modes extrema, study), snapped to 0.01 inside the window. Default: the preset's start.
 *   a, b      mode interval: the ends, snapped to 0.01 inside the preset's range, b − a ≥ 0.1.
 *   k         mode count: the level, snapped to 0.01 inside the preset's range; a k within 0.006 of a local extremum
 *             value snaps to that value exactly (so k = e, 3, −1 are reachable with the slider).
 *   layers    any of 'asymptotes' | 'fprime' | 'fsecond' | 'extrema' | 'inflections', in any mode. Defaults: extrema
 *             ['fprime'], interval [], study ['asymptotes'], count []. The toggles are shown in mode study only.
 *   m, bSlant mode study, on presets with a slant asymptote (rat, slant5, sqrt4): the student's line y = mx + b;
 *             m ∈ [−3, 3], b ∈ [−10, 10], step 0.01. Default 0, 0.
 *   tasks     task ids (below).
 * STEP KEYS  mode, fn, x, a, b, k, layers, m, bSlant. Naming a preset or mode resets x, a, b, k, m, bSlant to the
 *            preset's start unless the same step gives them; a new mode resets layers to its default unless given.
 *            Unknown keys and values that do not fit are ignored. A step never ticks a task, and an action taken on
 *            exactly the state the last step produced does not count either.
 *
 * CONTROLS, in this order (range inputs in brackets): preset chips (group aria-label "הפונקציה"), mode chips (group
 * "מצב", labels "נקודות קיצון" / "קיצון בקטע" / "חקירה" / "מספר פתרונות"), then
 *   extrema   [x: הנקודה] and the group "סימון": buttons data-action="mark" ("סמנו נקודה"), data-kind="max" ("מקסימום"),
 *             "min" ("מינימום"), "neither" ("לא קיצון"); the kind buttons are disabled until a mark lands within 0.02
 *             of a critical point (or of a point where f is not differentiable).
 *   interval  [a: הקצה השמאלי] [b: הקצה הימני]; the candidate rows are buttons inside data-readout="candidates", each
 *             with data-candidate="<x>" and data-role="end" | "critical" | "nondiff"; the first click picks the max,
 *             the next the min (a wrong pick is said and can be retried).
 *   study     layer chips (group "שכבות": "אסימפטוטות", "סימן f′", "סימן f″", "נקודות קיצון", "נקודות פיתול", each with
 *             data-layer="<id>"), [x: הנקודה], and on slant presets [m: השיפוע] [b: החיתוך עם ציר y].
 *   count     [k: גובה הקו].
 * Sliders are SimShell's (label wraps the input; dir="ltr"). Keyboard on the canvas: ← → move x (extrema, study),
 * k (count; also ↓ ↑) or b (interval; ↓ ↑ move a); Shift: ten steps. Dragging on the canvas moves x, k (vertical) or
 * the nearer end of [a, b]. Reset "איפוס" (↺) restores the props' state and forgets marks, picks and the last step.
 * Readouts carry data-readout = "formula" | "domain" | "probe" | "mark" | "interval" | "candidates" | "pick" | "note" |
 * "guess" | "asymptotes" | "critical" | "inflections" | "count" | "pieces".
 *
 * MODES AND PRESETS (exact data in src/math/study.ts; the presets a mode accepts)
 *   extrema   cubic x³ − 3x² − 9x + 1 (max 6 at −1, min −26 at 3) · cube x³ (0: neither) · cuberoot ∛(x²)(x − 5) (max 0
 *             at 0, not differentiable; min −3∛4 at 2) · quart x⁴ (min at 0, f″(0) = 0); also quart8, inv, rat, slant5,
 *             witch, x2e, cubic31, expx, lnx2.
 *   interval  quart8 x⁴ − 8x² (range [−3, 3]) · cubic ([−3, 5]) · inv x² + 16/x on (0, ∞), shown on [0.5, 8] with the
 *             note that the domain is open; also cube, cuberoot, quart, witch, x2e ([−0.5, 9]), cubic31, lnx2 ([0.1, 6]).
 *   study     rat x²/(x − 1) (x = 1; y = x + 1; max 0 at 0, min 4 at 2) · slant5 (2x² + 3x − 1)/(x − 1) (x = 1;
 *             y = 2x + 5; max 7 − 4√2 at 1 − √2, min 7 + 4√2 at 1 + √2) · witch x/(x² + 1) (y = 0; inflections −√3, 0,
 *             √3) · x2e x²e^{−x} (max 4/e² at 2, min 0 at 0, y = 0 at +∞) · sqrt4 √(x² + 4x) on x ≤ −4 or x ≥ 0
 *             (y = x + 2 at +∞, y = −x − 2 at −∞); every other preset too.
 *   count     cubic31 x³ − 3x + 1 (max 3 at −1, min −1 at 1) · expx eˣ/x (x ≠ 0; min e at 1) · lnx2 ln x − x (max −1 at
 *             1; k = −2 for ln x = x − 2); every other preset too.
 *
 * TASKS (ticked only by the student's own move; never by a text step, never in the exact state the last step produced)
 *   classify-cubic     extrema, cubic: both critical points (−1 and 3) marked and classified correctly.
 *   flat-not-extremum  extrema, cube: the student marked 0 and picked "לא קיצון".
 *   closed-max         interval, quart8: a within 0.01 of −1 and b within 0.01 of 3, both set by the student's sliders
 *                      (or drag / keys), then the max row (x = b, value f(b) = 9 at b = 3) and the min row (x = 2,
 *                      value −16) picked correctly.
 *   slant-fit          study, rat: after the student moved m or b, |m − 1| ≤ 0.01 and |b − 1| ≤ 0.01.
 *   all-layers         study, witch: the student's own toggle turned a layer on and all five are now on.
 *   count-threshold    count, expx: after the student moved k, |k − e| ≤ 0.01 and exactly one solution has x > 0.
 *   count-edges        count, cubic31: the student reached exactly two solutions at k = 3 and at k = −1 (each within
 *                      0.01, in either order).
 *
 * Drawing: the graph --curve; asymptotes dashed --limit with their equations; local max ▲ and min ▼ filled, a critical
 * point that is not an extremum ○ hollow (--curve-2); inflections ◇ hollow (--delta); a marked, unclassified point □; the
 * probe a dotted vertical with a filled dot (--accent); mode interval: [a, b] shaded --delta-band, candidates hollow ○
 * (--delta), a right pick ▲/▼, a wrong one a wide ring (--point-out); mode count: y = k in --eps, solutions filled dots
 * (--point-in) with drop lines, the ends of the monotone pieces dotted; the student's slant line dotted --eps, solid
 * and thicker once it is the asymptote. Sign strips: "+" on a solid line, "−" on a dashed one, "0" / "×" at the cuts.
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 * ---------------------------------------------------------------------------------------------------------------
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import {
  PRESETS,
  STUDY_MODES,
  absExtrema,
  candidates,
  fitsMode,
  inDomain,
  lineMatches,
  nearCritical,
  same,
  signsAround,
  solveCount,
  type Candidate,
  type Critical,
  type Kind,
  type StudyId,
  type StudyMode,
} from '~/math/study';
import { markTask } from '~/progress/store';
import { subscribeSteps } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo } from './core/canvas';
import type { Plot } from './core/plot';
import { MathText } from './core/MathText';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';
import { drawStudy, type Mark, type Picks } from './study/draw';
import {
  B_RANGE,
  INTERVAL_NOTE,
  KIND_NAME,
  LAYERS,
  LAYER_NAME,
  MODE_NAME,
  M_RANGE,
  TASK_LABEL,
  applyStep,
  defaultFn,
  exact,
  fresh,
  imageText,
  iso,
  lineText,
  num,
  pieceText,
  sameState,
  slantOf,
  snapAB,
  snapBs,
  snapK,
  snapM,
  snapX,
  withFn,
  type FunctionStudyProps,
  type Layer,
  type StudyState,
} from './study/model';

export type { FunctionStudyProps } from './study/model';

const NO_PICKS: Picks = { max: null, maxOk: false, min: null, minOk: false };
const near = (v: number, w: number) => Math.abs(v - w) <= 0.01 + 1e-9;

/** f′ and f″ at the probe as text */
function derivText(fn: StudyId, x: number, which: 1 | 2): string {
  const P = PRESETS[fn];
  const v = which === 1 ? P.d1(x) : P.d2(x);
  const name = which === 1 ? 'f′' : 'f″';
  return Number.isFinite(v) ? `${name}(x) = ${num(v)}` : `${name}(x): לא קיימת`;
}

const xOf = (c: { x: number; xs?: string }) => exact(c.x, c.xs, 3);
const yOf = (c: { y: number; ys?: string }) => exact(c.y, c.ys, 4);

/** why a critical point has its kind: the first-derivative test on the sign table, and what 5.8.3 says */
function explain(fn: StudyId, c: Critical): string {
  const P = PRESETS[fn];
  const s = signsAround(P.d1Signs, c.x);
  const X = xOf(c);
  const word = (sg: string | null | undefined) => (sg === '+' ? 'חיובית' : 'שלילית');
  let out: string;
  if (c.kind === 'max') out = `${iso('f′')} חיובית משמאל ל-${iso(`x = ${X}`)} ושלילית מימין: f עולה ואחר כך יורדת, ולכן זו נקודת מקסימום מקומי (מבחן הנגזרת הראשונה), ${iso(`f(${X}) = ${yOf(c)}`)}.`;
  else if (c.kind === 'min') out = `${iso('f′')} שלילית משמאל ל-${iso(`x = ${X}`)} וחיובית מימין: f יורדת ואחר כך עולה, ולכן זו נקודת מינימום מקומי (מבחן הנגזרת הראשונה), ${iso(`f(${X}) = ${yOf(c)}`)}.`;
  else out = `${iso('f′')} ${word(s?.left)} משני הצדדים של ${iso(`x = ${X}`)}: f ${s?.left === '+' ? 'עולה' : 'יורדת'} ממש סביב הנקודה, ולכן אין בה קיצון, אף ש-${iso(`f′(${X}) = 0`)}.`;
  if (!c.diff) return `${out} f אינה גזירה ב-${iso(`x = ${X}`)}; מבחן הנגזרת הראשונה דורש שם רק רציפות.`;
  const d2 = P.d2(c.x);
  if (d2 === 0) return `${out} כאן ${iso(`f″(${X}) = 0`)}, ומבחן הנגזרת השנייה אינו מכריע.`;
  if (c.kind !== 'neither') return `${out} גם מבחן הנגזרת השנייה מראה זאת: ${iso(`f″(${X}) = ${num(d2, 3)} ${d2 > 0 ? '> 0' : '< 0'}`)}.`;
  return out;
}

const ROLE_NAME: Record<Candidate['role'], string> = { end: 'קצה', critical: 'נקודה קריטית', nondiff: 'f אינה גזירה' };

function countWord(n: number): string {
  return n === 0 ? 'אין פתרונות' : n === 1 ? 'פתרון אחד' : n === 2 ? 'שני פתרונות' : `${n} פתרונות`;
}

export default function FunctionStudy(props: FunctionStudyProps) {
  const [s, setS] = useState<StudyState>(() => fresh(props));
  const [live, setLive] = useState('');
  const [marks, setMarks] = useState<Mark[]>([]);
  const [pending, setPending] = useState<number | null>(null);
  const [verdict, setVerdict] = useState('');
  const [picks, setPicks] = useState<Picks>(NO_PICKS);
  const stepState = useRef<StudyState | null>(null);
  const plotRef = useRef<Plot | null>(null);
  const dragging = useRef<null | 'x' | 'k' | 'a' | 'b'>(null);
  /** task memory: classified points per preset, the interval set by the student, the k edges reached */
  const solved = useRef(new Map<StudyId, Set<number>>());
  const abByUser = useRef(false);
  const edges = useRef(new Set<number>());
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const has = (t: string) => !!props.tasks?.includes(t);
  const tick = (t: string) => has(t) && markTask(`${props.id}:${t}`);

  const P = PRESETS[s.fn];
  const slant = s.mode === 'study' && slantOf(s.fn);
  const cands = s.mode === 'interval' ? candidates(s.fn, s.a, s.b) : [];
  const ext = cands.length ? absExtrema(cands) : null;
  const count = s.mode === 'count' ? solveCount(s.fn, s.k) : null;
  const guess = slant ? lineMatches(s.fn, s.m, s.bs) : [];
  const probeIn = inDomain(P.domain, s.x);

  const clearWork = () => {
    setMarks([]);
    setPending(null);
    setPicks(NO_PICKS);
    setVerdict('');
  };

  /** the student's own change: the only path that ticks the slider tasks */
  const userSet = (patch: Partial<StudyState>, moved: 'a' | 'b' | null = null) => {
    let next: StudyState = { ...s, ...patch };
    if (patch.x !== undefined) next.x = snapX(s.fn, patch.x);
    if (patch.k !== undefined) next.k = snapK(s.fn, patch.k);
    if (patch.m !== undefined) next.m = snapM(patch.m);
    if (patch.bs !== undefined) next.bs = snapBs(patch.bs);
    if (patch.a !== undefined || patch.b !== undefined) [next.a, next.b] = snapAB(s.fn, next.a, next.b, moved);
    if (sameState(s, next)) return;
    if (next.a !== s.a || next.b !== s.b) {
      abByUser.current = true;
      setPicks(NO_PICKS);
      setVerdict('');
    }
    setS(next);
    if (sameState(stepState.current, next)) return;
    if (next.mode === 'study') {
      if (next.fn === 'rat' && (patch.m !== undefined || patch.bs !== undefined) && near(next.m, 1) && near(next.bs, 1)) tick('slant-fit');
      if (next.fn === 'witch' && patch.layers && patch.layers.length > s.layers.length && LAYERS.every((l) => next.layers.includes(l))) tick('all-layers');
    }
    if (next.mode === 'count' && patch.k !== undefined) {
      const r = solveCount(next.fn, next.k);
      if (next.fn === 'expx' && Math.abs(next.k - Math.E) <= 0.01 && r.xs.filter((x) => x > 0).length === 1) tick('count-threshold');
      if (next.fn === 'cubic31' && r.xs.length === 2) {
        for (const v of [3, -1]) if (near(next.k, v)) edges.current.add(v);
        if (edges.current.has(3) && edges.current.has(-1)) tick('count-edges');
      }
    }
  };

  const pickFn = (fn: StudyId) => {
    if (fn === s.fn) return;
    setS(withFn(s, s.mode, fn));
    abByUser.current = false;
    clearWork();
  };
  const pickMode = (mode: StudyMode) => {
    if (mode === s.mode) return;
    const fn = fitsMode(s.fn, mode) ? s.fn : defaultFn(mode, props.fns);
    setS(withFn(s, mode, fn, s.layers));
    abByUser.current = false;
    clearWork();
  };

  const fromStep = () => sameState(stepState.current, s);

  /* ---- mode extrema */
  const onMark = () => {
    if (!probeIn) {
      setPending(null);
      return setVerdict(`${iso(`x = ${num(s.x)}`)} אינו בתחום של f.`);
    }
    const c = nearCritical(s.fn, s.x);
    if (!c) {
      setPending(null);
      const d = P.d1(s.x);
      return setVerdict(`אין כאן נקודה קריטית: ${iso(`f′(${num(s.x)}) = ${num(d)}`)}, ו-f גזירה כאן. חפשו נקודה שבה ${iso('f′ = 0')}, או נקודה שבה f אינה גזירה.`);
    }
    setPending(c.x);
    setMarks((ms) => (ms.some((m) => m.x === c.x) ? ms : [...ms, { x: c.x, kind: null }]));
    const X = xOf(c);
    setVerdict(
      c.diff
        ? `סומן: ${iso(`x = ${X}`)} היא נקודה קריטית, ${iso(`f′(${X}) = 0`)}. מה סוג הנקודה?`
        : `סומן: ב-${iso(`x = ${X}`)} הפונקציה אינה גזירה, ולכן גם זו נקודה חשודה לקיצון. מה סוג הנקודה?`,
    );
  };
  const onKind = (kind: Kind) => {
    const c = pending === null ? null : P.critical.find((c) => c.x === pending);
    if (!c) return setVerdict('סמנו קודם נקודה קרובה לנקודה קריטית.');
    if (kind !== c.kind) return setVerdict(`לא. בדקו את הסימן של ${iso('f′')} משני צדי ${iso(`x = ${xOf(c)}`)}: הזיזו את x מעט שמאלה ומעט ימינה וקראו את ${iso('f′(x)')}.`);
    setMarks((ms) => ms.map((m) => (m.x === c.x ? { ...m, kind } : m)));
    setVerdict(`נכון. ${explain(s.fn, c)}`);
    if (fromStep()) return;
    const done = solved.current.get(s.fn) ?? new Set<number>();
    done.add(c.x);
    solved.current.set(s.fn, done);
    if (s.fn === 'cubic' && done.has(-1) && done.has(3)) tick('classify-cubic');
    if (s.fn === 'cube' && c.x === 0 && kind === 'neither') tick('flat-not-extremum');
  };

  /* ---- mode interval */
  const phase: 'max' | 'min' = !picks.maxOk ? 'max' : 'min';
  const onPick = (c: Candidate) => {
    if (!ext) return;
    const where = iso(`[${num(s.a, 2)}, ${num(s.b, 2)}]`);
    const val = iso(`f(${xOf(c)}) = ${yOf(c)}`);
    if (picks.maxOk && picks.minOk) {
      // a third click starts again with the maximum
      const ok = same(c.y, ext.max);
      setPicks({ ...NO_PICKS, max: c.x, maxOk: ok });
      return setVerdict(ok ? `נכון: ${val} הוא הערך הגדול ביותר ברשימה: זה המקסימום של f על ${where}. עכשיו בחרו את המינימום.` : `לא: ברשימה יש ערך גדול מ-${iso(yOf(c))}.`);
    }
    if (phase === 'max') {
      const ok = same(c.y, ext.max);
      setPicks({ ...picks, max: c.x, maxOk: ok });
      return setVerdict(
        ok
          ? `נכון: ${val} הוא הערך הגדול ביותר ברשימה, ולכן זה המקסימום של f על ${where} (משפט 5.8.4). עכשיו בחרו את המינימום.`
          : `לא: ברשימה יש ערך גדול מ-${iso(yOf(c))}. המקסימום הוא הגדול בערכי המועמדים.`,
      );
    }
    const ok = same(c.y, ext.min);
    const next = { ...picks, min: c.x, minOk: ok };
    setPicks(next);
    setVerdict(ok ? `נכון: ${val} הוא הערך הקטן ביותר ברשימה, ולכן זה המינימום של f על ${where}.` : `לא: ברשימה יש ערך קטן מ-${iso(yOf(c))}. המינימום הוא הקטן בערכי המועמדים.`);
    if (ok && next.maxOk && s.fn === 'quart8' && near(s.a, -1) && near(s.b, 3) && abByUser.current && !fromStep()) tick('closed-max');
  };

  /* ---- steps: the state a step sets is remembered, so that an action on exactly that state does not count */
  const sRef = useRef(s);
  sRef.current = s;
  useEffect(
    () =>
      subscribeSteps(props.id, (st) => {
        const prev = sRef.current;
        const next = applyStep(prev, st, props);
        stepState.current = next;
        sRef.current = next;
        setS(next);
        if (next.fn !== prev.fn || next.mode !== prev.mode || next.a !== prev.a || next.b !== prev.b) {
          abByUser.current = false;
          clearWork();
        }
      }),
    [props.id],
  );

  /* ---- the sentence a screen reader hears after a change */
  const describe = (): string => {
    const head = `${P.text}, ${P.domainText === 'ℝ' ? 'על כל הישר' : `בתחום ${P.domainText}`}.`;
    if (s.mode === 'interval' && ext) return `${head} הקטע [${num(s.a, 2)}, ${num(s.b, 2)}]; המועמדים: ${cands.map((c) => `x = ${xOf(c)}, f = ${yOf(c)}`).join('; ')}.`;
    if (s.mode === 'count' && count) return `${head} ${iso(`k = ${num(s.k)}`)}: ${countWord(count.xs.length)}${count.xs.length ? `, ${count.xs.map((x) => `x ≈ ${num(x, 3)}`).join(', ')}` : ''}.`;
    const probe = probeIn ? `x = ${num(s.x)}, f(x) = ${num(P.f(s.x))}, ${derivText(s.fn, s.x, 1)}, ${derivText(s.fn, s.x, 2)}.` : `x = ${num(s.x)} אינו בתחום.`;
    return `${head} ${probe}${slant ? ` הקו ${lineText(s.m, s.bs)}${guess.length ? ' הוא האסימפטוטה.' : '.'}` : ''}`;
  };
  useEffect(() => {
    const id = setTimeout(() => setLive(describe()), 300);
    return () => clearTimeout(id);
  }, [s]);

  /* ---- canvas */
  const draw = ({ ctx, view, palette }: FrameInfo) => {
    plotRef.current = drawStudy(ctx, view, palette, s, { marks, picks, cands, count, guessOk: guess.length > 0, slant });
  };
  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.25, worldHeight: 1, animate: false });
  useEffect(invalidate, [s, marks, picks]);

  const worldX = (e: PointerEvent) => {
    const plot = plotRef.current!;
    return plot.x.min + ((e.offsetX - plot.box.x) / plot.box.w) * (plot.x.max - plot.x.min);
  };
  const worldY = (e: PointerEvent) => {
    const plot = plotRef.current!;
    return plot.y.min + ((plot.box.y + plot.box.h - e.offsetY) / plot.box.h) * (plot.y.max - plot.y.min);
  };
  const dragTo = (e: PointerEvent) => {
    const what = dragging.current;
    if (!what || !plotRef.current) return;
    if (what === 'x') userSet({ x: worldX(e) });
    else if (what === 'k') userSet({ k: worldY(e) });
    else if (what === 'a') userSet({ a: worldX(e) }, 'a');
    else userSet({ b: worldX(e) }, 'b');
  };
  const onPointerDown = (e: PointerEvent) => {
    if (!plotRef.current) return;
    const x = worldX(e);
    dragging.current = s.mode === 'count' ? 'k' : s.mode === 'interval' ? (Math.abs(x - s.a) <= Math.abs(x - s.b) ? 'a' : 'b') : 'x';
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragTo(e);
  };
  const onPointerMove = (e: PointerEvent) => dragTo(e);
  const onPointerUp = () => {
    dragging.current = null;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const h = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
    const vertical = e.key === 'ArrowUp' || e.key === 'ArrowDown';
    if (!h || (vertical && (s.mode === 'extrema' || s.mode === 'study'))) return;
    e.preventDefault();
    const d = h * (e.shiftKey ? 0.1 : 0.01);
    if (s.mode === 'count') userSet({ k: s.k + d });
    else if (s.mode === 'interval') {
      if (vertical) userSet({ a: s.a + d }, 'a');
      else userSet({ b: s.b + d }, 'b');
    } else if (!vertical) userSet({ x: s.x + d });
  };

  /* ---- controls */
  const offered = (props.fns ?? []).filter((id) => id in PRESETS && fitsMode(id, s.mode));
  const modes = (props.modes ?? []).filter((m) => STUDY_MODES.includes(m));
  const formulaHtml = props.formulas?.[s.fn];
  const two = (v: number) => num(v, 2);
  const kLabel = (v: number) => {
    const c = P.critical.find((c) => c.y === v && c.kind !== 'neither');
    return c?.ys ? `${c.ys} ≈ ${num(v, 3)}` : two(v);
  };

  const xSlider = <Slider label="x: הנקודה" value={s.x} min={P.view.x[0]} max={P.view.x[1]} step={0.01} format={two} onChange={(v) => userSet({ x: v })} />;

  const probeLine = (
    <span data-readout="probe">
      {probeIn ? (
        // one LTR run (the commas stay after their formulas) that may wrap between the four formulas, never inside one
        <bdi dir="ltr">
          <b class="q">{iso(`x = ${num(s.x, 2)},`)}</b> <b class="q">{iso(`f(x) = ${num(P.f(s.x))},`)}</b> <b class="q">{iso(`${derivText(s.fn, s.x, 1)},`)}</b>{' '}
          <b class="q">{iso(derivText(s.fn, s.x, 2))}</b>
        </bdi>
      ) : (
        <>
          <b class="q">{iso(`x = ${num(s.x, 2)}`)}</b> אינו בתחום של f
        </>
      )}
    </span>
  );

  const asymText = (): string => {
    const parts: string[] = [];
    for (const v of P.vertical) {
      const side = (lim: number | null, w: string) => (lim === null ? '' : `${w} ${iso(lim > 0 ? '+∞' : '−∞')}`);
      parts.push(`אנכית ${iso(`x = ${num(v.x)}`)} (${[side(v.left, 'משמאל'), side(v.right, 'מימין')].filter(Boolean).join(', ')})`);
    }
    const same2 = P.plusInf && P.minusInf && P.plusInf.m === P.minusInf.m && P.plusInf.b === P.minusInf.b;
    const kind = (m: number) => (m === 0 ? 'אופקית' : 'משופעת');
    if (same2) parts.push(`${kind(P.plusInf!.m)} ${iso(lineText(P.plusInf!.m, P.plusInf!.b))} ב-${iso('±∞')}`);
    else {
      if (P.plusInf) parts.push(`${kind(P.plusInf.m)} ${iso(lineText(P.plusInf.m, P.plusInf.b))} ב-${iso('+∞')}`);
      if (P.minusInf) parts.push(`${kind(P.minusInf.m)} ${iso(lineText(P.minusInf.m, P.minusInf.b))} ב-${iso('−∞')}`);
    }
    return parts.length ? `אסימפטוטות: ${parts.join('; ')}.` : 'אין אסימפטוטות.';
  };
  const critText = (): string => {
    if (!P.critical.length) return 'אין נקודות קריטיות בפנים התחום.';
    return `${P.critical
      .map((c) => {
        const what = c.kind === 'max' ? 'מקסימום מקומי' : c.kind === 'min' ? 'מינימום מקומי' : 'לא קיצון';
        return `${what} ב-${iso(`x = ${xOf(c)}`)}, ${iso(`f = ${yOf(c)}`)}${c.diff ? '' : ' (f אינה גזירה שם)'}`;
      })
      .join('; ')}.`;
  };
  const inflText = (): string =>
    P.inflections.length ? `נקודות פיתול: ${P.inflections.map((q) => iso(`(${xOf(q)}, ${yOf(q)})`)).join(', ')}.` : 'אין נקודות פיתול.';

  const guessText = (): string => {
    if (guess.length) {
      const where = guess.length === 2 ? iso('±∞') : iso(guess[0] === 'plus' ? '+∞' : '−∞');
      return `הקו ${iso(lineText(s.m, s.bs))} הוא האסימפטוטה המשופעת ב-${where} (עד ${iso('0.01')}): ${iso('m = lim f(x)/x')}, ${iso('b = lim (f(x) − mx)')}.`;
    }
    const X = P.plusInf && P.plusInf.m !== 0 ? 100 : -100;
    const gap = P.f(X) - (s.m * X + s.bs);
    return `הקו ${iso(lineText(s.m, s.bs))} אינו האסימפטוטה: ב-${iso(`x = ${X}`)} הפער הוא ${iso(`f(x) − (mx + b) ≈ ${num(gap, 2)}`)}.`;
  };

  const readout = (
    <>
      {formulaHtml ? (
        <span data-readout="formula" class="ltr" style={{ maxWidth: '100%', overflowX: 'auto' }} dangerouslySetInnerHTML={{ __html: formulaHtml }} />
      ) : (
        <span data-readout="formula">
          <MathText text={iso(`f(x) = ${P.text}`)} />
        </span>
      )}
      <span data-readout="domain">
        התחום: <b class="q">{iso(P.domainText)}</b>
      </span>
      {(s.mode === 'extrema' || s.mode === 'study') && probeLine}
      {s.mode === 'extrema' && verdict && (
        <span data-readout="mark">
          <MathText text={verdict} />
        </span>
      )}
      {s.mode === 'interval' && ext && (
        <>
          <span data-readout="interval">
            הקטע <b class="q">{iso(`[${two(s.a)}, ${two(s.b)}]`)}</b>. {phase === 'max' ? 'לחצו על שורת המקסימום:' : picks.minOk ? 'שתי הבחירות נכונות.' : 'עכשיו לחצו על שורת המינימום:'}
          </span>
          <span data-readout="candidates" class="cands" role="group" aria-label="המועמדים" style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', width: '100%' }}>
            {cands.map((c) => {
              const on = picks.max === c.x || picks.min === c.x;
              return (
                <button key={`${c.role}${c.x}`} type="button" class={`toggle ${on ? 'on' : ''}`} aria-pressed={on} data-candidate={String(c.x)} data-role={c.role} onClick={() => onPick(c)}>
                  {iso(`x = ${xOf(c)}`)} · {iso(`f = ${yOf(c)}`)} · {ROLE_NAME[c.role]}
                  {picks.max === c.x && picks.maxOk && ' ▲'}
                  {picks.min === c.x && picks.minOk && ' ▼'}
                </button>
              );
            })}
          </span>
          {verdict && (
            <span data-readout="pick">
              <MathText text={verdict} />
            </span>
          )}
          {INTERVAL_NOTE[s.fn] && (
            <span data-readout="note">
              <MathText text={INTERVAL_NOTE[s.fn]!} />
            </span>
          )}
        </>
      )}
      {s.mode === 'study' && (
        <>
          {slant && (
            <span data-readout="guess">
              <MathText text={guessText()} />
            </span>
          )}
          {s.layers.includes('asymptotes') && (
            <span data-readout="asymptotes">
              <MathText text={asymText()} />
            </span>
          )}
          {s.layers.includes('extrema') && (
            <span data-readout="critical">
              <MathText text={critText()} />
            </span>
          )}
          {s.layers.includes('inflections') && (
            <span data-readout="inflections">
              <MathText text={inflText()} />
            </span>
          )}
        </>
      )}
      {s.mode === 'count' && count && (
        <>
          <span data-readout="count">
            ל-<b class="q">{iso(`f(x) = ${kLabel(s.k)}`)}</b> יש <b>{countWord(count.xs.length)}</b>
            {count.xs.length > 0 && (
              <>
                : <MathText text={count.xs.map((x) => iso(`x ≈ ${num(x, 3)}`)).join(', ')} />
              </>
            )}
            .
          </span>
          <span data-readout="pieces">
            <MathText
              text={count.pieces
                .map((pc, i) => `על ${iso(pieceText(pc))} f ${pc.dir > 0 ? 'עולה' : 'יורדת'} ממש, והערכים שלה ${iso(imageText(pc))}: ${count.per[i] === null ? 'k אינו ביניהם, אין פתרון' : 'k ביניהם, פתרון אחד'}.`)
                .join(' ')}
            />
          </span>
        </>
      )}
    </>
  );

  const controls = (
    <>
      {offered.length > 1 && (
        <div class="group" role="group" aria-label="הפונקציה">
          {offered.map((id) => (
            <Toggle key={id} label={PRESETS[id].name} on={s.fn === id} onChange={() => pickFn(id)} />
          ))}
        </div>
      )}
      {modes.length > 1 && (
        <div class="group" role="group" aria-label="מצב">
          {modes.map((m) => (
            <Toggle key={m} label={MODE_NAME[m]} on={s.mode === m} onChange={() => pickMode(m)} />
          ))}
        </div>
      )}
      {s.mode === 'extrema' && (
        <>
          {xSlider}
          <div class="group" role="group" aria-label="סימון">
            <button type="button" class="toggle" data-action="mark" onClick={onMark}>
              סמנו נקודה
            </button>
            {(['max', 'min', 'neither'] as const).map((k) => (
              <button key={k} type="button" class="toggle" data-kind={k} disabled={pending === null} onClick={() => onKind(k)}>
                {KIND_NAME[k]}
              </button>
            ))}
          </div>
        </>
      )}
      {s.mode === 'interval' && P.iv && (
        <>
          <Slider label="a: הקצה השמאלי" value={s.a} min={P.iv[0]} max={P.iv[1]} step={0.01} format={two} onChange={(v) => userSet({ a: v }, 'a')} />
          <Slider label="b: הקצה הימני" value={s.b} min={P.iv[0]} max={P.iv[1]} step={0.01} format={two} onChange={(v) => userSet({ b: v }, 'b')} />
        </>
      )}
      {s.mode === 'study' && (
        <>
          <div class="group" role="group" aria-label="שכבות">
            {LAYERS.map((l) => {
              const on = s.layers.includes(l);
              return (
                <button key={l} type="button" class={`toggle ${on ? 'on' : ''}`} aria-pressed={on} data-layer={l} onClick={() => userSet({ layers: on ? s.layers.filter((x) => x !== l) : [...s.layers, l] as Layer[] })}>
                  {LAYER_NAME[l]}
                </button>
              );
            })}
          </div>
          {xSlider}
          {slant && (
            <>
              <Slider label="m: השיפוע" value={s.m} min={M_RANGE[0]} max={M_RANGE[1]} step={0.01} format={two} onChange={(v) => userSet({ m: v })} />
              <Slider label="b: החיתוך עם ציר y" value={s.bs} min={B_RANGE[0]} max={B_RANGE[1]} step={0.01} format={two} onChange={(v) => userSet({ bs: v })} />
            </>
          )}
        </>
      )}
      {s.mode === 'count' && <Slider label="k: גובה הקו" value={s.k} min={P.kRange[0]} max={P.kRange[1]} step={0.01} format={kLabel} onChange={(v) => userSet({ k: v })} />}
    </>
  );

  const keys =
    s.mode === 'count'
      ? 'גררו על האיור או השתמשו בחצים כדי להזיז את הקו y = k'
      : s.mode === 'interval'
        ? 'גררו על האיור כדי להזיז את הקצה הקרוב של הקטע; במקלדת: חץ ימינה ושמאלה מזיז את b, למעלה ולמטה את a'
        : 'גררו על האיור או השתמשו בחצים ימינה ושמאלה כדי להזיז את x';
  const label = `איור חי, ${MODE_NAME[s.mode]}: הגרף של ${P.text}${P.domainText === 'ℝ' ? '' : ` בתחום ${P.domainText}`}. ${s.layers.includes('fprime') || s.layers.includes('fsecond') ? 'מתחת לגרף פסי סימן: פלוס על קו מלא, מינוס על קו מקווקו, 0 או × בנקודות החלוקה. ' : ''}${s.layers.includes('asymptotes') ? `${asymText()} ` : ''}${s.layers.includes('extrema') ? `${critText()} מקסימום מסומן במשולש מלא כלפי מעלה, מינימום במשולש מלא כלפי מטה, ונקודה קריטית שאינה קיצון בעיגול ריק. ` : ''}${s.layers.includes('inflections') ? `${inflText()} נקודות פיתול מסומנות במעוין ריק. ` : ''}${describe()} ${keys}.`;

  return (
    <SimShell
      fig={props.id}
      label={label}
      canvasRef={canvasRef}
      aspect={1.25}
      live={live}
      tasks={tasks}
      cursor={s.mode === 'count' ? 'ns-resize' : 'ew-resize'}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onReset={() => {
        setS(fresh(props));
        stepState.current = null;
        abByUser.current = false;
        solved.current = new Map();
        edges.current = new Set();
        clearWork();
        setLive('האיור אופס.');
      }}
      readout={readout}
      controls={controls}
    />
  );
}
