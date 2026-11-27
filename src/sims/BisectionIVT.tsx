/**
 * BisectionIVT: lesson 5.3's figure, the bisection proof of the intermediate value theorem (משפטים 5.3.1–5.3.3) played
 * by hand. The graph of f on [a, b], the horizontal line y = target, and the current interval [aₙ, bₙ] shaded as a
 * vertical band. Each move halves the interval: "צעד חציה" keeps the half the proof's rule keeps (the one whose ends
 * still differ in sign for f − y), and the two other buttons let the student keep a half of their own choice. A table
 * lists n, aₙ, bₙ, the midpoint and the error bound (b − a)/2ⁿ.
 * Mathematics: src/math/ivt.ts. Signs are computed at finitely many points: evidence of where the zero is; that it
 * exists is the theorem, and the caption says so.
 *
 * Use:   <Spread figure={BisectionIVT} figureProps={{ preset: 'quintic', presets: ['quintic', 'cos', 'sqrt2', 'step', 'cubic'],
 *                                                     tasks: ['bisect-accuracy', 'choose-halves', 'jump-trap'] }}>
 *        <Step fig="fig-5-3a" set={{ preset: 'quintic', steps: 3, y: 0 }}>
 * The canvas is math space (LTR, x grows to the right, y up); Hebrew text stays outside the canvas.
 *
 * PROPS (all optional except `id`, which the .astro wrapper takes from the Spread)
 *   preset     'quintic' (x⁵ − 3x + 1 on [0, 1]) | 'cos' (cos x − x on [0, π/2]) | 'sqrt2' (x² − 2 on [1, 2]) |
 *              'step' (−1 left of 1/3, 1 from 1/3 on, on [0, 1]) | 'cubic' (x³ − x on [−2, 2]). Default 'quintic'.
 *   presets    the presets offered as chips (none or one: no chips).
 *   path       choices already made: a string of '0' (left half) and '1' (right half), at most K_MAX = 30 long.
 *   steps      instead of `path`: this many steps of the proof's rule.
 *   y          the target value, clamped to the preset's target range. Default 0.
 *   rationals  preset sqrt2 only: the "rationals only" view (the curve greyed, the missing point √2 a hollow ring;
 *              the target is held at 0). Default false.
 *   tasks      task ids below.
 * STEP KEYS   preset, path, steps, y, rationals (as the props). A step never ticks a task.
 * TASKS (each ticks only on the student's own move; the part of the path a text step set is not the student's:
 *        `fromStep` is the length of that prefix, and every task needs fromStep = 0, i.e. a path built from a reset,
 *        a preset chip or a change of target)
 *   bisect-accuracy  a continuous preset, the student's own steps, the bound (b − a)/2ⁿ < 0.001 and the ends of the
 *                    interval still differ in sign (or one is a zero): the theorem still guarantees a point in it.
 *   choose-halves    preset cubic with y = 0, the student's own choices, depth ≥ 5, the interval holds the zero 0 or the
 *                    zero 1 and not −1 (the zero the rule finds).
 *   jump-trap        preset step, the student's own moves, depth ≥ 8, the ends still differ in sign: the intervals have
 *                    closed in on the jump, and f takes no value strictly between −1 and 1 (the readout says so).
 * CONTROLS: preset chips; buttons [data-action="step" | "left" | "right" | "undo"]; the target slider (a range input,
 * dir="ltr"; hidden in the rationals view); the toggle "רק רציונליים" (preset sqrt2). Keyboard on the canvas: Enter or
 * space = a rule step, ← = left half, → = right half, Backspace = back one step.
 * Readouts carry data-readout="fn" | "interval" | "bound" | "signs" | "verdict" | "table".
 * Nothing moves: there is no animation for motionAllowed() to gate; the canvas loop (useFigureCanvas) honours it.
 * Colours: the curve --curve; the target line in the ε colour (a value); the interval [aₙ, bₙ] in the δ colours (a
 * set of x); an end where f − y ≥ 0 is a filled dot (--point-in), where f − y < 0 a hollow ring (--point-out): shape,
 * not only colour. The midpoint is a square (--curve-2).
 */

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  K_MAX,
  PRESETS,
  boundAfter,
  contains,
  guaranteed,
  halves,
  intervalsOf,
  isPreset,
  lengthOf,
  midOf,
  orientation,
  ruleHalf,
  rulePath,
  strictlyBetween,
  validPath,
  type Interval,
  type IvtId,
} from '~/math/ivt';
import { markTask } from '~/progress/store';
import { subscribeSteps } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo } from './core/canvas';
import { sci } from './core/format';
import { withAlpha } from './core/ink';
import { drawAxes, insetBox, makePlot } from './core/plot';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';

