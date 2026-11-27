import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ExercisePicker } from '../../components/ExercisePicker';
import { Icon } from '../../components/Icon';
import { RestTimer } from '../../components/RestTimer';
import { Sheet } from '../../components/Sheet';
import { useApp } from '../../store/app';
import { useWorkout } from '../../store/workout';
import { ExerciseInfo } from '../library/ExerciseInfo';
import { SwapSheet } from '../program/SwapSheet';
import { ExerciseBlock } from './ExerciseBlock';
import { useWakeLock } from './useWakeLock';

const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h ? h + ':' : ''}${String(m).padStart(h ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}`;
};

export function WorkoutScreen() {
  const nav = useNavigate();
  const { profile, exercises, exById } = useApp();
  const { active, rest, pending, offline, saveError, swapExercise, addExercise } = useWorkout();
  const [swapKey, setSwapKey] = useState<string | null>(null);
  const [picker, setPicker] = useState<{ replace?: string } | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  useWakeLock(!!active);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  if (!active || !profile) return <Navigate to="/today" replace />;
  const unit = profile.unit;
  const total = active.entries.reduce((n, e) => n + e.sets.length, 0);
  const done = active.entries.reduce((n, e) => n + e.sets.filter((s) => s.completed).length, 0);
  const swapEntry = active.entries.find((e) => e.key === swapKey);

  return (
    <div className={`gutter mx-auto max-w-3xl ${rest ? 'pb-[calc(190px+env(safe-area-inset-bottom,0px))]' : 'pb-[calc(100px+env(safe-area-inset-bottom,0px))]'}`}>
      <header className="sticky top-[env(safe-area-inset-top,0px)] z-10 -mx-4 flex min-h-[64px] items-center gap-2 bg-bg/95 px-4 backdrop-blur">
        <button type="button" className="btn-quiet -ml-3 px-2" aria-label="Nazaj na Danes" onClick={() => nav('/today')}>
          <Icon name="back" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="eyebrow">
            {done}/{total} serij
            {saveError ? (
              <span className="ml-2 text-bad">· shranjevanje zavrnjeno</span>
            ) : offline ? (
              <span className="ml-2 text-warn">· brez povezave, {pending} čaka</span>
            ) : pending > 0 ? (
              <span className="ml-2">· shranjujem</span>
            ) : (
              <span className="ml-2 text-ok">· shranjeno</span>
            )}
          </p>
          <h1 className="heading truncate text-[26px] leading-tight">{active.workout.dayName ?? 'Trening'}</h1>
        </div>
        <span className="num text-2xl font-semibold tabular-nums" aria-label="Trajanje">
          {clock(now - new Date(active.workout.startedAt).getTime())}
        </span>
      </header>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-raised" aria-hidden>
        <div className="h-full bg-accent transition-[width]" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
      </div>

      <p className="mt-3 text-sm text-muted">Tapni ✓ po vsaki seriji. Poteg serije levo jo izbriše, dolg pritisk na ime vaje jo zamenja.</p>

      <div className="mt-3 grid gap-3">
        {active.entries.map((e) => (
          <ExerciseBlockWrap key={e.key} entryKey={e.key} unit={unit} onSwap={() => setSwapKey(e.key)} onInfo={() => setInfo(e.exerciseId)} />
        ))}
        <button type="button" className="btn-ghost w-full" onClick={() => setPicker({})}>
          <Icon name="plus" size={20} /> Dodaj vajo
        </button>
      </div>

      <div className="bottom-bar gutter fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-bg via-bg to-bg/0 pt-4">
        <div className="mx-auto grid max-w-3xl gap-2 pb-3">
          <RestTimer />
          <button type="button" className="btn-primary w-full text-lg" onClick={() => nav('/workout/finish')}>
            Zaključi trening
          </button>
        </div>
      </div>

      {swapEntry && exById[swapEntry.exerciseId] && (
        <SwapSheet
          exercise={exById[swapEntry.exerciseId]}
          exercises={exercises}
          profile={profile}
          exclude={active.entries.map((x) => x.exerciseId)}
          onClose={() => setSwapKey(null)}
          onPick={async (id) => {
            setSwapKey(null);
            await swapExercise(swapEntry.key, id);
          }}
          onBrowse={() => {
            setPicker({ replace: swapEntry.key });
            setSwapKey(null);
          }}
        />
      )}
      {picker && (
        <ExercisePicker
          title={picker.replace ? 'Zamenjaj vajo' : 'Dodaj vajo na trening'}
          profile={profile}
          exclude={active.entries.map((x) => x.exerciseId)}
          onClose={() => setPicker(null)}
          onPick={async (id) => {
            const pk = picker;
            setPicker(null);
            if (pk.replace) await swapExercise(pk.replace, id);
            else {
              await addExercise(id);
              setTimeout(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }), 50);
            }
          }}
        />
      )}
      {info && exById[info] && (
        <Sheet title={exById[info].name} onClose={() => setInfo(null)}>
          <ExerciseInfo ex={exById[info]} exById={exById} />
        </Sheet>
      )}
    </div>
  );
}

function ExerciseBlockWrap({ entryKey, unit, onSwap, onInfo }: { entryKey: string; unit: 'kg' | 'lb'; onSwap: () => void; onInfo: () => void }) {
  const entry = useWorkout((s) => s.active?.entries.find((e) => e.key === entryKey));
  const ex = useApp((s) => (entry ? s.exById[entry.exerciseId] : undefined));
  if (!entry) return null;
  return <ExerciseBlock entry={entry} ex={ex} unit={unit} onSwap={onSwap} onInfo={onInfo} />;
}
