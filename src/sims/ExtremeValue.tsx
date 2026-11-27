/**
 * ExtremeValue: lesson 4.4's figure, משפטי ויירשטראס. The graph of a function on an interval whose ends the student
 * toggles closed, open or (on the right) "→ ∞"; the supremum of its values as a horizontal line, with a filled marker
 * where it is attained and a hollow one where it is only approached (an open end, the jump); and, on demand, the
 * sequence of the proof of משפט 4.4.2: points xₙ with f(xₙ) > M − 1/n (or f(xₙ) > n when the values are unbounded),
 * the terms the figure marks as a convergent subsequence, and its limit c on the x-axis (filled when c is in the
 * domain and the proof goes through, hollow when it is not).
 * Mathematics: src/math/extremes.ts. Suprema are exact for every preset but x·sin(1/x), whose extremes are numerical;
 * the drawn graph and the sequence come from samples. The caption says a sampled maximum is evidence, not proof.
 *
 * Use:   <Spread figure={ExtremeValue} figureProps={{ preset: 'quad', presets: ['quad', 'line', 'jump'],
 *                                                     tasks: ['attain-closed', 'break-open', 'break-jump'] }}>
 *        <Step fig="fig-4-4a" set={{ preset: 'quad', left: 'closed', right: 'open', x: 2.5, bw: false }}>
 *
 * PROPS (all optional except `id`, which the .astro wrapper takes from the Spread)
 *   preset     'quad' (x² − 2x, base [0, 3]) | 'line' (x, base [0, 1], default (0, 1)) | 'recip' (1/x, base (0, 1]) |
 *              'ratio' (x/(1 + |x|), base [0, 10], default [0, ∞)) | 'jump' (x on [0, 1), f(1) = 0) |
 *              'wiggle' (x·sin(1/x), 0 at 0, on [0, 1/π]). Default 'quad'.
 *   presets    the presets offered as chips (none or one: no chips).
 *   left       'closed' | 'open'; right: 'closed' | 'open' | 'inf'. Ends a preset does not allow fall back to its
 *              default (1/x has no closed left end; the jump and x·sin(1/x) have no "→ ∞").
 *   x          the probe point (snapped to a thousandth of the base interval).
 *   bw         show the proof's sequence. Default false.
 *   tasks      task ids below.
 * STEP KEYS   preset, left, right, x, bw (as the props). A step never ticks a task: the state a step set is kept,
 *             and a button pressed on exactly that state does not count.
 * CONTROLS    preset chips; the left end (סגור / פתוח); the right end (סגור / פתוח / ⁦→ ∞⁩); the slider [x];
 *             buttons data-action="mark-max" ("זו נקודת מקסימום") and "no-max" ("אין מקסימום"); the toggle of the
 *             proof's sequence. Keyboard on the canvas: ← → move x (Shift: ten steps). A click or drag moves x.
 *             Readouts: data-readout="domain" | "sup" | "inf" | "probe" | "verdict" | "bw".
 * TASKS
 *   attain-closed  on a closed bounded interval with a continuous preset, the student presses "mark" with x within
 *                  0.01 of the point where the maximum is attained.
 *   break-open     the student opens an end and the supremum, attained before, is no longer attained.
 *   break-jump     on the jump preset, with x in [0.99, 1], the student presses "no maximum" (correctly).
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 * Colours: the graph --curve; the supremum line --limit; attained / not attained --point-in filled / --point-out
 * hollow; the domain strip and the sequence xₙ --delta; the subsequence squares --curve-2.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import {
  PRESETS,
  breakKind,
  bwPoints,
  closedBounded,
  extremes,
  fitEnds,
  inDomain,
  nearMax,
  subsequence,
  type Ends,
  type Extreme,
  type ExtremeId,
  type LeftEnd,
  type RightEnd,
} from '~/math/extremes';
import { markTask } from '~/progress/store';
import { subscribeSteps } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { drawAxes, insetBox, makePlot, type Plot } from './core/plot';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';

const TASK_LABEL: Record<string, string> = {
  'attain-closed': 'בקטע סגור עם פונקציה רציפה, הזיזו את x לנקודה שבה מתקבל המקסימום (עד ⁦0.01⁩) ולחצו "זו נקודת מקסימום".',
  'break-open': 'פתחו קצה של הקטע כך שהמקסימום ייעלם: הסופרמום נשאר, אבל כבר אינו מתקבל.',
  'break-jump': 'בפונקציית הקפיצה, הזיזו את x קרוב ל-1 (⁦0.99⁩ ומעלה), ראו לאן הערכים מתקרבים, ולחצו "אין מקסימום".',
};

const N_BW = 20;
const ALL: ExtremeId[] = ['quad', 'line', 'recip', 'ratio', 'jump', 'wiggle'];

interface State {
  preset: ExtremeId;
  ends: Ends;
  x: number;
  bw: boolean;
}

export interface ExtremeValueProps {
  id: string;
  preset?: ExtremeId;
  presets?: ExtremeId[];
  left?: LeftEnd;
  right?: RightEnd;
  x?: number;
  bw?: boolean;
  tasks?: string[];
}

const stepOf = (id: ExtremeId) => (PRESETS[id].b - PRESETS[id].a) / 1000;
const xMaxOf = (id: ExtremeId, e: Ends) => (e.right === 'inf' ? PRESETS[id].view.x[1] : PRESETS[id].b);
function snapX(id: ExtremeId, e: Ends, x: number): number {
  const P = PRESETS[id];
  const h = stepOf(id);
  const k = Math.round((Math.min(Math.max(x, P.a), xMaxOf(id, e)) - P.a) / h);
  return Number((P.a + k * h).toFixed(9));
}
const isId = (v: unknown): v is ExtremeId => typeof v === 'string' && v in PRESETS;

function fresh(p: ExtremeValueProps): State {
  const preset = p.preset && p.preset in PRESETS ? p.preset : 'quad';
  const ends = fitEnds(preset, { left: p.left, right: p.right });
  const P = PRESETS[preset];
  return { preset, ends, x: snapX(preset, ends, p.x ?? (P.a + P.b) / 2), bw: p.bw ?? false };
}
const same = (a: State | null, b: State) =>
  !!a && a.preset === b.preset && a.ends.left === b.ends.left && a.ends.right === b.ends.right && a.x === b.x && a.bw === b.bw;

/** a number for the readout: a typographic minus, at most `d` decimals */
function num(v: number, d = 4): string {
  if (v === Infinity) return '∞';
  if (v === -Infinity) return '−∞';
  return Number(v.toFixed(d)).toString().replace(/^-/, '−');
}
/** LTR isolate for math inside Hebrew text */
const iso = (t: string) => `⁦${t}⁩`;
function domainText(id: ExtremeId, e: Ends): string {
  const P = PRESETS[id];
  const l = e.left === 'closed' ? '[' : '(';
  const r = e.right === 'inf' ? '∞)' : `${num(P.b)}${e.right === 'closed' ? ']' : ')'}`;
  return iso(`${l}${num(P.a)}, ${r}`);
}
const bName = (id: ExtremeId) => (id === 'wiggle' ? '1/π' : num(PRESETS[id].b));

