/**
 * HeineProbe: lesson 3.4's figure. Heine's definition at work: the graph of f near a point a, one or two sequences
 * xₙ → a drawn as marks on the x-axis and as points (xₙ, f(xₙ)) on the graph, and below a strip of f(xₙ) against n.
 * Mathematics: src/math/heine.ts. The verdicts (does f(xₙ) converge, and to what; what corollary 3.4.3 then says)
 * come from the module's analytic `imageLimit`, never from the window; the window of K terms is evidence, and the
 * caption must say so. The canvas is math space (LTR, x grows to the right); Hebrew text stays outside the canvas.
 *
 * Use:   <Spread figure={HeineProbe} figureProps={{ fn: 'sin-recip', fns: ['sin-recip', 'sin-pi'], seqA: 'inv-npi',
 *                                                  seqB: 'inv-half', tasks: ['two-limits'] }}>
 *        <Step fig="fig-3-4a" set={{ fn: 'sin-pi', seqA: 'recip', seqB: 'none' }}>
 *
 * ---------------------------------------------------------------------------------------------------------------
 * PROPS (all optional except `id`, which the .astro wrapper takes from the Spread)
 *   id     figure id (task ids are stored as `${id}:${task}`)
 *   fn     the function: 'sin-recip' sin(1/x) · 'x-sin-recip' x·sin(1/x) · 'sin-pi' sin(π/x) · 'heaviside' H ·
 *          'spike' 0 off 0, 1 at 0 · 'x-dirichlet-0' x·D(x) at a = 0 · 'x-dirichlet-1' x·D(x) at a = 1.
 *          Default 'sin-recip'. Every function is taken at a = 0 except 'x-dirichlet-1' (a = 1).
 *   fns    the functions offered as chips (none or one: no chips)
 *   seqA   the first sequence (● filled circles, --curve-2); default: the function's first offered sequence
 *   seqB   the second sequence (■ filled squares, --delta), or 'none'; default: the function's second sequence
 *   c      the constant of the family a + c/n, a − c/n, a + c/n² (snapped to k/10, k = 1..30). Default 1.
 *   K      how many terms are drawn, 4..60. Default 12.
 *   tasks  task ids (below)
 * STEP KEYS (`set={{…}}`): fn, seqA, seqB, c, K. Naming fn without seqA / seqB resets the slots to its defaults; a
 *   sequence the function does not offer is ignored. A step never ticks a task.
 *
 * SEQUENCES per function (src/math/heine.ts, FNS[fn].seqs; xₙ = a + d(n))
 *   sin-recip     inv-npi 1/(nπ) · inv-half 1/(π/2 + 2nπ) · inv-3half 1/(3π/2 + 2nπ) · inv-2npi 1/(2nπ) ·
 *                 inv-pi2n 2/(nπ) · to-one 1 + 1/n (does not tend to 0) · plus-c c/n
 *   x-sin-recip   inv-npi · inv-half · recip 1/n · alt-recip (−1)ⁿ/n · plus-c
 *   sin-pi        recip · two-4n1 2/(4n + 1) · two-4n3 2/(4n + 3) · neg-recip −1/n · plus-c · plus-c2 c/n²
 *   heaviside     recip · neg-recip · alt-recip · plus-c · minus-c −c/n
 *   spike         recip · neg-recip · const-a the constant 0 (not allowed) · half-a 0 and 1/n alternating (not
 *                 allowed) · plus-c
 *   x-dirichlet-0 q-right rationals 1/n · r-right irrationals √2/n · plus-c · minus-c
 *   x-dirichlet-1 q-right 1 + 1/n · r-right 1 + √2/n · plus-c · minus-c · plus-c2 · const-a the constant 1
 *
 * CONTROLS, in this order (range inputs in brackets, for tests): function chips, chips of the first sequence, chips
 *   of the second sequence (with "ללא"), [c] (only while a slot uses the family), [K]. Keyboard on the canvas:
 *   ← → fewer / more terms; ↑ ↓ change c. Readouts carry data-readout="fn" | "seqA" | "seqB" | "verdict".
 *
 * DRAWING. Upper panel: the graph of f in --curve, column by column from `envelope` (sin(1/x), sin(π/x) and
 *   x·sin(1/x) near 0 are a sketch: no picture of infinitely many oscillations is honest); H and the spike as their
 *   pieces with a filled dot for the value at 0 and a hollow one for the missing point; x·D as two dotted lines,
 *   y = x (rationals) and y = 0 (irrationals). The point a: a dashed vertical guide and a hollow ring on the x-axis
 *   (punctured). The terms: marks on the x-axis and points on the graph, ● for the first sequence and ■ for the
 *   second; a term equal to a is drawn hollow in --point-out with a cross. Lower panel: f(xₙ) against n with the same
 *   marks, and the proved limit of each image as a dashed --limit line.
 *
 * TASKS (ticked only by the learner's own choice of a sequence, c or K, never by a text step, never by picking a
 * function (that resets the slots to its defaults), and never in the exact state the last text step produced)
 *   two-limits      fn sin-recip: both slots admissible, and the two image limits exist and differ.
 *   one-not-enough  fn sin-pi: one slot admissible with f(xₙ) → 0, the other admissible with f(xₙ) not → 0 (a
 *                   different limit or none).
 *   xn-eq-a         fn spike: a slot holds a sequence with a term equal to 0 (const-a or half-a).
 *   xd-split        fn x-dirichlet-1: both slots admissible and the image limits differ (rationals → 1,
 *                   irrationals → 0).
 * Reset (↺) restores the props' state and forgets the last step's state.
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 * ---------------------------------------------------------------------------------------------------------------
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import {
  FNS,
  K_C_MAX,
  K_C_MIN,
  SEQS,
  admissible,
  cOf,
  differ,
  envelope,
  imageLimit,
  isDirichlet,
  kOf,
  verdict,
  window,
  type FnId,
  type ImageLimit,
  type SeqId,
  type Verdict,
} from '~/math/heine';
import { markTask } from '~/progress/store';
import { subscribeSteps } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { drawAxes, insetBox, makePlot, type Box, type Plot } from './core/plot';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';

export interface HeineProbeProps {
  id: string;
  fn?: FnId;
  fns?: FnId[];
  seqA?: SeqId;
  seqB?: SeqId | 'none';
  c?: number;
  K?: number;
  tasks?: string[];
}

interface State {
  fn: FnId;
  seqA: SeqId;
  seqB: SeqId | null;
  /** c = k/10 */
  k: number;
  K: number;
}

