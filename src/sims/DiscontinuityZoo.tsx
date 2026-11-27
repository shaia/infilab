/**
 * DiscontinuityZoo: lesson 4.2's figure. A function from a set of presets drawn around its point a, with the value
 * f(a) as a filled dot and each finite one-sided limit as a hollow ring (an infinite one as an arrow at the edge);
 * a zoom slider narrows the window [a − w, a + w] while the vertical scale stays, so a jump keeps its height, a hole
 * stays a hole, x·sin(1/x) flattens and sin(1/x) never settles. The student classifies the point with four buttons
 * ("סליקה / קפיצה / מהסוג השני / רציפה") and the figure checks the answer against the limits the lesson proves.
 * A piecewise preset has two parameter sliders and shows both seams (proposition 4.2.3). A `riemann` mode draws
 * Riemann's function on [0, 1] for least denominators q ≤ Q with the line y = ε, the points on or above it hollow.
 * Mathematics: src/math/discontinuity.ts. Every limit and every count is exact data or integer arithmetic; the
 * curves are samples, and the caption says that a picture is evidence, not proof.
 *
 * Use:   <Spread figure={DiscontinuityZoo} figureProps={{ preset: 'floor', presets: ['floor', 'removable', 'sign',
 *                    'sin-recip', 'recip', 'piecewise'], tasks: ['classify-all', 'fit-params'] }}>
 *        <Step fig="fig-4-2a" set={{ preset: 'sin-recip', zoom: 0.05 }}>
 *
 * PROPS (all optional except `id`, which the .astro wrapper takes from the Spread)
 *   mode     'zoo' | 'riemann'. Default 'zoo'.   modes: the modes offered as chips (none or one: no chips).
 *   preset   'floor' (⌊x⌋ at 1) | 'removable' ((x² − 1)/(x − 1), f(1) = 0) | 'sign' (sgn at 0) | 'sin-recip'
 *            (sin(1/x), f(0) = 0) | 'recip' (1/x, f(0) = 0) | 'xsin' (x·sin(1/x), f(0) = 0) | 'piecewise'
 *            (x + a for x < 0, x² + 1 on [0, 1], b − x for x > 1). Default 'floor'.
 *   presets  the presets offered as chips.
 *   zoom     the half-width w of the window, snapped to the ladder ZOOMS (2 … 0.001). Default 2.
 *   a, b     the parameters of 'piecewise', snapped to halves in [−3, 5]. Default a = 0, b = 0.
 *   eps      riemann: the threshold ε = k/100, k = 1 … 100. Default 0.3.   Q: largest drawn denominator, 2 … 40 (20).
 *   tasks    task ids below.
 * STEP KEYS (`set={{…}}`): mode, preset, zoom, a, b, eps, Q. A step never classifies, never types a count and never
 *   ticks a task; a parameter state a step set is remembered and skipped by the fit-params check.
 * CONTROLS: mode chips; preset chips; zoo: [zoom] slider, the four classification buttons (data-kind="removable" …);
 *   piecewise: [a] and [b] sliders; riemann: [ε] and [Q] sliders, a number field and the button "בדיקה". Reset
 *   button "איפוס". Readouts: data-readout="point" | "verdict" | "seam0" | "seam1" | "fit" | "riemann" | "count".
 * TASKS (ticked only by the student's own action)
 *   classify-all  every offered preset except 'piecewise' classified correctly by the student's own buttons.
 *   fit-params    on 'piecewise', the student moved a or b to a state continuous at both seams (a = 1, b = 3).
 *   riemann-count in riemann mode with ε ≤ 0.1, the student typed the number of points of [0, 1] with R ≥ ε and the
 *                 figure confirmed it.
 * Nothing moves by itself: there is no animation for motionAllowed() to gate; the canvas loop honours it.
 * Colours: the curve and the value f(a) in --curve (filled), one-sided limits in --limit (hollow rings), the ε line
 * and band in --eps / --eps-band, Riemann points on or above the line hollow (--point-out), below filled (--point-in).
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import {
  KIND_LABEL,
  PARAM_MAX,
  PARAM_MIN,
  PARAM_STEP,
  PRESETS,
  ZOOMS,
  breaksIn,
  columnRange,
  countAtLeast,
  fitsBoth,
  kindOf,
  maxDenominator,
  piecesOf,
  piecewise,
  reducedPoints,
  riemannTaskMet,
  seams,
  snapParam,
  type Kind,
  type Preset,
  type PresetId,
  type Seam,
  type Side,
} from '~/math/discontinuity';
import { markTask } from '~/progress/store';
import { subscribeSteps } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { drawAxes, insetBox, makePlot, niceTicks, type Axis, type Box, type Plot } from './core/plot';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';

export type ZooPreset = PresetId | 'piecewise';
export type ZooMode = 'zoo' | 'riemann';

const MODES: Record<ZooMode, string> = { zoo: 'סוגי אי-רציפות', riemann: 'פונקציית רימן' };
const PIECEWISE_NAME = 'פונקציה למקוטעין עם a ו-b';
const KINDS: Kind[] = ['removable', 'jump', 'second', 'continuous'];

const TASK_LABEL: Record<string, string> = {
  'classify-all': 'סווגו נכון, בכפתורים, את הנקודה של כל אחת מהפונקציות (פרט לפונקציה למקוטעין).',
  'fit-params': 'בפונקציה למקוטעין, הזיזו את a ואת b עד שהפונקציה רציפה בשתי נקודות התפר.',
  'riemann-count': 'בפונקציית רימן, עם ⁦ε ≤ 0.1⁩, ספרו כמה נקודות של ⁦[0, 1]⁩ נמצאות על הקו או מעליו, והקלידו את המספר.',
};

/**
 * The top inset of the plot box: the reset and fullscreen buttons (34 px, 8 px from the top) sit over the canvas's
 * top-right corner, so no data may be drawn above this line.
 */
