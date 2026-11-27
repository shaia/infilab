/**
 * InverseMirror: lesson 4.5's figure. The graph of a strictly monotone f and its mirror image in the line y = x, which
 * is the graph of f⁻¹ (טענה 4.5.5); a point P = (x, f(x)) that the student moves along the graph of f, with its mirror
 * P′ = (f(x), x) on the graph of f⁻¹; the image f(I) drawn on the y axis as intervals (cool) with its gaps (warm,
 * dashed); the domain I drawn on the x axis the same way; and a level line y = c that the student moves, with the
 * preimage of c when it exists. Mathematics: src/math/inverse.ts (f⁻¹ by bisection, images and gaps from the preset
 * table). The figure samples the curves and bisects to a tolerance: it is evidence, never a proof, and the caption
 * says so.
 *
 * Use:   <Spread figure={InverseMirror} figureProps={{ preset: 'cubic', presets: ['cubic', 'jump', 'twopiece'],
 *                                                       x: 0.5, y: 1, tasks: ['mirror-point', 'find-gap', 'inverse-jump'] }}>
 *        <Step fig="fig-4-5a" set={{ preset: 'jump', x: 0.5, y: 1.5 }}>
 * The canvas is math space (LTR, x grows to the right, same scale on both axes); Hebrew text stays outside it.
 *
 * PROPS (all optional except `id`, which the .astro wrapper takes from the Spread)
 *   id       figure id (task ids are stored as `${id}:${task}`)
 *   preset   'cubic' x³ + x on [−1.5, 1.5] | 'square' x² on [0, 2] | 'sin' on [−π/2, π/2] | 'tan' on (−π/2, π/2),
 *            clipped to the view | 'jump' x on [0, 1), x + 1 on [1, 2] | 'twopiece' x on [0, 1], x − 1 on (2, 3].
 *            Default 'cubic'.
 *   presets  the presets offered as chips (none or one: no chips)
 *   x        the point P (snapped to the 0.01 grid of the domain). Default: the middle of the first piece.
 *   y        the level line y = c (0.01 grid of the view). Default: f(x).
 *   tasks    task ids below
 * STEP KEYS (`set={{…}}`): preset, x, y.
 *
 * TASKS (ticked only by the learner's own move of the control the task is about, never by a text step, and never in
 *        the exact state the last text step produced)
 *   mirror-point  preset cubic: the learner moved P to within 0.01 of f⁻¹(2) = 1, where f(x) = 2.
 *   find-gap      preset jump: the learner moved the level line to a value c in the gap [1, 2) of f(I), and the
 *                 figure confirmed that no x has f(x) = c.
 *   inverse-jump  preset twopiece: the learner moved the level line to within 0.02 of 1, where f⁻¹ jumps from 1 to 2.
 *
 * Colours: f = --curve, f⁻¹ = --curve-2 (P a disc, P′ a square: shape as well as colour), intervals of f(I) and of I
 * = --delta (solid), their gaps = --eps (dashed), a preimage of c = --point-in (filled), no preimage = --point-out
 * (hollow ring). A closed end of a piece is a filled dot, an open end a hollow ring.
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import {
  PRESETS,
  domainSpans,
  endValue,
  evalAt,
  gaps,
  image,
  inImage,
  inverseAt,
  inverseJumps,
  snapToDomain,
  xGrid,
  type InverseId,
  type MonoFn,
  type Span,
} from '~/math/inverse';
import { markTask } from '~/progress/store';
import { subscribeSteps } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { drawAxes, insetBox, makePlot, type Plot } from './core/plot';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';

const TASK_LABEL: Record<string, string> = {
  'mirror-point': 'בפונקציה ⁦x³ + x⁩ הזיזו את הנקודה P עד ש-⁦f(x) = 2⁩, וקראו את ⁦f⁻¹(2)⁩ מהנקודה המשוקפת.',
  'find-gap': 'בפונקציה עם הקפיצה הזיזו את קו הגובה לערך שאף x אינו מגיע אליו: ערך בחור של התמונה.',
  'inverse-jump': 'בדוגמה של שני החלקים הזיזו את קו הגובה אל הערך שבו ההפוכה קופצת.',
};

const NAME: Record<InverseId, string> = {
  cubic: '⁦x³ + x⁩',
  square: '⁦x²⁩',
  sin: '⁦sin x⁩',
  tan: '⁦tan x⁩',
  jump: 'קפיצה',
  twopiece: 'שני חלקים',
};

interface State {
  preset: InverseId;
  x: number;
  y: number;
}

export interface InverseMirrorProps {
  id: string;
  preset?: InverseId;
  presets?: InverseId[];
  x?: number;
  y?: number;
  tasks?: string[];
}

const r2 = (v: number) => Math.round(v * 100) / 100;
const clampY = (fn: MonoFn, y: number) => r2(Math.max(fn.view[0], Math.min(fn.view[1], y)));

function settle(preset: InverseId, x?: number, y?: number): State {
  const fn = PRESETS[preset];
  const p0 = fn.pieces[0];
  const x0 = snapToDomain(fn, x ?? (fn.xRange ? 0 : (p0.lo + p0.hi) / 2));
  const fy = evalAt(fn, x0);
  return { preset, x: x0, y: clampY(fn, y ?? (Number.isFinite(fy) ? fy : 0)) };
}

const fresh = (p: InverseMirrorProps): State => settle(p.preset ?? 'cubic', p.x, p.y);
const same = (a: State | null, b: State) => !!a && a.preset === b.preset && a.x === b.x && a.y === b.y;

/** A number for the readout: a typographic minus, at most `d` decimals, trailing zeros dropped. */
function num(v: number, d = 3): string {
  if (v === Infinity) return '∞';
  if (v === -Infinity) return '−∞';
  return Number(v.toFixed(d)).toString().replace(/^-/, '−');
}

