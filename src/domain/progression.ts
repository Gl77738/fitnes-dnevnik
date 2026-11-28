// Dvojna progresija: čista funkcija, ki iz zadnjih treningov predlaga težo in ponovitve.

export interface SetResult {
  weight: number;
  reps: number;
  completed: boolean;
  isWarmup?: boolean;
}

export interface ProgressionTarget {
  sets: number;
  repMin: number;
  repMax: number;
  isLower: boolean;
  startWeight?: number;
}

export interface ProgressionOptions {
  /** Korak za zgornji del telesa (privzeto 2,5 kg). */
  upperStep?: number;
  /** Korak za spodnji del telesa (privzeto 5 kg). */
  lowerStep?: number;
  /** Zaokroževanje teže (privzeto 2,5 kg). */
  rounding?: number;
}

export type ProgressionReason = 'first' | 'increase' | 'decrease' | 'repeat' | 'deload';

export interface Suggestion {
  weight: number | null; // null = uporabnik vnese prvič
  reps: number;
  reason: ProgressionReason;
}

const roundTo = (w: number, step: number) => Math.round(w / step) * step;

function working(sets: SetResult[]): SetResult[] {
  return sets.filter((s) => s.completed && !s.isWarmup);
}

function workingWeight(sets: SetResult[]): number {
  // teža, s katero je bila opravljena večina serij; ob neodločenem največja
  const counts = new Map<number, number>();
  for (const s of sets) counts.set(s.weight, (counts.get(s.weight) ?? 0) + 1);
  let best = sets[0].weight;
  let bestN = 0;
  for (const [w, n] of counts) if (n > bestN || (n === bestN && w > best)) [best, bestN] = [w, n];
  return best;
}

/**
 * @param history Opravljeni treningi te vaje, NAJNOVEJŠI PRVI; vsak je seznam serij.
 */
export function suggestNext(
  target: ProgressionTarget,
  history: SetResult[][],
  options: ProgressionOptions = {},
): Suggestion {
  const upperStep = options.upperStep ?? 2.5;
  const lowerStep = options.lowerStep ?? 5;
  const rounding = options.rounding ?? 2.5;
  const sessions = history.map(working).filter((s) => s.length > 0);

  if (sessions.length === 0) {
    return { weight: target.startWeight ?? null, reps: target.repMin, reason: 'first' };
  }

  const last = sessions[0];
  const weight = workingWeight(last);

  // 1) vse načrtovane serije opravljene z repMax → večja teža, ponovitve nazaj na repMin
  const allTop = last.length >= target.sets && last.every((s) => s.reps >= target.repMax);
  if (allTop) {
    if (weight <= 0) {
      // vaja z lastno težo: ostani na vrhu razpona (dodaj obremenitev ali težjo različico)
      return { weight: 0, reps: target.repMax, reason: 'increase' };
    }
    const step = target.isLower ? lowerStep : upperStep;
    return { weight: weight + step, reps: target.repMin, reason: 'increase' };
  }

  // 2) kakšna serija pod repMin dva treninga zapored → teža −10 %
  const below = (s: SetResult[]) => s.some((x) => x.reps < target.repMin);
  if (sessions.length >= 2 && below(sessions[0]) && below(sessions[1]) && weight > 0) {
    const lowered = roundTo(weight * 0.9, rounding);
    return { weight: Math.max(0, Math.min(lowered, weight - rounding)), reps: target.repMin, reason: 'decrease' };
  }

  // 3) sicer ista teža, cilj je več ponovitev
  const minReps = Math.min(...last.map((s) => s.reps));
  const reps = Math.max(target.repMin, Math.min(target.repMax, minReps + 1));
  return { weight, reps, reason: 'repeat' };
}
