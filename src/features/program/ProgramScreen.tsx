import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ExercisePicker } from '../../components/ExercisePicker';
import { Icon } from '../../components/Icon';
import { Screen, SettingsLink } from '../../components/Screen';
import { Sheet } from '../../components/Sheet';
import { programWeek } from '../../domain/schedule';
import { label } from '../../i18n';
import { useApp } from '../../store/app';
import { ExerciseInfo } from '../library/ExerciseInfo';
import { DayCard, type DayRow } from './DayCard';
import { SwapSheet } from './SwapSheet';

export function ProgramScreen() {
  const { profile, program, days, planned, exercises, exById, swapPlanned, addPlanned, removePlanned } = useApp();
  const [swap, setSwap] = useState<{ dayId: string; row: DayRow } | null>(null);
  const [picker, setPicker] = useState<{ dayId: string; replace?: string } | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (!profile) return <Navigate to="/welcome" replace />;

  if (!program) {
    return (
      <Screen title="Program" actions={<SettingsLink />}>
        <div className="card p-5">
          <p className="font-semibold">Še nimaš programa.</p>
          <p className="mt-1 text-muted">Odgovori na vprašalnik in dobiš predlog.</p>
          <Link to="/onboarding" className="btn-primary mt-4 w-full">
            Sestavi program
          </Link>
          <Link to="/presets" className="btn-ghost mt-2 w-full">
            Izberi pripravljen program
          </Link>
        </div>
      </Screen>
    );
  }

  const week = programWeek(program.startDate);
  const gi = program.generatorInput;

  return (
    <Screen title={program.name.split(',')[0]} eyebrow={`Teden ${Math.min(week, program.weeks)} od ${program.weeks}`} actions={<SettingsLink />} wide>
      <p className="text-muted">
        {label('goal', gi.goal)} · {label('level', gi.level).toLowerCase()} · {gi.daysPerWeek} dni · {gi.sessionMinutes} min ·{' '}
        {gi.equipment.includes('gym')
          ? label('access', 'gym').toLowerCase()
          : gi.gear
            ? `doma: ${gi.gear.length ? gi.gear.map((g) => label('gear', g).toLowerCase()).join(', ') : 'brez opreme'}`
            : gi.equipment.map((e) => label('access', e).toLowerCase()).join(', ')}
      </p>
      <div className="mt-4 flex gap-2">
        <Link to="/library" className="btn-ghost flex-1">
          <Icon name="book" size={20} /> Knjižnica vaj
        </Link>
        <Link to="/onboarding" className="btn-ghost flex-1">
          Nov program
        </Link>
      </div>
      <Link to="/presets" className="card mt-2 flex min-h-tap items-center gap-3 px-4 py-3">
        <Icon name="program" size={20} className="text-accent" />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Pripravljeni programi</span>
          <span className="block truncate text-sm text-muted">Npr. Celovit razvoj A/B/C</span>
        </span>
        <Icon name="chevron" size={18} className="text-muted" />
      </Link>
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        {days.map((d, i) => (
          <DayCard
            key={d.id}
            title={d.name}
            subtitle={i === (program.nextDayIndex ?? 0) ? 'naslednji' : `dan ${i + 1}`}
            highlight={i === (program.nextDayIndex ?? 0)}
            rows={(planned[d.id] ?? []).map((p) => ({ ...p, key: p.id }))}
            exById={exById}
            onInfo={setInfo}
            onSwap={(row) => setSwap({ dayId: d.id, row })}
            onAdd={() => setPicker({ dayId: d.id })}
          />
        ))}
      </div>

      {swap && exById[swap.row.exerciseId] && (
        <SwapSheet
          exercise={exById[swap.row.exerciseId]}
          exercises={exercises}
          profile={gi}
          exclude={(planned[swap.dayId] ?? []).map((p) => p.exerciseId)}
          onClose={() => setSwap(null)}
          onPick={async (id) => {
            setSwap(null);
            await swapPlanned(swap.row.key, id);
          }}
          onBrowse={() => {
            setPicker({ dayId: swap.dayId, replace: swap.row.key });
            setSwap(null);
          }}
          onRemove={async () => {
            setSwap(null);
            await removePlanned(swap.row.key);
          }}
        />
      )}
      {picker && (
        <ExercisePicker
          title={picker.replace ? 'Zamenjaj vajo' : `Dodaj vajo: ${days.find((d) => d.id === picker.dayId)?.name ?? ''}`}
          profile={gi}
          exclude={(planned[picker.dayId] ?? []).map((p) => p.exerciseId)}
          onClose={() => setPicker(null)}
          onPick={async (id) => {
            const pk = picker;
            setPicker(null);
            if (pk.replace) await swapPlanned(pk.replace, id);
            else await addPlanned(pk.dayId, id);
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