const K_MIN = 4;
const K_MAX = 60;

const TASK_LABEL: Record<string, string> = {
  'two-limits': 'בפונקציה ⁦sin(1/x)⁩ בחרו שתי סדרות מותרות שעליהן ערכי f שואפים לשני גבולות שונים.',
  'one-not-enough': 'בפונקציה ⁦sin(π/x)⁩ השאירו סדרה שעליה ערכי f שואפים ל-0, ומצאו לידה סדרה מותרת שעליה ערכי f אינם שואפים ל-0.',
  'xn-eq-a': 'בפונקציה ששווה ל-0 מחוץ ל-0 ול-1 ב-0, בחרו סדרה שאחד מאיבריה שווה ל-0, וקראו למה היא אסורה.',
  'xd-split': 'בפונקציה ⁦x·D(x)⁩ ליד 1 בחרו סדרה של רציונליים וסדרה של אי-רציונליים, עם שני גבולות שונים של ערכי f.',
};

const isFn = (v: unknown): v is FnId => typeof v === 'string' && v in FNS;
const isSeq = (v: unknown): v is SeqId => typeof v === 'string' && v in SEQS;
const offers = (fn: FnId, s: SeqId) => FNS[fn].seqs.includes(s);
const clampK = (K: number) => Math.max(K_MIN, Math.min(K_MAX, Math.round(K)));

function slotsFor(fn: FnId, a: unknown, b: unknown): { seqA: SeqId; seqB: SeqId | null } {
  const seqs = FNS[fn].seqs;
  const seqA = isSeq(a) && offers(fn, a) ? a : seqs[0];
  const seqB = b === 'none' ? null : isSeq(b) && offers(fn, b) ? b : (seqs.find((s) => s !== seqA) ?? null);
  return { seqA, seqB };
}

function fresh(p: HeineProbeProps): State {
  const fn = isFn(p.fn) ? p.fn : 'sin-recip';
  return { fn, ...slotsFor(fn, p.seqA, p.seqB), k: kOf(p.c ?? 1), K: clampK(p.K ?? 12) };
}

