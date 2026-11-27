/**
 * FunctionZoo: lesson 3.2's figure. Four tabs, one function each, and what the lesson proves about it. Every count
 * and every witness comes from src/math/zoo.ts by formula (exact); the curves are samples, and near 0 the curve of
 * sin(1/x) is replaced by the band its values fill (no picture can show infinitely many oscillations). The figure is
 * evidence and illustration, never a proof, and the captions say so.
 *
 * Use:   <Spread figure={FunctionZoo} figureProps={{ tab: 'circle', tabs: ['circle', 'sin-recip', 'riemann', 'dirichlet'],
 *                                                     x: 0.6, tasks: ['angle', 'zoom', 'riemann-eps'] }}>
 *        <Step fig="fig-3-2a" set={{ tab: 'sin-recip', fn: 'sin', delta: 0.1 }}>
 * The canvas is math space (LTR, x grows to the right); Hebrew text stays outside the canvas, except short labels.
 *
 * ---------------------------------------------------------------------------------------------------------------
 * PROPS (all optional except `id`, which the .astro wrapper takes from the Spread)
 *   id      figure id (task ids are stored as `${id}:${task}`)
 *   tab     'circle' | 'sin-recip' | 'riemann' | 'dirichlet'. Default 'circle'.
 *   tabs    the tabs offered as chips (none or one: no chips)
 *   x       tab circle: the angle (radians), −7 … 7 (a little more than a turn each way), step 0.01. Default 0.6.
 *   fn      tab sin-recip: 'sin' (sin(1/x)) | 'xsin' (x·sin(1/x)). Default 'sin'.
 *   delta   tab sin-recip: the window (−δ, δ), snapped to the ladder DELTAS = 1, 0.5, 0.3, 0.2, 0.1, 0.05, 0.03, 0.02,
 *           0.01, 0.005, 0.002, 0.001. Default 1.
 *   eps     tab riemann: the threshold ε, snapped to k/100 with k = 2 … 100. Default 0.5.
 *   w       tab dirichlet: the width of the window around c = 1/√2, snapped to WIDTHS = 1, 0.1, 0.01, 10⁻³ … 10⁻⁶.
 *           Default 1.
 *   tasks   task ids (below)
 * STEP KEYS (`set={{…}}`): tab, x, fn, delta, eps, w. Values that do not fit are ignored. A step never ticks a task.
 *
 * CONTROLS (range inputs in brackets, for tests), after the tab chips:
 *   circle     [x]                         canvas: drag the point on the circle; ← → move x by 0.01
 *   sin-recip  fn chips, [δ]               ← → move along the δ ladder
 *   riemann    [ε]                         ← → move ε by 0.01
 *   dirichlet  [width]                     ← → move along the width ladder
 * Reset button "איפוס". Readouts carry data-readout="x" | "point" | "areas" | "delta" | "count" | "eps" | "points" |
 * "window" | "rational" | "irrational" | "verdict".
 *
 * TABS
 *   circle     The unit circle, the arc of length |x| from A = (1, 0) (counter-clockwise for x > 0; drawn on a slowly
 *              widening spiral so that turns beyond 2π stay visible), the point B = (cos x, sin x) with its two
 *              projections. For 0 < x < π/2 also the triangle OAB, the sector OAB and the triangle OAC, C = (1, tan x)
 *              (definition 3.2.4, fact (ט8), theorem 3.2.7), and below them their areas sin x/2, x/2, tan x/2 as three
 *              labelled bars.
 *   sin-recip  sin(1/x) on (−δ, δ) with the lines y = ±1, or x·sin(1/x) with the envelope y = ±|x| (3.2.16). The
 *              right half-window (δ/2, δ) is shaded (--delta-band); in it the zeros 1/(nπ) are dots on the axis, the
 *              points where sin(1/x) = 1 small ▲ and = −1 small ▼ (where they are at least 6 px apart). Readout: the
 *              exact numbers of the three kinds of points in (δ/2, δ), and the first index n₀ from which every 1/(nπ)
 *              lies in (0, δ).
 *   riemann    The points (p/q, 1/q) of [0, 1], q ≤ 60, the band 0 ≤ y < ε (--eps-band) and the line y = ε. Points on
 *              or above the line are hollow rings (--point-out), the others small filled dots. Readout: the exact
 *              number of points of [0, 1] with R ≥ ε (3.2.15 (ב)), listed when there are at most 15.
 *   dirichlet  Two dotted lines y = 1 and y = 0 over the window (c − w/2, c + w/2), c = 1/√2, and the two witnesses that
 *              the window holds a rational (1.6.7: m/n, a filled dot at height 1) and an irrational (1.6.9: m′/n′ + √2,
 *              a filled square at height 0). The picture is the same at every width: that is the point (3.2.13).
 *
 * TASKS (ticked only by the learner's own move of the control the task is about, never in a state a text step set)
 *   angle        tab circle: x moved to an angle of (0, π/2) with tan x − x > 0.5.
 *   zoom         tab sin-recip: δ moved to 0.01 or less.
 *   riemann-eps  tab riemann: ε moved to a value with exactly 5 points of [0, 1] on or above the line (ε = 0.26 … 0.33).
 *
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import {
  FAMILY_VALUE,
  angleTaskMet,
  circleAreas,
  countInWindow,
  familyPoint,
  firstIndexBelow,
  indicesInWindow,
  irrationalWitness,
  rationalWitness,
  riemannAtLeast,
  riemannCount,
  riemannPoints,
  sinRecipSamples,
  type Family,
  type SinRecipFn,
} from '~/math/zoo';
import { markTask } from '~/progress/store';
import { subscribeSteps } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { withAlpha } from './core/ink';
import { drawAxes, insetBox, makePlot, type Box, type Plot } from './core/plot';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';

export type ZooTab = 'circle' | 'sin-recip' | 'riemann' | 'dirichlet';

const TABS: Record<ZooTab, string> = {
  circle: 'מעגל היחידה',
  'sin-recip': 'סינוס של ⁦1/x⁩',
  riemann: 'פונקציית רימן',
  dirichlet: 'פונקציית דיריכלה',
};

const FNS: Record<SinRecipFn, string> = { sin: '⁦sin(1/x)⁩', xsin: '⁦x·sin(1/x)⁩' };

const TASK_LABEL: Record<string, string> = {
  angle: 'במעגל היחידה גררו את x לזווית שבה ⁦tan x − x > 0.5⁩.',
  zoom: 'בסינוס של ⁦1/x⁩ הקטינו את החלון עד ⁦δ ≤ 0.01⁩, וקראו כמה אפסים יש בחצי הימני שלו.',
  'riemann-eps': 'בפונקציית רימן מצאו ε שעבורו בדיוק 5 נקודות של ⁦[0, 1]⁩ נמצאות על הקו או מעליו.',
};

export const DELTAS = [1, 0.5, 0.3, 0.2, 0.1, 0.05, 0.03, 0.02, 0.01, 0.005, 0.002, 0.001];
export const WIDTHS = [1, 0.1, 0.01, 1e-3, 1e-4, 1e-5, 1e-6];
const X_MIN = -7;
const X_MAX = 7;
const K_MIN = 2;
const K_MAX = 100;
/** Riemann points drawn: least denominators up to Q_DRAW (every point with R ≥ 0.02 is among them) */
const Q_DRAW = 60;
const RIEMANN_DRAWN = riemannPoints(Q_DRAW);
const C_DIRICHLET = Math.SQRT1_2;

