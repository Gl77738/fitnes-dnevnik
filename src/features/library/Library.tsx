import { useMemo, useState } from 'react';
import { ExerciseThumb } from '../../components/ExerciseImages';
import { FavoriteButton } from '../../components/FavoriteButton';
import { Icon } from '../../components/Icon';
import { Screen } from '../../components/Screen';
import { Sheet } from '../../components/Sheet';
import type { Equipment, Muscle } from '../../domain/types';
import { dict, label } from '../../i18n';
import { useApp } from '../../store/app';
import { ExerciseInfo } from './ExerciseInfo';

const MUSCLES = Object.keys(dict.muscle) as Muscle[];
const EQUIP = Object.keys(dict.equipment) as Equipment[];

export function Library() {
  const { exercises, exById } = useApp();
  const favorites = useApp((s) => s.profile?.favorites);
  const [q, setQ] = useState('');
  const [onlyFav, setOnlyFav] = useState(false);
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const [equip, setEquip] = useState<Equipment | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const fav = new Set(favorites ?? []);
    return exercises.filter(
      (e) =>
        (!onlyFav || fav.has(e.id)) &&
        (!needle || e.name.toLowerCase().includes(needle)) &&
        (!muscle || e.primaryMuscle === muscle || e.secondaryMuscles.includes(muscle)) &&
        (!equip || e.equipment === equip),
    );
  }, [exercises, q, muscle, equip, onlyFav, favorites]);

  const selected = open ? exById[open] : null;
  const wide = typeof window !== 'undefined' && window.matchMedia?.('(min-width: 1024px)').matches;

  return (
    <Screen title="Knjižnica vaj" eyebrow={`${exercises.length} vaj`} back="/program" wide>
      <label htmlFor="lib-q" className="sr-only">
        Poišči vajo
      </label>
      <div className="flex items-center gap-2 rounded-xl bg-surface px-3">
        <Icon name="search" className="text-muted" />
        <input
          id="lib-q"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Poišči vajo"
          className="min-h-tap w-full bg-transparent text-base outline-none placeholder:text-muted"
        />
      </div>
      <div className="mt-3 flex items-center gap-2">
        <button type="button" className="chip gap-1.5" aria-pressed={onlyFav} onClick={() => setOnlyFav(!onlyFav)}>
          <Icon name="star" size={16} filled={onlyFav} className={onlyFav ? 'text-accent' : ''} /> Priljubljene ({favorites?.length ?? 0})
        </button>
      </div>
      <div className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1" aria-label="Mišična skupina">
        {MUSCLES.map((m) => (
          <button key={m} type="button" className="chip shrink-0" aria-pressed={muscle === m} onClick={() => setMuscle(muscle === m ? null : m)}>
            {label('muscle', m)}
          </button>
        ))}
      </div>
      <div className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1" aria-label="Oprema">
        {EQUIP.map((e) => (
          <button key={e} type="button" className="chip shrink-0" aria-pressed={equip === e} onClick={() => setEquip(equip === e ? null : e)}>
            {label('equipment', e)}
          </button>
        ))}
      </div>

      <div className="mt-4 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-6">
        <ul className="grid content-start gap-1.5">
          {list.length === 0 && (
            <li className="p-4 text-muted">
              {onlyFav && !(favorites?.length) ? 'Še nimaš priljubljenih vaj. Tapni zvezdico ob vaji, da jo dodaš.' : 'Nobena vaja ne ustreza filtrom.'}
            </li>
          )}
          {list.map((e) => (
            <li key={e.id} className={`card flex items-center pr-1 ${open === e.id ? 'lg:ring-2 lg:ring-accent' : ''}`}>
              <button
                type="button"
                onClick={() => setOpen(e.id)}
                className="flex min-h-[64px] min-w-0 flex-1 items-center gap-3 px-3 py-2 text-left"
              >
                <ExerciseThumb ex={e} size={48} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{e.name}</span>
                  <span className="text-sm text-muted">
                    {label('muscle', e.primaryMuscle)} · {label('equipment', e.equipment)}
                  </span>
                </span>
              </button>
              <FavoriteButton exerciseId={e.id} name={e.name} />
            </li>
          ))}
        </ul>
        <aside className="hidden lg:block">
          {selected ? (
            <div className="card sticky top-4 p-5">
              <h2 className="heading mb-4 text-3xl">{selected.name}</h2>
              <ExerciseInfo ex={selected} exById={exById} />
            </div>
          ) : (
            <p className="p-5 text-muted">Izberi vajo za opis izvedbe.</p>
          )}
        </aside>
      </div>

      {selected && !wide && (
        <Sheet title={selected.name} onClose={() => setOpen(null)}>
          <ExerciseInfo ex={selected} exById={exById} />
        </Sheet>
      )}
    </Screen>
  );
}