const same = (a: State | null, b: State) => !!a && a.fn === b.fn && a.seqA === b.seqA && a.seqB === b.seqB && a.k === b.k && a.K === b.K;

/** a number for the readout: a typographic minus, at most 4 decimals, trailing zeros dropped */
function num(v: number, d = 4): string {
  if (!Number.isFinite(v)) return '—';
  const t = Number(v.toFixed(d)).toString();
  return t === '-0' ? '0' : t.replace(/^-/, '−');
}

const usesC = (s: State) => SEQS[s.seqA].family || (s.seqB !== null && SEQS[s.seqB].family);

/** "f(xₙ) → 1" / "מתבדרת" / "לא נטען", for the readout and the screen reader */
function limitText(L: ImageLimit): string {
  if (L.kind === 'limit') return `f(xₙ) → ${num(L.value)}`;
  if (L.kind === 'none') return 'f(xₙ) מתבדרת';
  return 'הגבול של f(xₙ) אינו נטען כאן';
}

function admissText(fn: FnId, seq: SeqId): string {
  const s = SEQS[seq];
  const a = num(FNS[fn].a);
  if (!s.toA) return `אינה שואפת ל-${a}: אינה רלוונטית לגבול ב-${a}`;
  if (s.hitsA) return `יש איברים ששווים ל-${a}: אסורה בהגדרת היינה`;
  return `שואפת ל-${a}, ואיבריה שונים מ-${a}: מותרת`;
}

function verdictText(v: Verdict, a: number): string {
  const A = num(a);
  const mark = (slot: 'A' | 'B') => (slot === 'A' ? '●' : '■');
  switch (v.kind) {
    case 'inadmissible':
      return v.why === 'not-to-a'
        ? `הסדרה ${mark(v.slot)} אינה שואפת ל-${A}: היא בודקת את f במקום אחר, ואינה אומרת דבר על הגבול ב-${A}.`
        : `בסדרה ${mark(v.slot)} יש איבר ששווה ל-${A}. הגדרת היינה דורשת שכל האיברים יהיו שונים מ-${A}, ולכן הסדרה הזו אסורה: היא בודקת את הערך בנקודה, לא את הגבול.`;
    case 'two-limits':
      return `שתי סדרות מותרות, ושני גבולות שונים של ערכי f: לפי מסקנה 3.4.3 (א) אין ל-f גבול ב-${A}.`;
    case 'divergent':
      return `על הסדרה ${mark(v.slot)} ערכי f מתבדרים: לפי מסקנה 3.4.3 (ב) אין ל-f גבול ב-${A}.`;
    case 'agree':
      return 'הסדרות נותנות אותו גבול. זה עדיין לא מוכיח שהגבול קיים: הגדרת היינה דורשת זאת לכל סדרה מותרת.';
    case 'open':
      return 'החלון מראה רק איברים ראשונים, וגבול של ערכי f על סדרה מהמשפחה הזו אינו נטען כאן.';
  }
}

/** the screen-reader line and the end of the canvas label */
function describe(s: State): string {
  const F = FNS[s.fn];
  const slot = (mark: string, seq: SeqId) => {
    const w = window(s.fn, seq, 4, s.k)
      .map(([, , y]) => num(y, 3))
      .join(', ');
    return `${mark} xₙ = ${SEQS[seq].formula(F.a, s.k)}: ${admissText(s.fn, seq)}. ערכי f הראשונים: ${w}. ${limitText(imageLimit(s.fn, seq, s.k))}.`;
  };
  const parts = [`${F.formula}, הנקודה a = ${num(F.a)}.`, slot('●', s.seqA)];
  if (s.seqB) parts.push(slot('■', s.seqB));
  parts.push(verdictText(verdict(s.fn, s.seqA, s.seqB, s.k), F.a));
  return parts.join(' ');
}