interface State {
  tab: ZooTab;
  x: number;
  fn: SinRecipFn;
  /** index into DELTAS */
  di: number;
  /** ε = k/100 */
  k: number;
  /** index into WIDTHS */
  wi: number;
}

export interface FunctionZooProps {
  id: string;
  tab?: ZooTab;
  tabs?: ZooTab[];
  x?: number;
  fn?: SinRecipFn;
  delta?: number;
  eps?: number;
  w?: number;
  tasks?: string[];
}

const nearest = (ladder: number[], v: number) => {
  let best = 0;
  ladder.forEach((d, i) => {
    if (Math.abs(Math.log(d) - Math.log(v)) < Math.abs(Math.log(ladder[best]) - Math.log(v))) best = i;
  });
  return best;
};
const clampX = (x: number) => Math.max(X_MIN, Math.min(X_MAX, Math.round(x * 100) / 100));
const clampK = (k: number) => Math.max(K_MIN, Math.min(K_MAX, Math.round(k)));

function fresh(p: FunctionZooProps): State {
  return {
    tab: p.tab ?? 'circle',
    x: clampX(p.x ?? 0.6),
    fn: p.fn ?? 'sin',
    di: p.delta !== undefined && p.delta > 0 ? nearest(DELTAS, p.delta) : 0,
    k: clampK((p.eps ?? 0.5) * 100),
    wi: p.w !== undefined && p.w > 0 ? nearest(WIDTHS, p.w) : 0,
  };
}

const same = (a: State | null, b: State) =>
  !!a && a.tab === b.tab && a.x === b.x && a.fn === b.fn && a.di === b.di && a.k === b.k && a.wi === b.wi;

