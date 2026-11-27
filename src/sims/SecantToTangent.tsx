/**
 * SecantToTangent: lesson 5.1's figure, the derivative as the limit of secant slopes (הגדרה 5.1.1, 5.1.2). The graph
 * of f near x₀; the fixed point P = (x₀, f(x₀)) (filled) and Q = (x₀ + h, f(x₀ + h)) (hollow); the secant PQ drawn
 * across the window (--curve, thin, dashed) with its run h and rise f(x₀ + h) − f(x₀) as dotted legs; on a toggle the
 * tangent y = f(x₀) + f′(x₀)(x − x₀) (--limit, solid) where f′(x₀) exists, or, for ∛x at 0, the vertical line x = 0
 * (--limit, dashed) labelled as not a derivative. An h slider (signed, logarithmic: |h| from 1 down to 0.001 on each
 * side) and a readout of the quotient; on a toggle, a table of quotients at h = ±10⁻ᵏ, k = 1…4.
 *
 * Every number comes from src/math/derivative.ts. The quotient is computed by the definition's formula; the limit the
 * readout states (f′(x₀), or why there is none) is the one the lesson proves, not a computation. A table of quotients
 * is evidence; the caption must say so.
 *
 * Use:   <Spread figure={SecantToTangent} figureProps={{ preset: 'x3', presets: ['x3', 'abs', 'xsin', 'cbrt'],
 *                                                         h: 0.5, tasks: ['tangent-slope', 'corner', 'oscillate'] }}>
 *        <Step fig="fig-5-1a" set={{ preset: 'x3', h: 0.1, tangent: false, table: true }}>
 *
 * PROPS (all optional except `id`, which the .astro wrapper takes from the Spread)
 *   preset    'x3' (x³ at 1, f′ = 3) | 'sq' (x² at 3, f′ = 6) | 'sqrt4' (√x at 4, f′ = 1/4) | 'sin0' (sin at 0,
 *             f′ = 1) | 'abs' (|x| at 0: quotient +1 / −1) | 'xsin' (x sin(1/x), 0 at 0: quotient sin(1/h)) |
 *             'cbrt' (∛x at 0: quotient → ∞). Default 'x3'.
 *   presets   the presets offered as chips (none or one: no chips).
 *   h         h ≠ 0, snapped to the ladder of `hAt` (|h| ∈ [0.001, 1], 3 significant digits). Default 0.5.
 *   tangent   draw the tangent (or the vertical line of ∛x). Default false.
 *   table     show the table of quotients. Default false.
 *   tasks     task ids below.
 * STEP KEYS  preset, h, tangent, table (as the props). Naming a preset resets h to 0.5 unless the same step gives h,
 *            and clears the student's visits. A step never ticks a task.
 * CONTROLS, in this order: preset chips, the h slider (range input, positions −301 … 301 by `hIndex`: −301 is
 *   h = −1, −1 is h = −0.001, 1 is h = 0.001, 101 is 0.01, 201 is 0.1, 301 is 1; position 0 jumps to the other side),
 *   then the toggles "משיק" and "טבלת מנות". Keyboard on the canvas: ← → move h (one notch with Shift). Dragging on the
 *   canvas moves Q (h = x − x₀). Reset "איפוס" restores the props' state.
 *   Readouts carry data-readout = "formula" | "h" | "quotient" | "derivative" | "tangent" | "table".
 * TASKS (ticked only by the learner's own move of h, never by a text step and never in the exact state the last text
 *        step produced)
 *   tangent-slope  preset x3: the student visited |h| ≤ 0.01 on both sides of 0, the quotient within 0.05 of 3.
 *   corner         preset abs: the student visited both signs of h with |h| ≤ 0.01 (quotient 1 and −1).
 *   oscillate      preset xsin: three visits with |h| ≤ 0.05 whose quotients spread over at least 1.
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import {
  NO_VISITS,
  PRESETS,
  P_MAX,
  cornerDone,
  hAt,
  hIndex,
  isSecantId,
  oscillateDone,
  quotientAt,
  quotientTable,
  slopeDone,
  tangentAt,
  valueAt,
  visitCorner,
  visitOscillate,
  visitSlope,
  type SecantId,
  type SecantPreset,
  type Visits,
} from '~/math/derivative';
import { markTask } from '~/progress/store';
import { subscribeSteps } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo } from './core/canvas';
import { withAlpha } from './core/ink';
import { drawAxes, insetBox, makePlot, niceTicks, type Axis, type Plot } from './core/plot';
import SimShell, { Toggle, type TaskDef } from './core/SimShell';

const TASK_LABEL: Record<string, string> = {
  'tangent-slope': 'בפונקציה ⁦x³⁩ ליד 1, קרבו את Q ל-P מימין וגם משמאל, עד ⁦|h| ≤ 0.01⁩, וראו שהמנה קרובה ל-3 משני הצדדים.',
  corner: 'בפונקציה ⁦|x|⁩ ליד 0, נסו ⁦|h| ≤ 0.01⁩ מימין וגם משמאל: האם המנות מתקרבות לאותו מספר?',
  oscillate: 'בפונקציה ⁦x sin(1/x)⁩ ליד 0, מצאו שלושה ערכים של h עם ⁦|h| ≤ 0.05⁩ שהמנות שלהם רחוקות זו מזו לפחות 1.',
};

const DEFAULT_H = 0.5;

interface State {
  preset: SecantId;
  /** slider position, ±1 … ±P_MAX */
  p: number;
  tangent: boolean;
  table: boolean;
  visits: Visits;
}