export default function HeineProbe(props: HeineProbeProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepState = useRef<State | null>(null);
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const F = FNS[s.fn];

  /** the learner's own change: the only place a task can tick */
  const userSet = (patch: Partial<State>) => {
    const next = { ...s, ...patch };
    next.K = clampK(next.K);
    next.k = Math.max(K_C_MIN, Math.min(K_C_MAX, next.k));
    setS(next);
    if (same(stepState.current, next)) return;
    const has = (t: string) => props.tasks?.includes(t);
    const tick = (t: string) => markTask(`${props.id}:${t}`);
    const LA = imageLimit(next.fn, next.seqA, next.k);
    const LB = next.seqB ? imageLimit(next.fn, next.seqB, next.k) : null;
    const both = next.seqB !== null && admissible(next.seqA) && admissible(next.seqB);
    if (has('two-limits') && next.fn === 'sin-recip' && both && LB && differ(LA, LB)) tick('two-limits');
    if (has('xd-split') && next.fn === 'x-dirichlet-1' && both && LB && differ(LA, LB)) tick('xd-split');
    if (has('one-not-enough') && next.fn === 'sin-pi' && both && LB) {
      const zero = (L: ImageLimit) => L.kind === 'limit' && Math.abs(L.value) < 1e-12;
      const notZero = (L: ImageLimit) => L.kind === 'none' || (L.kind === 'limit' && Math.abs(L.value) > 1e-12);
      if ((zero(LA) && notZero(LB)) || (zero(LB) && notZero(LA))) tick('one-not-enough');
    }
    if (has('xn-eq-a') && next.fn === 'spike' && (SEQS[next.seqA].hitsA || (next.seqB !== null && SEQS[next.seqB].hitsA))) tick('xn-eq-a');
  };

  // picking a function starts over with its two default sequences; it never ticks a task by itself
  const pickFn = (fn: FnId) => {
    if (fn === s.fn) return;
    setS({ ...s, fn, ...slotsFor(fn, undefined, undefined) });
  };

  useEffect(
    () =>
      subscribeSteps(props.id, (st) => {
        setS((prev) => {
          const next = { ...prev };
          if (isFn(st.fn) && st.fn !== prev.fn) {
            next.fn = st.fn;
            Object.assign(next, slotsFor(st.fn, st.seqA, st.seqB));
          } else {
            if (isSeq(st.seqA) && offers(next.fn, st.seqA)) next.seqA = st.seqA;
            if (st.seqB === 'none') next.seqB = null;
            else if (isSeq(st.seqB) && offers(next.fn, st.seqB)) next.seqB = st.seqB;
          }
          if (typeof st.c === 'number') next.k = kOf(st.c);
          if (typeof st.K === 'number') next.K = clampK(st.K);
          stepState.current = next;
          return next;
        });
      }),
    [props.id],
  );

  useEffect(() => {
    const id = setTimeout(() => setLive(describe(s)), 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx, view, palette: p }: FrameInfo) => {
    const narrow = view.w < 420;
    const topH = Math.round(view.h * 0.6);
    const top = insetBox({ x: 0, y: 0, w: view.w, h: topH }, { l: narrow ? 38 : 48, r: narrow ? 30 : 40, t: 12, b: 38 });
    const bottom = insetBox({ x: 0, y: topH, w: view.w, h: view.h - topH }, { l: narrow ? 38 : 48, r: narrow ? 30 : 40, t: 10, b: 38 });
    drawGraph(ctx, top, p, s);
    drawStripPanel(ctx, bottom, p, s);
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.1, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const onKeyDown = (e: KeyboardEvent) => {
    const dK = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    const dk = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0;
    if (!dK && !dk) return;
    e.preventDefault();
    if (dK) userSet({ K: s.K + dK });
    else if (usesC(s)) userSet({ k: s.k + dk });
  };

  const fnsOffered = (props.fns ?? []).filter(isFn);
  const seqs = F.seqs;
  const LA = imageLimit(s.fn, s.seqA, s.k);
  const LB = s.seqB ? imageLimit(s.fn, s.seqB, s.k) : null;
  const v = verdict(s.fn, s.seqA, s.seqB, s.k);

  const slotReadout = (mark: string, seq: SeqId, L: ImageLimit, key: string) => (
    <span data-readout={key}>
      <b class="q">{mark}</b> <bdi dir="ltr">xₙ = {SEQS[seq].formula(F.a, s.k)}</bdi>: {admissText(s.fn, seq)}.{' '}
      {/* one LTR island: the first values, then "…", then the limit, read left to right on any line break */}
      <bdi dir="ltr">
        {window(s.fn, seq, 4, s.k)
          .map(([n, , y]) => `f(x${sub(n)}) = ${num(y, 3)}`)
          .join(',  ')}
        {' … '}
        <b class="q">
          <bdi dir={L.kind === 'limit' ? 'ltr' : 'rtl'}>{limitText(L)}</bdi>
        </b>
      </bdi>
    </span>
  );

  const label = `איור חי: הגרף של ${F.formula} ליד הנקודה a = ${num(F.a)}, ומתחתיו ערכי f על איברי הסדרות, מול n. הסדרה הראשונה בעיגולים, השנייה בריבועים. ${describe(s)} במקלדת: חץ ימינה ושמאלה משנה את מספר האיברים, חץ למעלה ולמטה משנה את c. החלון הוא ראיה ולא הוכחה.`;

  return (
    <SimShell
      fig={props.id}
      label={label}
      canvasRef={canvasRef}
      aspect={1.1}
      live={live}
      tasks={tasks}
      onKeyDown={onKeyDown}
      onReset={() => {
        setS(fresh(props));
        stepState.current = null;
        setLive('האיור אופס.');
      }}
      readout={
        <>
          <span data-readout="fn">
            <b class="q">
              <bdi dir="ltr">{F.formula}</bdi>
            </b>
            , הנקודה <b class="q">a = {num(F.a)}</b>
            {F.fa !== null && (
              <>
                {' '}
                (הערך <bdi dir="ltr">f(a) = {num(F.fa)}</bdi> אינו משתתף)
              </>
            )}
          </span>
          {slotReadout('●', s.seqA, LA, 'seqA')}
          {s.seqB && LB && slotReadout('■', s.seqB, LB, 'seqB')}
          <span data-readout="verdict">{verdictText(v, F.a)}</span>
        </>
      }
      controls={
        <>
          {fnsOffered.length > 1 && (
            <div class="group" role="group" aria-label="הפונקציה">
              {fnsOffered.map((id) => (
                <Toggle key={id} label={FNS[id].name} on={s.fn === id} onChange={() => pickFn(id)} />
              ))}
            </div>
          )}
          <div class="group" role="group" aria-label="הסדרה הראשונה, בעיגולים">
            <span class="q" aria-hidden="true">●</span>
            {seqs.map((id) => (
              <Toggle key={id} label={SEQS[id].name} on={s.seqA === id} onChange={() => id !== s.seqA && userSet({ seqA: id })} />
            ))}
          </div>
          <div class="group" role="group" aria-label="הסדרה השנייה, בריבועים">
            <span class="q" aria-hidden="true">■</span>
            {seqs.map((id) => (
              <Toggle key={id} label={SEQS[id].name} on={s.seqB === id} onChange={() => id !== s.seqB && userSet({ seqB: id })} />
            ))}
            <Toggle label="ללא" on={s.seqB === null} onChange={() => s.seqB !== null && userSet({ seqB: null })} />
          </div>
          {usesC(s) && (
            <Slider label="c, במשפחה של c חלקי n" value={s.k} min={K_C_MIN} max={K_C_MAX} step={1} format={(t) => num(cOf(Math.round(t)), 1)} onChange={(t) => userSet({ k: Math.round(t) })} />
          )}
          <Slider label="מספר האיברים" value={s.K} min={K_MIN} max={K_MAX} step={1} format={(t) => String(Math.round(t))} onChange={(t) => userSet({ K: Math.round(t) })} />
        </>
      }
    />
  );
}

/** n in subscript digits: 12 → ₁₂ */
const sub = (n: number) => String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)]);

