/**
 * DerivativeLadder: lesson 5.4's figure, higher derivatives (הגדרה 5.4.1) and differentiable vs continuously
 * differentiable (משפט 5.4.4, טענה 5.4.5). Stacked panels share one x-axis, each drawn from the preset's **exact
 * formulas** (src/math/higher.ts), never by numerical differentiation.
 *   - Zoom presets (x² sin(1/x), x³ sin(1/x), x|x|): three panels f, f′, f″ around x = 0, and a zoom ×1 … ×1000 that
 *     shrinks the x-window and each panel's y-window by the power with which that panel's function vanishes at 0
 *     (said in a note in the corner of the panel). The value at 0 that the lesson proves is a filled dot; where the
 *     lesson proves the derivative at 0 does not exist, the panel is greyed and says so ("לא קיימת ב-0"), and a jump
 *     (x|x|'s f″ = 2 sgn x) has hollow ends.
 *   - Order presets (sin x, 1/(1 − x), x eˣ): two panels f and f⁽ⁿ⁾, with an order slider n = 0 … 6.
 * The range of f′ on the window (a readout) is taken over a finite sample: evidence, not proof. The caption says so.
 *
 * Use:   <Spread figure={DerivativeLadder} figureProps={{ preset: 'x2sin', presets: ['x2sin', 'x3sin', 'xabs', 'sin'],
 *                                                         tasks: ['zoom-oscillate', 'c1-family', 'sin-cycle'] }}>
 *        <Step fig="fig-5-4a" set={{ preset: 'x2sin', zoom: 100 }}>
 *
 * PROPS (all optional except `id`, which the .astro wrapper takes from the Spread)
 *   preset    'x2sin' | 'x3sin' | 'xabs' | 'sin' | 'geom' | 'xex'. Default 'x2sin'.
 *   presets   the presets offered as chips (none or one: no chips).
 *   zoom      the zoom, snapped to the ladder 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000. Default 1.
 *   order     n for the order presets, 0 … 6. Default 1.
 *   tasks     task ids below.
 * STEP KEYS  preset, zoom, order (as the props). A step never ticks a task.
 * CONTROLS, in this order: preset chips (their labels are the formulas, wrapped in U+2066 … U+2069), then the slider
 *   "הגדלה סביב 0" (zoom presets: the range input's value is the ladder index 0 … 9) or the slider "סדר הנגזרת n" (order
 *   presets: the value is n). Keyboard on the canvas: ← → zoom out / in, or order down / up. Reset "איפוס" restores the
 *   props' state.
 *   Readouts carry data-readout = "formula" | "zoom" | "span" | "facts" | "order" | "cycle".
 * TASKS (ticked only by the learner's own change, never by a text step and never in the exact state the last text step
 *        produced)
 *   zoom-oscillate  preset x2sin at zoom ≥ ×100, and the sampled f′ on the window reaches ≤ −0.9 and ≥ 0.9.
 *   c1-family       preset x3sin at zoom ≥ ×100 (chosen or zoomed by the learner), and |f′| < 0.01 on the window.
 *   sin-cycle       preset sin, the learner moved the order to n = 4 (f⁽⁴⁾ = f).
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import {
  MAX_ORDER,
  PRESETS,
  ZOOMS,
  derivSpan,
  isLadderId,
  oscillatesAtZoom,
  smallAtZoom,
  supN,
  zoomWindow,
  type LadderId,
} from '~/math/higher';
import { markTask } from '~/progress/store';
import { subscribeSteps } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { sci } from './core/format';
import { withAlpha } from './core/ink';
import { drawAxes, insetBox, makePlot, type Box, type Plot } from './core/plot';
import { MathText } from './core/MathText';
import SimShell, { Toggle, type TaskDef } from './core/SimShell';

const TASK_LABEL: Record<string, string> = {
  'zoom-oscillate': 'בפונקציה ⁦x² sin(1/x)⁩ הגדילו בעצמכם פי 100 לפחות, ובדקו שבחלון ⁦f′⁩ עדיין מגיעה עד ליד 1 ועד ליד ⁦−1⁩.',
  'c1-family': 'עברו ל-⁦x³ sin(1/x)⁩ והגדילו פי 100 לפחות: ראו ש-⁦f′⁩ ליד 0 קטנה.',
  'sin-cycle': 'בפונקציה ⁦sin x⁩ העלו בעצמכם את סדר הנגזרת עד ⁦n = 4⁩, וראו שחזרתם ל-⁦sin x⁩.',
};

/** the facts the lesson proves about each zoom preset at 0 */
const FACTS: Record<string, string> = {
  x2sin: 'f גזירה בכל הישר ו-⁦f′(0) = 0⁩, אבל ⁦f′⁩ אינה רציפה ב-0, ו-⁦f″(0)⁩ לא קיימת (משפט 5.4.4).',
  x3sin: '⁦f′(0) = 0⁩ ו-⁦f′⁩ רציפה ב-0: f גזירה ברציפות; ⁦f″(0)⁩ לא קיימת (משפט 5.4.4 (ג)).',
  xabs: '⁦f′ = 2|x|⁩ רציפה: f גזירה ברציפות; ⁦f″(0)⁩ לא קיימת, כי הנגזרות החד-צדדיות של ⁦f′⁩ ב-0 הן 2 ו-⁦−2⁩ (טענה 5.4.5).',
};
const PANEL = ['f', 'f′', 'f″'];
/** the n-th derivative as the lesson writes it, f⁽ⁿ⁾: a bare superscript (f²) would read as a power */
const fN = (n: number) => `f⁽${supN(n)}⁾`;