const spanText = (s: Span) => `${s.loClosed ? '[' : '('}${num(s.lo)}, ${num(s.hi)}${s.hiClosed ? ']' : ')'}`;
const spansText = (ss: Span[]) => (ss.length ? ss.map(spanText).join(' ∪ ') : '∅');

export default function InverseMirror(props: InverseMirrorProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepState = useRef<State | null>(null);
  const plotRef = useRef<Plot | null>(null);
  const dragging = useRef(false);
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));

  const fn = PRESETS[s.preset];
  const fx = evalAt(fn, s.x);
  const pre = inverseAt(fn, s.y);

  /** the learner's own change: the only place a task can tick */
  const userSet = (patch: Partial<State>) => {
    const preset = patch.preset ?? s.preset;
    const next = patch.preset && patch.preset !== s.preset ? settle(preset) : settle(preset, patch.x ?? s.x, patch.y ?? s.y);
    setS(next);
    if (same(stepState.current, next)) return;
    const has = (t: string) => props.tasks?.includes(t);
    const f = PRESETS[next.preset];
    if (patch.x !== undefined && has('mirror-point') && next.preset === 'cubic') {
      const target = inverseAt(f, 2)!;
      if (Math.abs(next.x - target) <= 0.01 + 1e-9) markTask(`${props.id}:mirror-point`);
    }
    if (patch.y !== undefined && has('find-gap') && next.preset === 'jump' && gaps(f).length && !inImage(f, next.y)) {
      const g = gaps(f)[0];
      if (next.y >= g.lo && next.y <= g.hi) markTask(`${props.id}:find-gap`);
    }
    if (patch.y !== undefined && has('inverse-jump') && next.preset === 'twopiece') {
      if (inverseJumps(f).some((j) => Math.abs(next.y - j) <= 0.02 + 1e-9)) markTask(`${props.id}:inverse-jump`);
    }
  };

  useEffect(
    () =>
      subscribeSteps(props.id, (st) => {
        setS((prev) => {
          const preset = typeof st.preset === 'string' && st.preset in PRESETS ? (st.preset as InverseId) : prev.preset;
          const x = typeof st.x === 'number' ? st.x : preset === prev.preset ? prev.x : undefined;
          const y = typeof st.y === 'number' ? st.y : preset === prev.preset ? prev.y : undefined;
          const next = settle(preset, x, y);
          stepState.current = next;
          return next;
        });
      }),
    [props.id],
  );

  useEffect(() => {
    const id = setTimeout(() => setLive(liveText(s)), 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx, view, palette: p }: FrameInfo) => {
    const narrow = view.w < 420;
    const side = Math.min(view.w, view.h);
    const box = insetBox({ x: (view.w - side) / 2, y: 0, w: side, h: side }, { l: narrow ? 38 : 48, r: 12, t: 12, b: narrow ? 38 : 44 });
    plotRef.current = drawMirror(ctx, box, p, s, narrow);
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const xFromPointer = (e: PointerEvent) => {
    const plot = plotRef.current;
    if (!plot) return null;
    const v = plot.x.min + ((e.offsetX - plot.box.x) / plot.box.w) * (plot.x.max - plot.x.min);
    return snapToDomain(fn, v);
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
    const dx = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    const dy = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0;
    if (!dx && !dy) return;
    e.preventDefault();
    if (dx) {
      const g = xGrid(fn);
      // step over a gap of the domain: keep moving until a domain point is reached
      let x = s.x;
      for (let k = 0; k < 400; k++) {
        x = r2(x + dx * g.step);
        if (x < g.min || x > g.max) return;
        if (Number.isFinite(evalAt(fn, x))) break;
      }
      userSet({ x });
    } else userSet({ y: clampY(fn, s.y + dy * 0.01) });
  };

  const offered = props.presets ?? [];
  const g = xGrid(fn);
  const label = `איור חי: הגרף של ${fn.formula} בתחום ${fn.domain}, הקו y = x, והשיקוף של הגרף בקו, שהוא הגרף של הפונקציה ההפוכה. ${liveText(s)} במקלדת: חץ ימינה ושמאלה מזיז את P, חץ למעלה ולמטה מזיז את קו הגובה.`;

  return (
    <SimShell
      fig={props.id}
      label={label}
      canvasRef={canvasRef}
      aspect={1}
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
        setLive('האיור אופס.');
      }}
      readout={<Readout s={s} fx={fx} pre={pre} />}
      controls={
        <>
          {offered.length > 1 && (
            <div class="group" role="group" aria-label="הפונקציה">
              {offered.map((id) => (
                <Toggle key={id} label={NAME[id]} on={s.preset === id} onChange={() => userSet({ preset: id })} />
              ))}
            </div>
          )}
          <Slider label="הנקודה P: x" value={s.x} min={g.min} max={g.max} step={g.step} format={(v) => num(v, 2)} onChange={(v) => userSet({ x: snapToDomain(fn, v) })} />
          <Slider label="קו הגובה: y" value={s.y} min={fn.view[0]} max={fn.view[1]} step={0.01} format={(v) => num(v, 2)} onChange={(v) => userSet({ y: clampY(fn, v) })} />
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------ text */

/** LTR isolate (LRI … PDI) for math inside Hebrew text ("−3" would show as "3−"); no-break spaces keep it on one line */
const iso = (t: string) => `⁦${t.replace(/ /g, '\u00a0')}⁩`;

function levelText(fn: MonoFn, y: number, pre: number | null): string {
  if (pre === null) return `הערך ${iso(num(y, 2))} אינו בתמונה: אין x שעבורו ${iso(`f(x) = ${num(y, 2)}`)}.`;
  return `הערך ${iso(num(y, 2))} בתמונה: ${iso(`f⁻¹(${num(y, 2)}) = ${num(pre)}`)}.`;
}

function jumpText(fn: MonoFn, y: number): string | null {
  const j = inverseJumps(fn).find((v) => Math.abs(y - v) <= 0.05 + 1e-9);
  if (j === undefined) return null;
  const at = inverseAt(fn, j)!;
  const right = inverseAt(fn, j + 0.01);
  const left = inverseAt(fn, j - 0.01);
  const values = [
    `f⁻¹(${num(j - 0.01, 2)}) = ${num(left ?? NaN)}`,
    `f⁻¹(${num(j)}) = ${num(at)}`,
    `f⁻¹(${num(j + 0.01, 2)}) = ${num(right ?? NaN)}`,
  ];
  return `ליד ${iso(`y = ${num(j)}`)}: ${values.map(iso).join(', ')}: ההפוכה קופצת.`;
}

function liveText(s: State): string {
  const fn = PRESETS[s.preset];
  const fx = evalAt(fn, s.x);
  const pre = inverseAt(fn, s.y);
  return `P = (${num(s.x, 2)}, ${num(fx)}), והשיקוף P′ = (${num(fx)}, ${num(s.x, 2)}). התמונה f(I) = ${spansText(image(fn))}. ${levelText(fn, s.y, pre)} ${jumpText(fn, s.y) ?? ''}`;
}

function Readout(p: { s: State; fx: number; pre: number | null }) {
  const fn = PRESETS[p.s.preset];
  const jt = jumpText(fn, p.s.y);
  const gs = gaps(fn);
  return (
    <>
      <span>
        <b class="q" data-readout="fn">
          <bdi dir="ltr">{fn.formula}</bdi>
        </b>{' '}
        בתחום <bdi dir="ltr">{fn.domain}</bdi>
      </span>
      <span data-readout="point">
        <bdi dir="ltr">
          P = ({num(p.s.x, 2)}, {num(p.fx)}),  P′ = ({num(p.fx)}, {num(p.s.x, 2)})
        </bdi>
      </span>
      <span data-readout="image">
        התמונה: <bdi dir="ltr">f(I) = {spansText(image(fn))}</bdi>
        {gs.length > 0 && (
          <>
            {' '}
            · חור בתמונה: <bdi dir="ltr">{spansText(gs)}</bdi>
          </>
        )}
      </span>
      <span data-readout="level">{levelText(fn, p.s.y, p.pre)}</span>
      {jt && <span data-readout="jump">{jt}</span>}
    </>
  );
}

/* ------------------------------------------------------------------ drawing */

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();
}

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, paper: string, width = 2) {
  ctx.save();
  ctx.fillStyle = paper;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function square(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.fillRect(x - h, y - h, 2 * h, 2 * h);
  ctx.restore();
}

function text(ctx: CanvasRenderingContext2D, p: Palette, t: string, x: number, y: number, color: string, align: CanvasTextAlign = 'left') {
  ctx.save();
  ctx.font = `600 12px ${p.fontUi}`;
  ctx.direction = 'ltr';
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(t, x, y);
  ctx.restore();
}

function line(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, width: number, dash: number[] = []) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

/** Each piece of f sampled on its domain (open ends moved in), as (x, y) pairs clamped far outside the view. */
function samples(fn: MonoFn): [number, number][][] {
  const big = 10 * (fn.view[1] - fn.view[0]);
  return fn.pieces.map((p) => {
    const span = p.hi - p.lo;
    const a = p.loClosed ? p.lo : p.lo + span * 1e-4;
    const b = p.hiClosed ? p.hi : p.hi - span * 1e-4;
    const out: [number, number][] = [];
    const n = 600;
    for (let i = 0; i <= n; i++) {
      const x = a + ((b - a) * i) / n;
      const y = p.f(x);
      if (Number.isFinite(y)) out.push([x, Math.max(-big, Math.min(big, y))]);
    }
    return out;
  });
}

function path(ctx: CanvasRenderingContext2D, plot: Plot, pts: [number, number][], color: string, width: number) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(plot.px(x), plot.py(y)) : ctx.lineTo(plot.px(x), plot.py(y))));
  ctx.stroke();
  ctx.restore();
}