/* ------------------------------------------------------------------ drawing */

type Ctx = CanvasRenderingContext2D;
type Shape = 'circle' | 'square';

function dot(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
}

function hollow(ctx: Ctx, x: number, y: number, r: number, color: string, paper: string) {
  ctx.save();
  ctx.fillStyle = paper;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** a sequence mark: ● for the first sequence, ■ for the second */
function mark(ctx: Ctx, shape: Shape, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  if (shape === 'circle') ctx.arc(x, y, r, 0, 2 * Math.PI);
  else ctx.rect(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8);
  ctx.fill();
}

/** a term equal to a: hollow in --point-out with a cross (shape, not colour alone) */
function forbidden(ctx: Ctx, x: number, y: number, r: number, p: Palette) {
  hollow(ctx, x, y, r + 1, p.pointOut, p.paper);
  ctx.save();
  ctx.strokeStyle = p.pointOut;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x - r - 3, y - r - 3);
  ctx.lineTo(x + r + 3, y + r + 3);
  ctx.moveTo(x - r - 3, y + r + 3);
  ctx.lineTo(x + r + 3, y - r - 3);
  ctx.stroke();
  ctx.restore();
}

function inBox(b: Box, x: number, y: number) {
  return x >= b.x - 0.5 && x <= b.x + b.w + 0.5 && y >= b.y - 0.5 && y <= b.y + b.h + 0.5;
}

