import { useEffect, useRef, useState } from 'react';
import { useWorkout } from '../store/workout';

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** Velik odštevalnik počitka na dnu; ob koncu vibrira (če naprava podpira). */
export function RestTimer() {
  const rest = useWorkout((s) => s.rest);
  const adjust = useWorkout((s) => s.adjustRest);
  const stop = useWorkout((s) => s.stopRest);
  const [now, setNow] = useState(Date.now());
  const fired = useRef<number | null>(null);

  useEffect(() => {
    if (!rest) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [rest]);

  const left = rest ? Math.max(0, Math.ceil((rest.endsAt - now) / 1000)) : 0;
  useEffect(() => {
    if (rest && left === 0 && fired.current !== rest.endsAt) {
      fired.current = rest.endsAt;
      try {
        navigator.vibrate?.([250, 120, 250]);
      } catch {
        /* ni podprto */
      }
    }
  }, [rest, left]);

  if (!rest) return null;
  const done = left === 0;
  const pct = Math.min(100, ((rest.total - left) / rest.total) * 100);

  return (
    <div className="card relative overflow-hidden border border-line" role="timer" aria-live="off" aria-label="Počitek">
      <div className={`absolute inset-y-0 left-0 ${done ? 'bg-ok/20' : 'bg-accent/15'}`} style={{ width: `${pct}%` }} />
      <div className="relative flex items-center gap-2 p-2">
        <button type="button" className="btn-ghost num px-3 text-lg" onClick={() => adjust(-15)} aria-label="Počitek −15 sekund">
          −15
        </button>
        <div className="min-w-0 flex-1 text-center">
          <p className="eyebrow">{done ? 'Naslednja serija' : 'Počitek'}</p>
          <p className={`num text-[40px] font-bold leading-none ${done ? 'text-ok' : 'text-fg'}`}>{mmss(left)}</p>
        </div>
        <button type="button" className="btn-ghost num px-3 text-lg" onClick={() => adjust(15)} aria-label="Počitek +15 sekund">
          +15
        </button>
        <button type="button" className="btn-quiet px-3 text-sm" onClick={stop}>
          {done ? 'Zapri' : 'Preskoči'}
        </button>
      </div>
    </div>
  );
}