export interface SecantToTangentProps {
  id: string;
  preset?: SecantId;
  presets?: SecantId[];
  h?: number;
  tangent?: boolean;
  table?: boolean;
  tasks?: string[];
}

const startP = (h?: number) => hIndex(typeof h === 'number' && h !== 0 && Number.isFinite(h) ? h : DEFAULT_H);

function fresh(props: SecantToTangentProps): State {
  return {
    preset: isSecantId(props.preset) ? props.preset : 'x3',
    p: startP(props.h),
    tangent: props.tangent ?? false,
    table: props.table ?? false,
    visits: NO_VISITS,
  };
}

function applyStep(prev: State, st: Record<string, unknown>): State {
  const next = { ...prev };
  if (isSecantId(st.preset) && st.preset !== prev.preset) {
    next.preset = st.preset;
    next.p = startP();
    next.visits = NO_VISITS;
  }
  if (typeof st.h === 'number' && st.h !== 0) next.p = hIndex(st.h);
  if (typeof st.tangent === 'boolean') next.tangent = st.tangent;
  if (typeof st.table === 'boolean') next.table = st.table;
  return next;
}

const keyOf = (s: State) => JSON.stringify([s.preset, s.p, s.tangent, s.table]);

/** a number for a readout: a typographic minus, up to 6 significant digits, ∞ */
function fmt(v: number, sig = 6): string {
  if (v === Infinity) return '∞';
  if (!Number.isFinite(v)) return '—';
  if (Math.abs(v) < 1e-12) return '0';
  return String(Number(v.toPrecision(sig))).replace(/^-/, '−');
}

/** the tangent y = mx + b as text */
function lineText(m: number, b: number): string {
  const mx = m === 0 ? '' : m === 1 ? 'x' : m === -1 ? '−x' : `${fmt(m)}x`;
  if (mx === '') return `y = ${fmt(b)}`;
  if (b === 0) return `y = ${mx}`;
  return `y = ${mx} ${b < 0 ? '−' : '+'} ${fmt(Math.abs(b))}`;
}

/** an axis whose ticks carry as many decimals as the tick step needs */
function axis(min: number, max: number, label: string): Axis {
  const t = niceTicks(min, max);
  const step = t.length > 1 ? t[1] - t[0] : max - min;
  const d = Math.max(0, Math.ceil(-Math.log10(step) - 1e-9));
  return {
    min,
    max,
    label,
    format: (v) => {
      const s = Number(v.toFixed(d)).toString();
      return s === '-0' ? '0' : s.replace(/^-/, '−');
    },
  };
}

/** A slider whose label has a line of its own, so that a long label never squeezes the range input at 390 px. */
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
        aria-label={p.label}
        aria-valuetext={p.format(p.value)}
        onInput={(e) => p.onChange(Number((e.target as HTMLInputElement).value))}
      />
      <output class="q">{p.format(p.value)}</output>
    </label>
  );
}

