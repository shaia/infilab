/**
 * SeamDerivative: lesson 5.2's figure. A piecewise function f with a seam point c: the left piece and the right piece
 * drawn in --curve; at the seam the value f(c) (a filled dot) and, when the other piece arrives somewhere else, its
 * limit (a hollow ring); the one-sided tangent half-lines at (c, f(c)) with slopes f′₋(c) (--delta, long dashes, to
 * the left) and f′₊(c) (--eps, short dashes, to the right), drawn only where the one-sided derivative exists; readouts
 * of f(c), the one-sided limits, f′₋(c), f′₊(c), "רציפה ב-c?" and "גזירה ב-c?"; sliders for the parameters a, b on the
 * presets that have them; and a toggle with the table of difference quotients for h = ±10⁻ᵏ, k = 1…4.
 * Mathematics: src/math/seam.ts (טענה 5.2.5, מסקנה 5.2.6). The table is a window of quotients: evidence, never a
 * proof, and the caption says so.
 *
 * Use:   <Spread figure={SeamDerivative} figureProps={{ preset: 'params', presets: ['params', 'exam', 'trap'],
 *                                                       a: 2, b: 1, tasks: ['fit-params', 'fit-exam', 'trap'] }}>
 *        <Step fig="fig-5-2a" set={{ preset: 'trap', table: true }}>
 * The canvas is math space (LTR, x grows to the right); Hebrew text stays outside it.
 *
 * PROPS (all optional except `id`, which the .astro wrapper takes from the Spread)
 *   id       figure id (task ids are stored as `${id}:${task}`)
 *   preset   'params' x² (x ≤ 2) | ax + b (x > 2) · 'exam' x³ + ax (x ≤ 1) | b/x (x > 1) · 'trap' x² (x < 1) | 2x
 *            (x ≥ 1) · 'absq' |x² − 1| at 1 · 'xabs' x|x| at 0. Default 'params'.
 *   presets  the presets offered as chips (none or one: no chips)
 *   a, b     the parameters (0.01 grid, clamped to the preset's range); default the preset's a0, b0
 *   table    show the table of difference quotients. Default false.
 *   tasks    task ids below
 * STEP KEYS (`set={{…}}`): preset, a, b, table. A preset change without a, b takes the preset's defaults.
 *
 * DOM HOOKS: readouts data-readout = fn | params | seam | cont | left | right | diff | table; chips are buttons
 *   labelled with the preset's formula (params "x² | ax + b", exam "x³ + ax | b/x", trap "x² | 2x", absq "|x² − 1|",
 *   xabs "x|x|"); sliders "הפרמטר a", "הפרמטר b" (only on params, exam); toggle button "טבלת מנות ההפרשים";
 *   reset "איפוס". Keyboard on the canvas: ← → move a by 0.01, ↑ ↓ move b by 0.01.
 *
 * TASKS (ticked only by the learner's own change of the control the task is about, never by a text step, and never
 *        in the exact state the last text step produced)
 *   fit-params  preset params: the learner's a, b make f differentiable at 2 (a = 4, b = −4 on the 0.01 grid).
 *   fit-exam    preset exam: the learner's a, b make f differentiable at 1 (a = −2, b = −1).
 *   trap        preset trap: the learner turned the table on (or chose trap with the table on) and the left quotients
 *               with |h| ≤ 0.01 are all larger than 100 in absolute value (101.99 at h = −0.01).
 *
 * Colours: the pieces = --curve; f(c) a filled --curve dot, the other piece's limit a hollow --curve ring; the left
 * half-tangent --delta with long dashes, the right half-tangent --eps with short dashes (two colours and two dash
 * styles, each labelled f′₋ / f′₊ on the canvas). Nothing moves by itself, so there is no animation for
 * motionAllowed() to gate; the canvas loop honours it.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import { PRESETS, analyse, fitDone, halfTangent, isSeamId, quotientTable, snap, trapSeen, type SeamId, type SeamPreset, type SeamState } from '~/math/seam';
import { markTask } from '~/progress/store';
import { subscribeSteps } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { drawAxes, insetBox, makePlot, type Plot } from './core/plot';
import { iso } from './core/iso';
import { M, MathText } from './core/MathText';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';

const TASK_LABEL: Record<string, string> = {
  'fit-params': 'בפונקציה ⁦x² | ax + b⁩ הזיזו את a ואת b עד ש-f גזירה בנקודה 2.',
  'fit-exam': 'בפונקציה ⁦x³ + ax | b/x⁩ מצאו a ו-b שעבורם f גזירה בנקודה 1.',
  trap: 'בפונקציה ⁦x² | 2x⁩ פתחו את טבלת מנות ההפרשים, וראו מה קורה למנות משמאל לנקודה 1.',
};

interface State {
  preset: SeamId;
  a: number;
  b: number;
  table: boolean;
}

export interface SeamDerivativeProps {
  id: string;
  preset?: SeamId;
  presets?: SeamId[];
  a?: number;
  b?: number;
  table?: boolean;
  tasks?: string[];
}

function settle(preset: SeamId, a?: number, b?: number, table = false): State {
  const p = PRESETS[preset];
  if (!p.params) return { preset, a: 0, b: 0, table };
  return { preset, a: snap(a ?? p.a0, p.aRange), b: snap(b ?? p.b0, p.bRange), table };
}

const fresh = (p: SeamDerivativeProps): State => settle(p.preset ?? 'params', p.a, p.b, p.table ?? false);
const same = (u: State | null, v: State) => !!u && u.preset === v.preset && u.a === v.a && u.b === v.b && u.table === v.table;

/** A number for a readout: a typographic minus, at most `d` decimals, trailing zeros dropped, ±∞ as symbols. */
function num(v: number, d = 3): string {
  if (v === Infinity) return '∞';
  if (v === -Infinity) return '−∞';
  return (Number(v.toFixed(d)) + 0).toString().replace(/^-/, '−');
}

