import { useState } from 'react';
import type { Exercise } from '../domain/types';

/** Začetni in končni položaj vaje. */
export function ExerciseImages({ ex }: { ex: Exercise }) {
  const [broken, setBroken] = useState(false);
  if (!ex.images?.length || broken) return null;
  return (
    <figure>
      <div className="grid grid-cols-2 gap-2">
        {ex.images.slice(0, 2).map((src, i) => (
          <div key={src} className="relative overflow-hidden rounded-xl bg-white">
            <img
              src={src}
              alt={`${ex.name}, ${i === 0 ? 'začetni' : 'končni'} položaj`}
              loading="lazy"
              decoding="async"
              width={480}
              height={320}
              className="block aspect-[3/2] h-auto w-full max-w-full object-cover"
              onError={() => setBroken(true)}
            />
            <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/65 px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white">
              {i === 0 ? 'Začetek' : 'Konec'}
            </span>
          </div>
        ))}
      </div>
      {ex.imageApprox && <figcaption className="mt-1.5 text-xs text-muted">Sliki prikazujeta podoben gib z drugo opremo.</figcaption>}
    </figure>
  );
}

/** Majhna sličica (začetni položaj) za sezname in trening. */
export function ExerciseThumb({ ex, size = 48 }: { ex: Exercise | undefined; size?: number }) {
  const [broken, setBroken] = useState(false);
  const src = ex?.images?.[0];
  return (
    <span
      className="block shrink-0 overflow-hidden rounded-lg bg-raised"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {src && !broken && (
        <img src={src} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" onError={() => setBroken(true)} />
      )}
    </span>
  );
}