function line(ctx: Ctx, plot: Plot, x1: number, y1: number, x2: number, y2: number, color: string, width: number, dash: number[] = []) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.box.x, plot.box.y, plot.box.w, plot.box.h);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(plot.px(x1), plot.py(y1));
  ctx.lineTo(plot.px(x2), plot.py(y2));
  ctx.stroke();
  ctx.restore();
}

function text(ctx: Ctx, p: Palette, t: string, x: number, y: number, color: string, align: CanvasTextAlign = 'left') {
  ctx.save();
  ctx.font = `600 12px ${p.fontUi}`;
  ctx.direction = 'ltr';
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(t, x, y);
  ctx.restore();
}

/** the graph of an oscillating f, one vertical segment per pixel column, joined to its neighbour */
function drawOscillating(ctx: Ctx, plot: Plot, p: Palette, fn: FnId) {
  const F = FNS[fn];
  const { box } = plot;
  const toX = (sx: number) => F.x[0] + ((sx - box.x) / box.w) * (F.x[1] - F.x[0]);
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  ctx.strokeStyle = p.curve;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  let prev: [number, number] | null = null;
  for (let sx = box.x; sx < box.x + box.w; sx += 1) {
    const x1 = toX(sx);
    const x2 = toX(sx + 1);
    if (x1 <= F.a && x2 >= F.a) {
      prev = null;
      continue;
    }
    const [l0, h0] = envelope(fn, x1, x2);
    // join the column to its neighbour, so a gentle slope draws as a line and not as dots
    const lo = prev ? Math.min(l0, prev[1]) : l0;
    const hi = prev ? Math.max(h0, prev[0]) : h0;
    prev = [l0, h0];
    const y1 = plot.py(lo);
    const y2 = plot.py(hi);
    ctx.moveTo(sx + 0.5, y1 + 0.6);
    ctx.lineTo(sx + 0.5, Math.min(y2, y1) - 0.6);
  }
  ctx.stroke();
  ctx.restore();
}