function extText(kind: 'sup' | 'inf', ex: Extreme): string {
  const word = kind === 'sup' ? 'הסופרמום' : 'האינפימום';
  const extreme = kind === 'sup' ? 'המקסימום' : 'המינימום';
  if (!Number.isFinite(ex.value)) return kind === 'sup' ? 'הערכים אינם חסומים מלעיל: אין סופרמום ואין מקסימום.' : 'הערכים אינם חסומים מלרע: אין אינפימום ואין מינימום.';
  if (ex.attained) return `${word} ${iso(num(ex.value))} מתקבל ב-${iso(`x = ${num(ex.at)}`)}: זה ${extreme}.`;
  const where = Number.isFinite(ex.at) ? `מתקרבים אליו ליד ${iso(`x = ${num(ex.at)}`)}` : 'מתקרבים אליו כש-x שואף לאינסוף';
  return `${word} ${iso(num(ex.value))} אינו מתקבל (${where}): אין ${kind === 'sup' ? 'מקסימום' : 'מינימום'}.`;
}

function bwText(id: ExtremeId, e: Ends): string {
  const { sup } = extremes(id, e);
  const k = breakKind(id, e);
  const cond = Number.isFinite(sup.value) ? iso('f(xₙ) > M − 1/n') : iso('f(xₙ) > n');
  if (k === 'unbounded-domain') return `נקודות עם ${cond} בורחות לאינסוף: התחום אינו חסום, ואין להן תת-סדרה מתכנסת. ההוכחה נשברת בשלב של בולצאנו-ויירשטראס.`;
  const c = iso(`c = ${num(sup.at)}`);
  if (k === 'none') return `נקודות עם ${cond}; תת-סדרה שלהן (ריבועים) שואפת ל-${c}, שבתחום, ומהרציפות ב-c הערך שם הוא הסופרמום: המקסימום מתקבל.`;
  if (k === 'not-in-domain') return `נקודות עם ${cond}; תת-סדרה שלהן שואפת ל-${c}, שאינו בתחום. ההוכחה נשברת בשלב "הגבול נמצא בקטע".`;
  return `נקודות עם ${cond}; תת-סדרה שלהן שואפת ל-${c}, שבתחום, אבל ${iso(`f(${num(sup.at)}) = ${num(PRESETS[id].f(sup.at))}`)} שונה מהסופרמום: f אינה רציפה שם, וההוכחה נשברת בשלב הרציפות.`;
}