const TOP = 46;
const Q_MIN = 2;
const Q_MAX = 40;
const PW_X: [number, number] = [-1.5, 2.5];
const PW_Y: [number, number] = [-4, 6];

interface State {
  mode: ZooMode;
  preset: ZooPreset;
  /** index into ZOOMS */
  zi: number;
  a: number;
  b: number;
  /** ε = k/100 */
  k: number;
  Q: number;
}

export interface DiscontinuityZooProps {
  id: string;
  mode?: ZooMode;
  modes?: ZooMode[];
  preset?: ZooPreset;
  presets?: ZooPreset[];
  zoom?: number;
  a?: number;
  b?: number;
  eps?: number;
  Q?: number;
  tasks?: string[];
}

const isPreset = (v: unknown): v is ZooPreset => v === 'piecewise' || (typeof v === 'string' && v in PRESETS);
const nearestZoom = (w: number) => {
  let best = 0;
  ZOOMS.forEach((z, i) => {
    if (Math.abs(Math.log(z) - Math.log(w)) < Math.abs(Math.log(ZOOMS[best]) - Math.log(w))) best = i;
  });
  return best;
};
const clampK = (k: number) => Math.max(1, Math.min(100, Math.round(k)));
const clampQ = (q: number) => Math.max(Q_MIN, Math.min(Q_MAX, Math.round(q)));

function fresh(p: DiscontinuityZooProps): State {
  return {
    mode: p.mode ?? 'zoo',
    preset: p.preset ?? 'floor',
    zi: p.zoom !== undefined && p.zoom > 0 ? nearestZoom(p.zoom) : 0,
    a: snapParam(p.a ?? 0),
    b: snapParam(p.b ?? 0),
    k: clampK((p.eps ?? 0.3) * 100),
    Q: clampQ(p.Q ?? 20),
  };
}

const same = (x: State | null, y: State) =>
  !!x && x.mode === y.mode && x.preset === y.preset && x.zi === y.zi && x.a === y.a && x.b === y.b && x.k === y.k && x.Q === y.Q;

/** A number for a readout: a typographic minus, at most `d` decimals, trailing zeros dropped. */
function num(v: number, d = 3): string {
  return Number(v.toFixed(d)).toString().replace(/^-/, '−');
}
/** LTR isolate (LRI … PDI) for math inside Hebrew text; no-break spaces keep the formula on one line */
const iso = (s: string) => `⁦${s.replace(/ /g, '\u00a0')}⁩`;

/** the formula of a preset, with its added value at a when it has one: "⌊x⌋", "sin(1/x) עם f(0) = 0" */
const formulaText = (pr: Preset) => `${iso(pr.formula)}${pr.valueAt ? ` עם ${iso(pr.valueAt)}` : ''}`;

/**
 * An axis whose tick numbers carry as many decimals as the tick step needs, so neighbouring ticks never print alike
 * (the plot's default keeps 2 significant digits: 0.995 … 1.005 would print "1" five times).
 */