/** the formula of a piece with the learner's a, b written in */
function pieceText(p: SeamPreset, side: 'left' | 'right', a: number, b: number): string {
  const t = side === 'left' ? p.leftText : p.rightText;
  if (!p.params) return t;
  return t.replace('a·x', `${num(a, 2)}·x`).replace('b / x', `${num(b, 2)} / x`).replace('+ b', b < 0 ? `− ${num(-b, 2)}` : `+ ${num(b, 2)}`).replace('+ −', '− ');
}

function sideText(p: SeamPreset, s: SeamState, side: 'left' | 'right', a: number, b: number): string {
  const c = num(p.c);
  const d = side === 'left' ? s.dMinus : s.dPlus;
  const name = side === 'left' ? `f′₋(${c})` : `f′₊(${c})`;
  if (Number.isFinite(d)) return `${iso(`${name} = ${num(d)}`)}`;
  const word = side === 'left' ? 'משמאל' : 'מימין';
  const slope = side === 'left' ? s.slopeLeft : s.slopeRight;
  return `${iso(name)} לא קיימת: f אינה רציפה ${word} ב-${iso(c)}, ומנת ההפרשים ${word} שואפת ל-${iso(num(d))}. השיפוע של הנוסחה ${iso(pieceText(p, side, a, b))} ב-${iso(c)} הוא ${iso(num(slope))}, אבל הוא אינו נגזרת של f.`;
}

function contText(p: SeamPreset, s: SeamState): string {
  const c = num(p.c);
  if (s.continuous) return `רציפה ב-${iso(`c = ${c}`)}? כן: שני הגבולות החד-צדדיים שווים ל-${iso(`f(${c}) = ${num(s.fc)}`)}.`;
  const other = p.seamOn === 'left' ? s.limRight : s.limLeft;
  const word = p.seamOn === 'left' ? 'מימין' : 'משמאל';
  return `רציפה ב-${iso(`c = ${c}`)}? לא: הגבול ${word} הוא ${iso(num(other))}, והערך הוא ${iso(`f(${c}) = ${num(s.fc)}`)}.`;
}