interface State {
  preset: LadderId;
  zi: number;
  n: number;
}

export interface DerivativeLadderProps {
  id: string;
  preset?: LadderId;
  presets?: LadderId[];
  zoom?: number;
  order?: number;
  tasks?: string[];
}

const zoomIndex = (z: number) => {
  let best = 0;
  ZOOMS.forEach((v, i) => {
    if (Math.abs(Math.log(v) - Math.log(z)) < Math.abs(Math.log(ZOOMS[best]) - Math.log(z))) best = i;
  });
  return best;
};
const clampN = (n: number) => Math.max(0, Math.min(MAX_ORDER, Math.round(n)));

function fresh(props: DerivativeLadderProps): State {
  return {
    preset: isLadderId(props.preset) ? props.preset : 'x2sin',
    zi: zoomIndex(typeof props.zoom === 'number' && props.zoom > 0 ? props.zoom : 1),
    n: clampN(props.order ?? 1),
  };
}

function applyStep(prev: State, st: Record<string, unknown>): State {
  const next = { ...prev };
  if (isLadderId(st.preset)) next.preset = st.preset;
  if (typeof st.zoom === 'number' && st.zoom > 0) next.zi = zoomIndex(st.zoom);
  if (typeof st.order === 'number') next.n = clampN(st.order);
  return next;
}

const keyOf = (s: State) => JSON.stringify([s.preset, s.zi, s.n]);

/** a number for a readout: a typographic minus, 3 significant digits, a·10ⁿ when tiny */
function fmt(v: number): string {
  if (!Number.isFinite(v)) return '∞';
  if (Math.abs(v) < 1e-12) return '0';
  return sci(v, 3).replace(/^-/, '−');
}
const tick = (v: number) => (Math.abs(v) < 1e-15 ? '0' : sci(v, 2).replace(/^-/, '−'));
/** ×Z as a power of ten when it is one: ×10⁴ */
function times(z: number): string {
  const e = Math.log10(z);
  if (z < 1e4) return String(Number(z.toPrecision(3)));
  return Math.abs(e - Math.round(e)) < 1e-9 ? `10${supN(Math.round(e))}` : sci(z, 3);
}

/** Draw y = g(x) across the plot, breaking the line at x = 0 when `breakAt0` and wherever g is not finite. */
function curve(ctx: CanvasRenderingContext2D, plot: Plot, g: (x: number) => number, color: string, width: number, samples: number, breakAt0: boolean) {
  const { box, px, py } = plot;
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  let started = false;
  let prev = plot.x.min;
  for (let i = 0; i <= samples; i++) {
    const x = plot.x.min + ((plot.x.max - plot.x.min) * i) / samples;
    const crossed = breakAt0 && prev < 0 && x >= 0;
    prev = x;
    const y = g(x);
    if (crossed || !Number.isFinite(y)) {
      started = false;
      continue;
    }
    const yy = Math.max(box.y - 40, Math.min(box.y + box.h + 40, py(y)));
    if (started) ctx.lineTo(px(x), yy);
    else ctx.moveTo(px(x), yy);
    started = true;
  }
  ctx.stroke();
  ctx.restore();
}