export default function ExtremeValue(props: ExtremeValueProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const [verdict, setVerdict] = useState('');
  const stepState = useRef<State | null>(null);
  const plotRef = useRef<Plot | null>(null);
  const dragging = useRef(false);
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const has = (t: string) => !!props.tasks?.includes(t);

  const P = PRESETS[s.preset];
  const ex = extremes(s.preset, s.ends);
  const xs = s.bw ? bwPoints(s.preset, s.ends, N_BW) : [];
  const sub = s.bw ? subsequence(s.preset, xs, ex.sup.at) : [];
  const probeIn = inDomain(s.preset, s.ends, s.x);

  /** the learner's own change; break-open ticks here */
  const userSet = (patch: Partial<State>) => {
    const preset = patch.preset ?? s.preset;
    const ends = fitEnds(preset, patch.ends ?? (patch.preset ? PRESETS[preset].ends : s.ends));
    const x = snapX(preset, ends, patch.x ?? (patch.preset ? (PRESETS[preset].a + PRESETS[preset].b) / 2 : s.x));
    const next: State = { preset, ends, x, bw: patch.bw ?? s.bw };
    setS(next);
    setVerdict('');
    if (!patch.ends || patch.preset) return;
    const opened = (ends.left === 'open' && s.ends.left !== 'open') || (ends.right === 'open' && s.ends.right !== 'open');
    if (has('break-open') && opened && extremes(preset, s.ends).sup.attained && !extremes(preset, ends).sup.attained) markTask(`${props.id}:break-open`);
  };

  const fromStep = () => same(stepState.current, s);

  const onMark = () => {
    const { sup } = ex;
    if (!Number.isFinite(sup.value)) return setVerdict('אין מקסימום לסמן: הערכים אינם חסומים מלעיל.');
    if (!sup.attained) return setVerdict(`אין מקסימום לסמן: הסופרמום ${iso(num(sup.value))} אינו מתקבל בתחום הזה.`);
    if (!probeIn) return setVerdict(`${iso(`x = ${num(s.x)}`)} אינו בתחום.`);
    if (nearMax(s.preset, s.ends, s.x)) {
      setVerdict(`נכון: ${iso(`f(${num(s.x)}) = ${num(P.f(s.x))}`)}, והמקסימום ${iso(num(sup.value))} מתקבל במרחק פחות מ-${iso('0.01')} מכאן.`);
      if (has('attain-closed') && closedBounded(s.ends) && P.continuous && !fromStep()) markTask(`${props.id}:attain-closed`);
    } else setVerdict(`עדיין לא: ${iso(`f(${num(s.x)}) = ${num(P.f(s.x))}`)}, והסופרמום הוא ${iso(num(sup.value))}. חפשו ערך גדול יותר.`);
  };
  const onNoMax = () => {
    const { sup } = ex;
    if (sup.attained) return setVerdict(`יש מקסימום: הסופרמום ${iso(num(sup.value))} מתקבל בתחום הזה.`);
    setVerdict(`נכון: ${extText('sup', sup)}`);
    if (has('break-jump') && s.preset === 'jump' && s.x >= 0.99 && s.x <= 1 && !fromStep()) markTask(`${props.id}:break-jump`);
  };

  useEffect(
    () =>
      subscribeSteps(props.id, (st) => {
        setS((prev) => {
          const preset = isId(st.preset) ? st.preset : prev.preset;
          const ends = fitEnds(preset, {
            left: (st.left as LeftEnd) ?? (isId(st.preset) ? undefined : prev.ends.left),
            right: (st.right as RightEnd) ?? (isId(st.preset) ? undefined : prev.ends.right),
          });
          const P2 = PRESETS[preset];
          const x = snapX(preset, ends, typeof st.x === 'number' ? st.x : isId(st.preset) ? (P2.a + P2.b) / 2 : prev.x);
          const next: State = { preset, ends, x, bw: typeof st.bw === 'boolean' ? st.bw : prev.bw };
          stepState.current = next;
          return next;
        });
        setVerdict('');
      }),
    [props.id],
  );

  useEffect(() => {
    const id = setTimeout(() => setLive(`${P.formula} על ${domainText(s.preset, s.ends)}. ${extText('sup', ex.sup)} ${extText('inf', ex.inf)}`), 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx, view, palette: p }: FrameInfo) => {
    const narrow = view.w < 420;
    const box = insetBox({ x: 0, y: 0, w: view.w, h: view.h }, { l: narrow ? 40 : 50, r: 14, t: 14, b: 40 });
    const plot = makePlot(box, { min: P.view.x[0], max: P.view.x[1], label: 'x' }, { min: P.view.y[0], max: P.view.y[1], label: 'y' });
    plotRef.current = plot;
    drawAxes(ctx, plot, p);
    drawDomain(ctx, plot, p, s);
    drawGraph(ctx, plot, p, s);
    drawSup(ctx, plot, p, ex.sup);
    drawProbe(ctx, plot, p, s, probeIn);
    if (s.bw) drawSequence(ctx, plot, p, s, xs, sub, ex.sup);
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.3, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const xFromPointer = (e: PointerEvent) => {
    const plot = plotRef.current;
    if (!plot) return null;
    const x = plot.x.min + ((e.offsetX - plot.box.x) / plot.box.w) * (plot.x.max - plot.x.min);
    return snapX(s.preset, s.ends, x);
  };
  const onPointerDown = (e: PointerEvent) => {
    const x = xFromPointer(e);
    if (x === null) return;
    dragging.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    if (x !== s.x) userSet({ x });
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!dragging.current) return;
    const x = xFromPointer(e);
    if (x !== null && x !== s.x) userSet({ x });
  };
  const onPointerUp = () => {
    dragging.current = false;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    userSet({ x: s.x + d * (e.shiftKey ? 10 : 1) * stepOf(s.preset) });
  };

  const offered = (props.presets ?? []).filter((id) => ALL.includes(id));
  const endButton = (side: 'left' | 'right', v: LeftEnd | RightEnd, label: string) => {
    const allowed = side === 'left' ? P.lefts.includes(v as LeftEnd) : P.rights.includes(v as RightEnd);
    const on = s.ends[side] === v;
    return (
      <button
        type="button"
        class={`toggle ${on ? 'on' : ''}`}
        aria-pressed={on}
        disabled={!allowed}
        data-end={`${side}-${v}`}
        onClick={() => !on && userSet({ ends: { ...s.ends, [side]: v } as Ends })}
      >
        {label}
      </button>
    );
  };

  const label = `איור חי: הגרף של ${P.formula} על התחום ${domainText(s.preset, s.ends)}. ${extText('sup', ex.sup)} קו אופקי ירוק מסמן את הסופרמום; נקודה מלאה עליו היא מקום שבו הוא מתקבל, ועיגול ריק הוא מקום שאליו הערכים רק מתקרבים. ${s.bw ? bwText(s.preset, s.ends) : ''} במקלדת: חץ ימינה ושמאלה מזיז את x.`;

  return (
    <SimShell
      fig={props.id}
      label={label}
      canvasRef={canvasRef}
      aspect={1.3}
      live={live}
      tasks={tasks}
      cursor="ew-resize"
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onReset={() => {
        setS(fresh(props));
        stepState.current = null;
        setVerdict('');
        setLive('האיור אופס.');
      }}
      readout={
        <>
          <span data-readout="domain">
            <b class="q">{P.name}</b> על התחום <b class="q">{domainText(s.preset, s.ends)}</b>
            {s.preset === 'wiggle' && <> (הקצה הימני הוא ⁦1/π⁩)</>}
          </span>
          <span data-readout="sup">{extText('sup', ex.sup)}</span>
          <span data-readout="inf">{extText('inf', ex.inf)}</span>
          <span data-readout="probe">
            {probeIn ? (
              <b class="q">{iso(`x = ${num(s.x)},  f(x) = ${num(P.f(s.x))}`)}</b>
            ) : (
              <>
                <b class="q">{iso(`x = ${num(s.x)}`)}</b> אינו בתחום
              </>
            )}
          </span>
          {verdict && <span data-readout="verdict">{verdict}</span>}
          {s.bw && <span data-readout="bw">{bwText(s.preset, s.ends)}</span>}
        </>
      }
      controls={
        <>
          {offered.length > 1 && (
            <div class="group" role="group" aria-label="הפונקציה">
              {offered.map((id) => (
                <Toggle key={id} label={PRESETS[id].name} on={s.preset === id} onChange={() => s.preset !== id && userSet({ preset: id })} />
              ))}
            </div>
          )}
          <div class="group" role="group" aria-label="הקצה השמאלי">
            <span>הקצה השמאלי {iso(num(P.a))}:</span>
            {endButton('left', 'closed', 'סגור')}
            {endButton('left', 'open', 'פתוח')}
          </div>
          <div class="group" role="group" aria-label="הקצה הימני">
            <span>הקצה הימני {iso(bName(s.preset))}:</span>
            {endButton('right', 'closed', 'סגור')}
            {endButton('right', 'open', 'פתוח')}
            {endButton('right', 'inf', 'עד אינסוף')}
          </div>
          <Slider label="x" value={s.x} min={P.a} max={xMaxOf(s.preset, s.ends)} step={stepOf(s.preset)} format={(v) => num(v)} onChange={(v) => userSet({ x: v })} />
          <div class="group" role="group" aria-label="מקסימום">
            <button type="button" class="toggle" data-action="mark-max" onClick={onMark}>
              זו נקודת מקסימום
            </button>
            <button type="button" class="toggle" data-action="no-max" onClick={onNoMax}>
              אין מקסימום
            </button>
          </div>
          <div class="group">
            <Toggle label="הראו את הסדרה של ההוכחה" on={s.bw} onChange={(on) => userSet({ bw: on })} />
          </div>
        </>
      }
    />
  );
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
const inView = (plot: Plot, y: number) => Number.isFinite(y) && y >= plot.y.min && y <= plot.y.max;

/** the domain as a strip just above the x axis: closed end filled, open end hollow, "→ ∞" an arrowhead */
function drawDomain(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, s: State) {
  const P = PRESETS[s.preset];
  const y = plot.box.y + plot.box.h - 7;
  const x0 = plot.px(P.a);
  const x1 = s.ends.right === 'inf' ? plot.box.x + plot.box.w - 2 : plot.px(P.b);
  ctx.save();
  ctx.strokeStyle = p.delta;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1, y);
  ctx.stroke();
  const end = (x: number, closed: boolean) => (closed ? dot(ctx, x, y, 5, p.delta) : ring(ctx, x, y, 5, p.delta, p.paper));
  end(x0, s.ends.left === 'closed');
  if (s.ends.right === 'inf') {
    ctx.fillStyle = p.delta;
    ctx.beginPath();
    ctx.moveTo(x1 + 2, y);
    ctx.lineTo(x1 - 9, y - 6);
    ctx.lineTo(x1 - 9, y + 6);
    ctx.closePath();
    ctx.fill();
  } else end(x1, s.ends.right === 'closed');
  ctx.restore();
}

function drawGraph(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, s: State) {
  const P = PRESETS[s.preset];
  const { box } = plot;
  const lo = Math.max(P.a, plot.x.min);
  const hiBase = s.ends.right === 'inf' ? plot.x.max : P.b;
  // the jump: the piece [0, 1) is drawn up to 1, its value at 1 separately
  const n = 1600;
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  ctx.strokeStyle = p.curve;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  let started = false;
  for (let i = 0; i <= n; i++) {
    const x = lo + ((hiBase - lo) * i) / n;
    if (x === 0 && s.preset === 'recip') continue;
    const y = s.preset === 'jump' ? Math.min(x, 1) : P.f(x);
    const sy = plot.py(Math.max(Math.min(y, plot.y.max + 10), plot.y.min - 10));
    if (started) ctx.lineTo(plot.px(x), sy);
    else ctx.moveTo(plot.px(x), sy);
    started = true;
  }
  ctx.stroke();
  ctx.restore();

  // the ends of the graph: a point of the graph filled, a missing one hollow
  ctx.save();
  const limA = s.preset === 'recip' ? Infinity : P.f(P.a);
  if (inView(plot, limA)) {
    if (s.ends.left === 'closed') dot(ctx, plot.px(P.a), plot.py(limA), 4.5, p.curve);
    else ring(ctx, plot.px(P.a), plot.py(limA), 4.5, p.curve, p.paper);
  }
  if (s.preset === 'jump') {
    ring(ctx, plot.px(1), plot.py(1), 4.5, p.curve, p.paper);
    if (s.ends.right === 'closed') dot(ctx, plot.px(1), plot.py(0), 4.5, p.curve);
  } else if (s.ends.right !== 'inf') {
    const yb = P.f(P.b);
    if (s.ends.right === 'closed') dot(ctx, plot.px(P.b), plot.py(yb), 4.5, p.curve);
    else ring(ctx, plot.px(P.b), plot.py(yb), 4.5, p.curve, p.paper);
  }
  ctx.restore();
}

/** the supremum: a dashed horizontal line, and a marker where it is attained (filled) or approached (hollow) */
function drawSup(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, sup: Extreme) {
  const { box } = plot;
  ctx.save();
  if (!Number.isFinite(sup.value)) {
    // unbounded above: an arrow up at the top edge
    ctx.fillStyle = p.limit;
    const x = Number.isFinite(sup.at) ? Math.max(box.x + 8, plot.px(sup.at)) : box.x + box.w - 10;
    ctx.beginPath();
    ctx.moveTo(x, box.y + 2);
    ctx.lineTo(x - 7, box.y + 14);
    ctx.lineTo(x + 7, box.y + 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }
  const y = plot.py(sup.value);
  ctx.strokeStyle = p.limit;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.moveTo(box.x, y);
  ctx.lineTo(box.x + box.w, y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = `600 12px ${p.fontUi}`;
  ctx.direction = 'ltr';
  ctx.fillStyle = p.limit;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText('M', box.x + 4, y - 3);
  if (Number.isFinite(sup.at)) {
    if (sup.attained) {
      dot(ctx, plot.px(sup.at), y, 7, p.pointIn);
    } else {
      ctx.fillStyle = p.paper;
      ctx.strokeStyle = p.pointOut;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(plot.px(sup.at), y, 7, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // approached as x → ∞: an arrowhead at the right end of the line
    ctx.fillStyle = p.pointOut;
    const x = box.x + box.w;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 11, y - 6);
    ctx.lineTo(x - 11, y + 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawProbe(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, s: State, probeIn: boolean) {
  const P = PRESETS[s.preset];
  const { box } = plot;
  const sx = plot.px(s.x);
  ctx.save();
  ctx.strokeStyle = p.curve2;
  ctx.lineWidth = 1.2;
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.moveTo(sx, box.y);
  ctx.lineTo(sx, box.y + box.h);
  ctx.stroke();
  ctx.setLineDash([]);
  const y = P.f(s.x);
  if (probeIn && inView(plot, y)) {
    ctx.strokeStyle = p.paper;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, plot.py(y), 5.5, 0, 2 * Math.PI);
    ctx.stroke();
    dot(ctx, sx, plot.py(y), 5, p.curve2);
  } else if (!probeIn) ring(ctx, sx, box.y + box.h - 7, 4, p.curve2, p.paper);
  ctx.restore();
}

/** the proof's sequence: xₙ as small diamonds on the graph, the marked subsequence as squares, its limit c on the axis */
function drawSequence(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, s: State, xs: (number | null)[], sub: number[], sup: Extreme) {
  const P = PRESETS[s.preset];
  const { box } = plot;
  const inSub = new Set(sub);
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y - 4, box.w, box.h + 8);
  ctx.clip();
  xs.forEach((x, i) => {
    if (x === null) return;
    const sx = plot.px(x);
    const y = P.f(x);
    if (sx > box.x + box.w || !inView(plot, y)) return;
    const sy = plot.py(y);
    if (inSub.has(i + 1)) {
      ctx.strokeStyle = p.curve2;
      ctx.lineWidth = 2;
      ctx.strokeRect(sx - 5, sy - 5, 10, 10);
    } else {
      ctx.fillStyle = p.delta;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 5);
      ctx.lineTo(sx + 4, sy);
      ctx.lineTo(sx, sy + 5);
      ctx.lineTo(sx - 4, sy);
      ctx.closePath();
      ctx.fill();
    }
    // the point xₙ on the axis
    ctx.strokeStyle = p.delta;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx, box.y + box.h - 18);
    ctx.lineTo(sx, box.y + box.h - 12);
    ctx.stroke();
  });
  ctx.restore();
  // the limit c of the subsequence on the x axis: filled when the proof goes through there, hollow when not
  if (!Number.isFinite(sup.at)) return;
  const cx = plot.px(sup.at);
  const cy = box.y + box.h - 22;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy + 8);
  ctx.lineTo(cx - 7, cy - 4);
  ctx.lineTo(cx + 7, cy - 4);
  ctx.closePath();
  if (sup.attained) {
    ctx.fillStyle = p.pointIn;
    ctx.fill();
  } else {
    ctx.fillStyle = p.paper;
    ctx.fill();
    ctx.strokeStyle = p.pointOut;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.font = `600 12px ${p.fontUi}`;
  ctx.direction = 'ltr';
  ctx.fillStyle = p.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText('c', cx, cy - 6);
  ctx.restore();
}