/** A number for a readout: a typographic minus, at most `d` decimals, trailing zeros dropped. */
function num(v: number, d = 4): string {
  if (!Number.isFinite(v)) return '∞';
  return Number(v.toFixed(d)).toString().replace(/^-/, '−');
}

/** A width or δ from a ladder: 0.001, 10⁻⁴ … */
function ladderText(v: number): string {
  if (v >= 0.001) return num(v, 3);
  return `10${String(Math.round(Math.log10(v))).replace('-', '⁻').replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)])}`;
}

export default function FunctionZoo(props: FunctionZooProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepState = useRef<State | null>(null);
  const plotRef = useRef<Plot | null>(null);
  const dragging = useRef(false);
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));

  /** the learner's own change: the only place a task can tick */
  const userSet = (patch: Partial<State>) => {
    const next = { ...s, ...patch };
    next.x = clampX(next.x);
    next.k = clampK(next.k);
    setS(next);
    if (same(stepState.current, next)) return;
    const has = (t: string) => props.tasks?.includes(t);
    if (next.tab === 'circle' && patch.x !== undefined && has('angle') && angleTaskMet(next.x)) markTask(`${props.id}:angle`);
    if (next.tab === 'sin-recip' && patch.di !== undefined && has('zoom') && DELTAS[next.di] <= 0.01) markTask(`${props.id}:zoom`);
    if (next.tab === 'riemann' && patch.k !== undefined && has('riemann-eps') && riemannCount(next.k) === 5) markTask(`${props.id}:riemann-eps`);
  };

  useEffect(
    () =>
      subscribeSteps(props.id, (st) => {
        setS((prev) => {
          const next = { ...prev };
          if (typeof st.tab === 'string' && st.tab in TABS) next.tab = st.tab as ZooTab;
          if (typeof st.x === 'number') next.x = clampX(st.x);
          if (st.fn === 'sin' || st.fn === 'xsin') next.fn = st.fn;
          if (typeof st.delta === 'number' && st.delta > 0) next.di = nearest(DELTAS, st.delta);
          if (typeof st.eps === 'number') next.k = clampK(st.eps * 100);
          if (typeof st.w === 'number' && st.w > 0) next.wi = nearest(WIDTHS, st.w);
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
    const full: Box = { x: 0, y: 0, w: view.w, h: view.h };
    if (s.tab === 'circle') {
      plotRef.current = drawCircle(ctx, full, p, s.x, narrow);
      return;
    }
    plotRef.current = null;
    const box = insetBox(full, { l: narrow ? 46 : 56, r: narrow ? 14 : 22, t: 16, b: 44 });
    if (s.tab === 'sin-recip') drawSinRecip(ctx, box, p, s.fn, DELTAS[s.di]);
    else if (s.tab === 'riemann') drawRiemann(ctx, box, p, s.k);
    else drawDirichlet(ctx, box, p, WIDTHS[s.wi]);
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.1, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  /** the angle of the pointer around O, kept within half a turn of the current x */
  const angleFromPointer = (e: PointerEvent) => {
    const plot = plotRef.current;
    if (!plot) return null;
    const wx = plot.x.min + ((e.offsetX - plot.box.x) / plot.box.w) * (plot.x.max - plot.x.min);
    const wy = plot.y.max - ((e.offsetY - plot.box.y) / plot.box.h) * (plot.y.max - plot.y.min);
    if (Math.hypot(wx, wy) < 0.15) return null;
    let a = Math.atan2(wy, wx);
    while (a - s.x > Math.PI) a -= 2 * Math.PI;
    while (s.x - a > Math.PI) a += 2 * Math.PI;
    return clampX(a);
  };
  const onPointerDown = (e: PointerEvent) => {
    if (s.tab !== 'circle') return;
    const a = angleFromPointer(e);
    if (a === null) return;
    dragging.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    if (a !== s.x) userSet({ x: a });
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!dragging.current) return;
    const a = angleFromPointer(e);
    if (a !== null && a !== s.x) userSet({ x: a });
  };
  const onPointerUp = () => {
    dragging.current = false;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    if (s.tab === 'circle') userSet({ x: s.x + d * 0.01 });
    else if (s.tab === 'sin-recip') userSet({ di: Math.max(0, Math.min(DELTAS.length - 1, s.di + d)) });
    else if (s.tab === 'riemann') userSet({ k: s.k + d });
    else userSet({ wi: Math.max(0, Math.min(WIDTHS.length - 1, s.wi + d)) });
  };

  const offered = props.tabs ?? [];
  return (
    <SimShell
      fig={props.id}
      label={`איור חי: ${TABS[s.tab]}. ${describe(s)}`}
      canvasRef={canvasRef}
      aspect={1.1}
      live={live}
      tasks={tasks}
      cursor={s.tab === 'circle' ? 'grab' : 'default'}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onReset={() => {
        setS(fresh(props));
        stepState.current = null;
        setLive('האיור אופס.');
      }}
      readout={<Readout s={s} />}
      controls={
        <>
          {offered.length > 1 && (
            <div class="group" role="group" aria-label="הפונקציה">
              {offered.map((t) => (
                <Toggle key={t} label={TABS[t]} on={s.tab === t} onChange={() => userSet({ tab: t })} />
              ))}
            </div>
          )}
          {s.tab === 'circle' && <Slider label="הזווית x (ברדיאנים)" value={s.x} min={X_MIN} max={X_MAX} step={0.01} format={(v) => num(v, 2)} onChange={(v) => userSet({ x: v })} />}
          {s.tab === 'sin-recip' && (
            <>
              <div class="group" role="group" aria-label="הפונקציה המצוירת">
                {(['sin', 'xsin'] as SinRecipFn[]).map((f) => (
                  <Toggle key={f} label={FNS[f]} on={s.fn === f} onChange={() => userSet({ fn: f })} />
                ))}
              </div>
              <Slider label="החלון δ" value={s.di} min={0} max={DELTAS.length - 1} step={1} format={(v) => ladderText(DELTAS[Math.round(v)])} onChange={(v) => userSet({ di: Math.round(v) })} />
            </>
          )}
          {s.tab === 'riemann' && <Slider label="הסף ε" value={s.k} min={K_MIN} max={K_MAX} step={1} format={(v) => num(Math.round(v) / 100, 2)} onChange={(v) => userSet({ k: Math.round(v) })} />}
          {s.tab === 'dirichlet' && <Slider label="רוחב החלון" value={s.wi} min={0} max={WIDTHS.length - 1} step={1} format={(v) => ladderText(WIDTHS[Math.round(v)])} onChange={(v) => userSet({ wi: Math.round(v) })} />}
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------ text */

const FAMILIES: Family[] = ['zero', 'one', 'minusOne'];

function describe(s: State): string {
  if (s.tab === 'circle') {
    const A = circleAreas(s.x);
    const base = `x = ${num(s.x, 2)}: cos x = ${num(Math.cos(s.x), 3)}, sin x = ${num(Math.sin(s.x), 3)}.`;
    return A ? `${base} שטחים: משולש ${num(A.tri, 3)}, גזרה ${num(A.sector, 3)}, משולש חיצוני ${num(A.outer, 3)}.` : `${base} את השטחים משווים רק כש-x בין 0 ל-π/2.`;
  }
  if (s.tab === 'sin-recip') {
    const d = DELTAS[s.di];
    const [z, o, m] = FAMILIES.map((f) => countInWindow(f, d / 2, d));
    return `δ = ${ladderText(d)}. בקטע (δ/2, δ): ${z === 1 ? 'אפס אחד' : `${z} אפסים`}, ${o === 1 ? 'נקודה אחת' : `${o} נקודות`} עם ערך 1, ${m === 1 ? 'אחת' : m} עם ערך מינוס 1. בקטע (0, δ) יש אינסוף מכל סוג.`;
  }
  if (s.tab === 'riemann') return `ε = ${num(s.k / 100, 2)}: ${riemannCount(s.k)} נקודות של [0, 1] על הקו או מעליו.`;
  const w = WIDTHS[s.wi];
  const r = rationalWitness(C_DIRICHLET - w / 2, C_DIRICHLET + w / 2);
  return `חלון ברוחב ${ladderText(w)} סביב 1/√2: יש בו רציונלי, ${r.m}/${r.n}, ויש בו אי-רציונלי. D מקבלת בו את שני הערכים.`;
}

function Readout(p: { s: State }) {
  const { s } = p;
  if (s.tab === 'circle') {
    const A = circleAreas(s.x);
    return (
      <>
        <span>
          <b class="q" data-readout="x">
            <bdi dir="ltr">x = {num(s.x, 2)}</bdi>
          </b>
        </span>
        <span data-readout="point">
          <bdi dir="ltr">
            (cos x, sin x) = ({num(Math.cos(s.x), 3)}, {num(Math.sin(s.x), 3)})
          </bdi>
        </span>
        {A ? (
          <span data-readout="areas">
            <bdi dir="ltr">
              sin x/2 = {num(A.tri, 3)} &lt; x/2 = {num(A.sector, 3)} &lt; tan x/2 = {num(A.outer, 3)}
            </bdi>
          </span>
        ) : (
          <span data-readout="areas">את שלושת השטחים משווים רק כש-<bdi dir="ltr">0 &lt; x &lt; π/2</bdi>.</span>
        )}
        <span data-readout="verdict">
          {A ? (
            <>
              <bdi dir="ltr">tan x − x = {num(Math.tan(s.x) - s.x, 3)}</bdi>
            </>
          ) : s.x < 0 ? (
            'x שלילי: הקשת נמדדת עם כיוון השעון.'
          ) : (
            'הנקודה מחוץ לרביע הראשון.'
          )}
        </span>
      </>
    );
  }
  if (s.tab === 'sin-recip') {
    const d = DELTAS[s.di];
    const [z, o, m] = FAMILIES.map((f) => countInWindow(f, d / 2, d));
    const n0 = firstIndexBelow('zero', d);
    return (
      <>
        <span>
          <b class="q" data-readout="delta">
            <bdi dir="ltr">δ = {ladderText(d)}</bdi>
          </b>
        </span>
        <span data-readout="count">
          בחצי הימני <bdi dir="ltr">(δ/2, δ)</bdi>: {z === 1 ? 'אפס אחד' : `${z} אפסים`}, {o === 1 ? 'נקודה אחת שבה' : `${o} נקודות שבהן`}{' '}
          <bdi dir="ltr">sin(1/x) = 1</bdi>, {m === 1 ? 'אחת שבה' : `${m} שבהן`}{' '}
          <bdi dir="ltr">sin(1/x) = −1</bdi> (לפי הנוסחה, לא לפי הציור).
        </span>
        <span data-readout="verdict">
          בכל <bdi dir="ltr">(0, δ)</bdi>: אינסוף אפסים, <bdi dir="ltr">1/(nπ)</bdi> לכל <bdi dir="ltr">n ≥ {n0}</bdi>.
        </span>
      </>
    );
  }
  if (s.tab === 'riemann') {
    const pts = riemannAtLeast(s.k);
    const list = pts.length <= 15 ? pts.map(([a, q]) => (q === 1 ? String(a) : `${a}/${q}`)).join(', ') : null;
    return (
      <>
        <span>
          <b class="q" data-readout="eps">
            <bdi dir="ltr">ε = {num(s.k / 100, 2)}</bdi>
          </b>
        </span>
        <span data-readout="count">
          {pts.length} נקודות של <bdi dir="ltr">[0, 1]</bdi> עם <bdi dir="ltr">R(x) ≥ ε</bdi>: המכנה המצומצם לכל היותר{' '}
          <bdi dir="ltr">{Math.floor(100 / s.k)}</bdi>.
        </span>
        <span data-readout="points">{list ? <bdi dir="ltr">{list}</bdi> : 'יותר מדי כדי לפרט; מספרן סופי.'}</span>
      </>
    );
  }
  const w = WIDTHS[s.wi];
  const a = C_DIRICHLET - w / 2;
  const b = C_DIRICHLET + w / 2;
  const r = rationalWitness(a, b);
  const ir = irrationalWitness(a, b);
  return (
    <>
      <span>
        <b class="q" data-readout="window">
          חלון ברוחב <bdi dir="ltr">{ladderText(w)}</bdi> סביב <bdi dir="ltr">1/√2</bdi>
        </b>
      </span>
      <span data-readout="rational">
        רציונלי בחלון (משפט 1.6.7): <bdi dir="ltr">{fracText(r.m, r.n)}</bdi>, ושם <bdi dir="ltr">D = 1</bdi>.
      </span>
      <span data-readout="irrational">
        אי-רציונלי בחלון (משפט 1.6.9):{' '}
        <bdi dir="ltr">{`${fracText(ir.m, ir.n)} + √2`}</bdi>
        , ושם <bdi dir="ltr">D = 0</bdi>.
      </span>
    </>
  );
}

/** m/n with a typographic minus (the witnesses of 1.6.7 and 1.6.9 are unreduced, as the proofs build them) */
const fracText = (m: number, n: number) => `${m < 0 ? '−' : ''}${Math.abs(m)}/${n}`;

/* ------------------------------------------------------------------ drawing helpers */

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();
}

function ring(ctx: CanvasRenderingContext2D, p: Palette, x: number, y: number, r: number, color: string, width = 1.8) {
  ctx.save();
  ctx.fillStyle = p.paper;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function tri(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, up: boolean, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  const s = up ? -1 : 1;
  ctx.moveTo(x, y + s * r);
  ctx.lineTo(x - r, y - s * r * 0.8);
  ctx.lineTo(x + r, y - s * r * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function text(ctx: CanvasRenderingContext2D, p: Palette, t: string, x: number, y: number, color: string, align: CanvasTextAlign = 'left', dir: CanvasDirection = 'ltr', weight = 600) {
  ctx.save();
  ctx.font = `${weight} 12px ${p.fontUi}`;
  ctx.direction = dir;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(t, x, y);
  ctx.restore();
}

function line(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, width = 1.4, dash: number[] = []) {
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

function clip(ctx: CanvasRenderingContext2D, box: Box) {
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
}

/* ------------------------------------------------------------------ tab: the unit circle */

function drawCircle(ctx: CanvasRenderingContext2D, full: Box, p: Palette, x: number, narrow: boolean): Plot {
  const topH = Math.round(full.h * 0.7);
  const side = Math.min(full.w - 24, topH - 16);
  const box: Box = { x: full.x + (full.w - side) / 2, y: full.y + 8, w: Math.max(side, 1), h: Math.max(side, 1) };
  const R = 1.45;
  const plot = makePlot(box, { min: -R, max: R }, { min: -R, max: R });
  // a canvas that is not laid out yet (a phone's first frame) has no room for the circle: arc() throws on a negative radius
  if (side < 40) return plot;
  const O = [plot.px(0), plot.py(0)];
  const unit = plot.px(1) - plot.px(0);

  ctx.save();
  clip(ctx, box);
  // axes through O
  line(ctx, box.x, O[1], box.x + box.w, O[1], p.rule, 1);
  line(ctx, O[0], box.y, O[0], box.y + box.h, p.rule, 1);
  text(ctx, p, '1', plot.px(1) + 4, O[1] + 10, p.ink3, 'left', 'ltr', 400);
  text(ctx, p, '−1', plot.px(-1) - 4, O[1] + 10, p.ink3, 'right', 'ltr', 400);

  const A = circleAreas(x);
  const [c, sn] = [Math.cos(x), Math.sin(x)];
  if (A) {
    // outer triangle OAC, sector OAB, inner triangle OAB: nested, drawn from the largest
    const tanX = Math.tan(x);
    ctx.fillStyle = withAlpha(p.ink3, 0.18);
    ctx.strokeStyle = p.ink2;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(O[0], O[1]);
    ctx.lineTo(plot.px(1), plot.py(0));
    ctx.lineTo(plot.px(1), plot.py(tanX));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = withAlpha(p.accent, 0.3);
    ctx.beginPath();
    ctx.moveTo(O[0], O[1]);
    ctx.arc(O[0], O[1], unit, 0, -x, true);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = withAlpha(p.curve2, 0.38);
    ctx.beginPath();
    ctx.moveTo(O[0], O[1]);
    ctx.lineTo(plot.px(1), plot.py(0));
    ctx.lineTo(plot.px(c), plot.py(sn));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = p.curve2;
    ctx.stroke();
    if (tanX < R) text(ctx, p, 'C', plot.px(1) + 6, plot.py(tanX), p.ink2, 'left');
  }
  // the circle
  ctx.strokeStyle = p.curve;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(O[0], O[1], unit, 0, 2 * Math.PI);
  ctx.stroke();
  // the arc of length |x| from A, on a slowly widening spiral so that turns stay visible
  const steps = Math.max(8, Math.ceil(Math.abs(x) * 40));
  ctx.strokeStyle = p.eps;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = (x * i) / steps;
    const r = 1.08 + (0.045 * Math.abs(t)) / (2 * Math.PI);
    const X = plot.px(r * Math.cos(t));
    const Y = plot.py(r * Math.sin(t));
    if (i === 0) ctx.moveTo(X, Y);
    else ctx.lineTo(X, Y);
  }
  ctx.stroke();
  // projections of B
  line(ctx, plot.px(c), plot.py(sn), plot.px(c), O[1], p.ink2, 1.2, [4, 4]);
  line(ctx, plot.px(c), plot.py(sn), O[0], plot.py(sn), p.ink2, 1.2, [4, 4]);
  line(ctx, O[0], O[1], plot.px(c), plot.py(sn), p.curve, 1.4);
  ctx.restore();

  dot(ctx, plot.px(1), O[1], 3.5, p.ink);
  text(ctx, p, 'A', plot.px(1) + 6, O[1] - 10, p.ink2, 'left');
  text(ctx, p, 'O', O[0] - 6, O[1] + 11, p.ink2, 'right');
  dot(ctx, plot.px(c), plot.py(sn), 6, p.curve);
  // B's label goes away from the circle's right side, where A, C and the tangent line are: left of B in the first
  // quadrant (C is drawn just right of B there), otherwise on the side of B away from the y-axis
  const leftOfB = c < 0 || A !== null;
  const lx = plot.px(c) + (leftOfB ? -10 : 10);
  text(ctx, p, narrow ? 'B' : 'B = (cos x, sin x)', lx, plot.py(sn) + (sn >= 0 ? -12 : 12), p.curve, leftOfB ? 'right' : 'left');

  // the bars: the three areas of 3.2.7
  const bars = insetBox({ x: full.x, y: full.y + topH, w: full.w, h: full.h - topH }, { l: narrow ? 92 : 120, r: 18, t: 8, b: 10 });
  if (A) {
    const max = Math.max(A.outer, 0.8);
    const rows: [string, string, number, string][] = [
      ['משולש OAB', 'sin x / 2', A.tri, withAlpha(p.curve2, 0.55)],
      ['גזרה OAB', 'x / 2', A.sector, withAlpha(p.accent, 0.5)],
      ['משולש OAC', 'tan x / 2', A.outer, withAlpha(p.ink3, 0.35)],
    ];
    const rh = bars.h / 3;
    rows.forEach(([he, f, v, col], i) => {
      const y = bars.y + i * rh + rh * 0.18;
      const h = rh * 0.64;
      const w = Math.min(bars.w, (v / max) * bars.w);
      ctx.save();
      ctx.fillStyle = col;
      ctx.fillRect(bars.x, y, w, h);
      ctx.strokeStyle = p.ink2;
      ctx.lineWidth = 1;
      ctx.strokeRect(bars.x, y, w, h);
      ctx.restore();
      text(ctx, p, he, bars.x - 8, y + h / 2, p.ink, 'right', 'rtl');
      text(ctx, p, `${f} = ${num(v, 3)}`, bars.x + Math.min(w, bars.w - 110) + 6, y + h / 2, p.ink, 'left');
    });
  } else {
    text(ctx, p, 'את השטחים משווים כש-x בין 0 ל-π/2', full.x + full.w / 2, full.y + topH + (full.h - topH) / 2, p.ink2, 'center', 'rtl', 500);
  }
  return plot;
}

/* ------------------------------------------------------------------ tab: sin(1/x) and x·sin(1/x) */

function drawSinRecip(ctx: CanvasRenderingContext2D, box: Box, p: Palette, fn: SinRecipFn, d: number) {
  const ymax = fn === 'sin' ? 1.2 : 1.2 * d;
  const plot = makePlot(box, { min: -d, max: d, label: 'x' }, { min: -ymax, max: ymax });
  // the right half-window (δ/2, δ), where the readout counts
  ctx.save();
  ctx.fillStyle = p.deltaBand;
  ctx.fillRect(plot.px(d / 2), box.y, plot.px(d) - plot.px(d / 2), box.h);
  ctx.restore();
  drawAxes(ctx, plot, p);
  line(ctx, box.x, plot.py(0), box.x + box.w, plot.py(0), p.ink3, 1);
  const env = (x: number) => (fn === 'sin' ? 1 : Math.abs(x));
  // the envelope: y = ±1, or y = ±|x|
  ctx.save();
  clip(ctx, box);
  for (const sgn of [1, -1]) {
    ctx.strokeStyle = p.ink3;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(plot.px(-d), plot.py(sgn * env(-d)));
    ctx.lineTo(plot.px(0), plot.py(sgn * env(0)));
    ctx.lineTo(plot.px(d), plot.py(sgn * env(d)));
    ctx.stroke();
  }
  ctx.setLineDash([]);
  const pxPerUnit = box.w / (2 * d);
  const { pts, smearBelow } = sinRecipSamples(fn, d, pxPerUnit);
  // near 0: the band the values fill (a sketch: the oscillations are closer than a pixel)
  ctx.fillStyle = withAlpha(p.curve, 0.55);
  ctx.beginPath();
  ctx.moveTo(plot.px(-smearBelow), plot.py(env(-smearBelow)));
  ctx.lineTo(plot.px(0), plot.py(env(0)));
  ctx.lineTo(plot.px(smearBelow), plot.py(env(smearBelow)));
  ctx.lineTo(plot.px(smearBelow), plot.py(-env(smearBelow)));
  ctx.lineTo(plot.px(0), plot.py(-env(0)));
  ctx.lineTo(plot.px(-smearBelow), plot.py(-env(-smearBelow)));
  ctx.closePath();
  ctx.fill();
  // the curve on both sides: sin(1/x) is odd, x·sin(1/x) is even
  ctx.strokeStyle = p.curve;
  ctx.lineWidth = 1.6;
  ctx.lineJoin = 'round';
  for (const side of [1, -1]) {
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      const X = plot.px(side * x);
      const Y = plot.py(fn === 'sin' ? side * y : y);
      if (i === 0) ctx.moveTo(X, Y);
      else ctx.lineTo(X, Y);
    });
    ctx.stroke();
  }
  // the special points in (δ/2, δ), where they are far enough apart to see
  for (const fam of FAMILIES) {
    const r = indicesInWindow(fam, d / 2, d);
    if (!r) continue;
    const gap = plot.px(familyPoint(fam, r[0])) - plot.px(familyPoint(fam, r[0] + 1));
    if (gap < 6 || r[1] - r[0] > 400) continue;
    for (let n = r[0]; n <= r[1]; n++) {
      const x = familyPoint(fam, n);
      const y = FAMILY_VALUE[fam] * (fn === 'sin' ? 1 : x);
      if (fam === 'zero') dot(ctx, plot.px(x), plot.py(0), 3.2, p.curve2);
      else tri(ctx, plot.px(x), plot.py(y), 4.5, fam === 'one', p.curve2);
    }
  }
  ctx.restore();
  text(ctx, p, fn === 'sin' ? 'y = sin(1/x)' : 'y = x·sin(1/x)', box.x + 6, box.y + 8, p.curve, 'left');
  if (smearBelow > 0) text(ctx, p, 'ליד 0 הציור הוא סקיצה', box.x + box.w - 4, box.y + box.h - 10, p.ink3, 'right', 'rtl', 400);
}

/* ------------------------------------------------------------------ tab: Riemann's function */

function drawRiemann(ctx: CanvasRenderingContext2D, box: Box, p: Palette, k: number) {
  const eps = k / 100;
  const plot = makePlot(box, { min: -0.03, max: 1.03, label: 'x', ticks: [0, 0.25, 0.5, 0.75, 1] }, { min: 0, max: 1.1, ticks: [0, 0.25, 0.5, 0.75, 1] });
  // the band 0 ≤ y < ε: values closer to 0 than ε
  ctx.save();
  ctx.fillStyle = p.epsBand;
  ctx.fillRect(box.x, plot.py(eps), box.w, plot.py(0) - plot.py(eps));
  ctx.restore();
  drawAxes(ctx, plot, p);
  line(ctx, box.x, plot.py(eps), box.x + box.w, plot.py(eps), p.eps, 2);
  text(ctx, p, `ε = ${num(eps, 2)}`, box.x + box.w - 4, plot.py(eps) - 10, p.eps, 'right');
  // the irrationals: R = 0, the x-axis itself
  line(ctx, plot.px(0), plot.py(0), plot.px(1), plot.py(0), p.curve, 2.2);
  for (const [a, q] of RIEMANN_DRAWN) {
    const X = plot.px(a / q);
    const Y = plot.py(1 / q);
    if (k * q <= 100) ring(ctx, p, X, Y, 5, p.pointOut, 2);
    else dot(ctx, X, Y, Math.max(1.1, 3.2 - q / 22), p.curve);
  }
}

/* ------------------------------------------------------------------ tab: Dirichlet's function */

function drawDirichlet(ctx: CanvasRenderingContext2D, box: Box, p: Palette, w: number) {
  const a = C_DIRICHLET - w / 2;
  const b = C_DIRICHLET + w / 2;
  const fmt = (v: number) => {
    const digits = Math.max(2, Math.ceil(-Math.log10(w)) + 2);
    return num(v, digits);
  };
  const plot = makePlot(box, { min: a, max: b, label: 'x', ticks: [a, C_DIRICHLET, b], format: fmt }, { min: -0.25, max: 1.3, ticks: [0, 1] });
  drawAxes(ctx, plot, p);
  // two dotted lines: the honest picture is the same at every zoom
  for (const y of [1, 0]) line(ctx, box.x, plot.py(y), box.x + box.w, plot.py(y), p.curve, 2.2, [1.5, 3.5]);
  const r = rationalWitness(a, b);
  const ir = irrationalWitness(a, b);
  const xr = plot.px(r.m / r.n);
  const xi = plot.px(ir.value);
  dot(ctx, xr, plot.py(1), 6, p.curve2);
  text(ctx, p, fracText(r.m, r.n), xr, plot.py(1) - 16, p.curve2, 'center');
  // a point of the graph, so filled (a hollow ring says "missing"); a square, so not told from the rational by colour
  ctx.save();
  ctx.fillStyle = p.curve2;
  ctx.fillRect(xi - 5.5, plot.py(0) - 5.5, 11, 11);
  ctx.restore();
  text(ctx, p, `${fracText(ir.m, ir.n)} + √2`, xi, plot.py(0) + 18, p.curve2, 'center');
}