function dot(ctx: CanvasRenderingContext2D, plot: Plot, x: number, y: number, r: number, filled: boolean, color: string, c: Palette) {
  ctx.beginPath();
  ctx.arc(plot.px(x), plot.py(y), r, 0, 2 * Math.PI);
  ctx.fillStyle = filled ? color : c.paper;
  ctx.fill();
  if (!filled) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

/** a small note in the top corner of a panel, right-aligned (Hebrew) */
function note(ctx: CanvasRenderingContext2D, box: Box, text: string, c: Palette) {
  ctx.save();
  ctx.font = `11px ${c.fontUi}`;
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  const w = ctx.measureText(text).width;
  ctx.fillStyle = withAlpha(c.paper, 0.85);
  ctx.fillRect(box.x + box.w - w - 8, box.y + 2, w + 6, 15);
  ctx.fillStyle = c.ink2;
  ctx.fillText(text, box.x + box.w - 4, box.y + 3);
  ctx.restore();
}

export default function DerivativeLadder(props: DerivativeLadderProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const stepKey = useRef<string | null>(null);

  const p = PRESETS[s.preset];
  const zoom = ZOOMS[s.zi];
  const zp = p.kind === 'zoom' ? p : null;
  const op = p.kind === 'order' ? p : null;
  const win = zp ? zoomWindow(zp, zoom) : null;
  const range = zp ? derivSpan(zp, zoom) : null;

  /** The student's own change: the only path that can tick a task (see the header). */
  const userSet = (patch: Partial<State>) => {
    const next = { ...s, ...patch };
    setS(next);
    if (keyOf(next) === stepKey.current) return;
    const has = (t: string) => props.tasks?.includes(t);
    const q = PRESETS[next.preset];
    const Z = ZOOMS[next.zi];
    const moved = 'zi' in patch || 'preset' in patch;
    if (has('zoom-oscillate') && moved && q.kind === 'zoom' && next.preset === 'x2sin' && Z >= 100 && oscillatesAtZoom(q, Z)) markTask(`${props.id}:zoom-oscillate`);
    if (has('c1-family') && moved && q.kind === 'zoom' && next.preset === 'x3sin' && Z >= 100 && smallAtZoom(q, Z)) markTask(`${props.id}:c1-family`);
    if (has('sin-cycle') && 'n' in patch && next.preset === 'sin' && next.n === 4) markTask(`${props.id}:sin-cycle`);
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

  const spanText = range ? `על החלון, במדגם של נקודות, ⁦f′⁩ מקבלת ערכים מ-⁦${fmt(range.min)}⁩ עד ⁦${fmt(range.max)}⁩.` : '';
  const orderText = op ? `⁦${fN(s.n)}(x) = ${op.nthText(s.n)}⁩` : '';
  const cycleText = op?.cycle && s.n > 0 && s.n % op.cycle === 0 ? `⁦${fN(s.n)} = f⁩: אחרי ${op.cycle} גזירות חזרנו לפונקציה, המחזור הוא ${op.cycle}.` : '';

  useEffect(() => {
    const id = setTimeout(() => {
      const parts = [`⁦${p.formula}⁩.`];
      if (zp) parts.push(`הגדלה פי ${times(zoom)}.`, spanText, FACTS[zp.id]);
      if (op) parts.push(`סדר הנגזרת ${s.n}: ${orderText}.`, cycleText);
      setLive(parts.filter(Boolean).join(' '));
    }, 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx, view, palette: c }: FrameInfo) => {
    const narrow = view.w < 420;
    const outer = insetBox({ x: 0, y: 0, w: view.w, h: view.h }, { l: narrow ? 52 : 60, r: 10, t: 8, b: 40 });
    const panels = zp ? 3 : 2;
    const gap = 12;
    const ph = (outer.h - gap * (panels - 1)) / panels;
    const xr: [number, number] = zp ? win!.x : [op!.x[0], op!.x[1]];

    for (let i = 0; i < panels; i++) {
      const box: Box = { x: outer.x, y: outer.y + i * (ph + gap), w: outer.w, h: ph };
      const bottom = i === panels - 1;
      const yr: readonly [number, number] = zp ? win!.y[i] : i === 0 ? op!.y(0) : op!.y(s.n);
      // plot.ts draws axis names in an RTL run; a trailing LRM keeps the closing ′ or ⁾ after the f
      const label = `${zp ? PANEL[i] : i === 0 ? 'f' : fN(s.n)}\u200e`;
      const plot = makePlot(
        box,
        { min: xr[0], max: xr[1], ticks: bottom ? undefined : [], format: tick, label: bottom ? 'x' : undefined },
        { min: yr[0], max: yr[1], ticks: yr[0] < 0 ? [yr[0], 0, yr[1]] : [yr[0], yr[1]], format: tick, label },
      );
      const missing = zp ? zp.at0[i] === null : false;

      // the panel: greyed when the lesson proves this derivative does not exist at 0
      if (missing) {
        ctx.fillStyle = withAlpha(c.ink3, 0.1);
        ctx.fillRect(box.x, box.y, box.w, box.h);
      }
      drawAxes(ctx, plot, c, { grid: false });
      // the line y = 0 and, in the zoom presets, the line x = 0
      ctx.save();
      ctx.strokeStyle = c.rule;
      ctx.lineWidth = 1;
      if (yr[0] < 0 && yr[1] > 0) {
        ctx.beginPath();
        ctx.moveTo(box.x, plot.py(0));
        ctx.lineTo(box.x + box.w, plot.py(0));
        ctx.stroke();
      }
      if (xr[0] < 0 && xr[1] > 0) {
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(plot.px(0), box.y);
        ctx.lineTo(plot.px(0), box.y + box.h);
        ctx.stroke();
      }
      ctx.restore();

      if (zp) {
        // x² sin(1/x): the band −1 ≤ y ≤ 1 that f′ keeps filling (dashed guides)
        if (zp.id === 'x2sin' && i === 1) {
          ctx.save();
          ctx.setLineDash([6, 4]);
          ctx.strokeStyle = c.ink3;
          ctx.lineWidth = 1.2;
          for (const y of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(box.x, plot.py(y));
            ctx.lineTo(box.x + box.w, plot.py(y));
            ctx.stroke();
          }
          ctx.restore();
        }
        const breakAt0 = i === 2 || (zp.id === 'x2sin' && i === 1);
        const samples = zp.oscillates ? 5000 : 600;
        curve(ctx, plot, zp.d[i], missing && zp.oscillates ? c.ink3 : i === 0 ? c.curve : c.curve2, missing && zp.oscillates ? 1 : zp.oscillates ? 1.3 : 2.2, samples, breakAt0);
        const v = zp.at0[i];
        if (v !== null) {
          // the value at 0 the lesson proves: filled, with a ring
          dot(ctx, plot, 0, v, 5, true, c.curve, c);
          ctx.beginPath();
          ctx.arc(plot.px(0), plot.py(v), 8.5, 0, 2 * Math.PI);
          ctx.strokeStyle = c.limit;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        } else if (zp.id === 'xabs') {
          // the jump of 2 sgn x: hollow ends on both pieces
          dot(ctx, plot, 0, -2, 4.5, false, c.curve2, c);
          dot(ctx, plot, 0, 2, 4.5, false, c.curve2, c);
        }
        const notes: string[] = [];
        if (missing) notes.push(`${PANEL[i]}(0) לא קיימת`);
        const pw = zp.power[i];
        if (pw > 0 && zoom > 1) notes.push(`ציר y מוגדל פי ${times(zoom ** pw)}`);
        if (notes.length) note(ctx, box, notes.join(' · '), c);
      } else {
        const n = i === 0 ? 0 : s.n;
        curve(ctx, plot, (x) => op!.nth(n, x), i === 0 ? c.curve : c.curve2, 2.2, 800, false);
      }
    }
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1, worldHeight: 1.05, animate: false });
  useEffect(invalidate, [s]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const up = e.key === 'ArrowRight' ? 1 : -1;
    if (zp) userSet({ zi: Math.max(0, Math.min(ZOOMS.length - 1, s.zi + up)) });
    else userSet({ n: clampN(s.n + up) });
  };

  const offered = (props.presets ?? []).filter(isLadderId);
  const label = zp
    ? `איור חי: הגרפים של ⁦${zp.texts.join('⁩, ⁦')}⁩ זה מעל זה, סביב ⁦x = 0⁩, בהגדלה פי ${times(zoom)}. ${FACTS[zp.id]} ${spanText} הגרפים מצוירים מנוסחאות מדויקות; טווח הערכים נלקח ממדגם: עדות ולא הוכחה. במקלדת: חצים ימינה ושמאלה משנים את ההגדלה.`
    : `איור חי: למעלה הגרף של ⁦${op!.formula}⁩, ולמטה הנגזרת מסדר ${s.n}, ${orderText}. ${cycleText} במקלדת: חצים ימינה ושמאלה משנים את סדר הנגזרת.`;

  return (
    <SimShell
      fig={props.id}
      label={label}
      canvasRef={canvasRef}
      aspect={1 / 1.05}
      live={live}
      tasks={tasks}
      onKeyDown={onKeyDown}
      onReset={() => {
        setS(fresh(props));
        stepKey.current = null;
        setLive('האיור אופס.');
      }}
      readout={
        <>
          <span data-readout="formula">
            <b class="q">⁦f(x) = {p.formula}⁩</b>
          </span>
          {zp && (
            <>
              <span data-readout="zoom">
                הגדלה פי <b class="q">{times(zoom)}</b>: החלון <b class="q">⁦{fmt(win!.x[0])} &lt; x &lt; {fmt(win!.x[1])}⁩</b>
              </span>
              <span data-readout="span">
                <MathText text={spanText} />
              </span>
              <span data-readout="facts">
                <MathText text={FACTS[zp.id]} />
              </span>
            </>
          )}
          {op && (
            <>
              <span data-readout="order">
                <b class="q">{orderText}</b>
              </span>
              {cycleText && (
                <span data-readout="cycle">
                  <MathText text={cycleText} />
                </span>
              )}
            </>
          )}
        </>
      }
      controls={
        <>
          {offered.length > 1 && (
            <div class="group" role="group" aria-label="הפונקציה">
              {offered.map((id) => (
                <Toggle key={id} label={PRESETS[id].name} on={s.preset === id} onChange={() => id !== s.preset && userSet({ preset: id })} />
              ))}
            </div>
          )}
          {zp ? (
            <label class="slider" style={{ gridTemplateColumns: 'minmax(0, 1fr) auto', rowGap: '2px' }}>
              <span class="slider-label" style={{ gridColumn: '1 / -1', whiteSpace: 'normal' }}>
                הגדלה סביב 0
              </span>
              <input
                type="range"
                dir="ltr"
                min={0}
                max={ZOOMS.length - 1}
                step={1}
                value={s.zi}
                aria-label="הגדלה סביב 0"
                aria-valuetext={`פי ${times(zoom)}`}
                onInput={(e) => userSet({ zi: Number((e.target as HTMLInputElement).value) })}
              />
              <output class="q">×{times(zoom)}</output>
            </label>
          ) : (
            <label class="slider" style={{ gridTemplateColumns: 'minmax(0, 1fr) auto', rowGap: '2px' }}>
              <span class="slider-label" style={{ gridColumn: '1 / -1', whiteSpace: 'normal' }}>
                סדר הנגזרת n
              </span>
              <input
                type="range"
                dir="ltr"
                min={0}
                max={MAX_ORDER}
                step={1}
                value={s.n}
                aria-label="סדר הנגזרת n"
                aria-valuetext={`n = ${s.n}`}
                onInput={(e) => userSet({ n: clampN(Number((e.target as HTMLInputElement).value)) })}
              />
              <output class="q">n = {s.n}</output>
            </label>
          )}
        </>
      }
    />
  );
}
