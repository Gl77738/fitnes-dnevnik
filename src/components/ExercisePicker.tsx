import { useMemo, useState } from 'react';
import { favoritesFirst, isAllowed } from '../domain/generator';
import type { Exercise, ProfileInput } from '../domain/types';
import { label } from '../i18n';
import { useApp } from '../store/app';
import { ExerciseThumb } from './ExerciseImages';
import { FavoriteButton } from './FavoriteButton';
import { Icon } from './Icon';
import { Sheet } from './Sheet';

interface Props {
  title: string;
  profile: Pick<ProfileInput, 'equipment' | 'limitations'>;
  /** Vaje, ki so že na treningu/dnevu. */
  exclude?: string[];
  onPick: (id: string) => void;
  onClose: () => void;
}

/** Izbira vaje: priljubljene na vrhu, iskanje po vseh. */
export function ExercisePicker({ title, profile, exclude = [], onPick, onClose }: Props) {
  const exercises = useApp((s) => s.exercises);
  const favorites = useApp((s) => s.profile?.favorites) ?? [];
  const [tab, setTab] = useState<'fav' | 'all'>(favorites.length ? 'fav' : 'all');
  const [q, setQ] = useState('');
  const [showAll, setShowAll] = useState(false); // tudi vaje, ki ne ustrezajo opremi/omejitvam

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const skip = new Set(exclude);
    const base = exercises.filter(
      (e) =>
        !skip.has(e.id) &&
        (showAll || isAllowed(e, profile)) &&
        (!needle || e.name.toLowerCase().includes(needle) || label('muscle', e.primaryMuscle).toLowerCase().includes(needle)),
    );
    return tab === 'fav' && !needle ? base.filter((e) => favorites.includes(e.id)) : favoritesFirst(base, favorites);
  }, [exercises, favorites, exclude, profile, q, tab, showAll]);

  return (
    <Sheet title={title} onClose={onClose}>
      <div className="flex gap-2" role="tablist" aria-label="Seznam">
        <button type="button" role="tab" aria-selected={tab === 'fav'} aria-pressed={tab === 'fav'} className="chip gap-1.5" onClick={() => setTab('fav')}>
          <Icon name="star" size={16} filled={tab === 'fav'} /> Priljubljene ({favorites.length})
        </button>
        <button type="button" role="tab" aria-selected={tab === 'all'} aria-pressed={tab === 'all'} className="chip" onClick={() => setTab('all')}>
          Vse vaje
        </button>
      </div>
      <label htmlFor="pick-q" className="sr-only">
        Poišči vajo
      </label>
      <div className="mt-3 flex items-center gap-2 rounded-xl bg-raised px-3">
        <Icon name="search" className="text-muted" />
        <input
          id="pick-q"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ime vaje ali mišica"
          className="min-h-tap w-full bg-transparent text-base outline-none placeholder:text-muted"
        />
      </div>

      <ul className="mt-3 grid gap-1.5">
        {list.length === 0 && (
          <li className="rounded-xl bg-raised p-4 text-sm text-muted">
            {tab === 'fav' && !q
              ? 'Še nimaš priljubljenih. Zvezdico dodaš v knjižnici vaj ali tukaj v zavihku »Vse vaje«.'
              : 'Nobena vaja ne ustreza iskanju.'}
          </li>
        )}
        {list.map((e: Exercise) => (
          <li key={e.id} className="flex items-center gap-1 rounded-xl bg-raised pr-1">
            <button type="button" className="flex min-h-[60px] min-w-0 flex-1 items-center gap-3 p-2 text-left" onClick={() => onPick(e.id)}>
              <ExerciseThumb ex={e} size={44} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{e.name}</span>
                <span className="block truncate text-sm text-muted">
                  {label('muscle', e.primaryMuscle)} · {label('equipment', e.equipment)}
                  {!isAllowed(e, profile) && ' · ne ustreza profilu'}
                </span>
              </span>
            </button>
            <FavoriteButton exerciseId={e.id} name={e.name} />
          </li>
        ))}
      </ul>
      <label className="mt-4 flex min-h-tap items-center gap-3 text-sm text-muted">
        <input type="checkbox" id="pick-all" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} className="h-5 w-5 accent-[rgb(var(--accent))]" />
        Pokaži tudi vaje, ki ne ustrezajo opremi ali omejitvam
      </label>
    </Sheet>
  );
}
