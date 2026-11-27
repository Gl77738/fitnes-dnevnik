// Generator programa: čista, deterministična funkcija.
// generateProgram(profile, exercises) → isti vhod vedno da isti program.

import { ALL_GEAR } from './types';
import type {
  DayType,
  EquipmentAccess,
  Gear,
  Exercise,
  Goal,
  Level,
  Muscle,
  Pattern,
  PlannedExerciseDraft,
  ProfileInput,
  ProgramDraft,
  Split,
} from './types';

// ── Korak 1: parametri glede na cilj ─────────────────────────────────────────
export interface GoalParams {
  compoundReps: [number, number];
  isolationReps: [number, number];
  sets: [number, number];
  restSec: [number, number];
}

export const GOAL_PARAMS: Record<Goal, GoalParams> = {
  strength: { compoundReps: [3, 6], isolationReps: [8, 12], sets: [4, 5], restSec: [150, 180] },
  hypertrophy: { compoundReps: [6, 10], isolationReps: [10, 15], sets: [3, 4], restSec: [90, 120] },
  fatloss: { compoundReps: [8, 12], isolationReps: [12, 15], sets: [3, 3], restSec: [60, 90] },
  conditioning: { compoundReps: [10, 15], isolationReps: [12, 20], sets: [2, 3], restSec: [45, 60] },
  health: { compoundReps: [10, 15], isolationReps: [12, 20], sets: [2, 3], restSec: [45, 60] },
};

// ── Korak 2: razdelitev glede na dneve ───────────────────────────────────────
export interface SplitPlan {
  split: Split;
  days: { name: string; dayType: DayType; variant: 'A' | 'B' }[];
}

export function chooseSplit(daysPerWeek: number): SplitPlan {
  const d = Math.min(6, Math.max(2, Math.round(daysPerWeek)));
  if (d <= 3) {
    const days: SplitPlan['days'] = [];
    for (let i = 0; i < d; i++) {
      const v = i % 2 === 0 ? 'A' : 'B';
      days.push({ name: `Full body ${v}`, dayType: 'full', variant: v });
    }
    return { split: 'full_body', days };
  }
  if (d === 4) {
    return {
      split: 'upper_lower',
      days: [
        { name: 'Upper A', dayType: 'upper', variant: 'A' },
        { name: 'Lower A', dayType: 'lower', variant: 'A' },
        { name: 'Upper B', dayType: 'upper', variant: 'B' },
        { name: 'Lower B', dayType: 'lower', variant: 'B' },
      ],
    };
  }
  if (d === 5) {
    return {
      split: 'ul_ppl',
      days: [
        { name: 'Upper', dayType: 'upper', variant: 'A' },
        { name: 'Lower', dayType: 'lower', variant: 'A' },
        { name: 'Push', dayType: 'push', variant: 'A' },
        { name: 'Pull', dayType: 'pull', variant: 'A' },
        { name: 'Legs', dayType: 'legs', variant: 'A' },
      ],
    };
  }
  return {
    split: 'ppl',
    days: [
      { name: 'Push A', dayType: 'push', variant: 'A' },
      { name: 'Pull A', dayType: 'pull', variant: 'A' },
      { name: 'Legs A', dayType: 'legs', variant: 'A' },
      { name: 'Push B', dayType: 'push', variant: 'B' },
      { name: 'Pull B', dayType: 'pull', variant: 'B' },
      { name: 'Legs B', dayType: 'legs', variant: 'B' },
    ],
  };
}

export const SPLIT_LABEL: Record<Split, string> = {
  full_body: 'Full body',
  upper_lower: 'Upper/Lower',
  ul_ppl: 'Upper/Lower + PPL',
  ppl: 'Push/Pull/Legs',
};

// ── Korak 3: vzorci gibanja na dan (po prioriteti) ───────────────────────────
export type Slot =
  | { kind: 'compound'; pattern: Exclude<Pattern, 'isolation'> }
  | { kind: 'isolation'; muscle: Muscle };