function axis(min: number, max: number, label: string): Axis {
  const t = niceTicks(min, max);
  const step = t.length > 1 ? t[1] - t[0] : max - min;
  const d = Math.max(0, Math.ceil(-Math.log10(step) - 1e-9));
  return { min, max, label, format: (v) => num(v, d) };
}

function sideText(s: Side): string {
  if (s.kind === 'finite') return iso(num(s.value));
  if (s.kind === 'inf') return s.sign > 0 ? 'אינסוף (לא מספר)' : 'מינוס אינסוף (לא מספר)';
  return 'אינו קיים';
}

function seamText(s: Seam, name: string): string {
  return `בנקודה ${iso(num(s.at))}: הגבול משמאל ${iso(num(s.left))}, הערך ${iso(`${name}(${num(s.at)}) = ${num(s.value)}`)}, הגבול מימין ${iso(num(s.right))}: ${KIND_LABEL[s.kind]}.`;
}

/* ------------------------------------------------------------------ drawing */

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
}
function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, stroke: string, paper: string) {
  ctx.fillStyle = paper;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
}
/** A small triangle at the top (sign 1) or bottom (−1) edge of the box, beside x: "the values run off to ±∞". */
function edgeArrow(ctx: CanvasRenderingContext2D, plot: Plot, x: number, sign: 1 | -1, color: string) {
  const sx = plot.px(x);
  const y = sign > 0 ? plot.box.y + 4 : plot.box.y + plot.box.h - 4;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(sx, y);
  ctx.lineTo(sx - 6, y + sign * 11);
  ctx.lineTo(sx + 6, y + sign * 11);
  ctx.closePath();
  ctx.fill();
}

/** The graph of `f` on [lo, hi] without joining across the breaks: one filled pixel column per column of the plot. */
function drawPieces(
  ctx: CanvasRenderingContext2D,
  plot: Plot,
  color: string,
  lo: number,
  hi: number,
  breaks: number[],
  range: (x0: number, x1: number) => [number, number],
) {
  const { box } = plot;
  const dx = (hi - lo) / box.w;
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  ctx.fillStyle = color;
  // each piece stops 10⁻⁶ of a pixel short of a break, also of a break on the window's edge: no column spans a jump
  for (const [u, v] of piecesOf(lo, hi, breaks, dx * 1e-6)) {
    for (let x0 = u; x0 < v; x0 += dx) {
      const x1 = Math.min(v, x0 + dx);
      const [m, M] = range(x0, x1);
      if (!Number.isFinite(m) || !Number.isFinite(M)) continue;
      const top = plot.py(Math.min(M, plot.y.max + 1e3));
      const bot = plot.py(Math.max(m, plot.y.min - 1e3));
      const sx = plot.px(x0);
      ctx.fillRect(sx - 1, top - 1, Math.max(2, plot.px(x1) - sx + 1), bot - top + 2);
    }
  }
  ctx.restore();
}

/** The value f(a) filled, each finite one-sided limit hollow (a ring around the dot when it equals the value). */
function drawPointMarks(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, a: number, value: number, left: Side, right: Side) {
  const sx = plot.px(a);
  ctx.save();
  ctx.strokeStyle = p.ink3;
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(sx, plot.box.y);
  ctx.lineTo(sx, plot.box.y + plot.box.h);
  ctx.stroke();
  ctx.setLineDash([]);
  const limits = [left, right];
  limits.forEach((s, i) => {
    if (s.kind === 'finite' && s.value !== value) ring(ctx, sx, plot.py(s.value), 5.5, p.limit, p.paper);
    if (s.kind === 'inf') edgeArrow(ctx, plot, a + (i === 0 ? -1 : 1) * (plot.x.max - plot.x.min) * 0.03, s.sign, p.limit);
  });
  const vy = plot.py(value);
  if (limits.some((s) => s.kind === 'finite' && s.value === value)) {
    ctx.strokeStyle = p.limit;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, vy, 9, 0, 2 * Math.PI);
    ctx.stroke();
  }
  dot(ctx, sx, vy, 5, p.curve);
  ctx.restore();
}

function drawPreset(ctx: CanvasRenderingContext2D, box: Box, p: Palette, pr: Preset, w: number) {
  const lo = pr.a - w;
  const hi = pr.a + w;
  const plot = makePlot(box, axis(lo, hi, 'x'), axis(pr.y[0], pr.y[1], 'y'));
  drawAxes(ctx, plot, p);
  drawPieces(ctx, plot, p.curve, lo, hi, breaksIn(pr, lo, hi), (x0, x1) => columnRange(pr, x0, x1));
  drawPointMarks(ctx, plot, p, pr.a, pr.value, pr.left, pr.right);
}