function diffText(p: SeamPreset, s: SeamState): string {
  const c = num(p.c);
  if (s.differentiable) return `גזירה ב-${iso(`c = ${c}`)}? כן: ${iso(`f′(${c}) = ${num(s.deriv!)}`)}.`;
  if (!s.continuous) return `גזירה ב-${iso(`c = ${c}`)}? לא: f אינה רציפה שם (משפט 5.1.6).`;
  return `גזירה ב-${iso(`c = ${c}`)}? לא: f רציפה שם, אבל ${iso(`f′₋(${c}) = ${num(s.dMinus)}`)} שונה מ-${iso(`f′₊(${c}) = ${num(s.dPlus)}`)}.`;
}

function liveText(st: State): string {
  const p = PRESETS[st.preset];
  const s = analyse(p, st.a, st.b);
  const params = p.params ? `${iso(`a = ${num(st.a, 2)}, b = ${num(st.b, 2)}`)}. ` : '';
  return `${params}${contText(p, s)} ${sideText(p, s, 'left', st.a, st.b)} ${sideText(p, s, 'right', st.a, st.b)} ${diffText(p, s)}`;
}

export default function SeamDerivative(props: SeamDerivativeProps) {
  const [st, setSt] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepState = useRef<State | null>(null);
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const p = PRESETS[st.preset];
  const s = analyse(p, st.a, st.b);

  /** the learner's own change: the only place a task can tick */
  const userSet = (patch: Partial<State>) => {
    const preset = patch.preset ?? st.preset;
    const next =
      patch.preset && patch.preset !== st.preset ? settle(preset, undefined, undefined, st.table) : settle(preset, patch.a ?? st.a, patch.b ?? st.b, patch.table ?? st.table);
    setSt(next);
    if (same(stepState.current, next)) return;
    const has = (t: string) => props.tasks?.includes(t);
    const q = PRESETS[next.preset];
    const moved = patch.a !== undefined || patch.b !== undefined;
    if (moved && has('fit-params') && next.preset === 'params' && fitDone(q, next.a, next.b)) markTask(`${props.id}:fit-params`);
    if (moved && has('fit-exam') && next.preset === 'exam' && fitDone(q, next.a, next.b)) markTask(`${props.id}:fit-exam`);
    if ((patch.table !== undefined || patch.preset !== undefined) && has('trap') && next.preset === 'trap' && next.table && trapSeen(q, next.a, next.b)) {
      markTask(`${props.id}:trap`);
    }
  };

  useEffect(
    () =>
      subscribeSteps(props.id, (set) => {
        setSt((prev) => {
          const preset = isSeamId(set.preset) ? set.preset : prev.preset;
          const keep = preset === prev.preset;
          const a = typeof set.a === 'number' ? set.a : keep ? prev.a : undefined;
          const b = typeof set.b === 'number' ? set.b : keep ? prev.b : undefined;
          const table = typeof set.table === 'boolean' ? set.table : prev.table;
          const next = settle(preset, a, b, table);
          stepState.current = next;
          return next;
        });
      }),
    [props.id],
  );

  useEffect(() => {
    const t = setTimeout(() => setLive(liveText(st)), 300);
    return () => clearTimeout(t);
  }, [st]);

  const draw = ({ ctx, view, palette: pal }: FrameInfo) => {
    const narrow = view.w < 420;
    const box = insetBox({ x: 0, y: 0, w: view.w, h: view.h }, { l: narrow ? 36 : 46, r: 14, t: 14, b: narrow ? 34 : 40 });
    drawSeam(ctx, box, pal, st, narrow);
  };
  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1, worldHeight: 1, animate: false });
  useEffect(invalidate, [st]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (!p.params) return;
    const da = e.key === 'ArrowRight' ? 0.01 : e.key === 'ArrowLeft' ? -0.01 : 0;
    const db = e.key === 'ArrowUp' ? 0.01 : e.key === 'ArrowDown' ? -0.01 : 0;
    if (!da && !db) return;
    e.preventDefault();
    if (da) userSet({ a: snap(st.a + da, p.aRange) });
    else userSet({ b: snap(st.b + db, p.bRange) });
  };

  const offered = props.presets ?? [];
  const label = `איור חי: הפונקציה המוגדרת למקוטעין ${pieceText(p, 'left', st.a, st.b)} כש-${p.leftCond}, ו-${pieceText(p, 'right', st.a, st.b)} כש-${p.rightCond}, ונקודת התפר ${num(p.c)} עם הישרים המשיקים החד-צדדיים. ${liveText(st)}${p.params ? ' במקלדת: חץ ימינה ושמאלה משנה את a, חץ למעלה ולמטה משנה את b.' : ''}`;

  return (
    <SimShell
      fig={props.id}
      label={label}
      canvasRef={canvasRef}
      aspect={4 / 3}
      live={live}
      tasks={tasks}
      onKeyDown={onKeyDown}
      onReset={() => {
        setSt(fresh(props));
        stepState.current = null;
        setLive('האיור אופס.');
      }}
      readout={<Readout st={st} s={s} />}
      controls={
        <>
          {offered.length > 1 && (
            <div class="group" role="group" aria-label="הפונקציה">
              {offered.map((id) => (
                <Toggle key={id} label={<bdi dir="ltr">{PRESETS[id].name}</bdi>} on={st.preset === id} onChange={() => userSet({ preset: id })} />
              ))}
            </div>
          )}
          {p.params && (
            <>
              <Slider label="הפרמטר a" value={st.a} min={p.aRange[0]} max={p.aRange[1]} step={0.01} format={(v) => num(v, 2)} onChange={(v) => userSet({ a: snap(v, p.aRange) })} />
              <Slider label="הפרמטר b" value={st.b} min={p.bRange[0]} max={p.bRange[1]} step={0.01} format={(v) => num(v, 2)} onChange={(v) => userSet({ b: snap(v, p.bRange) })} />
            </>
          )}
          <div class="group">
            <Toggle label="טבלת מנות ההפרשים" on={st.table} onChange={(v) => userSet({ table: v })} />
          </div>
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------ readouts */

function Readout(props: { st: State; s: SeamState }) {
  const { st, s } = props;
  const p = PRESETS[st.preset];
  const c = num(p.c);
  return (
    <>
      <span data-readout="fn">
        <bdi dir="ltr">
          <M>{`f(x) = ${pieceText(p, 'left', st.a, st.b)} (${p.leftCond}),`}</M> <M>{`${pieceText(p, 'right', st.a, st.b)} (${p.rightCond})`}</M>
        </bdi>
      </span>
      {p.params && (
        <span data-readout="params">
          <bdi dir="ltr">
            <M>{`a = ${num(st.a, 2)},`}</M> <M>{`b = ${num(st.b, 2)}`}</M>
          </bdi>
        </span>
      )}
      <span data-readout="seam">
        <bdi dir="ltr">
          <M>{`f(${c}) = ${num(s.fc)},`}</M> <M>{`lim x→${c}⁻ = ${num(s.limLeft)},`}</M> <M>{`lim x→${c}⁺ = ${num(s.limRight)}`}</M>
        </bdi>
      </span>
      <span data-readout="cont">
        <MathText text={contText(p, s)} />
      </span>
      <span data-readout="left">
        <MathText text={sideText(p, s, 'left', st.a, st.b)} />
      </span>
      <span data-readout="right">
        <MathText text={sideText(p, s, 'right', st.a, st.b)} />
      </span>
      <span data-readout="diff">
        <b>
          <MathText text={diffText(p, s)} />
        </b>
      </span>
      {st.table && (
        <span data-readout="table">
          <table class="q" dir="ltr">
            <caption>
              מנות ההפרשים <bdi dir="ltr">(f({c} + h) − f({c})) / h</bdi>
            </caption>
            <thead>
              <tr>
                <th>|h|</th>
                <th>h &lt; 0</th>
                <th>h &gt; 0</th>
              </tr>
            </thead>
            <tbody>
              {quotientTable(p, st.a, st.b).map((r) => (
                <tr key={r.k}>
                  <td>{num(r.h, 4)}</td>
                  <td>{num(r.left, 4)}</td>
                  <td>{num(r.right, 4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </span>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ drawing */

function line(ctx: CanvasRenderingContext2D, pts: [number, number][], color: string, width: number, dash: number[] = []) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.setLineDash(dash);
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();
  ctx.restore();
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();
}

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, paper: string) {
  ctx.save();
  ctx.fillStyle = paper;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function text(ctx: CanvasRenderingContext2D, pal: Palette, t: string, x: number, y: number, color: string, align: CanvasTextAlign = 'left') {
  ctx.save();
  ctx.font = `600 13px ${pal.fontUi}`;
  ctx.direction = 'ltr';
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(t, x, y);
  ctx.restore();
}

/** one piece of the graph, sampled from x0 to x1 (the seam end is reached exactly, never crossed) */
function piece(ctx: CanvasRenderingContext2D, plot: Plot, f: (x: number) => number, x0: number, x1: number, color: string) {
  const n = 240;
  const big = 10 * (plot.y.max - plot.y.min);
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const y = f(x);
    if (Number.isFinite(y)) pts.push([plot.px(x), plot.py(Math.max(plot.y.min - big, Math.min(plot.y.max + big, y)))]);
  }
  line(ctx, pts, color, 2.4);
}

function drawSeam(ctx: CanvasRenderingContext2D, box: { x: number; y: number; w: number; h: number }, pal: Palette, st: State, narrow: boolean) {
  const p = PRESETS[st.preset];
  const s = analyse(p, st.a, st.b);
  const plot = makePlot(box, { min: p.xWin[0], max: p.xWin[1], label: narrow ? '' : 'x' }, { min: p.yWin[0], max: p.yWin[1] });
  drawAxes(ctx, plot, pal);

  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();

  // the coordinate axes through 0, faint, and the vertical line x = c, dotted
  if (p.xWin[0] < 0 && p.xWin[1] > 0) line(ctx, [[plot.px(0), box.y], [plot.px(0), box.y + box.h]], pal.ink3, 1);
  if (p.yWin[0] < 0 && p.yWin[1] > 0) line(ctx, [[box.x, plot.py(0)], [box.x + box.w, plot.py(0)]], pal.ink3, 1);
  line(ctx, [[plot.px(p.c), box.y], [plot.px(p.c), box.y + box.h]], pal.ink3, 1, [2, 4]);

  // the two pieces (b/x is drawn only for x > 1, inside its domain)
  piece(ctx, plot, (x) => p.left(x, st.a, st.b), p.xWin[0], p.c, pal.curve);
  piece(ctx, plot, (x) => p.right(x, st.a, st.b), p.c, p.xWin[1], pal.curve);

  // the one-sided tangents, where the one-sided derivative exists: two colours and two dash styles
  const len = 0.32 * (p.xWin[1] - p.xWin[0]);
  const ends: { x: number; y: number; t: string; color: string }[] = [];
  if (Number.isFinite(s.dMinus)) {
    const [[x0, y0], [x1, y1]] = halfTangent(p, s.fc, s.dMinus, -1, len);
    line(ctx, [[plot.px(x0), plot.py(y0)], [plot.px(x1), plot.py(y1)]], pal.delta, 2.2, [9, 5]);
    ends.push({ x: plot.px(x1), y: plot.py(y1), t: 'f′₋', color: pal.delta });
  }
  if (Number.isFinite(s.dPlus)) {
    const [[x0, y0], [x1, y1]] = halfTangent(p, s.fc, s.dPlus, 1, len);
    line(ctx, [[plot.px(x0), plot.py(y0)], [plot.px(x1), plot.py(y1)]], pal.eps, 2.2, [3, 4]);
    ends.push({ x: plot.px(x1), y: plot.py(y1), t: 'f′₊', color: pal.eps });
  }

  // the seam: the value (filled) and the other piece's limit (hollow) when it is not the value
  const other = p.seamOn === 'left' ? s.limRight : s.limLeft;
  if (!s.continuous) ring(ctx, plot.px(p.c), plot.py(other), 5.5, pal.curve, pal.paper);
  dot(ctx, plot.px(p.c), plot.py(s.fc), 5.5, pal.curve);
  ctx.restore();

  // labels of the half-tangents, kept inside the box
  for (const e of ends) {
    const x = Math.max(box.x + 14, Math.min(box.x + box.w - 14, e.x));
    const y = Math.max(box.y + 10, Math.min(box.y + box.h - 10, e.y - 12));
    text(ctx, pal, e.t, x, y, e.color, 'center');
  }
  text(ctx, pal, `c = ${num(p.c)}`, plot.px(p.c) + 6, box.y + box.h - 12, pal.ink2, 'left');
}
