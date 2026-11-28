import { useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Screen, StickyAction } from '../../components/Screen';
import { suggestNext } from '../../domain/progression';
import { newRecords, volume, type StatSet } from '../../domain/stats';
import { fmtDuration, fmtNum } from '../../lib/format';
import { useApp } from '../../store/app';
import { useWorkout } from '../../store/workout';

export function FinishScreen() {
  const nav = useNavigate();
  const { profile, exById } = useApp();
  const { active, finish, discard } = useWorkout();
  const [notes, setNotes] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const summary = useMemo(() => {
    if (!active) return null;
    const current: StatSet[] = active.entries.flatMap((e) =>
      e.sets.map((s) => ({ exerciseId: e.exerciseId, weight: s.weight ?? 0, reps: s.reps, completed: s.completed })),
    );
    const previous: StatSet[] = active.entries.flatMap((e) => e.history.flat().map((s) => ({ ...s, exerciseId: e.exerciseId })));
    const unit = profile?.unit ?? 'kg';
    const next = active.entries
      .filter((e) => e.planned && e.sets.some((s) => s.completed))
      .map((e) => {
        const ex = exById[e.exerciseId];
        const sNow = e.sets.map((s) => ({ weight: s.weight ?? 0, reps: s.reps, completed: s.completed }));
        const sug = suggestNext(
          { sets: e.planned!.sets, repMin: e.planned!.repMin, repMax: e.planned!.repMax, isLower: !!ex?.isLower },
          [sNow, ...e.history],
          { upperStep: unit === 'lb' ? 5 : 2.5, lowerStep: unit === 'lb' ? 10 : 5, rounding: unit === 'lb' ? 5 : 2.5 },
        );
        return { id: e.exerciseId, name: ex?.name ?? e.exerciseId, sug, timed: !!ex?.timed };
      });
    return {
      sets: current.filter((s) => s.completed).length,
      volume: volume(current),
      records: newRecords(previous, current),
      next,
    };
  }, [active, exById, profile?.unit]);

  if (!active || !summary || !profile) return <Navigate to="/today" replace />;
  const unit = profile.unit;
  const duration = Date.now() - new Date(active.workout.startedAt).getTime();

  const save = async () => {
    const w = await finish(notes.trim());
    nav(w ? `/history/${w.id}` : '/today', { replace: true });
  };

  return (
    <Screen title="Povzetek" eyebrow={active.workout.dayName} back="/workout" bottom="action">
      <dl className="grid grid-cols-3 gap-2">
        {[
          ['Čas', fmtDuration(duration)],
          ['Serije', String(summary.sets)],
          ['Volumen', `${fmtNum(summary.volume, 0)} ${unit}`],
        ].map(([k, v]) => (
          <div key={k} className="card p-3">
            <dt className="eyebrow">{k}</dt>
            <dd className="num mt-1 text-[26px] font-bold leading-none">{v}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-5">
        <h2 className="eyebrow mb-2">Novi rekordi</h2>
        {summary.records.length === 0 ? (
          <p className="text-sm text-muted">Tokrat brez novih rekordov. Prvi trening vaje postavi izhodišče.</p>
        ) : (
          <ul className="grid gap-2">
            {summary.records.map((r) => (
              <li key={r.exerciseId + r.kind} className="card flex items-center gap-3 border border-accent/40 p-3">
                <span className="min-w-0 flex-1 font-medium">{exById[r.exerciseId]?.name}</span>
                <span className="num text-xl font-semibold text-accent">
                  {r.kind === 'weight' && `${fmtNum(r.value, 2)} ${unit}`}
                  {r.kind === 'e1rm' && `1RM ≈ ${fmtNum(r.value, 1)} ${unit}`}
                  {r.kind === 'reps' && `${r.value} pon. @ ${fmtNum(r.weight ?? 0, 2)} ${unit}`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {summary.next.length > 0 && (
        <section className="mt-5">
          <h2 className="eyebrow mb-2">Naslednjič</h2>
          <ul className="card divide-y divide-line/60">
            {summary.next.map((n) => (
              <li key={n.id} className="flex min-h-[52px] items-center gap-3 px-4 py-2">
                <span className="min-w-0 flex-1 truncate">{n.name}</span>
                <span className={`num text-lg font-semibold ${n.sug.reason === 'increase' ? 'text-ok' : n.sug.reason === 'decrease' ? 'text-warn' : ''}`}>
                  {n.sug.weight ? `${fmtNum(n.sug.weight, 2)} ${unit} × ${n.sug.reps}` : `${n.sug.reps} ${n.timed ? 's' : 'pon.'}`}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <label htmlFor="notes" className="eyebrow mb-2 mt-5 block">
        Opombe
      </label>
      <textarea
        id="notes"
        rows={3}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Kako je šlo? (neobvezno)"
        className="w-full rounded-xl bg-surface p-3 text-base outline-none placeholder:text-muted focus:ring-2 focus:ring-accent"
      />

      <div className="mt-6">
        {confirmDiscard ? (
          <div className="card flex flex-wrap items-center gap-2 border border-bad/50 p-3">
            <p className="min-w-0 flex-1 text-sm">Trening in vse vpisane serije bodo izbrisani.</p>
            <button type="button" className="btn-ghost" onClick={() => setConfirmDiscard(false)}>
              Prekliči
            </button>
            <button
              type="button"
              className="btn bg-bad text-white"
              onClick={async () => {
                await discard();
                nav('/today', { replace: true });
              }}
            >
              Zavrzi
            </button>
          </div>
        ) : (
          <button type="button" className="btn-quiet w-full text-bad" onClick={() => setConfirmDiscard(true)}>
            Zavrzi trening
          </button>
        )}
      </div>

      <StickyAction>
        <button type="button" className="btn-primary w-full text-lg" onClick={save}>
          Shrani trening
        </button>
      </StickyAction>
    </Screen>
  );
}
