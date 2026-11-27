import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Screen, SettingsLink } from '../../components/Screen';
import { fmtDate, fmtDuration } from '../../lib/format';
import { useApp } from '../../store/app';
import { WorkoutDetail } from './WorkoutDetail';

export function History() {
  const { id } = useParams();
  const all = useApp((s) => s.workouts);
  const workouts = useMemo(() => all.filter((w) => w.finishedAt), [all]);

  return (
    <Screen title="Zgodovina" eyebrow={`${workouts.length} opravljenih`} actions={<SettingsLink />} wide>
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-6">
        <ul className={`grid content-start gap-1.5 ${id ? 'hidden lg:grid' : ''}`}>
          {workouts.length === 0 && (
            <li className="card p-5 text-muted">Tu se bodo pokazali opravljeni treningi, najnovejši na vrhu.</li>
          )}
          {workouts.map((w) => (
            <li key={w.id}>
              <Link
                to={`/history/${w.id}`}
                className={`card flex min-h-[64px] items-center gap-3 px-4 py-2 ${id === w.id ? 'lg:ring-2 lg:ring-accent' : ''}`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{w.dayName ?? 'Trening'}</span>
                  <span className="text-sm text-muted">
                    {fmtDate(w.startedAt)} · {fmtDuration(new Date(w.finishedAt!).getTime() - new Date(w.startedAt).getTime())}
                  </span>
                </span>
                <Icon name="chevron" size={18} className="text-muted" />
              </Link>
            </li>
          ))}
        </ul>
        <div className={id ? '' : 'hidden lg:block'}>
          {id ? <WorkoutDetail id={id} /> : <p className="p-5 text-muted">Izberi trening za podrobnosti.</p>}
        </div>
      </div>
    </Screen>
  );
}