/** Intervals drawn along a strip of the plot: solid in the δ colour, gaps dashed in the ε colour, ends filled/hollow. */
function strip(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, spans: Span[], holes: Span[], axis: 'x' | 'y') {
  const { box } = plot;
  const at = (v: number): [number, number] => (axis === 'x' ? [plot.px(v), box.y + box.h - 6] : [box.x + 6, plot.py(v)]);
  const vmin = axis === 'x' ? plot.x.min : plot.y.min;
  const vmax = axis === 'x' ? plot.x.max : plot.y.max;
  const cl = (v: number) => Math.max(vmin, Math.min(vmax, v));
  for (const h of holes) {
    const [x1, y1] = at(cl(h.lo));
    const [x2, y2] = at(cl(h.hi));
    line(ctx, x1, y1, x2, y2, p.eps, 4, [5, 4]);
  }
  for (const s of spans) {
    const [x1, y1] = at(cl(s.lo));
    const [x2, y2] = at(cl(s.hi));
    line(ctx, x1, y1, x2, y2, p.delta, 5);
    if (Number.isFinite(s.lo) && s.lo >= vmin) (s.loClosed ? dot(ctx, x1, y1, 4, p.delta) : ring(ctx, x1, y1, 4, p.delta, p.paper, 2));
    if (Number.isFinite(s.hi) && s.hi <= vmax) (s.hiClosed ? dot(ctx, x2, y2, 4, p.delta) : ring(ctx, x2, y2, 4, p.delta, p.paper, 2));
  }
}