function drawGraph(ctx: Ctx, box: Box, p: Palette, s: State) {
  const F = FNS[s.fn];
  const plot = makePlot(box, { min: F.x[0], max: F.x[1], label: 'x' }, { min: F.y[0], max: F.y[1], label: 'y' });
  drawAxes(ctx, plot, p);
  const a = F.a;
  // the x-axis y = 0, where the terms are marked
  line(ctx, plot, F.x[0], 0, F.x[1], 0, p.ink3, 1);
  // the point a: a dashed guide
  line(ctx, plot, a, F.y[0], a, F.y[1], p.ink3, 1, [4, 4]);

  if (F.osc) drawOscillating(ctx, plot, p, s.fn);
  else if (isDirichlet(s.fn)) {
    // no honest picture of D: two dotted lines, the rationals on y = x and the irrationals on y = 0
    line(ctx, plot, F.x[0], F.x[0], F.x[1], F.x[1], p.curve, 2, [2, 4]);
    line(ctx, plot, F.x[0], 0, F.x[1], 0, p.curve, 2, [2, 4]);
    // the labels clear of the canvas buttons (top right) and of the terms (which crowd towards a from the right):
    // on y = x above-left of the point 72% across the window, and under y = 0 at its left end
    const xm = F.x[0] + 0.72 * (F.x[1] - F.x[0]);
    text(ctx, p, 'x ∈ ℚ: y = x', plot.px(xm) - 10, plot.py(xm) - 10, p.ink2, 'right');
    text(ctx, p, 'x ∉ ℚ: y = 0', plot.px(F.x[0]) + 6, plot.py(0) + 12, p.ink2, 'left');
  } else {
    // H and the spike: their pieces, with the missing points hollow
    // H: 0 up to and including 0, 1 to the right; the spike: 0 on both sides
    const right = s.fn === 'heaviside' ? 1 : 0;
    line(ctx, plot, F.x[0], 0, a, 0, p.curve, 2.2);
    line(ctx, plot, a, right, F.x[1], right, p.curve, 2.2);
    if (s.fn === 'heaviside') hollow(ctx, plot.px(a), plot.py(1), 4.5, p.curve, p.paper);
    else hollow(ctx, plot.px(a), plot.py(0), 4.5, p.curve, p.paper);
  }
  // f(a), when defined: a filled dot (the limit ignores it)
  if (F.fa !== null) dot(ctx, plot.px(a), plot.py(F.fa), 4.5, p.curve);
  // the punctured point on the x-axis
  if (F.fa === null || F.fa !== 0) hollow(ctx, plot.px(a), plot.py(0), 5, p.ink2, p.paper);
  text(ctx, p, `a = ${num(a)}`, plot.px(a) + 6, box.y + 10, p.ink2);

  // the terms
  const slots: [SeqId, Shape, string][] = [[s.seqA, 'circle', p.curve2]];
  if (s.seqB) slots.push([s.seqB, 'square', p.delta]);
  const y0 = Math.max(box.y, Math.min(box.y + box.h, plot.py(0)));
  for (const [seq, shape, color] of slots) {
    const w = window(s.fn, seq, s.K, s.k);
    w.forEach(([n, x, y]) => {
      const sx = plot.px(x);
      if (sx < box.x - 0.5 || sx > box.x + box.w + 0.5) return;
      const r = n === 1 ? 4.6 : Math.max(2.4, 4.2 - n * 0.06);
      const hit = SEQS[seq].hitsA && x === a;
      // on the x-axis: a short tick below the axis line, and the term itself
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(sx, y0 + (shape === 'circle' ? 4 : 9));
      ctx.lineTo(sx, y0 + (shape === 'circle' ? 10 : 15));
      ctx.stroke();
      ctx.restore();
      const sy = plot.py(y);
      if (!Number.isFinite(y) || !inBox(box, sx, sy)) return;
      if (hit) forbidden(ctx, sx, sy, r, p);
      else mark(ctx, shape, sx, sy, r, color);
    });
  }
  return plot;
}

function drawStripPanel(ctx: Ctx, box: Box, p: Palette, s: State) {
  const F = FNS[s.fn];
  const plot = makePlot(box, { min: 0, max: s.K + 1, label: 'n' }, { min: F.y[0], max: F.y[1], label: 'f(xₙ)' });
  drawAxes(ctx, plot, p);
  const slots: [SeqId, Shape, string][] = [[s.seqA, 'circle', p.curve2]];
  if (s.seqB) slots.push([s.seqB, 'square', p.delta]);
  // the proved limits of the images: dashed green lines, labelled in the right margin
  const placed: number[] = [];
  for (const [seq, shape] of slots) {
    const L = imageLimit(s.fn, seq, s.k);
    if (L.kind !== 'limit') continue;
    const sy = plot.py(L.value);
    if (sy < box.y || sy > box.y + box.h) continue;
    line(ctx, plot, 0, L.value, s.K + 1, L.value, p.limit, 1.8, [7, 4]);
    if (placed.some((y) => Math.abs(y - sy) < 13)) continue;
    placed.push(sy);
    text(ctx, p, `${shape === 'circle' ? '●' : '■'} ${num(L.value, 3)}`, box.x + box.w + 4, sy, p.limit);
  }
  const r = Math.max(2.2, Math.min(4.6, (box.w / (s.K + 1)) * 0.28));
  for (const [seq, shape, color] of slots) {
    for (const [n, x, y] of window(s.fn, seq, s.K, s.k)) {
      const sx = plot.px(n);
      const sy = plot.py(y);
      if (!Number.isFinite(y) || !inBox(box, sx, sy)) continue;
      if (SEQS[seq].hitsA && x === F.a) forbidden(ctx, sx, sy, r, p);
      else mark(ctx, shape, sx, sy, r, color);
    }
  }
}