const c = (pattern: Exclude<Pattern, 'isolation'>): Slot => ({ kind: 'compound', pattern });
const iso = (muscle: Muscle): Slot => ({ kind: 'isolation', muscle });

export const DAY_SLOTS: Record<DayType, { A: Slot[]; B: Slot[] }> = {
  full: {
    A: [c('squat'), c('push_h'), c('pull_h'), c('push_v'), c('hinge'), c('core'), iso('shoulders'), iso('biceps')],
    B: [c('hinge'), c('pull_v'), c('push_h'), c('lunge'), c('pull_h'), c('core'), iso('triceps'), iso('calves')],
  },
  upper: {
    A: [c('push_h'), c('pull_h'), c('push_v'), c('pull_v'), iso('shoulders'), iso('biceps'), iso('triceps'), iso('rear_delts')],
    B: [c('push_v'), c('pull_v'), c('push_h'), c('pull_h'), iso('triceps'), iso('biceps'), iso('shoulders'), iso('rear_delts')],
  },
  lower: {
    A: [c('squat'), c('hinge'), c('lunge'), c('core'), iso('hamstrings'), iso('calves'), iso('quads'), iso('glutes')],
    B: [c('hinge'), c('squat'), c('lunge'), c('core'), iso('quads'), iso('calves'), iso('hamstrings'), iso('glutes')],
  },
  push: {
    A: [c('push_h'), c('push_v'), c('push_h'), iso('chest'), iso('shoulders'), iso('triceps'), c('core'), iso('triceps')],
    B: [c('push_v'), c('push_h'), c('push_h'), iso('shoulders'), iso('chest'), iso('triceps'), c('core'), iso('shoulders')],
  },
  pull: {
    A: [c('pull_v'), c('pull_h'), c('pull_v'), iso('rear_delts'), iso('biceps'), c('core'), iso('biceps'), iso('upper_back')],
    B: [c('pull_h'), c('pull_v'), c('pull_h'), iso('biceps'), iso('rear_delts'), c('core'), iso('lats'), iso('biceps')],
  },
  legs: {
    A: [c('squat'), c('hinge'), c('lunge'), iso('quads'), iso('hamstrings'), iso('calves'), c('core'), iso('glutes')],
    B: [c('hinge'), c('squat'), c('lunge'), iso('hamstrings'), iso('glutes'), iso('calves'), c('core'), iso('quads')],
  },
};

// ── Korak 5: obseg glede na čas ──────────────────────────────────────────────
export function exerciseCount(minutes: number, level: Level): number {
  if (minutes <= 30) return 4;
  if (minutes <= 45) return 5;
  if (minutes <= 60) return 6;
  return level === 'beginner' ? 7 : 8;
}

/** Odreže sloti na `count`: najprej odvečne izolacijske (od zadnje), nato najnižje po prioriteti. */
export function trimSlots(slots: Slot[], count: number): Slot[] {
  const keep = slots.map(() => true);
  let n = slots.length;
  for (let i = slots.length - 1; i >= 0 && n > count; i--) {
    if (slots[i].kind === 'isolation') {
      keep[i] = false;
      n--;
    }
  }
  for (let i = slots.length - 1; i >= 0 && n > count; i--) {
    if (keep[i]) {
      keep[i] = false;
      n--;
    }
  }
  return slots.filter((_, i) => keep[i]);
}

// ── Korak 4: izbira vaj ──────────────────────────────────────────────────────
// Oprema, ki jo prinaša posamezna izbira »kje treniraš«, ko uporabnik ni izbral posameznih kosov.
const ACCESS_GEAR: Record<EquipmentAccess, Gear[]> = {
  home: ['band'],
  weights: ['band', 'dumbbell', 'kettlebell', 'barbell', 'rack', 'bench', 'pullup_bar'],
  gym: ALL_GEAR,
};

type GearProfile = Pick<ProfileInput, 'equipment' | 'limitations'> & { gear?: Gear[] };

