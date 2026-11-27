/**
 * TailSup: lesson 6.1's figure, the tails of a sequence and its lim sup / lim inf (הגדרה 6.1.3, משפט 6.1.6). The terms
 * aₙ, n = 1 … N, are points over n. A tail start n₀ (vertical line) splits them: the terms before it are faded, the
 * tail {a_k : k ≥ n₀} is drawn in full. The tail's supremum s_{n₀} and infimum i_{n₀} are horizontal lines (--eps,
 * solid and dashed) from n₀ to the right; the staircases n ↦ sₙ and n ↦ iₙ run across the window, thin; lim sup and
 * lim inf are horizontal lines (--limit, solid and dashed). A value sₙ = ∞ is an arrow at the top edge labelled ∞,
 * never a clipped line, and a term above the window is a chevron at the top edge. An ε slider draws the band
 * (L − ε, L + ε) around L = lim sup; terms above L + ε are hollow (--point-out), the others filled (--curve): shape and
 * colour.
 *
 * Every sₙ and iₙ is a closed form of the preset (src/math/limsup.ts), never a maximum over the window: the window is
 * finite and sₙ is a supremum over infinitely many terms. The caption must say so.
 *
 * Use:   <Spread figure={TailSup} figureProps={{ preset: 'alt', presets: ['alt', 'sin3', 'pow', 'recip', 'alt-shift',
 *                                                'alt-frac'], N: 30, n0: 1, eps: 0.1, tasks: ['tail-sup', 'finite-above',
 *                                                'sup-vs-limsup'] }}>
 *        <Step fig="fig-6-1a" set={{ preset: 'alt', n0: 3, eps: 0.1, band: false }}>
 *
 * PROPS (all optional except `id`, which the .astro wrapper takes from the Spread)
 *   preset    'alt' ((−1)ⁿ(1 + 1/n)) | 'sin3' (sin(nπ/3)) | 'pow' (n^((−1)ⁿ)) | 'recip' (1/n) | 'alt-shift'
 *             ((−1)ⁿ − 1/n) | 'alt-frac' ((−1)ⁿ n/(n + 1) + 1/n). Default 'alt'.
 *   presets   the presets offered as chips (none or one: no chips).
 *   N         the number of terms drawn, 10 … 60. Default 30.
 *   n0        the tail start, 1 … N. Default 1.
 *   eps       ε, snapped to the ladder 0.5, 0.3, 0.2, 0.1, 0.05, 0.02, 0.01. Default 0.1.
 *   band      draw the ε-band around lim sup (and the hollow terms above it). Default true.
 *   tasks     task ids below.
 * STEP KEYS  preset, N, n0, eps, band (as the props). A step never ticks a task.
 * CONTROLS, in this order: preset chips, [n₀] [N] [ε] (range inputs, dir="ltr"; ε by ladder index 0.5 → 0 …
 *   0.01 → 6), the toggle "רצועה ברוחב ε". Keyboard on the canvas: ← → move n₀. Reset "איפוס" restores the props' state.
 *   Readouts carry data-readout = "formula" | "tail" | "limits" | "band"; inside "tail", [data-s] and [data-i] hold
 *   the exact text of s_{n₀} and i_{n₀} ("5/4", "√3/2", "∞"); inside "band", [data-last] holds the last place above
 *   L + ε ("8", or "אין").
 * TASKS (ticked only by the learner's own move of n₀ or of the preset, never by a text step and never in the exact
 *        state the last text step produced)
 *   tail-sup        preset alt, the learner moved n₀ to 3: the readout shows s₃ = 5/4.
 *   finite-above    ε ≤ 0.1, a preset with a finite lim sup and at least one term above L + ε, and the learner moved
 *                   n₀ past the last such term (computed exactly by `lastAbove`).
 *   sup-vs-limsup   preset recip, n₀ = 1 after the learner's own choice of the preset or of n₀: s₁ = 1 beside the
 *                   lim sup 0.
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import { EPS_LADDER, PRESETS, aboveIn, epsValue, lastAbove, type TailId } from '~/math/limsup';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo } from './core/canvas';
import { withAlpha } from './core/ink';
import { drawAxes, insetBox, makePlot } from './core/plot';
import SimShell, { Toggle, type TaskDef } from './core/SimShell';

const TASK_LABEL: Record<string, string> = {
  'tail-sup': 'בסדרה ⁦(−1)ⁿ(1 + 1/n)⁩, הזיזו בעצמכם את תחילת הזנב ל-⁦n₀ = 3⁩, וקראו את הסופרמום של הזנב.',
  'finite-above': 'עם ⁦ε ≤ 0.1⁩, בסדרה שיש לה איברים מעל ⁦lim sup + ε⁩, הזיזו את ⁦n₀⁩ אל מעבר לאיבר האחרון שמעל הרצועה.',
  'sup-vs-limsup': 'פתחו את הסדרה ⁦1/n⁩ עם ⁦n₀ = 1⁩, והשוו את ⁦s₁⁩ לגבול העליון.',
};

const N_MIN = 10;
const N_MAX = 60;
const IDS = Object.keys(PRESETS) as TailId[];
const isId = (v: unknown): v is TailId => typeof v === 'string' && (IDS as string[]).includes(v);

interface State {
  preset: TailId;
  N: number;
  n0: number;
  /** index into EPS_LADDER */
  ei: number;
  band: boolean;
}

