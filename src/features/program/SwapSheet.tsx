import { ExerciseThumb } from '../../components/ExerciseImages';
import { Icon } from '../../components/Icon';
import { Sheet } from '../../components/Sheet';
import { findAlternatives } from '../../domain/generator';
import type { Exercise, ProfileInput } from '../../domain/types';
import { label } from '../../i18n';
import { useApp } from '../../store/app';

interface Props {
  exercise: Exercise;
  exercises: Exercise[];
  profile: ProfileInput;
  exclude?: string[];
  onPick: (id: string) => void;
  onClose: () => void;
  /** Ponudi odstranitev vaje (npr. iz dneva programa ali treninga). */
  onRemove?: () => void;
  /** Odpri izbiro med vsemi vajami. */
  onBrowse?: () => void;
}

/** Izbira zamenjave: vaje istega vzorca, ki ustrezajo opremi in omejitvam. */
export function SwapSheet({ exercise, exercises, profile, exclude, onPick, onClose, onRemove, onBrowse }: Props) {
  const favorites = useApp((s) => s.profile?.favorites) ?? [];
  const alts = findAlternatives(exercise, exercises, profile, exclude, favorites);
  return (
    <Sheet title={`Zamenjaj: ${exercise.name}`} onClose={onClose}>
      {alts.length === 0 ? (
        <p className="text-muted">Za to opremo in omejitve ni druge vaje z enakim gibom.</p>
      ) : (
        <ul className="grid gap-2">
          {alts.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                className="card flex min-h-[60px] w-full items-center gap-3 bg-raised p-3 text-left active:bg-line"
                onClick={() => onPick(a.id)}
              >
                <ExerciseThumb ex={a} size={44} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 font-semibold">
                    {favorites.includes(a.id) && <Icon name="star" size={16} filled className="shrink-0 text-accent" />}
                    <span className="truncate">{a.name}</span>
                  </span>
                  <span className="text-sm text-muted">
                    {label('equipment', a.equipment)} · {label('muscle', a.primaryMuscle)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {(onBrowse || onRemove) && (
        <div className="mt-4 grid gap-2">
          {onBrowse && (
            <button type="button" className="btn-ghost w-full" onClick={onBrowse}>
              <Icon name="star" size={18} /> Izberi med priljubljenimi ali vsemi vajami
            </button>
          )}
          {onRemove && (
            <button type="button" className="btn-quiet w-full text-bad" onClick={onRemove}>
              <Icon name="trash" size={18} /> Odstrani vajo
            </button>
          )}
        </div>
      )}
    </Sheet>
  );
}