const TASK_LABEL: Record<string, string> = {
  'bisect-accuracy': 'באחת הפונקציות הרציפות, חצו בעצמכם (מאיפוס) עד שחסם השגיאה קטן מ-⁦0.001⁩, כשבקצות הקטע עדיין יש החלפת סימן.',
  'choose-halves': 'ב-⁦x³ − x⁩ השיטה מוצאת את השורש ⁦−1⁩. בחרו בעצמכם חצאים, חמש חציות לפחות, והגיעו לקטע שמכיל את השורש ⁦0⁩ או את השורש ⁦1⁩.',
  'jump-trap': 'בפונקציית המדרגה, חצו בעצמכם שמונה פעמים לפחות, ובדקו: האם יש בקטע נקודה שבה f מקבלת את ערך המטרה?',
};

const TOL = 0.001;

interface State {
  preset: IvtId;
  path: string;
  /** how many leading choices of `path` a text step made (they are not the student's) */
  fromStep: number;
  y: number;
  rationals: boolean;
}

export interface BisectionIVTProps {
  id: string;
  preset?: IvtId;
  presets?: IvtId[];
  path?: string;
  steps?: number;
  y?: number;
  rationals?: boolean;
  tasks?: string[];
}

const clampY = (id: IvtId, y: number) => {
  const [lo, hi] = PRESETS[id].target;
  return Math.min(hi, Math.max(lo, Math.round(y * 20) / 20));
};

/** the state a prop set or a step set describes; its path counts as not the student's */
function described(prev: State, st: Record<string, unknown>): State {
  const preset = isPreset(st.preset) ? st.preset : prev.preset;
  const rationals = PRESETS[preset].rationals ? (typeof st.rationals === 'boolean' ? st.rationals : isPreset(st.preset) ? false : prev.rationals) : false;
  let y = typeof st.y === 'number' ? clampY(preset, st.y) : isPreset(st.preset) ? clampY(preset, 0) : prev.y;
  if (rationals) y = 0;
  const p = PRESETS[preset];
  let path = '';
  if (typeof st.path === 'string' && validPath(st.path)) path = st.path;
  else if (typeof st.steps === 'number') path = rulePath(p.f, p.a, p.b, y, Math.max(0, Math.round(st.steps)));
  else if (!isPreset(st.preset) && typeof st.y !== 'number') path = prev.path;
  return { preset, path, fromStep: path.length, y, rationals };
}

function fresh(p: BisectionIVTProps): State {
  const base: State = { preset: p.preset ?? 'quintic', path: '', fromStep: 0, y: 0, rationals: false };
  return described(base, { preset: base.preset, path: p.path, steps: p.steps, y: p.y ?? 0, rationals: p.rationals ?? false });
}

/** a typographic minus; up to 5 decimals */
const num = (v: number) => {
  const r = Math.abs(v) < 5e-12 ? 0 : v;
  const s = Number(r.toFixed(5)).toString();
  return s.replace(/^-/, '−');
};
/** LTR isolate (LRI … PDI) for math inside Hebrew text; no-break spaces keep the formula on one line */
const iso = (t: string) => `⁦${t.replace(/ /g, '\u00a0')}⁩`;
/** every LTR isolate already in a text kept on one line ("f(c) = 0.5" must not wrap after "f(c)") */
const unbroken = (t: string) => t.replace(/⁦[^⁩]*⁩/g, (m) => m.replace(/ /g, '\u00a0'));
/** an interval as LTR-isolated text */
const iv = (I: Interval) => iso(`[${num(I.lo)}, ${num(I.hi)}]`);
/** "f(x) = … על [a, b]": the formula and the interval each in its own isolate, the Hebrew word between them */
const heading = (id: IvtId) => `${iso(PRESETS[id].formula)} על ${iso(PRESETS[id].domain)}`;
const bnd = (v: number) => sci(v, 3).replace(/^-/, '−');