export interface TailSupProps {
  id: string;
  preset?: TailId;
  presets?: TailId[];
  N?: number;
  n0?: number;
  eps?: number;
  band?: boolean;
  tasks?: string[];
}

const clampInt = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)));
/** the ladder index of the ε closest to v */
const epsIndex = (v: number) => {
  let best = 0;
  EPS_LADDER.forEach((e, i) => {
    if (Math.abs(epsValue(e) - v) < Math.abs(epsValue(EPS_LADDER[best]) - v)) best = i;
  });
  return best;
};

function fresh(p: TailSupProps): State {
  const N = clampInt(p.N ?? 30, N_MIN, N_MAX);
  return {
    preset: isId(p.preset) ? p.preset : 'alt',
    N,
    n0: clampInt(p.n0 ?? 1, 1, N),
    ei: epsIndex(p.eps ?? 0.1),
    band: p.band ?? true,
  };
}

function applyStep(prev: State, st: StepState): State {
  const next = { ...prev };
  if (isId(st.preset)) next.preset = st.preset;
  if (typeof st.N === 'number') next.N = clampInt(st.N, N_MIN, N_MAX);
  if (typeof st.n0 === 'number') next.n0 = st.n0;
  if (typeof st.eps === 'number') next.ei = epsIndex(st.eps);
  if (typeof st.band === 'boolean') next.band = st.band;
  next.n0 = clampInt(next.n0, 1, next.N);
  return next;
}

const keyOf = (s: State) => `${s.preset}|${s.N}|${s.n0}|${s.ei}|${s.band}`;
const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sub = (k: number) => String(k).split('').map((d) => SUB[Number(d)]).join('');
const epsText = (i: number) => String(epsValue(EPS_LADDER[i]));
/** LTR-isolated text (LRI … PDI) for formulas inside Hebrew */
const ltr = (t: string) => `⁦${t}⁩`;

/** A slider whose label has a line of its own (the shared Slider squeezes the range input at 390 px). */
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
        aria-valuetext={p.format(p.value)}
        onInput={(e) => p.onChange(Number((e.target as HTMLInputElement).value))}
      />
      <output class="q">{p.format(p.value)}</output>
    </label>
  );
}

