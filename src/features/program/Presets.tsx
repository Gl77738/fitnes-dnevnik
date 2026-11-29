import { useNavigate } from 'react-router-dom';
import { ExerciseThumb } from '../../components/ExerciseImages';
import { Screen } from '../../components/Screen';
import { PRESETS } from '../../domain/presets';
import { useApp } from '../../store/app';

/** Pripravljeni programi, ki jih uporabnik izbere namesto generatorja. */
export function Presets() {
  const nav = useNavigate();
  const { exById, createPresetDraft, profile } = useApp();

  return (
    <Screen title="Pripravljeni programi" back bottom="none">
      <p className="text-muted">
        Izberi program, odpri predogled in ga sprejmi. Napredek spremljaš enako kot pri sestavljenem programu.
      </p>
      <ul className="mt-4 grid gap-4">
        {PRESETS.map((p) => (
          <li key={p.id} className="card overflow-hidden">
            <div className="p-4">
              <p className="eyebrow">
                {p.daysPerWeek} treningi na teden · {p.weeks} tednov · {p.level.toLowerCase()}
              </p>
              <h2 className="heading mt-1 text-[26px] leading-tight">{p.name}</h2>
              <p className="mt-1 text-sm text-muted">{p.summary}</p>
            </div>
            <ul className="divide-y divide-line/60 border-t border-line/60">
              {p.days.map((d) => (
                <li key={d.name} className="flex items-center gap-3 px-4 py-3">
                  <div className="flex -space-x-2">
                    {d.rows.slice(0, 3).map((r) => (
                      <span key={r[0]} className="rounded-lg ring-2 ring-surface">
                        <ExerciseThumb ex={exById[r[0]]} size={36} />
                      </span>
                    ))}
                  </div>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{d.name}</span>
                    <span className="block truncate text-sm text-muted">
                      {d.focus} · {d.rows.length} vaj
                    </span>
                  </span>
                </li>
              ))}
            </ul>
            <div className="border-t border-line/60 p-3">
              <button
                type="button"
                className="btn-primary w-full"
                onClick={() => createPresetDraft(p.id) && nav('/proposal')}
              >
                Predogled programa
              </button>
            </div>
          </li>
        ))}
      </ul>
      {profile && (
        <p className="mt-4 text-sm text-muted">
          Tvoj obstoječi program ostane v zgodovini. Teže, ki si jih že dvigoval pri istih vajah, se upoštevajo pri predlogih.
        </p>
      )}
    </Screen>
  );
}
