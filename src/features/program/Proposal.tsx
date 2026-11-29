import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Screen, StickyAction } from '../../components/Screen';
import { Sheet } from '../../components/Sheet';
import { label } from '../../i18n';
import { useApp } from '../../store/app';
import { ExerciseInfo } from '../library/ExerciseInfo';
import { DayCard, type DayRow } from './DayCard';
import { SwapSheet } from './SwapSheet';

export function Proposal() {
  const nav = useNavigate();
  const { draft, exercises, exById, createDraft, updateDraft, acceptDraft } = useApp();
  const [swap, setSwap] = useState<{ day: number; row: DayRow } | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!draft) return <Navigate to="/onboarding" replace />;
  const { program, profile } = draft;
  const isPreset = !!program.presetId;

  const accept = async () => {
    setSaving(true);
    setError(null);
    try {
      await acceptDraft();
      nav('/today', { replace: true });
    } catch (e) {
      setError('Programa ni bilo mogoče shraniti. Preveri povezavo in poskusi znova.');
      console.error(e);
      setSaving(false);
    }
  };

  return (
    <Screen title={program.name.split(',')[0]} eyebrow={isPreset ? 'Pripravljen program' : 'Predlog programa'} back bottom="action">
      <p className="text-muted">
        {program.days.length} dni na teden · {program.weeks} tednov
        {program.deloadWeek ? ` (zadnji razbremenilni)` : ''}
        {isPreset ? '' : ` · ${label('goal', profile.goal).toLowerCase()} · ${label('level', profile.level).toLowerCase()}`}
      </p>
      <p className="mt-1 text-sm text-muted">Tapni vajo za opis, ⇄ za zamenjavo.</p>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        {program.days.map((d, di) => (
          <DayCard
            key={di}
            title={d.name}
            subtitle={`${d.exercises.length} vaj`}
            rows={d.exercises.map((e) => ({ ...e, key: `${di}-${e.order}` }))}
            exById={exById}
            onInfo={setInfo}
            onSwap={(row) => setSwap({ day: di, row })}
          />
        ))}
      </div>

      {error && <p className="mt-4 rounded-xl bg-bad/15 p-3 text-sm">{error}</p>}

      <StickyAction>
        {!isPreset && (
          <button
            type="button"
            className="btn-ghost shrink-0"
            disabled={saving}
            onClick={() => createDraft(profile, draft.variant + 1)}
          >
            Generiraj znova
          </button>
        )}
        <button type="button" className="btn-primary flex-1 text-lg" disabled={saving} onClick={accept}>
          {saving ? 'Shranjujem …' : 'Sprejmi program'}
        </button>
      </StickyAction>

      {swap && exById[swap.row.exerciseId] && (
        <SwapSheet
          exercise={exById[swap.row.exerciseId]}
          exercises={exercises}
          profile={profile}
          exclude={program.days[swap.day].exercises.map((e) => e.exerciseId)}
          onClose={() => setSwap(null)}
          onPick={(id) => {
            updateDraft({
              ...program,
              days: program.days.map((d, i) =>
                i !== swap.day
                  ? d
                  : { ...d, exercises: d.exercises.map((e) => (`${i}-${e.order}` === swap.row.key ? { ...e, exerciseId: id } : e)) },
              ),
            });
            setSwap(null);
          }}
        />
      )}
      {info && exById[info] && (
        <Sheet title={exById[info].name} onClose={() => setInfo(null)}>
          <ExerciseInfo ex={exById[info]} exById={exById} />
        </Sheet>
      )}
    </Screen>
  );
}
