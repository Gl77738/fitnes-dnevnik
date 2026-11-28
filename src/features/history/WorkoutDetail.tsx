import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { e1rm, volume } from '../../domain/stats';
import type { WorkoutSet } from '../../domain/types';
import { fmtDate, fmtDuration, fmtNum } from '../../lib/format';
import { useApp } from '../../store/app';

export function WorkoutDetail({ id }: { id: string }) {
  const nav = useNavigate();
  const { repo, workouts, exById, profile, deleteWorkout } = useApp();
  const w = workouts.find((x) => x.id === id);
  const [sets, setSets] = useState<WorkoutSet[] | null>(null);
  const [confirm, setConfirm] = useState(false);
  const unit = profile?.unit ?? 'kg';

  useEffect(() => {
    let live = true;
    setSets(null);
    repo?.list('sets', { workoutId: id }).then((s) => live && setSets(s));
    return () => {
      live = false;
    };
  }, [repo, id]);

  if (!w) return <p className="card p-5 text-muted">Tega treninga ni več.</p>;

  const done = (sets ?? []).filter((s) => s.completed);
  const order = w.plan?.map((p) => p.exerciseId) ?? [];
  const groups = [...new Set([...order, ...done.map((s) => s.exerciseId)])]
    .map((exId) => ({ exId, sets: done.filter((s) => s.exerciseId === exId).sort((a, b) => a.setNumber - b.setNumber) }))
    .filter((g) => g.sets.length > 0);

  return (
    <article className="grid gap-4">
      <header className="flex items-center gap-2">
        <Link to="/history" className="btn-quiet -ml-3 px-2 lg:hidden" aria-label="Nazaj na seznam">
          <Icon name="back" />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="eyebrow">{fmtDate(w.startedAt)}</p>
          <h2 className="heading text-[28px] leading-tight">{w.dayName ?? 'Trening'}</h2>
        </div>
      </header>
      <dl className="grid grid-cols-3 gap-2">
        {[
          ['Čas', w.finishedAt ? fmtDuration(new Date(w.finishedAt).getTime() - new Date(w.startedAt).getTime()) : '–'],
          ['Serije', String(done.length)],
          ['Volumen', `${fmtNum(volume(done), 0)} ${unit}`],
        ].map(([k, v]) => (
          <div key={k} className="card p-3">
            <dt className="eyebrow">{k}</dt>
            <dd className="num mt-1 text-[24px] font-bold leading-none">{v}</dd>
          </div>
        ))}
      </dl>
      {w.notes && <p className="card p-4 text-muted">{w.notes}</p>}
      {sets === null ? (
        <p className="text-muted">Nalagam serije …</p>
      ) : groups.length === 0 ? (
        <p className="text-muted">Brez opravljenih serij.</p>
      ) : (
        groups.map((g) => {
          const best = Math.max(...g.sets.map((s) => e1rm(s.weight, s.reps)));
          return (
            <section key={g.exId} className="card p-4">
              <div className="flex items-baseline gap-2">
                <h3 className="min-w-0 flex-1 truncate font-semibold">{exById[g.exId]?.name ?? g.exId}</h3>
                {best > 0 && <span className="text-sm text-muted">1RM ≈ {fmtNum(best, 1)} {unit}</span>}
              </div>
              <ol className="mt-2 flex flex-wrap gap-2">
                {g.sets.map((s) => (
                  <li key={s.id} className="num rounded-lg bg-raised px-3 py-1.5 text-lg font-semibold">
                    {s.weight > 0
                      ? `${fmtNum(s.weight, 2)} × ${s.reps}`
                      : `${s.reps} ${exById[g.exId]?.timed ? 's' : 'pon.'}`}
                  </li>
                ))}
              </ol>
            </section>
          );
        })
      )}
      {confirm ? (
        <div className="card flex flex-wrap items-center gap-2 border border-bad/50 p-3">
          <p className="min-w-0 flex-1 text-sm">Izbrišem ta trening in njegove serije?</p>
          <button type="button" className="btn-ghost" onClick={() => setConfirm(false)}>
            Prekliči
          </button>
          <button
            type="button"
            className="btn bg-bad text-white"
            onClick={async () => {
              await deleteWorkout(id);
              nav('/history', { replace: true });
            }}
          >
            Izbriši
          </button>
        </div>
      ) : (
        <button type="button" className="btn-quiet justify-self-start text-bad" onClick={() => setConfirm(true)}>
          <Icon name="trash" size={18} /> Izbriši trening
        </button>
      )}
    </article>
  );
}
