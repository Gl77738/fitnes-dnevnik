import { ExerciseThumb } from '../../components/ExerciseImages';
import { Icon } from '../../components/Icon';
import type { Exercise } from '../../domain/types';
import { label } from '../../i18n';
import { fmtRest } from '../../lib/format';

export interface DayRow {
  key: string;
  exerciseId: string;
  sets: number;
  repMin: number;
  repMax: number;
  restSec: number;
  note?: string;
}

interface Props {
  title: string;
  subtitle?: string;
  rows: DayRow[];
  exById: Record<string, Exercise>;
  onSwap?: (row: DayRow) => void;
  onInfo?: (exerciseId: string) => void;
  onAdd?: () => void;
  highlight?: boolean;
}

/** Dan programa: vaje s serijami × ponovitvami. */
export function DayCard({ title, subtitle, rows, exById, onSwap, onInfo, onAdd, highlight }: Props) {
  return (
    <section className={`card overflow-hidden border ${highlight ? 'border-accent/60' : 'border-transparent'}`}>
      <header className="flex items-baseline justify-between gap-2 px-4 pb-2 pt-4">
        <h2 className="heading text-2xl">{title}</h2>
        {subtitle && <span className="text-sm text-muted">{subtitle}</span>}
      </header>
      <ol className="divide-y divide-line/60">
        {rows.map((r) => {
          const ex = exById[r.exerciseId];
          return (
            <li key={r.key} className="flex min-h-[64px] items-center gap-2 py-1 pl-3 pr-1">
              <button
                type="button"
                className="flex min-w-0 flex-1 items-center gap-3 py-1.5 text-left"
                onClick={() => onInfo?.(r.exerciseId)}
                disabled={!onInfo}
              >
                <ExerciseThumb ex={ex} size={44} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{ex?.name ?? r.exerciseId}</span>
                  <span className="block truncate text-sm text-muted">
                    {ex ? label('muscle', ex.primaryMuscle) : ''} · počitek {fmtRest(r.restSec)}
                  </span>
                  {r.note && <span className="block truncate text-xs text-accent/90">{r.note}</span>}
                </span>
              </button>
              <span className="num shrink-0 text-xl font-semibold">
                {r.sets}×{r.repMin}–{r.repMax}
                {ex?.timed && <span className="text-sm font-normal text-muted"> s</span>}
              </span>
              {onSwap && (
                <button
                  type="button"
                  className="btn-quiet shrink-0 px-2"
                  aria-label={`Zamenjaj ${ex?.name ?? ''}`}
                  onClick={() => onSwap(r)}
                >
                  <Icon name="swap" size={20} />
                </button>
              )}
            </li>
          );
        })}
      </ol>
      {onAdd && (
        <button type="button" className="btn-quiet w-full border-t border-line/60" onClick={onAdd}>
          <Icon name="plus" size={18} /> Dodaj vajo
        </button>
      )}
    </section>
  );
}