/** Oprema, ki jo ima uporabnik (lastna teža je vedno na voljo). */
export function availableGear(profile: Pick<GearProfile, 'equipment' | 'gear'>): Set<Gear> {
  if (profile.equipment.includes('gym')) return new Set(ALL_GEAR);
  if (profile.gear) return new Set(profile.gear);
  const s = new Set<Gear>();
  for (const a of profile.equipment) for (const g of ACCESS_GEAR[a] ?? []) s.add(g);
  return s;
}

/** Potrebna oprema vaje; starejši zapisi brez `requires` se izpeljejo iz glavne opreme. */
export function requirementsOf(ex: Pick<Exercise, 'equipment' | 'requires'>): Gear[][] {
  if (ex.requires) return ex.requires;
  return ex.equipment === 'bodyweight' ? [] : [[ex.equipment as Gear]];
}

export function hasGearFor(ex: Pick<Exercise, 'equipment' | 'requires'>, gear: Set<Gear>): boolean {
  return requirementsOf(ex).every((group) => group.some((g) => gear.has(g)));
}

export function isAllowed(ex: Exercise, profile: GearProfile): boolean {
  if (!hasGearFor(ex, availableGear(profile))) return false;
  return !ex.avoidFor.some((l) => profile.limitations.includes(l));
}

function slotMatches(ex: Exercise, slot: Slot): boolean {
  if (slot.kind === 'compound') return ex.pattern === slot.pattern;
  return ex.pattern === 'isolation' && ex.primaryMuscle === slot.muscle;
}

const TARGET_DIFFICULTY: Record<Level, number> = { beginner: 1, intermediate: 2, advanced: 3 };

/**
 * Kandidati za slot: najprej priljubljene, nato po primernosti za raven (stabilnost/zahtevnost),
 * nato po vrstnem redu v knjižnici.
 */
export function rankCandidates(
  slot: Slot,
  exercises: Exercise[],
  profile: ProfileInput,
  favorites: readonly string[] = [],
): Exercise[] {
  const target = TARGET_DIFFICULTY[profile.level];
  const fav = new Set(favorites);
  return exercises
    .map((ex, idx) => ({ ex, idx, f: fav.has(ex.id) ? 0 : 1 }))
    .filter(({ ex }) => slotMatches(ex, slot) && isAllowed(ex, profile))
    .sort(
      (a, b) =>
        a.f - b.f || Math.abs(a.ex.difficulty - target) - Math.abs(b.ex.difficulty - target) || a.idx - b.idx,
    )
    .map(({ ex }) => ex);
}

function rotate<T>(arr: T[], k: number): T[] {
  if (arr.length === 0) return arr;
  const s = ((k % arr.length) + arr.length) % arr.length;
  return arr.slice(s).concat(arr.slice(0, s));
}

export function weeksFor(level: Level): number {
  return level === 'beginner' ? 8 : level === 'intermediate' ? 6 : 4;
}

export interface GenerateOptions {
  /** Različica za »Generiraj znova«: zamakne izbiro med enakovrednimi kandidati. */
  variant?: number;
  /** Priljubljene vaje imajo prednost pri izbiri. */
  favorites?: readonly string[];
}