function drawPiecewise(ctx: CanvasRenderingContext2D, box: Box, p: Palette, a: number, b: number) {
  const plot = makePlot(box, axis(PW_X[0], PW_X[1], 'x'), axis(PW_Y[0], PW_Y[1], 'y'));
  drawAxes(ctx, plot, p);
  drawPieces(ctx, plot, p.curve, PW_X[0], PW_X[1], [0, 1], (x0, x1) => {
    const u = piecewise(a, b, x0);
    const v = piecewise(a, b, x1);
    const m = piecewise(a, b, (x0 + x1) / 2);
    return [Math.min(u, v, m), Math.max(u, v, m)];
  });
  for (const s of seams(a, b)) drawPointMarks(ctx, plot, p, s.at, s.value, { kind: 'finite', value: s.left }, { kind: 'finite', value: s.right });
}

function drawRiemann(ctx: CanvasRenderingContext2D, box: Box, p: Palette, k: number, Q: number) {
  const eps = k / 100;
  const plot = makePlot(box, axis(-0.02, 1.02, 'x'), axis(0, 1.08, 'R(x)'));
  // the band 0 ≤ y < ε and the line y = ε
  ctx.save();
  ctx.fillStyle = p.epsBand;
  ctx.fillRect(box.x, plot.py(eps), box.w, plot.py(0) - plot.py(eps));
  ctx.restore();
  drawAxes(ctx, plot, p);
  ctx.save();
  ctx.strokeStyle = p.eps;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(box.x, plot.py(eps));
  ctx.lineTo(box.x + box.w, plot.py(eps));
  ctx.stroke();
  ctx.setLineDash([]);
  // the irrationals: R = 0, a thin line on the axis
  ctx.strokeStyle = p.curve;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(plot.px(0), plot.py(0) - 1);
  ctx.lineTo(plot.px(1), plot.py(0) - 1);
  ctx.stroke();
  const B = maxDenominator(k);
  for (const [num_, q] of reducedPoints(Q)) {
    const x = plot.px(num_ / q);
    const y = plot.py(1 / q);
    if (q <= B) ring(ctx, x, y, q <= 6 ? 4.5 : 3.5, p.pointOut, p.paper);
    else dot(ctx, x, y, q <= 12 ? 2.2 : 1.5, p.pointIn);
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ the island */

export default function DiscontinuityZoo(props: DiscontinuityZooProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [answers, setAnswers] = useState<Partial<Record<PresetId, Kind>>>({});
  const [guess, setGuess] = useState('');
  const [countVerdict, setCountVerdict] = useState<'' | 'right' | 'wrong'>('');
  const [live, setLive] = useState('');
  const stepState = useRef<State | null>(null);
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const has = (t: string) => !!props.tasks?.includes(t);

  /** the student's own change of the figure's state: the only place fit-params can tick */
  const userSet = (patch: Partial<State>) => {
    const next = { ...s, ...patch };
    next.a = snapParam(next.a);
    next.b = snapParam(next.b);
    next.k = clampK(next.k);
    next.Q = clampQ(next.Q);
    setS(next);
    if (patch.k !== undefined || patch.mode !== undefined) setCountVerdict('');
    if (same(stepState.current, next)) return;
    if (has('fit-params') && next.preset === 'piecewise' && (patch.a !== undefined || patch.b !== undefined) && fitsBoth(next.a, next.b))
      markTask(`${props.id}:fit-params`);
  };

  const classifyNow = (kind: Kind) => {
    if (s.preset === 'piecewise') return;
    const next = { ...answers, [s.preset]: kind };
    setAnswers(next);
    const offered = (props.presets ?? [s.preset]).filter((id): id is PresetId => id !== 'piecewise');
    if (has('classify-all') && offered.length > 0 && offered.every((id) => next[id] === kindOf(id))) markTask(`${props.id}:classify-all`);
  };

  const checkCount = () => {
    const g = Number(guess.trim());
    const ok = Number.isInteger(g) && g === countAtLeast(s.k);
    setCountVerdict(ok ? 'right' : 'wrong');
    if (has('riemann-count') && riemannTaskMet(s.k, g)) markTask(`${props.id}:riemann-count`);
  };

  useEffect(
    () =>
      subscribeSteps(props.id, (st) => {
        setS((prev) => {
          const next = { ...prev };
          if (st.mode === 'zoo' || st.mode === 'riemann') next.mode = st.mode;
          if (isPreset(st.preset)) next.preset = st.preset;
          if (typeof st.zoom === 'number' && st.zoom > 0) next.zi = nearestZoom(st.zoom);
          if (typeof st.a === 'number') next.a = snapParam(st.a);
          if (typeof st.b === 'number') next.b = snapParam(st.b);
          if (typeof st.eps === 'number') next.k = clampK(st.eps * 100);
          if (typeof st.Q === 'number') next.Q = clampQ(st.Q);
          stepState.current = next;
          return next;
        });
        setCountVerdict('');
      }),
    [props.id],
  );

  const pr = s.preset === 'piecewise' ? null : PRESETS[s.preset];
  const w = ZOOMS[s.zi];
  const [seam0, seam1] = seams(s.a, s.b);
  const B = maxDenominator(s.k);
  const answer = pr ? answers[pr.id] : undefined;

  const describe = (): string => {
    if (s.mode === 'riemann')
      return `פונקציית רימן על ⁦[0, 1]⁩, עם הקו ⁦ε = ${num(s.k / 100, 2)}⁩. מצוירות הנקודות עם מכנה עד ${s.Q}; הנקודות על הקו או מעליו הן אלה עם מכנה עד ${B}, והן מצוירות חלולות.`;
    if (!pr) return `הפונקציה למקוטעין עם ⁦a = ${num(s.a)}⁩ ו-⁦b = ${num(s.b)}⁩. ${seamText(seam0, 'f')} ${seamText(seam1, 'f')}`;
    return `הגרף של ${formulaText(pr)} בחלון ברוחב ${iso(`2 · ${num(w)}`)} סביב ${iso(`x = ${num(pr.a)}`)}. הערך בנקודה מסומן בעיגול מלא, וגבולות חד-צדדיים סופיים בעיגולים חלולים.`;
  };

  useEffect(() => {
    const id = setTimeout(() => setLive(describe()), 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx, view, palette: p }: FrameInfo) => {
    const narrow = view.w < 420;
    const box = insetBox({ x: 0, y: 0, w: view.w, h: view.h }, { l: narrow ? 44 : 54, r: narrow ? 10 : 18, t: TOP, b: 44 });
    if (s.mode === 'riemann') drawRiemann(ctx, box, p, s.k, s.Q);
    else if (pr) drawPreset(ctx, box, p, pr, w);
    else drawPiecewise(ctx, box, p, s.a, s.b);
  };
  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.4, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const onKeyDown = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    if (s.mode === 'riemann') userSet({ k: s.k + d });
    else if (pr) userSet({ zi: Math.max(0, Math.min(ZOOMS.length - 1, s.zi + d)) });
  };

  const offeredModes = props.modes ?? [];
  const offered = props.presets ?? [];
  const verdict = () => {
    if (!pr || !answer) return null;
    const truth = kindOf(pr.id);
    const head = answer === truth ? `נכון: ${KIND_LABEL[truth]}.` : `לא: בחרתם "${KIND_LABEL[answer]}". נסו שוב, ובדקו את שני הגבולות החד-צדדיים.`;
    return (
      <span data-readout="verdict">
        {head}
        {answer === truth && (
          <>
            {' '}
            הגבול משמאל: <b class="q">{sideText(pr.left)}</b>, הגבול מימין: <b class="q">{sideText(pr.right)}</b>, הערך: <b class="q">{iso(num(pr.value))}</b>. {pr.why}
          </>
        )}
      </span>
    );
  };

  return (
    <SimShell
      fig={props.id}
      label={`איור חי. ${describe()} במקלדת: חץ ימינה ושמאלה משנים את ${s.mode === 'riemann' ? 'ε' : 'רוחב החלון'}.`}
      canvasRef={canvasRef}
      aspect={1.4}
      live={live}
      tasks={tasks}
      onKeyDown={onKeyDown}
      onReset={() => {
        setS(fresh(props));
        setAnswers({});
        setGuess('');
        setCountVerdict('');
        stepState.current = null;
        setLive('האיור אופס.');
      }}
      readout={
        s.mode === 'riemann' ? (
          <>
            <span data-readout="riemann">
              <b class="q">{iso(`ε = ${num(s.k / 100, 2)}`)}</b>: ⁦R(x) ≥ ε⁩ בדיוק כשהמכנה הקטן ביותר של x הוא לכל היותר <b class="q">{B}</b>. מצוירות הנקודות עם מכנה עד <b class="q">{iso(`Q = ${s.Q}`)}</b>.
              {s.Q < B && <> חלק מהנקודות שעל הקו או מעליו אינן מצוירות: הגדילו את Q לפחות ל-{B}.</>}
            </span>
            {countVerdict && (
              <span data-readout="count">
                {countVerdict === 'right'
                  ? `נכון: ${countAtLeast(s.k)} נקודות של ⁦[0, 1]⁩ נמצאות על הקו או מעליו. אינסוף הנקודות האחרות כולן מתחת לקו.`
                  : 'לא בדיוק. ספרו לפי מכנים: מכנה 1 נותן את 0 ואת 1, ומכנה q נותן את המונים p בין 1 ל-q שאין להם מחלק משותף עם q.'}
              </span>
            )}
          </>
        ) : pr ? (
          <>
            <span data-readout="point">
              <b class="q">{iso(pr.formula)}</b>
              {pr.valueAt && (
                <>
                  {' '}
                  עם <b class="q">{iso(pr.valueAt)}</b>
                </>
              )}
              , בנקודה <b class="q">{iso(num(pr.a))}</b>, בחלון <b class="q">{iso(`[${num(pr.a - w)}, ${num(pr.a + w)}]`)}</b>
            </span>
            {verdict()}
          </>
        ) : (
          <>
            <span data-readout="seam0">{seamText(seam0, 'f')}</span>
            <span data-readout="seam1">{seamText(seam1, 'f')}</span>
            <span data-readout="fit">{fitsBoth(s.a, s.b) ? 'הפונקציה רציפה בשתי נקודות התפר, ולכן בכל ⁦ℝ⁩.' : 'הפונקציה עדיין אינה רציפה בכל נקודות התפר.'}</span>
          </>
        )
      }
      controls={
        <>
          {offeredModes.length > 1 && (
            <div class="group" role="group" aria-label="מצב">
              {offeredModes.map((m) => (
                <Toggle key={m} label={MODES[m]} on={s.mode === m} onChange={() => userSet({ mode: m })} />
              ))}
            </div>
          )}
          {s.mode === 'zoo' && offered.length > 1 && (
            <div class="group" role="group" aria-label="הפונקציה">
              {offered.map((id) => (
                <Toggle key={id} label={id === 'piecewise' ? PIECEWISE_NAME : PRESETS[id].name} on={s.preset === id} onChange={() => userSet({ preset: id })} />
              ))}
            </div>
          )}
          {s.mode === 'zoo' && pr && (
            <>
              <Slider
                label="רוחב החלון"
                value={s.zi}
                min={0}
                max={ZOOMS.length - 1}
                step={1}
                format={(i) => `±${num(ZOOMS[i])}`}
                onChange={(i) => userSet({ zi: i })}
              />
              <div class="group" role="group" aria-label="סיווג הנקודה">
                {KINDS.map((k) => (
                  <button type="button" key={k} class={`toggle ${answer === k ? 'on' : ''}`} data-kind={k} aria-pressed={answer === k} onClick={() => classifyNow(k)}>
                    {KIND_LABEL[k]}
                  </button>
                ))}
              </div>
            </>
          )}
          {s.mode === 'zoo' && !pr && (
            <>
              <Slider label="a" value={s.a} min={PARAM_MIN} max={PARAM_MAX} step={PARAM_STEP} format={(v) => num(v)} onChange={(v) => userSet({ a: v })} />
              <Slider label="b" value={s.b} min={PARAM_MIN} max={PARAM_MAX} step={PARAM_STEP} format={(v) => num(v)} onChange={(v) => userSet({ b: v })} />
            </>
          )}
          {s.mode === 'riemann' && (
            <>
              <Slider label="ε" value={s.k} min={1} max={100} step={1} format={(k) => num(k / 100, 2)} onChange={(k) => userSet({ k })} />
              <Slider label="Q" value={s.Q} min={Q_MIN} max={Q_MAX} step={1} format={(q) => String(q)} onChange={(Q) => userSet({ Q })} />
              <div class="group">
                <label class="slider">
                  <span class="slider-label">כמה נקודות על הקו או מעליו?</span>
                  <input
                    type="number"
                    dir="ltr"
                    min={0}
                    step={1}
                    value={guess}
                    data-input="count"
                    onInput={(e) => setGuess((e.target as HTMLInputElement).value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') checkCount();
                    }}
                  />
                </label>
                <button type="button" class="toggle" data-action="check-count" onClick={checkCount}>
                  בדיקה
                </button>
              </div>
            </>
          )}
        </>
      }
    />
  );
}
