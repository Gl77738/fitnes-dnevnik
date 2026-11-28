import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Screen, SettingsLink, StickyAction } from '../../components/Screen';
import { isDeloadWeek, programWeek } from '../../domain/schedule';
import { fmtDate, fmtDuration, plural, weekStart } from '../../lib/format';
import { useApp } from '../../store/app';
import { useWorkout } from '../../store/workout';
import { DayCard } from '../program/DayCard';

export function Today() {
  const nav = useNavigate();
  const { profile, program, days, planned, exById, workouts, advanceDay } = useApp();
  const { active, start, resume } = useWorkout();
  const [busy, setBusy] = useState(false);

  if (!profile) return <Navigate to="/welcome" replace />;
  if (!program || days.length === 0) return <Navigate to="/program" replace />;

  const nextIdx = Math.min(program.nextDayIndex ?? 0, days.length - 1);
  const day = days[nextIdx];
  const rows = (planned[day.id] ?? []).map((p) => ({ ...p, key: p.id }));
  const finished = workouts.filter((w) => w.finishedAt);
  const unfinished = workouts.find((w) => !w.finishedAt && w.programId === program.id);
  const last = finished[0];
  const ws = weekStart().getTime();
  const thisWeek = finished.filter((w) => new Date(w.startedAt).getTime() >= ws).length;
  const week = programWeek(program.startDate);
  const expired = week > program.weeks;
  const deload = isDeloadWeek(program);

  const begin = async () => {
    setBusy(true);
    try {
      if (active) {
        /* že teče */
      } else if (unfinished) await resume(unfinished);
      else await start(day);
      nav('/workout');
    } finally {
      setBusy(false);
    }
  };

  const resuming = !!active || !!unfinished;

  return (
    <Screen
      title="Danes"
      eyebrow={
        expired
          ? `Program končan (${program.weeks} tednov)`
          : `Teden ${week} od ${program.weeks}${deload ? ' · razbremenilni' : ''}`
      }
      actions={<SettingsLink />}
      bottom="both"
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-4">
          {expired && (
            <div className="card border border-accent/50 p-4">
              <p className="font-semibold">Program je potekel.</p>
              <p className="mt-1 text-sm text-muted">Sestavi novega z istim profilom. Teže se nadaljujejo iz zadnjih treningov.</p>
              <Link to="/onboarding" className="btn-ghost mt-3 w-full">
                Nov program
              </Link>
            </div>
          )}
          {deload && !expired && (
            <div className="card border border-ok/50 p-4">
              <p className="font-semibold">Razbremenilni teden</p>
              <p className="mt-1 text-sm text-muted">
                Ta teden naredi polovico serij z enako težo kot zadnjič in brez odpovedi. Telo si opomore, moč pa ostane. Naslednji
                teden začneš nov program.
              </p>
            </div>
          )}
          {resuming && (
            <div className="card flex items-center gap-3 border border-warn/50 p-4">
              <Icon name="timer" className="text-warn" />
              <p className="min-w-0 flex-1 text-sm">
                Trening <strong>{active?.workout.dayName ?? unfinished?.dayName}</strong> še ni zaključen.
              </p>
            </div>
          )}
          <p className="eyebrow -mb-2">Naslednji trening</p>
          <DayCard
            title={day.name}
            subtitle={`${rows.length} vaj · dan ${nextIdx + 1}/${days.length}`}
            rows={rows}
            exById={exById}
            highlight
          />
          {!resuming && (
            <button type="button" className="btn-quiet justify-self-start" onClick={() => advanceDay()}>
              Preskoči ta dan
            </button>
          )}
        </div>

        <div className="grid content-start gap-4">
          <section className="card p-4">
            <p className="eyebrow">Ta teden</p>
            <p className="mt-1 flex items-baseline gap-2">
              <span className="num text-[40px] font-bold leading-none">{thisWeek}</span>
              <span className="num text-2xl text-muted">/ {profile.daysPerWeek}</span>
              <span className="text-muted">{plural(thisWeek, ['trening', 'treninga', 'treningi', 'treningov'])}</span>
            </p>
            <div className="mt-3 flex gap-1.5" aria-hidden>
              {Array.from({ length: profile.daysPerWeek }, (_, i) => (
                <span key={i} className={`h-2 flex-1 rounded-full ${i < thisWeek ? 'bg-accent' : 'bg-raised'}`} />
              ))}
            </div>
          </section>
          <section className="card p-4">
            <p className="eyebrow">Zadnji trening</p>
            {last ? (
              <Link to={`/history/${last.id}`} className="mt-1 flex min-h-tap items-center gap-2">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{last.dayName ?? 'Trening'}</span>
                  <span className="text-sm text-muted">
                    {fmtDate(last.startedAt)} · {fmtDuration(new Date(last.finishedAt!).getTime() - new Date(last.startedAt).getTime())}
                  </span>
                </span>
                <Icon name="chevron" className="text-muted" />
              </Link>
            ) : (
              <p className="mt-1 text-sm text-muted">Še ni opravljenih treningov. Prvi bo tukaj.</p>
            )}
          </section>
        </div>
      </div>

      <StickyAction aboveNav>
        <button type="button" className="btn-primary w-full text-lg" disabled={busy} onClick={begin}>
          {busy ? 'Pripravljam …' : resuming ? 'Nadaljuj trening' : 'Začni trening'}
        </button>
      </StickyAction>
    </Screen>
  );
}