function drawMirror(ctx: CanvasRenderingContext2D, box: { x: number; y: number; w: number; h: number }, p: Palette, s: State, narrow: boolean): Plot {
  const fn = PRESETS[s.preset];
  const [v0, v1] = fn.view;
  const plot = makePlot(box, { min: v0, max: v1, label: 'x' }, { min: v0, max: v1, label: narrow ? '' : 'y' });
  drawAxes(ctx, plot, p);

  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();

  // the coordinate axes through 0, faint
  if (v0 < 0 && v1 > 0) {
    line(ctx, plot.px(0), box.y, plot.px(0), box.y + box.h, p.ink3, 1);
    line(ctx, box.x, plot.py(0), box.x + box.w, plot.py(0), p.ink3, 1);
  }
  // the mirror y = x
  line(ctx, plot.px(v0), plot.py(v0), plot.px(v1), plot.py(v1), p.ink3, 1.4, [6, 5]);

  const curves = samples(fn);
  // f⁻¹ first, so that f is on top where they cross (on the mirror line)
  for (const c of curves) path(ctx, plot, c.map(([x, y]) => [y, x]), p.curve2, 2.2);
  for (const c of curves) path(ctx, plot, c, p.curve, 2.4);

  // the ends of each piece: filled when the end belongs to the domain, hollow when it does not
  for (const piece of fn.pieces) {
    for (const end of ['lo', 'hi'] as const) {
      const x = end === 'lo' ? piece.lo : piece.hi;
      const y = endValue(fn, piece, end);
      if (!Number.isFinite(y)) continue;
      const closed = end === 'lo' ? piece.loClosed : piece.hiClosed;
      if (closed) {
        dot(ctx, plot.px(x), plot.py(y), 4.2, p.curve);
        square(ctx, plot.px(y), plot.py(x), 3.6, p.curve2);
      } else {
        ring(ctx, plot.px(x), plot.py(y), 4.4, p.curve, p.paper);
        ring(ctx, plot.px(y), plot.py(x), 4.4, p.curve2, p.paper);
      }
    }
  }

  // the domain on the x axis and the image on the y axis, with their gaps
  const dom = domainSpans(fn);
  const domHoles: Span[] = [];
  for (let i = 0; i + 1 < dom.length; i++) domHoles.push({ lo: dom[i].hi, hi: dom[i + 1].lo, loClosed: !dom[i].hiClosed, hiClosed: !dom[i + 1].loClosed });
  strip(ctx, plot, p, dom, domHoles, 'x');
  strip(ctx, plot, p, image(fn), gaps(fn), 'y');

  // the level line y = c, and its preimage (filled) or none (hollow ring on the image strip)
  const c = s.y;
  line(ctx, box.x, plot.py(c), box.x + box.w, plot.py(c), p.ink2, 1.3, [3, 4]);
  const pre = inverseAt(fn, c);
  if (pre !== null) {
    line(ctx, plot.px(pre), plot.py(c), plot.px(pre), box.y + box.h, p.pointIn, 1.2, [2, 3]);
    dot(ctx, plot.px(pre), plot.py(c), 5.5, p.pointIn);
  } else {
    ring(ctx, box.x + 6, plot.py(c), 6.5, p.pointOut, p.paper, 2.4);
  }

  // P on f and its mirror P′ on f⁻¹, joined by a segment perpendicular to y = x
  const fx = evalAt(fn, s.x);
  if (Number.isFinite(fx)) {
    line(ctx, plot.px(s.x), plot.py(fx), plot.px(fx), plot.py(s.x), p.ink2, 1.2, [4, 4]);
    dot(ctx, plot.px(s.x), plot.py(fx), 6, p.curve);
    square(ctx, plot.px(fx), plot.py(s.x), 5.2, p.curve2);
    text(ctx, p, 'P', plot.px(s.x) + 9, plot.py(fx) - 10, p.curve);
    text(ctx, p, 'P′', plot.px(fx) + 9, plot.py(s.x) + 12, p.curve2);
  }
  ctx.restore();

  // the legend sits top-left: every preset is increasing, so that corner holds no data, while the top-right corner is
  // under the reset and fullscreen buttons (it clears the image strip at box.x + 6)
  text(ctx, p, 'y = x', box.x + 18, box.y + 12, p.ink2, 'left');
  text(ctx, p, 'f', box.x + 18, box.y + 28, p.curve, 'left');
  text(ctx, p, 'f⁻¹', box.x + 18, box.y + 44, p.curve2, 'left');
  return plot;
}
