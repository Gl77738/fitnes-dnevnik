// Izpeljane vrednosti iz serij (ne shranjujejo se).

export interface StatSet {
  exerciseId: string;
  weight: number;
  reps: number;
  completed: boolean;
  isWarmup?: boolean;
}

/** Ocenjeni 1RM po Epleyu: teža × (1 + ponovitve / 30). Pri 1 ponovitvi je enak teži. */
export function e1rm(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return weight;
  return weight * (1 + reps / 30);
}

const counted = (s: StatSet) => s.completed && !s.isWarmup;

/** Volumen: vsota teža × ponovitve opravljenih delovnih serij. */
export function volume(sets: StatSet[]): number {
  return sets.filter(counted).reduce((sum, s) => sum + s.weight * s.reps, 0);
}

export interface Records {
  maxWeight: number;
  maxE1rm: number;
  /** največ ponovitev pri dani teži */
  repsAtWeight: Record<string, number>;
}

export function records(sets: StatSet[]): Records {
  const r: Records = { maxWeight: 0, maxE1rm: 0, repsAtWeight: {} };
  for (const s of sets.filter(counted)) {
    r.maxWeight = Math.max(r.maxWeight, s.weight);
    r.maxE1rm = Math.max(r.maxE1rm, e1rm(s.weight, s.reps));
    const k = String(s.weight);
    r.repsAtWeight[k] = Math.max(r.repsAtWeight[k] ?? 0, s.reps);
  }
  return r;
}

export type RecordKind = 'weight' | 'e1rm' | 'reps';
export interface NewRecord {
  exerciseId: string;
  kind: RecordKind;
  value: number;
  weight?: number;
}

/** Novi osebni rekordi v `current` glede na `previous` (vse prejšnje serije). Prvi trening vaje ne šteje kot rekord. */
export function newRecords(previous: StatSet[], current: StatSet[]): NewRecord[] {
  const out: NewRecord[] = [];
  const ids = [...new Set(current.filter(counted).map((s) => s.exerciseId))];
  for (const id of ids) {
    const prev = previous.filter((s) => s.exerciseId === id && counted(s));
    if (prev.length === 0) continue;
    const before = records(prev);
    const now = records(current.filter((s) => s.exerciseId === id));
    if (now.maxWeight > before.maxWeight && now.maxWeight > 0)
      out.push({ exerciseId: id, kind: 'weight', value: now.maxWeight });
    else if (now.maxE1rm > before.maxE1rm + 1e-9 && now.maxE1rm > 0)
      out.push({ exerciseId: id, kind: 'e1rm', value: Math.round(now.maxE1rm * 10) / 10 });
    else {
      for (const [w, reps] of Object.entries(now.repsAtWeight)) {
        const old = before.repsAtWeight[w];
        if (old !== undefined && reps > old) {
          out.push({ exerciseId: id, kind: 'reps', value: reps, weight: Number(w) });
          break;
        }
      }
    }
  }
  return out;
}