export function generateProgram(
  profile: ProfileInput,
  exercises: Exercise[],
  options: GenerateOptions = {},
): ProgramDraft {
  const variant = options.variant ?? 0;
  const fav = new Set(options.favorites ?? []);
  const params = GOAL_PARAMS[profile.goal];
  const plan = chooseSplit(profile.daysPerWeek);
  const count = exerciseCount(profile.sessionMinutes, profile.level);
  const advanced = profile.level === 'advanced';
  const compoundSets = advanced ? params.sets[1] : params.sets[0];
  const isolationSets = Math.min(compoundSets, 3);

  // Vaje, uporabljene kjerkoli v programu – A/B dnevi naj se ne ponavljajo.
  const usedInProgram = new Set<string>();

  const days = plan.days.map((d, dayIdx) => {
    const slots = trimSlots(DAY_SLOTS[d.dayType][d.variant], count);
    const usedInDay = new Set<string>();
    const planned: PlannedExerciseDraft[] = [];

    slots.forEach((slot, slotIdx) => {
      const ranked = rankCandidates(slot, exercises, profile, options.favorites);
      if (ranked.length === 0) return;
      // variant zamakne le znotraj najboljše skupine (priljubljenost + primernost), da ostane izbira smiselna
      const groupKey = (e: Exercise) =>
        `${fav.has(e.id) ? 0 : 1}:${Math.abs(e.difficulty - TARGET_DIFFICULTY[profile.level])}`;
      const top = ranked.filter((e) => groupKey(e) === groupKey(ranked[0]));
      const ordered = [...rotate(top, variant + (variant ? dayIdx + slotIdx : 0)), ...ranked.slice(top.length)];
      const pick =
        ordered.find((e) => !usedInProgram.has(e.id) && !usedInDay.has(e.id)) ??
        ordered.find((e) => !usedInDay.has(e.id));
      if (!pick) return;
      usedInProgram.add(pick.id);
      usedInDay.add(pick.id);

      const isCompound = pick.type === 'compound';
      const [repMin, repMax] = isCompound ? params.compoundReps : params.isolationReps;
      planned.push({
        exerciseId: pick.id,
        order: planned.length,
        sets: isCompound ? compoundSets : isolationSets,
        repMin,
        repMax,
        restSec: isCompound ? params.restSec[1] : params.restSec[0],
      });
    });

    return { order: dayIdx, name: d.name, dayType: d.dayType, exercises: planned };
  });

  const weeks = weeksFor(profile.level);
  return {
    name: `${SPLIT_LABEL[plan.split]}, ${plan.days.length} dni, ${weeks} tednov`,
    split: plan.split,
    weeks,
    days,
  };
}

/** Serije, ponovitve in počitek za vajo, ki jo uporabnik doda sam (enaka pravila kot generator). */
export function plannedFor(
  ex: Exercise,
  profile: Pick<ProfileInput, 'goal' | 'level'>,
): Omit<PlannedExerciseDraft, 'exerciseId' | 'order'> {
  const params = GOAL_PARAMS[profile.goal];
  const compoundSets = profile.level === 'advanced' ? params.sets[1] : params.sets[0];
  const isCompound = ex.type === 'compound';
  const [repMin, repMax] = isCompound ? params.compoundReps : params.isolationReps;
  return {
    sets: isCompound ? compoundSets : Math.min(compoundSets, 3),
    repMin,
    repMax,
    restSec: isCompound ? params.restSec[1] : params.restSec[0],
  };
}

/** Uredi seznam vaj tako, da so priljubljene na vrhu (sicer ohrani vrstni red). */
export function favoritesFirst<T extends { id: string }>(list: T[], favorites: readonly string[]): T[] {
  const fav = new Set(favorites);
  return [...list.filter((e) => fav.has(e.id)), ...list.filter((e) => !fav.has(e.id))];
}

/** Zamenjave za vajo: najprej ročno določene iz knjižnice, nato drugi kandidati za isti vzorec/mišico. */
export function findAlternatives(
  exercise: Exercise,
  exercises: Exercise[],
  profile: ProfileInput,
  exclude: string[] = [],
  favorites: readonly string[] = [],
): Exercise[] {
  const slot: Slot =
    exercise.pattern === 'isolation'
      ? { kind: 'isolation', muscle: exercise.primaryMuscle }
      : { kind: 'compound', pattern: exercise.pattern };
  const skip = new Set([exercise.id, ...exclude]);
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const listed = exercise.alternatives
    .map((id) => byId.get(id))
    .filter((e): e is Exercise => !!e && isAllowed(e, profile) && !skip.has(e.id));
  const ranked = rankCandidates(slot, exercises, profile).filter((e) => !skip.has(e.id));
  const out: Exercise[] = [];
  for (const e of [...listed, ...ranked]) if (!out.includes(e)) out.push(e);
  return favoritesFirst(out, favorites);
}