export default function BisectionIVT(props: BisectionIVTProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));

  const P = PRESETS[s.preset];
  const Is = useMemo(() => intervalsOf(P.a, P.b, s.path), [s.preset, s.path]);
  const n = s.path.length;
  const I = Is[n];
  const sgn = orientation(P.f, P.a, s.y);
  const hyp = strictlyBetween(P.f, P.a, P.b, s.y);
  const g = (x: number) => P.f(x) - s.y;
  const gLo = g(I.lo);
  const gHi = g(I.hi);
  const sure = guaranteed(P.f, I, s.y);
  const bound = boundAfter(P.a, P.b, n);

  /** The student's own change. Tasks tick here only. */
  const userSet = (next: State) => {
    next.fromStep = Math.min(next.fromStep, next.path.length);
    setS(next);
    const has = (t: string) => props.tasks?.includes(t);
    if (next.fromStep !== 0) return;
    const p = PRESETS[next.preset];
    const J = intervalsOf(p.a, p.b, next.path).at(-1)!;
    const depth = next.path.length;
    const ok = guaranteed(p.f, J, next.y);
    if (has('bisect-accuracy') && p.continuous && ok && boundAfter(p.a, p.b, depth) < TOL) markTask(`${props.id}:bisect-accuracy`);
    if (has('choose-halves') && next.preset === 'cubic' && next.y === 0 && depth >= 5 && (contains(J, 0) || contains(J, 1)) && !contains(J, -1))
      markTask(`${props.id}:choose-halves`);
    if (has('jump-trap') && next.preset === 'step' && depth >= 8 && ok) markTask(`${props.id}:jump-trap`);
  };

  const move = (half: 0 | 1) => {
    if (s.path.length >= K_MAX) return;
    userSet({ ...s, path: s.path + String(half) });
  };
  const ruleStep = () => move(ruleHalf(P.f, I, s.y, sgn));
  const undo = () => s.path.length > 0 && userSet({ ...s, path: s.path.slice(0, -1) });
  const pickPreset = (id: IvtId) => userSet({ preset: id, path: '', fromStep: 0, y: clampY(id, 0), rationals: false });
  const setY = (y: number) => userSet({ ...s, y: clampY(s.preset, y), path: '', fromStep: 0 });
  const setRationals = (on: boolean) => userSet({ ...s, rationals: on, y: on ? 0 : s.y });

  useEffect(() => subscribeSteps(props.id, (st) => setS((prev) => described(prev, st))), [props.id]);

  const verdict = (): string => unbroken(verdictRaw());
  const verdictRaw = (): string => {
    if (P.continuous && !s.rationals && (gLo === 0 || gHi === 0)) return `קצה של הקטע הוא נקודה שבה ⁦f = ${num(s.y)}⁩ בדיוק.`;
    if (!hyp && n === 0) return `ערך המטרה אינו נמצא ממש בין ⁦f(a)⁩ ל-⁦f(b)⁩: משפט 5.3.2 לא אומר כאן דבר.`;
    if (s.preset === 'step')
      return sure
        ? `בקצות הקטע ⁦f − y⁩ מחליפה סימן, אבל f אינה רציפה: הקטעים מתכווצים לנקודת הקפיצה ⁦1/3⁩, ו-f מקבלת רק את הערכים ⁦−1⁩ ו-⁦1⁩. אין נקודה שבה ⁦f = ${num(s.y)}⁩.`
        : 'בקצות הקטע אין החלפת סימן.';
    if (s.rationals)
      return `בתחום ⁦ℚ ∩ [1, 2]⁩ אין נקודה שבה ⁦x² − 2 = 0⁩: הקטעים מתכווצים ל-⁦√2⁩, שאינו רציונלי (משפט 1.3.15). הטבעת החלולה מסמנת את החור.`;
    return sure
      ? `בקצות הקטע ⁦f − y⁩ מחליפה סימן, ו-f רציפה: לפי משפט 5.3.2 יש בקטע נקודה c עם ⁦f(c) = ${num(s.y)}⁩.`
      : 'בקצות הקטע הזה אין החלפת סימן: המשפט לא מבטיח בו נקודה. חזרו צעד, או בחרו את החצי השני.';
  };

  useEffect(() => {
    const id = setTimeout(() => {
      setLive(`${heading(s.preset)}, ערך המטרה ${iso(num(s.y))}. אחרי ${n} חציות הקטע ${iv(I)}, וחסם השגיאה ${bnd(bound)}. ${verdict()}`);
    }, 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx, view, palette: p }: FrameInfo) => {
    const narrow = view.w < 420;
    const outer = { x: 0, y: 0, w: view.w, h: view.h };
    const box = insetBox(outer, { l: narrow ? 40 : 52, r: narrow ? 10 : 16, t: 16, b: 40 });
    const pad = 0.06 * (P.b - P.a);
    const plot = makePlot(box, { min: P.a - pad, max: P.b + pad, label: 'x' }, { min: P.yRange[0], max: P.yRange[1], label: 'y' });

    // the current interval [aₙ, bₙ]: a vertical band (a set of x, the δ colours)
    const xL = plot.px(I.lo);
    const xR = plot.px(I.hi);
    ctx.save();
    ctx.fillStyle = p.deltaBand;
    ctx.fillRect(xL, box.y, Math.max(1, xR - xL), box.h);
    ctx.strokeStyle = p.delta;
    ctx.lineWidth = 1.4;
    for (const x of [xL, xR]) {
      ctx.beginPath();
      ctx.moveTo(x, box.y);
      ctx.lineTo(x, box.y + box.h);
      ctx.stroke();
    }
    ctx.restore();

    drawAxes(ctx, plot, p);

    // the x-axis y = 0 inside the box
    ctx.save();
    ctx.strokeStyle = p.ink3;
    ctx.lineWidth = 1;
    const y0 = plot.py(0);
    ctx.beginPath();
    ctx.moveTo(box.x, y0);
    ctx.lineTo(box.x + box.w, y0);
    ctx.stroke();
    ctx.restore();

    // the target line y = target (a value: the ε colour), dashed
    ctx.save();
    ctx.strokeStyle = p.eps;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 4]);
    const yT = plot.py(s.y);
    ctx.beginPath();
    ctx.moveTo(box.x, yT);
    ctx.lineTo(box.x + box.w, yT);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = `600 11px ${p.fontUi}`;
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = p.eps;
    ctx.fillText(`y = ${num(s.y)}`, box.x + 4, yT - 3);
    ctx.restore();

    // the graph of f on [a, b]
    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x, box.y, box.w, box.h);
    ctx.clip();
    ctx.strokeStyle = s.rationals ? p.ink3 : p.curve;
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    if (s.rationals) ctx.setLineDash([2, 4]);
    const pieces: [number, number][] = P.jump !== undefined ? [[P.a, P.jump], [P.jump, P.b]] : [[P.a, P.b]];
    const N = 400;
    for (const [lo, hi] of pieces) {
      ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        // the left piece of a step stops just short of the jump (it is open there)
        const x = lo + ((hi - lo) * i) / N - (P.jump !== undefined && hi === P.jump && i === N ? 1e-9 : 0);
        const sx = plot.px(x);
        const sy = plot.py(P.f(x));
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();

    const dot = (x: number, y: number, filled: boolean, color: string, r = 5) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(plot.px(x), plot.py(y), r, 0, 2 * Math.PI);
      if (filled) {
        ctx.fillStyle = color;
        ctx.fill();
      } else {
        ctx.fillStyle = p.paper;
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    };
    // the jump: the value f(1/3) = 1 is a filled dot, the open end of the left piece a hollow ring
    if (P.jump !== undefined) {
      dot(P.jump, -1, false, p.curve, 4.5);
      dot(P.jump, 1, true, p.curve, 4.5);
    }
    // the rationals view: the missing point (√2, 0) is a hollow ring
    if (s.rationals) dot(Math.SQRT2, 0, false, p.pointOut, 6);

    // the ends of the interval on the graph: filled where f − y ≥ 0, hollow where f − y < 0
    ctx.save();
    ctx.strokeStyle = withAlpha(p.delta, 0.8);
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1;
    for (const x of [I.lo, I.hi]) {
      ctx.beginPath();
      ctx.moveTo(plot.px(x), plot.py(0));
      ctx.lineTo(plot.px(x), plot.py(P.f(x)));
      ctx.stroke();
    }
    ctx.restore();
    for (const x of [I.lo, I.hi]) {
      const v = P.f(x);
      const pos = v - s.y >= 0;
      dot(x, v, pos, pos ? p.pointIn : p.pointOut);
    }

    // the midpoint, where the next halving cuts: a square on the x-axis
    const mx = plot.px(midOf(I));
    ctx.save();
    ctx.fillStyle = p.curve2;
    ctx.fillRect(mx - 4, plot.py(0) - 4, 8, 8);
    ctx.restore();

    // the last intervals as nested bars along the bottom of the box
    ctx.save();
    const from = Math.max(0, Is.length - 7);
    Is.slice(from).forEach((J, j) => {
      const last = from + j === Is.length - 1;
      const yb = box.y + box.h - 6 - j * 5;
      ctx.strokeStyle = last ? p.delta : p.ink3;
      ctx.lineWidth = last ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(plot.px(J.lo), yb);
      ctx.lineTo(Math.max(plot.px(J.hi), plot.px(J.lo) + 1), yb);
      ctx.stroke();
    });
    ctx.restore();
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.5, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      move(0);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      move(1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      ruleStep();
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      undo();
    }
  };

  const offered = props.presets ?? [];
  const full = s.path.length >= K_MAX;
  const [L, R] = halves(I);
  const rows = Is.map((J, k) => ({ k, J })).slice(-6);
  const cell = { padding: '2px 8px', textAlign: 'right' as const, borderBottom: '1px solid var(--rule)' };
  return (
    <SimShell
      fig={props.id}
      label={`איור חי: הגרף של ${heading(s.preset)}, הקו האופקי ${iso(`y = ${num(s.y)}`)}, והקטע הנוכחי ${iv(I)} אחרי ${n} חציות, צבוע כפס אנכי. בקצה שבו f − y אי-שלילית יש נקודה מלאה, ובקצה שבו היא שלילית טבעת חלולה. ${verdict()} במקלדת: Enter צעד חציה, חץ שמאלה החצי השמאלי, חץ ימינה החצי הימני, מחיקה חוזרת צעד.`}
      canvasRef={canvasRef}
      aspect={1.5}
      live={live}
      tasks={tasks}
      onKeyDown={onKeyDown}
      onReset={() => {
        setS(fresh(props));
        setLive('האיור אופס.');
      }}
      readout={
        <>
          <span data-readout="fn">
            <b class="q">{iso(P.formula)}</b> על <b class="q">{iso(P.domain)}</b>, ערך המטרה <b class="q">{iso(`y = ${num(s.y)}`)}</b>
          </span>
          <span data-readout="interval">
            אחרי <b class="q">{n}</b> חציות הקטע <b class="q">{iv(I)}</b>, האמצע <b class="q">{num(midOf(I))}</b>
          </span>
          <span data-readout="bound">
            חסם השגיאה ⁦(b − a)/2ⁿ⁩: <b class="q">{bnd(bound)}</b>
            {bound < TOL ? ' (קטן מ-⁦0.001⁩)' : ''}
          </span>
          <span data-readout="signs">
            ⁦f(aₙ) − y⁩ <b class="q">{gLo < 0 ? 'שלילי' : gLo > 0 ? 'חיובי' : 'אפס'}</b>, ⁦f(bₙ) − y⁩{' '}
            <b class="q">{gHi < 0 ? 'שלילי' : gHi > 0 ? 'חיובי' : 'אפס'}</b>
          </span>
          <span data-readout="verdict">{verdict()}</span>
          <div style={{ width: '100%', overflowX: 'auto' }}>
            <table data-readout="table" dir="ltr" style={{ borderCollapse: 'collapse', fontVariantNumeric: 'tabular-nums', fontSize: '0.8rem' }}>
              <thead>
                <tr>
                  <th style={cell}>n</th>
                  <th style={cell}>aₙ</th>
                  <th style={cell}>bₙ</th>
                  <th style={cell}>אמצע</th>
                  <th style={cell}>חסם</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ k, J }) => (
                  <tr key={k}>
                    <td style={cell}>{k}</td>
                    <td style={cell}>{num(J.lo)}</td>
                    <td style={cell}>{num(J.hi)}</td>
                    <td style={cell}>{num(midOf(J))}</td>
                    <td style={cell}>{bnd(lengthOf(J))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
          <div class="group" role="group" aria-label="חציה">
            <button type="button" class="toggle" data-action="step" onClick={ruleStep} disabled={full}>
              צעד חציה
            </button>
            <button type="button" class="toggle" data-action="left" onClick={() => move(0)} disabled={full}>
              שמרו את החצי השמאלי {iv(L)}
            </button>
            <button type="button" class="toggle" data-action="right" onClick={() => move(1)} disabled={full}>
              שמרו את החצי הימני {iv(R)}
            </button>
            <button type="button" class="toggle" data-action="undo" onClick={undo} disabled={s.path.length === 0}>
              חזרה צעד אחד
            </button>
          </div>
          {!s.rationals && (
            <Slider label="ערך המטרה y" value={s.y} min={P.target[0]} max={P.target[1]} step={0.05} format={num} onChange={setY} />
          )}
          {P.rationals && (
            <div class="group">
              <Toggle label="רק רציונליים" on={s.rationals} onChange={setRationals} />
            </div>
          )}
        </>
      }
    />
  );
}