export default function TailSup(props: TailSupProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const stepKey = useRef<string | null>(null);

  const p = PRESETS[s.preset];
  const eps = EPS_LADDER[s.ei];
  const finite = Number.isFinite(p.limsup);
  const last = lastAbove(s.preset, eps);
  const hollow = new Set(s.band ? aboveIn(s.preset, eps, s.N) : []);

  /** The student's own change: the only path that can tick a task (see the header). */
  const userSet = (patch: Partial<State>) => {
    const next = { ...s, ...patch };
    next.n0 = clampInt(next.n0, 1, next.N);
    setS(next);
    if (keyOf(next) === stepKey.current) return;
    const has = (t: string) => props.tasks?.includes(t);
    const movedN0 = 'n0' in patch && patch.n0 !== s.n0;
    const q = PRESETS[next.preset];
    const e = EPS_LADDER[next.ei];
    if (has('tail-sup') && movedN0 && next.preset === 'alt' && next.n0 === 3) markTask(`${props.id}:tail-sup`);
    const l = lastAbove(next.preset, e);
    if (has('finite-above') && movedN0 && Number.isFinite(q.limsup) && epsValue(e) <= 0.1 && l !== null && l >= 1 && next.n0 > l) {
      markTask(`${props.id}:finite-above`);
    }
    if (has('sup-vs-limsup') && (movedN0 || 'preset' in patch) && next.preset === 'recip' && next.n0 === 1) markTask(`${props.id}:sup-vs-limsup`);
  };

  const pickPreset = (id: TailId) => {
    if (id === s.preset) return;
    userSet({ preset: id, n0: 1 });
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

  const sText = p.supText(s.n0);
  const iText = p.infText(s.n0);
  const n0s = sub(s.n0);
  const lastText = last === null || last === 0 ? 'אין' : String(last);
  const bandText = !finite
    ? `הגבול העליון הוא ∞: אין רצועה סביבו, וכל ${ltr('sₙ = ∞')}.`
    : last === 0
      ? `עם ${ltr(`ε = ${epsText(s.ei)}`)} אין אף איבר מעל ${ltr(`lim sup + ε = ${p.limsupText} + ${epsText(s.ei)}`)}.`
      : `עם ${ltr(`ε = ${epsText(s.ei)}`)} האיבר האחרון מעל ${ltr(`lim sup + ε`)} הוא במקום ${ltr(`n = ${last}`)}; אחריו אף איבר אינו מעל הקצה העליון של הרצועה.`;

  useEffect(() => {
    const id = setTimeout(() => {
      setLive(
        [
          `${p.formula}.`,
          `הזנב מ-${ltr(`n₀ = ${s.n0}`)}: ${ltr(`s${n0s} = ${sText}`)}, ${ltr(`i${n0s} = ${iText}`)}.`,
          `${ltr(`lim sup = ${p.limsupText}`)}, ${ltr(`lim inf = ${p.liminfText}`)}.`,
          s.band ? bandText : '',
        ].join(' '),
      );
    }, 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx, view, palette: c }: FrameInfo) => {
    const narrow = view.w < 420;
    const box = insetBox({ x: 0, y: 0, w: view.w, h: view.h }, { l: narrow ? 40 : 50, r: narrow ? 46 : 60, t: 22, b: 44 });
    const [yLo, yHi] = p.y;
    const plot = makePlot(box, { min: 0, max: s.N + 1, label: 'n' }, { min: yLo, max: yHi, label: 'aₙ' });
    const { px, py } = plot;
    const top = box.y;
    const inView = (v: number) => v <= yHi && v >= yLo;

    // the ε-band around lim sup
    if (s.band && finite) {
      const L = p.limsup;
      const e = epsValue(eps);
      const yt = py(Math.min(yHi, L + e));
      const yb = py(Math.max(yLo, L - e));
      ctx.save();
      ctx.fillStyle = c.epsBand;
      ctx.fillRect(box.x, yt, box.w, yb - yt);
      ctx.restore();
    }
    // the tail: everything from n₀ on, lightly shaded, behind the axes
    const xTail = px(s.n0 - 0.5);
    ctx.save();
    ctx.fillStyle = withAlpha(c.ink3, 0.07);
    ctx.fillRect(xTail, box.y, box.x + box.w - xTail, box.h);
    ctx.restore();

    drawAxes(ctx, plot, c);

    const xEnd = box.x + box.w;
    const hline = (v: number, x0: number, color: string, width: number, dash: number[]) => {
      if (!inView(v)) return;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(x0, py(v));
      ctx.lineTo(xEnd, py(v));
      ctx.stroke();
      ctx.restore();
    };
    const label = (text: string, v: number, color: string, dy = 0) => {
      if (!inView(v)) return;
      ctx.save();
      ctx.font = `600 11px ${c.fontUi}`;
      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = color;
      ctx.fillText(text, xEnd + 4, py(v) + dy);
      ctx.restore();
    };
    /** an up arrow at the top edge, for a value ∞ or a term above the window */
    const upArrow = (x: number, color: string, big: boolean) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = big ? 2.4 : 1.4;
      const h = big ? 16 : 7;
      const w = big ? 6 : 3.5;
      ctx.beginPath();
      ctx.moveTo(x, top + h);
      ctx.lineTo(x, top + 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, top - 3);
      ctx.lineTo(x - w, top + 4);
      ctx.lineTo(x + w, top + 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    // lim sup (solid) and lim inf (dashed)
    hline(p.limsup, box.x, c.limit, 2, []);
    hline(p.liminf, box.x, c.limit, 2, [7, 4]);
    // the staircases n ↦ sₙ (thin solid) and n ↦ iₙ (thin dashed)
    ctx.save();
    ctx.strokeStyle = withAlpha(c.eps, 0.6);
    ctx.lineWidth = 1.3;
    for (let n = 1; n <= s.N; n++) {
      const sv = p.sup(n);
      if (Number.isFinite(sv)) {
        if (inView(sv)) {
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.moveTo(px(n - 0.5), py(sv));
          ctx.lineTo(px(n + 0.5), py(sv));
          ctx.stroke();
        }
      } else upArrow(px(n), withAlpha(c.eps, 0.6), false);
      const iv = p.inf(n);
      if (inView(iv)) {
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(px(n - 0.5), py(iv));
        ctx.lineTo(px(n + 0.5), py(iv));
        ctx.stroke();
      }
    }
    ctx.restore();

    // the tail start
    ctx.save();
    ctx.strokeStyle = c.ink2;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(xTail, box.y);
    ctx.lineTo(xTail, box.y + box.h);
    ctx.stroke();
    ctx.font = `600 12px ${c.fontUi}`;
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = c.ink;
    ctx.fillText(`n₀ = ${s.n0}`, xTail, box.y - 4);
    ctx.restore();

    // the tail's sup (solid) and inf (dashed), from n₀ on
    const sv = p.sup(s.n0);
    if (Number.isFinite(sv)) hline(sv, xTail, c.eps, 2.6, []);
    else upArrow(px(s.n0), c.eps, true);
    hline(p.inf(s.n0), xTail, c.eps, 2.6, [8, 4]);

    // the terms: hollow above lim sup + ε, filled otherwise; faded before n₀; a chevron at the top when above the window
    const r = Math.max(2.4, Math.min(4.6, (box.w / s.N) * 0.28));
    for (let n = 1; n <= s.N; n++) {
      const v = p.a(n);
      const x = px(n);
      ctx.save();
      ctx.globalAlpha = n < s.n0 ? 0.4 : 1;
      if (v > yHi) {
        upArrow(x, c.curve, false);
        ctx.restore();
        continue;
      }
      const y = py(v);
      if (hollow.has(n)) {
        ctx.fillStyle = c.paper;
        ctx.strokeStyle = c.pointOut;
        ctx.lineWidth = Math.max(1.4, r * 0.45);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = c.curve;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.restore();
    }

    // labels at the right edge; when two values coincide (1/n: lim sup = lim inf = 0) they are stacked
    const same = p.limsup === p.liminf;
    if (Number.isFinite(sv)) label(`s${n0s}`, sv, c.eps, -7);
    else {
      ctx.save();
      ctx.font = `700 13px ${c.fontUi}`;
      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = c.eps;
      ctx.fillText(`s${n0s} = ∞`, px(s.n0) + 9, top + 2);
      ctx.restore();
    }
    label(`i${n0s}`, p.inf(s.n0), c.eps, 7);
    if (finite) label('lim sup', p.limsup, c.limit, same ? -7 : 7);
    label('lim inf', p.liminf, c.limit, same ? 7 : -7);
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.5, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      userSet({ n0: Math.min(s.N, s.n0 + 1) });
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      userSet({ n0: Math.max(1, s.n0 - 1) });
    }
  };

  const offered = props.presets ?? [];
  return (
    <SimShell
      fig={props.id}
      label={`איור חי: איברי הסדרה ${p.formula} כנקודות מעל n, עד n = ${s.N}. הזנב מתחיל ב-n₀ = ${s.n0}; הסופרמום שלו s${n0s} = ${sText} והאינפימום i${n0s} = ${iText} הם קווים אופקיים מ-n₀ ימינה, והמדרגות של sₙ ושל iₙ לאורך כל החלון. הגבול העליון ${p.limsupText} והגבול התחתון ${p.liminfText} הם קווים ירוקים, רציף ומקווקו.${s.band && finite ? ` רצועה ברוחב ε = ${epsText(s.ei)} סביב הגבול העליון; איבר מעליה חלול.` : ''} במקלדת: חץ ימינה ושמאלה מזיזים את n₀.`}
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
          <span data-readout="formula">
            <b class="q">{ltr(p.formula)}</b>
          </span>
          <span data-readout="tail">
            הזנב מ-<b class="q">{ltr(`n₀ = ${s.n0}`)}</b>: <b class="q">{ltr(`s${n0s} = `)}<span data-s>{ltr(sText)}</span></b>
            {p.supAttained ? ' (איבר של הזנב)' : Number.isFinite(p.sup(s.n0)) ? ' (אף איבר אינו שווה לו)' : ''},{' '}
            <b class="q">{ltr(`i${n0s} = `)}<span data-i>{ltr(iText)}</span></b>
            {p.infAttained ? ' (איבר של הזנב)' : ' (אף איבר אינו שווה לו)'}
          </span>
          <span data-readout="limits">
            <b class="q">{ltr(`lim sup = ${p.limsupText}`)}</b>, <b class="q">{ltr(`lim inf = ${p.liminfText}`)}</b>
          </span>
          {s.band && (
            <span data-readout="band">
              {!finite || last === 0 ? (
                <>
                  {bandText}
                  <span data-last hidden>אין</span>
                </>
              ) : (
                <>
                  עם <b class="q">{ltr(`ε = ${epsText(s.ei)}`)}</b> האיבר האחרון מעל <b class="q">{ltr('lim sup + ε')}</b> הוא במקום{' '}
                  <b class="q">
                    {ltr('n = ')}
                    <span data-last>{lastText}</span>
                  </b>
                  ; אחריו אף איבר אינו מעל הקצה העליון של הרצועה.
                </>
              )}
            </span>
          )}
        </>
      }
      controls={
        <>
          {offered.length > 1 && (
            <div class="group" role="group" aria-label="הסדרה">
              {offered.map((id) => (
                <Toggle key={id} label={PRESETS[id].name} on={s.preset === id} onChange={() => pickPreset(id)} />
              ))}
            </div>
          )}
          <WideSlider label="n₀: המקום שבו מתחיל הזנב" value={s.n0} min={1} max={s.N} step={1} format={(v) => String(v)} onChange={(v) => userSet({ n0: Math.round(v) })} />
          <WideSlider label="N: כמה איברים מצוירים" value={s.N} min={N_MIN} max={N_MAX} step={1} format={(v) => String(v)} onChange={(v) => userSet({ N: Math.round(v) })} />
          <WideSlider label="ε: רוחב הרצועה סביב הגבול העליון" value={s.ei} min={0} max={EPS_LADDER.length - 1} step={1} format={(v) => epsText(Math.round(v))} onChange={(v) => userSet({ ei: Math.round(v) })} />
          <div class="group">
            <Toggle label="רצועה ברוחב ε" on={s.band} onChange={(on) => userSet({ band: on })} />
          </div>
        </>
      }
    />
  );
}
