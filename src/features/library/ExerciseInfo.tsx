import { ExerciseImages } from '../../components/ExerciseImages';
import { FavoriteButton } from '../../components/FavoriteButton';
import { MuscleMap } from '../../components/MuscleMap';
import { requirementsOf } from '../../domain/generator';
import type { Exercise } from '../../domain/types';
import { label } from '../../i18n';

/** Opis izvedbe in podatki o vaji (za list ali podrobnosti). */
export function ExerciseInfo({ ex, exById }: { ex: Exercise; exById: Record<string, Exercise> }) {
  return (
    <div className="grid gap-4">
      <ExerciseImages ex={ex} />
      <FavoriteButton exerciseId={ex.id} name={ex.name} wide />
      <div className="rounded-xl bg-bg/60 p-3">
        <h3 className="eyebrow mb-2">Delujoče mišice</h3>
        <MuscleMap primary={ex.primaryMuscle} secondary={ex.secondaryMuscles} />
      </div>
      <dl className="grid grid-cols-3 gap-2 text-sm">
        {[
          ['Oprema', label('equipment', ex.equipment)],
          ['Tip', label('type', ex.type)],
          ['Vzorec', label('pattern', ex.pattern)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-raised p-3">
            <dt className="eyebrow">{k}</dt>
            <dd className="mt-1 font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      <div>
        <h3 className="eyebrow mb-1">Izvedba</h3>
        <p className="max-w-[65ch] leading-relaxed">{ex.instructions}</p>
      </div>
      {requirementsOf(ex).length > 0 && (
        <p className="text-sm">
          <span className="text-muted">Potrebuješ: </span>
          {requirementsOf(ex)
            .map((group) => group.map((g) => label('gear', g).toLowerCase()).join(' ali '))
            .join(' + ')}
        </p>
      )}
      {ex.avoidFor.length > 0 && (
        <p className="text-sm text-muted">
          Ni predlagana pri težavah: {ex.avoidFor.map((l) => label('limitation', l).toLowerCase()).join(', ')}.
        </p>
      )}
      {ex.alternatives.length > 0 && (
        <div>
          <h3 className="eyebrow mb-1">Zamenjave</h3>
          <p className="text-sm text-muted">{ex.alternatives.map((id) => exById[id]?.name ?? id).join(' · ')}</p>
        </div>
      )}
    </div>
  );
}
