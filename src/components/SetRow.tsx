import { useRef, useState } from 'react';
import { Icon } from './Icon';
import { NumberStepper } from './NumberStepper';

interface Props {
  idBase: string;
  setNumber: number;
  weight: number | null;
  reps: number;
  completed: boolean;
  /** Ista serija na zadnjem treningu te vaje. */
  previous?: { weight: number; reps: number } | null;
  unit: string;
  /** Enota ponovitev: »pon.« ali »s« (vaje na čas). */
  repsUnit?: string;
  weightStep: number;
  onWeight: (v: number | null) => void;
  onReps: (v: number) => void;
  onToggle: () => void;
  onDelete: () => void;
}

const SWIPE_DELETE = 96;

const fmt = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');

/** Primerjava z zadnjim treningom: bolje, enako ali slabše (teža pred ponovitvami). */
function compare(w: number | null, r: number, prev: { weight: number; reps: number }): 1 | 0 | -1 {
  const cw = w ?? 0;
  if (cw !== prev.weight) return cw > prev.weight ? 1 : -1;
  return r === prev.reps ? 0 : r > prev.reps ? 1 : -1;
}

/** Ena serija: teža, ponovitve, kljukica. Poteg levo izbriše serijo. */
export function SetRow(p: Props) {
  const [dx, setDx] = useState(0);
  const start = useRef<{ x: number; y: number; active: boolean } | null>(null);

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('input,button')) return;
    start.current = { x: e.clientX, y: e.clientY, active: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const s = start.current;
    if (!s) return;
    const mx = e.clientX - s.x;
    if (!s.active && Math.abs(mx) > 12 && Math.abs(mx) > Math.abs(e.clientY - s.y)) s.active = true;
    if (s.active) setDx(Math.min(0, mx));
  };
  const onPointerUp = () => {
    if (dx < -SWIPE_DELETE) p.onDelete();
    setDx(0);
    start.current = null;
  };

  return (
    <div className="relative overflow-hidden rounded-xl">
      {dx < 0 && (
        <div className="absolute inset-0 flex items-center justify-end bg-bad pr-5 text-sm font-semibold text-white" aria-hidden>
          <Icon name="trash" size={18} className="mr-2" /> Izbriši
        </div>
      )}
      <div
        className={`relative grid touch-pan-y grid-cols-[24px_minmax(0,1fr)_56px] items-stretch gap-2 p-1.5 pl-1 md:grid-cols-[28px_minmax(0,1fr)_minmax(0,1fr)_56px] ${
          p.completed ? 'bg-surface bg-[linear-gradient(rgb(var(--ok)/0.12),rgb(var(--ok)/0.12))]' : 'bg-surface'
        }`}
        style={{ transform: `translateX(${dx}px)`, transition: start.current?.active ? 'none' : 'transform .2s' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <span className="num self-center text-center text-xl font-semibold text-muted">{p.setNumber}</span>
        <div className="grid min-w-0 gap-1.5 md:contents">
        <PrevLine prev={p.previous} weight={p.weight} reps={p.reps} unit={p.unit} repsUnit={p.repsUnit ?? 'pon.'} />
        {p.repsUnit !== 's' && (
        <NumberStepper
          id={`${p.idBase}-w`}
          label={`Teža, serija ${p.setNumber}`}
          value={p.weight}
          step={p.weightStep}
          decimals
          unit={p.unit}
          placeholder="teža"
          onChange={p.onWeight}
        />
        )}
        <NumberStepper
          id={`${p.idBase}-r`}
          label={`Ponovitve, serija ${p.setNumber}`}
          value={p.reps}
          step={p.repsUnit === 's' ? 5 : 1}
          unit={p.repsUnit ?? 'pon.'}
          onChange={(v) => p.onReps(v ?? 0)}
        />
        </div>
        <button
          type="button"
          aria-pressed={p.completed}
          aria-label={p.completed ? `Serija ${p.setNumber} opravljena, prekliči` : `Potrdi serijo ${p.setNumber}`}
          onClick={p.onToggle}
          className={`flex min-h-[52px] w-14 items-center justify-center rounded-xl border-2 transition-colors ${
            p.completed ? 'border-ok bg-ok text-bg' : 'border-line text-muted active:border-accent'
          }`}
        >
          <Icon name="check" size={26} />
        </button>
      </div>
    </div>
  );
}

function PrevLine({
  prev,
  weight,
  reps,
  unit,
  repsUnit,
}: {
  prev?: { weight: number; reps: number } | null;
  weight: number | null;
  reps: number;
  unit: string;
  repsUnit: string;
}) {
  if (prev === undefined) return null; // vaja še ni bila opravljena
  if (!prev) {
    return <p className="-mb-0.5 px-1 text-xs text-muted md:col-span-2 md:-mb-1">Zadnjič: brez te serije</p>;
  }
  const c = compare(weight, reps, prev);
  return (
    <p className="-mb-0.5 flex items-baseline gap-1.5 px-1 text-xs text-muted md:order-first md:col-span-2 md:-mb-1">
      <span>Zadnjič:</span>
      <span className="num text-sm font-semibold text-fg/80">
        {prev.weight > 0 ? `${fmt(prev.weight)} ${unit} × ${prev.reps}${repsUnit === 's' ? ' s' : ''}` : `${prev.reps} ${repsUnit}`}
      </span>
      <span
        className={c > 0 ? 'text-ok' : c < 0 ? 'text-warn' : ''}
        aria-label={c > 0 ? 'več kot zadnjič' : c < 0 ? 'manj kot zadnjič' : 'enako kot zadnjič'}
      >
        {c > 0 ? '▲ več' : c < 0 ? '▼ manj' : '= enako'}
      </span>
    </p>
  );
}