/** position 0 is not an h: jump to the other side of 0 */
const notZero = (v: number, prev: number) => (v === 0 ? (prev > 0 ? -1 : 1) : Math.max(-P_MAX, Math.min(P_MAX, v)));

export default function SecantToTangent(props: SecantToTangentProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const plotRef = useRef<Plot | null>(null);
  const stepKey = useRef<string | null>(null);
  const dragging = useRef(false);

  const P: SecantPreset = PRESETS[s.preset];
  const h = hAt(s.p);
  const fx0 = valueAt(P);
  const q = quotientAt(P, h);
  const m = P.deriv;
  const tangentText = m === null ? '' : lineText(m, fx0 - m * P.x0);

  /** The student's own change: the only path that can tick a task (see the header). */
  const userSet = (patch: Partial<State>) => {
    let next: State = { ...s, ...patch };
    if (keyOf(next) === stepKey.current || !('p' in patch)) {
      setS(next);
      return;
    }
    const pr = PRESETS[next.preset];
    const hh = hAt(next.p);
    const has = (t: string) => props.tasks?.includes(t);
    let v = next.visits;
    if (has('tangent-slope')) v = visitSlope(v, pr, hh);
    if (has('corner')) v = visitCorner(v, pr, hh);
    if (has('oscillate')) v = visitOscillate(v, pr, hh);
    next = { ...next, visits: v };
    setS(next);
    if (has('tangent-slope') && pr.id === 'x3' && slopeDone(v)) markTask(`${props.id}:tangent-slope`);
    if (has('corner') && pr.id === 'abs' && cornerDone(v)) markTask(`${props.id}:corner`);
    if (has('oscillate') && pr.id === 'xsin' && oscillateDone(v)) markTask(`${props.id}:oscillate`);
  };

  const pickPreset = (id: SecantId) => {
    if (id === s.preset) return;
    setS({ ...s, preset: id, p: startP(), visits: NO_VISITS });
  };

  useEffect(
    () =>
      subscribeSteps(props.id, (st) => {
        setS((prev) => {
          const next = applyStep(prev, st);
          stepKey.current = keyOf(next);
          return next;
        });
      }),
    [props.id],
  );

  const derivText =
    m !== null
      ? `לפי ${P.cite}: ⁦f′(${fmt(P.x0)}) = ${fmt(m)}⁩. זה הגבול של המנה כש-h שואף ל-0; מנה עם h קבוע היא רק שיפוע של מיתר.`
      : `לפי ${P.cite}: ${P.why}. לכן f אינה גזירה ב-⁦${fmt(P.x0)}⁩.`;

  useEffect(() => {
    const id = setTimeout(() => {
      const parts = [`⁦${P.text}⁩, ⁦x₀ = ${fmt(P.x0)}⁩, ⁦h = ${fmt(h)}⁩.`, `מנת ההפרשים ⁦${fmt(q)}⁩.`, derivText];
      if (s.tangent && m !== null) parts.push(`המשיק ⁦${tangentText}⁩.`);
      setLive(parts.join(' '));
    }, 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx, view, palette: c }: FrameInfo) => {
    const narrow = view.w < 420;
    const box = insetBox({ x: 0, y: 0, w: view.w, h: view.h }, { l: narrow ? 40 : 50, r: 10, t: 14, b: 44 });
    const plot = makePlot(box, axis(P.xWin[0], P.xWin[1], 'x'), axis(P.yWin[0], P.yWin[1], 'f(x)'));
    plotRef.current = plot;
    const { px, py } = plot;
    const [x0w, x1w] = P.xWin;

    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x, box.y, box.w, box.h);
    ctx.clip();
    // outside the domain (√x: x < 0)
    if (P.domainMin !== undefined && x0w < P.domainMin) {
      ctx.fillStyle = withAlpha(c.ink3, 0.14);
      ctx.fillRect(box.x, box.y, px(P.domainMin) - box.x, box.h);
    }
    ctx.restore();

    drawAxes(ctx, plot, c, { grid: false });

    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x, box.y, box.w, box.h);
    ctx.clip();
    // the coordinate axes through 0, faint
    ctx.strokeStyle = withAlpha(c.ink3, 0.6);
    ctx.lineWidth = 1;
    if (x0w < 0 && x1w > 0) {
      ctx.beginPath();
      ctx.moveTo(px(0), box.y);
      ctx.lineTo(px(0), box.y + box.h);
      ctx.stroke();
    }
    if (P.yWin[0] < 0 && P.yWin[1] > 0) {
      ctx.beginPath();
      ctx.moveTo(box.x, py(0));
      ctx.lineTo(box.x + box.w, py(0));
      ctx.stroke();
    }

    const line = (f: (x: number) => number, color: string, width: number, dash: number[]) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(px(x0w), py(f(x0w)));
      ctx.lineTo(px(x1w), py(f(x1w)));
      ctx.stroke();
      ctx.setLineDash([]);
    };

    // the graph
    ctx.strokeStyle = c.curve;
    ctx.lineWidth = P.sketchy ? 1.2 : 2.2;
    ctx.lineJoin = 'round';
    const N = P.sketchy ? 6000 : 800;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= N; i++) {
      const x = x0w + ((x1w - x0w) * i) / N;
      const y = P.f(x);
      if (!Number.isFinite(y)) {
        started = false;
        continue;
      }
      const yy = Math.max(box.y - 50, Math.min(box.y + box.h + 50, py(y)));
      if (started) ctx.lineTo(px(x), yy);
      else ctx.moveTo(px(x), yy);
      started = true;
    }
    ctx.stroke();

    // the tangent (or the vertical line of ∛x)
    if (s.tangent && m !== null) line((x) => tangentAt(P, x), c.limit, 2.4, []);
    if (s.tangent && P.vertical) {
      ctx.strokeStyle = c.limit;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(px(P.x0), box.y);
      ctx.lineTo(px(P.x0), box.y + box.h);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = `600 12px ${c.fontUi}`;
      ctx.fillStyle = c.limit;
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText('ישר אנכי: לא נגזרת', px(P.x0) - 6, box.y + 4);
    }

    // the secant PQ across the window, and its run and rise
    const xq = P.x0 + h;
    const yq = P.f(xq);
    line((x) => fx0 + q * (x - P.x0), c.curve, 1.4, [6, 4]);
    ctx.strokeStyle = c.ink3;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.moveTo(px(P.x0), py(fx0));
    ctx.lineTo(px(xq), py(fx0));
    ctx.lineTo(px(xq), py(yq));
    ctx.stroke();
    ctx.setLineDash([]);

    // P filled, Q hollow
    const dot = (x: number, y: number, filled: boolean) => {
      ctx.beginPath();
      ctx.arc(px(x), py(y), 5.5, 0, 2 * Math.PI);
      if (filled) {
        ctx.fillStyle = c.curve;
        ctx.fill();
      } else {
        ctx.fillStyle = c.paper;
        ctx.fill();
        ctx.strokeStyle = c.curve;
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
    };
    dot(xq, yq, false);
    dot(P.x0, fx0, true);
    ctx.font = `600 13px ${c.fontUi}`;
    ctx.fillStyle = c.ink;
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText('P', px(P.x0) + 7, py(fx0) - 5);
    // Q's label on the far side of P, so that the two never overlap when h is small
    ctx.textAlign = h > 0 ? 'left' : 'right';
    ctx.textBaseline = 'top';
    ctx.fillText('Q', px(xq) + (h > 0 ? 7 : -7), py(yq) + 5);
    ctx.restore();
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.5, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const setFromPointer = (e: PointerEvent) => {
    const plot = plotRef.current;
    if (!plot) return;
    const x = plot.x.min + ((e.offsetX - plot.box.x) / plot.box.w) * (plot.x.max - plot.x.min);
    const d = x - P.x0;
    const np = d === 0 ? s.p : hIndex(Math.sign(d) * Math.max(0.001, Math.min(1, Math.abs(d))));
    if (np !== s.p) userSet({ p: np });
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const step = e.shiftKey ? 1 : 10;
      const raw = s.p + (e.key === 'ArrowRight' ? step : -step);
      // crossing 0 lands on the smallest h of the other side
      const crossed = (s.p > 0 && raw <= 0) || (s.p < 0 && raw >= 0);
      userSet({ p: crossed ? (s.p > 0 ? -1 : 1) : notZero(raw, s.p) });
    }
  };

  const offered = (props.presets ?? []).filter(isSecantId);
  const table = quotientTable(P);
  const label = `איור חי: הגרף של ⁦${P.text}⁩ ליד ⁦x₀ = ${fmt(P.x0)}⁩. נקודה מלאה P על הגרף ב-x₀, ונקודה חלולה Q ב-⁦x₀ + h⁩, עם ⁦h = ${fmt(h)}⁩. המיתר PQ מקווקו, ושיפועו, מנת ההפרשים, הוא ⁦${fmt(q)}⁩. ${s.tangent && m !== null ? `המשיק ⁦${tangentText}⁩ מצויר בקו מלא. ` : ''}${derivText} גררו על האיור כדי להזיז את Q; במקלדת: חצים ימינה ושמאלה משנים את h. טבלת מנות היא עדות ולא הוכחה.`;

  return (
    <SimShell
      fig={props.id}
      label={label}
      canvasRef={canvasRef}
      aspect={1.5}
      live={live}
      tasks={tasks}
      cursor="ew-resize"
      onKeyDown={onKeyDown}
      onPointerDown={(e) => {
        dragging.current = true;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        setFromPointer(e);
      }}
      onPointerMove={(e) => {
        if (dragging.current) setFromPointer(e);
      }}
      onPointerUp={() => {
        dragging.current = false;
      }}
      onReset={() => {
        setS(fresh(props));
        stepKey.current = null;
        setLive('האיור אופס.');
      }}
      readout={
        <>
          <span data-readout="formula">
            <b class="q">⁦{P.text}⁩</b>, הנקודה <b class="q">⁦x₀ = {fmt(P.x0)}⁩</b>
          </span>
          <span>
            <b class="q" data-readout="h">⁦h = {fmt(h)}⁩</b>; מנת ההפרשים, שיפוע המיתר PQ:{' '}
            <b class="q" data-readout="quotient">⁦{fmt(q)}⁩</b>
          </span>
          <span data-readout="derivative">{derivText}</span>
          {s.tangent && m !== null && (
            <span data-readout="tangent">
              המשיק ב-P: <b class="q">⁦{tangentText}⁩</b>
            </span>
          )}
          {s.tangent && m === null && (
            <span data-readout="tangent">{P.vertical ? 'המיתרים מתקרבים לישר האנכי x = 0, אבל שיפוע של ישר אנכי אינו מספר: אין נגזרת.' : 'אין משיק: למנות אין גבול.'}</span>
          )}
          {s.table && (
            <span data-readout="table">
              <table dir="ltr" class="q" style={{ borderCollapse: 'collapse', fontSize: '0.9em' }}>
                <thead>
                  <tr>
                    <th style={{ padding: '0 0.6em' }}>|h|</th>
                    <th style={{ padding: '0 0.6em' }}>h &gt; 0</th>
                    <th style={{ padding: '0 0.6em' }}>h &lt; 0</th>
                  </tr>
                </thead>
                <tbody>
                  {table.map((r) => (
                    <tr key={r.k}>
                      <td style={{ padding: '0 0.6em' }}>{fmt(r.h)}</td>
                      <td style={{ padding: '0 0.6em' }}>{fmt(r.right)}</td>
                      <td style={{ padding: '0 0.6em' }}>{fmt(r.left)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </span>
          )}
        </>
      }
      controls={
        <>
          {offered.length > 1 && (
            <div class="group" role="group" aria-label="הפונקציה">
              {offered.map((id) => (
                <Toggle key={id} label={PRESETS[id].name} on={s.preset === id} onChange={() => pickPreset(id)} />
              ))}
            </div>
          )}
          <WideSlider
            label="h: המרחק האופקי מ-P ל-Q (שני הצדדים, בסולם לוגריתמי)"
            value={s.p}
            min={-P_MAX}
            max={P_MAX}
            step={1}
            format={(v) => fmt(hAt(notZero(Math.round(v), s.p)))}
            onChange={(v) => userSet({ p: notZero(Math.round(v), s.p) })}
          />
          <div class="group">
            <Toggle label="משיק" on={s.tangent} onChange={(on) => userSet({ tangent: on })} />
            <Toggle label="טבלת מנות" on={s.table} onChange={(on) => userSet({ table: on })} />
          </div>
        </>
      }
    />
  );
}
