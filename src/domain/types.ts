// Skupni tipi domene. Brez odvisnosti od Reacta ali podatkovne plasti.

export type Goal = 'strength' | 'hypertrophy' | 'fatloss' | 'conditioning' | 'health';
export type Level = 'beginner' | 'intermediate' | 'advanced';
/** Oprema, ki jo ima uporabnik na voljo (vprašalnik). */
/** Kje uporabnik trenira. »weights« je stara izbira (pred izbiro posamezne opreme). */
export type EquipmentAccess = 'home' | 'weights' | 'gym';
/** Posamezen kos opreme, ki ga ima uporabnik doma. */
export type Gear =
  | 'dumbbell'
  | 'kettlebell'
  | 'barbell'
  | 'rack'
  | 'bench'
  | 'pullup_bar'
  | 'wall_bars'
  | 'band'
  | 'dip_station'
  | 'cable'
  | 'machine';
export const ALL_GEAR: Gear[] = [
  'dumbbell',
  'kettlebell',
  'barbell',
  'rack',
  'bench',
  'pullup_bar',
  'wall_bars',
  'band',
  'dip_station',
  'cable',
  'machine',
];
/** Oprema, ki jo vaja potrebuje. */
export type Equipment =
  | 'bodyweight'
  | 'band'
  | 'dumbbell'
  | 'kettlebell'
  | 'barbell'
  | 'pullup_bar'
  | 'machine'
  | 'cable';
export type Limitation = 'knee' | 'lower_back' | 'shoulder' | 'wrist';
export type Pattern =
  | 'squat'
  | 'hinge'
  | 'push_h'
  | 'push_v'
  | 'pull_h'
  | 'pull_v'
  | 'lunge'
  | 'core'
  | 'isolation';
export type Muscle =
  | 'chest'
  | 'lats'
  | 'upper_back'
  | 'shoulders'
  | 'rear_delts'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'abs'
  | 'lower_back';
export type Split = 'full_body' | 'full_emphasis' | 'upper_lower' | 'ul_ppl' | 'ppl' | 'preset';
export type DayType = 'full' | 'emph_push' | 'emph_pull' | 'emph_legs' | 'upper' | 'lower' | 'push' | 'pull' | 'legs';
export type Unit = 'kg' | 'lb';

export interface Entity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProfileInput {
  goal: Goal;
  level: Level;
  daysPerWeek: number; // 2–6
  sessionMinutes: 30 | 45 | 60 | 90;
  equipment: EquipmentAccess[];
  /** Oprema doma (le pri equipment = ['home']). Lastna teža je vedno na voljo. */
  gear?: Gear[];
  limitations: Limitation[];
  unit: Unit;
  bodyweight?: number;
}
export type Profile = Entity &
  ProfileInput & {
    /** Priljubljene vaje (id-ji). */
    favorites?: string[];
  };

export interface Exercise {
  id: string;
  name: string;
  primaryMuscle: Muscle;
  secondaryMuscles: Muscle[];
  equipment: Equipment;
  type: 'compound' | 'isolation';
  pattern: Pattern;
  isLower: boolean;
  /** 1 = stabilna različica (stroj, ročke), 3 = zahtevna (prosti drog). */
  difficulty: 1 | 2 | 3;
  /**
   * Potrebna oprema: vsaka skupina mora biti izpolnjena, znotraj skupine zadošča en kos.
   * Npr. [['barbell'], ['rack'], ['bench']] ali [['pullup_bar', 'wall_bars']]. Prazno = lastna teža.
   */
  requires?: Gear[][];
  /** Omejitve, pri katerih se vaja ne predlaga. */
  avoidFor: Limitation[];
  instructions: string;
  alternatives: string[];
  /** Enonožna ali enoročna vaja (ne pod 6 ponovitev). */
  unilateral?: boolean;
  /** Vaja se meri v sekundah (deska …): ponovitve pomenijo sekunde. */
  timed?: boolean;
  /** Slike izvedbe: [začetni položaj, končni položaj] (relativne poti). */
  images?: string[];
  /** Slika prikazuje podoben gib, ne točno te različice. */
  imageApprox?: boolean;
  custom?: boolean;
}

/** Načrtovana vaja, kot jo vrne generator (brez id-jev baze). */
export interface PlannedExerciseDraft {
  exerciseId: string;
  order: number;
  sets: number;
  repMin: number;
  repMax: number;
  restSec: number;
  startWeight?: number;
  /** Opomba k izvedbi, npr. »na nogo«, »superseta z …«. */
  note?: string;
}
export interface ProgramDayDraft {
  order: number;
  name: string;
  dayType: DayType;
  exercises: PlannedExerciseDraft[];
}
export interface ProgramDraft {
  name: string;
  split: Split;
  weeks: number;
  /** Razbremenilni teden (polovica serij, ista teža). */
  deloadWeek?: number;
  /** Program iz predloge (id predloge). */
  presetId?: string;
  days: ProgramDayDraft[];
}

// Zapisi v bazi (sedem zbirk iz specifikacije)
export interface Program extends Entity {
  name: string;
  split: Split;
  weeks: number;
  startDate: string; // YYYY-MM-DD
  isActive: boolean;
  generatorInput: ProfileInput;
  deloadWeek?: number;
  presetId?: string;
  /** Indeks naslednjega dneva v programu (premakne se ob zaključku ali preskoku). */
  nextDayIndex?: number;
}
export interface ProgramDay extends Entity {
  programId: string;
  order: number;
  name: string;
  dayType: DayType;
}
export interface PlannedExercise extends Entity {
  programDayId: string;
  exerciseId: string;
  order: number;
  sets: number;
  repMin: number;
  repMax: number;
  restSec: number;
  startWeight?: number;
  note?: string;
}
export interface Workout extends Entity {
  programDayId?: string;
  programId?: string;
  dayName?: string;
  date: string; // YYYY-MM-DD
  startedAt: string;
  finishedAt?: string | null;
  notes?: string;
  /** Trening v razbremenilnem tednu. */
  deload?: boolean;
  /** Vrstni red vaj na treningu (vključno z zamenjavami). */
  plan?: { plannedExerciseId?: string; exerciseId: string }[];
}
export interface WorkoutSet extends Entity {
  workoutId: string;
  exerciseId: string;
  setNumber: number;
  weight: number;
  reps: number;
  rpe?: number;
  isWarmup: boolean;
  completed: boolean;
}
