import { useState } from 'react';
import { useApp } from '../store/app';
import { Icon } from './Icon';

/** Zvezdica za priljubljeno vajo. `wide` = gumb z besedilom. */
export function FavoriteButton({ exerciseId, name, wide = false }: { exerciseId: string; name: string; wide?: boolean }) {
  const isFav = useApp((s) => !!s.profile?.favorites?.includes(exerciseId));
  const toggle = useApp((s) => s.toggleFavorite);
  const hasProfile = useApp((s) => !!s.profile);
  const [err, setErr] = useState(false);
  if (!hasProfile) return null;

  const onClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setErr(false);
    try {
      await toggle(exerciseId);
    } catch {
      setErr(true);
    }
  };

  if (wide) {
    return (
      <div>
        <button type="button" aria-pressed={isFav} onClick={onClick} className={`btn w-full border ${isFav ? 'border-accent bg-accent/15 text-fg' : 'border-line text-muted'}`}>
          <Icon name="star" size={20} filled={isFav} className={isFav ? 'text-accent' : ''} />
          {isFav ? 'Med priljubljenimi' : 'Dodaj med priljubljene'}
        </button>
        {err && <p className="mt-1 text-sm text-bad">Ni shranjeno. Preveri povezavo in poskusi znova.</p>}
      </div>
    );
  }
  return (
    <button
      type="button"
      aria-pressed={isFav}
      aria-label={isFav ? `Odstrani ${name} iz priljubljenih` : `Dodaj ${name} med priljubljene`}
      onClick={onClick}
      className={`flex min-h-tap min-w-tap shrink-0 items-center justify-center rounded-xl ${isFav ? 'text-accent' : err ? 'text-bad' : 'text-muted'} active:bg-raised`}
    >
      <Icon name="star" size={22} filled={isFav} />
    </button>
  );
}
