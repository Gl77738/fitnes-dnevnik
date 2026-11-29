import { useRef } from 'react';
import { ExerciseThumb } from '../../components/ExerciseImages';
import { Icon } from '../../components/Icon';
import { SetRow } from '../../components/SetRow';
import type { Exercise } from '../../domain/types';
import { label } from '../../i18n';
import { fmtDate, fmtNum, fmtRest } from '../../lib/format';
import { useWorkout, type Entry } from '../../store/workout';

interface Props {
  entry: Entry;
  ex: Exercise | undefined;
  unit: 'kg' | 'lb';
  onSwap: () => void;
  onInfo: () => void;
}

const LONG_PRESS_MS = 550;

export function ExerciseBlock({ entry, ex, unit, onSwap, onInfo }: Props) {
  const { updateSet, toggleSet, addSet, removeSet } = useWorkout();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressed = useRef(false);
  const weightStep = unit === 'lb' ? 5 : 2.5;
  const done = entry.sets.filter((s) => s.completed).length;
  const p = entry.planned ?? entry.target;
  const sug = entry.suggestion;

  const pressStart = () => {
    longPressed.current = false;
    timer.current = setTimeout(() => {
      longPressed.current = true;
      try {
        navigator.vibrate?.(20);
      } catch {
        /* ni podprto */
      }
      onSwap();
    }, LONG_PRESS_MS);
  };
  const pressEnd = () => timer.current && clearTimeout(timer.current);

  const prev = entry.previous?.filter((s) => s.completed);

  return (
    <section className="card min-w-0 p-3" aria-label={ex?.name}>
      <div className="flex items-start gap-1">
        <button type="button" className="mt-1 shrink-0" aria-label={`Opis in slike: ${ex?.name ?? ''}`} onClick={onInfo}>
          <ExerciseThumb ex={ex} size={52} />
        </button>
        <button
          type="button"
          className="min-w-0 flex-1 select-none py-1 pl-2 text-left"
          onPointerDown={pressStart}
          onPointerUp={pressEnd}
          onPointerLeave={pressEnd}
          onPointerCancel={pressEnd}
          onContextMenu={(e) => e.preventDefault()}
          onClick={() => !longPressed.current && onInfo()}
        >
          <span className="flex min-w-0 items-center gap-2">
            <span className="heading line-clamp-2 min-w-0 text-[22px] leading-tight">{ex?.name ?? entry.exerciseId}</span>
            {done > 0 && done >= entry.sets.length && <Icon name="check" size={20} className="shrink-0 text-ok" />}
          </span>
          <span className="block text-sm text-muted">
            {p ? `${entry.sets.length} × ${p.repMin}–${p.repMax}${ex?.timed ? ' s' : ''}` : ''}
            {!entry.planned ? ' · dodatna' : ''}
            {entry.planned?.note && <span className="block text-xs text-accent/90">{entry.planned.note}</span>}
            {p ? ` · počitek ${fmtRest(p.restSec)}` : ''}
            {ex ? ` · ${label('muscle', ex.primaryMuscle)}` : ''}
          </span>
        </button>
        <button type="button" className="btn-quiet shrink-0 px-2" aria-label="Zamenjaj vajo" onClick={onSwap}>
          <Icon name="swap" size={20} />
        </button>
      </div>

      <div className="mx-1 mb-2 mt-1 grid gap-0.5 text-sm">
        <p>
          <span className="text-muted">Prejšnjič{entry.previousDate ? ` (${fmtDate(entry.previousDate)})` : ''}: </span>
          {prev && prev.length > 0 ? (
            <span className="num text-base font-semibold">
              {prev[0].weight > 0 ? `${fmtNum(prev[0].weight, 2)} ${unit} × ` : ''}
              {prev.map((s) => s.reps).join(' · ')}
              {ex?.timed ? ' s' : ''}
            </span>
          ) : (
            <span className="text-muted">še ni podatkov</span>
          )}
        </p>
        <p className={sug.reason === 'increase' ? 'text-ok' : sug.reason === 'decrease' ? 'text-warn' : 'text-muted'}>
          {ex?.timed && sug.reason === 'first' ? 'Prvič: zadrži, kolikor zmoreš s pravilno držo' : label('reason', sug.reason)}
          {sug.weight !== null && sug.reason !== 'first' && sug.weight > 0 && (
            <span className="num ml-1 text-base font-semibold">
              → {fmtNum(sug.weight, 2)} {unit} × {sug.reps}
            </span>
          )}
        </p>
      </div>

      <div className="grid gap-1.5">
        {entry.sets.map((s, i) => (
          <SetRow
            key={s.id}
            idBase={s.id}
            setNumber={s.setNumber}
            weight={s.weight}
            reps={s.reps}
            completed={s.completed}
            previous={prev && prev.length > 0 ? (prev[i] ?? null) : undefined}
            unit={unit}
            repsUnit={ex?.timed ? 's' : 'pon.'}
            weightStep={weightStep}
            onWeight={(v) => updateSet(entry.key, i, { weight: v })}
            onReps={(v) => updateSet(entry.key, i, { reps: v })}
            onToggle={() => toggleSet(entry.key, i)}
            onDelete={() => removeSet(entry.key, i)}
          />
        ))}
      </div>
      <button type="button" className="btn-quiet mt-1 w-full" onClick={() => addSet(entry.key)}>
        <Icon name="plus" size={18} /> Dodaj serijo
      </button>
    </section>
  );
}
