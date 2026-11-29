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

// ── Vloge vaj in predpis glede na cilj ───────────────────────────────────────
/** main = glavna vaja dneva, secondary = pomožna osnovna, accessory = izolacijska, core = trup. */
export type Role = 'main' | 'secondary' | 'accessory' | 'core';

export interface Prescription {
  reps: [number, number];
  sets: Record<Level, number>;
  restSec: number;
}

const L = (beginner: number, intermediate: number, advanced: number): Record<Level, number> => ({
  beginner,
  intermediate,
  advanced,
});

export const ROLE_PARAMS: Record<Goal, Record<Role, Prescription>> = {
  strength: {
    main: { reps: [3, 5], sets: L(3, 4, 4), restSec: 180 },
    secondary: { reps: [5, 8], sets: L(3, 3, 3), restSec: 150 },
    accessory: { reps: [8, 12], sets: L(2, 2, 3), restSec: 75 },
    core: { reps: [8, 12], sets: L(2, 2, 2), restSec: 60 },
  },
  hypertrophy: {
    main: { reps: [5, 8], sets: L(3, 3, 3), restSec: 150 },
    secondary: { reps: [8, 12], sets: L(3, 3, 3), restSec: 90 },
    accessory: { reps: [10, 15], sets: L(2, 3, 3), restSec: 60 },
    core: { reps: [10, 15], sets: L(2, 2, 2), restSec: 45 },
  },
  fatloss: {
    main: { reps: [8, 10], sets: L(3, 3, 3), restSec: 90 },
    secondary: { reps: [10, 12], sets: L(2, 3, 3), restSec: 75 },
    accessory: { reps: [12, 15], sets: L(2, 2, 3), restSec: 45 },
    core: { reps: [12, 15], sets: L(2, 2, 2), restSec: 45 },
  },
  conditioning: {
    main: { reps: [10, 12], sets: L(2, 3, 3), restSec: 60 },
    secondary: { reps: [12, 15], sets: L(2, 3, 3), restSec: 45 },
    accessory: { reps: [15, 20], sets: L(2, 2, 3), restSec: 45 },
    core: { reps: [15, 20], sets: L(2, 2, 3), restSec: 30 },
  },
  health: {
    main: { reps: [8, 12], sets: L(2, 3, 3), restSec: 90 },
    secondary: { reps: [10, 15], sets: L(2, 3, 3), restSec: 60 },
    accessory: { reps: [12, 15], sets: L(2, 2, 2), restSec: 60 },
    core: { reps: [10, 15], sets: L(2, 2, 2), restSec: 45 },
  },
};

/** Vaje, ki se merijo v sekundah (deska …): ponovitve so sekunde. */
const TIMED_REPS: Record<Level, [number, number]> = { beginner: [20, 30], intermediate: [30, 45], advanced: [30, 45] };

// Ocena časa: delo na serijo (s), ogrevanje na začetku in stopnjevanje teže pri glavnih vajah (min).
const WORK_SEC: Record<Role, number> = { main: 50, secondary: 40, accessory: 35, core: 35 };
export const WARMUP_MIN = 5;
/** Najmanj serij na vajo, ko je časa malo. */
const MIN_SETS = 2;
/** Vaje s prioriteto do te meje so ključne in dobijo polne serije pred dodatnimi vajami. */
const CORE_PRIO = 6;
/** Pod tem deležem izbranega časa trening dobi dodatne serije. */
const UNDERFILL = 0.8;
const RAMP_MIN = 3;

// ── Razdelitev glede na dneve ────────────────────────────────────────────────
export type Variant = 'A' | 'B' | 'C';
export interface SplitPlan {
  split: Split;
  days: { name: string; dayType: DayType; variant: Variant }[];
}

export function chooseSplit(daysPerWeek: number): SplitPlan {
  const d = Math.min(6, Math.max(2, Math.round(daysPerWeek)));
  if (d === 2) {
    return {
      split: 'full_body',
      days: [
        { name: 'Celo telo A', dayType: 'full', variant: 'A' },
        { name: 'Celo telo B', dayType: 'full', variant: 'B' },
      ],
    };
  }
  if (d === 3) {
    return {
      split: 'full_emphasis',
      days: [
        { name: 'A · Prsi, ramena, triceps', dayType: 'emph_push', variant: 'A' },
        { name: 'B · Hrbet in biceps', dayType: 'emph_pull', variant: 'A' },
        { name: 'C · Noge in zadnjica', dayType: 'emph_legs', variant: 'A' },
      ],
    };
  }
  if (d === 4) {
    return {
      split: 'upper_lower',
      days: [
        { name: 'Zgornji del A', dayType: 'upper', variant: 'A' },
        { name: 'Spodnji del A', dayType: 'lower', variant: 'A' },
        { name: 'Zgornji del B', dayType: 'upper', variant: 'B' },
        { name: 'Spodnji del B', dayType: 'lower', variant: 'B' },
      ],
    };
  }
  if (d === 5) {
    return {
      split: 'ul_ppl',
      days: [
        { name: 'Zgornji del', dayType: 'upper', variant: 'A' },
        { name: 'Spodnji del', dayType: 'lower', variant: 'A' },
        { name: 'Potisk', dayType: 'push', variant: 'A' },
        { name: 'Poteg', dayType: 'pull', variant: 'A' },
        { name: 'Noge', dayType: 'legs', variant: 'B' },
      ],
    };
  }
  return {
    split: 'ppl',
    days: [
      { name: 'Potisk A', dayType: 'push', variant: 'A' },
      { name: 'Poteg A', dayType: 'pull', variant: 'A' },
      { name: 'Noge A', dayType: 'legs', variant: 'A' },
      { name: 'Potisk B', dayType: 'push', variant: 'B' },
      { name: 'Poteg B', dayType: 'pull', variant: 'B' },
      { name: 'Noge B', dayType: 'legs', variant: 'B' },
    ],
  };
}

export const SPLIT_LABEL: Record<Split, string> = {
  full_body: 'Celo telo',
  full_emphasis: 'Celo telo s poudarki',
  upper_lower: 'Zgornji/spodnji del',
  ul_ppl: 'Zgornji/spodnji + potisk/poteg/noge',
  ppl: 'Potisk/poteg/noge',
  preset: 'Predloga',
};

// ── Predloge dni ─────────────────────────────────────────────────────────────
/**
 * Slot v predlogi. Vrstni red v predlogi = vrstni red na treningu; `prio` (1 = najpomembnejše)
 * določa, kaj ostane, ko zmanjka časa. `spine: 'low'` izbere vajo brez težke obremenitve hrbtenice
 * (če obstaja), da je težak počep/predklon le pri glavnih vajah dni za noge.
 */
export interface Slot {
  role: Role;
  pattern?: Exclude<Pattern, 'isolation'>;
  muscle?: Muscle;
  prio: number;
  spine?: 'ok' | 'low';
}

const main = (pattern: Exclude<Pattern, 'isolation'>, prio: number): Slot => ({ role: 'main', pattern, prio });
const sec = (pattern: Exclude<Pattern, 'isolation'>, prio: number): Slot => ({ role: 'secondary', pattern, prio });
const acc = (muscle: Muscle, prio: number): Slot => ({ role: 'accessory', muscle, prio });
const core = (prio: number): Slot => ({ role: 'core', pattern: 'core', prio });

export const DAY_TEMPLATES: Record<DayType, Partial<Record<Variant, Slot[]>>> = {
  // 2 dni: vsak dan celo telo – sprednja in zadnja stran nog, potisk, poteg, roke/ramena; meča in trup enkrat.
  full: {
    A: [main('squat', 1), main('push_h', 2), sec('pull_h', 3), sec('hinge', 4), acc('biceps', 5), acc('shoulders', 6), acc('calves', 7), sec('push_v', 9), acc('triceps', 10)],
    B: [main('hinge', 1), main('pull_v', 2), sec('push_h', 3), sec('squat', 4), sec('pull_h', 6), acc('triceps', 5), acc('rear_delts', 7), core(8), acc('biceps', 10)],
  },
  // 3 dni: celo telo s poudarki. Vsaka večja skupina dobi delo vsaj 2-krat na teden.
  emph_push: {
    A: [main('push_h', 1), sec('push_h', 3), sec('squat', 2), sec('push_v', 4), sec('pull_h', 6), acc('triceps', 5), acc('shoulders', 7), core(8)],
  },
  emph_pull: {
    A: [main('pull_v', 1), sec('pull_h', 2), sec('push_h', 4), acc('hamstrings', 5), acc('biceps', 3), acc('rear_delts', 6), acc('biceps', 8), core(7)],
  },
  emph_legs: {
    A: [main('squat', 1), main('hinge', 2), sec('lunge', 4), acc('calves', 3), sec('pull_v', 5), acc('shoulders', 6), acc('triceps', 7), core(8), acc('hamstrings', 9)],
  },
  upper: {
    A: [main('push_h', 1), sec('pull_h', 2), sec('pull_v', 3), sec('push_v', 4), acc('shoulders', 5), acc('biceps', 6), acc('triceps', 7), acc('rear_delts', 8)],
    B: [main('pull_v', 1), sec('push_h', 2), sec('pull_h', 3), sec('push_v', 4), acc('triceps', 5), acc('biceps', 6), acc('chest', 7), acc('shoulders', 8)],
  },
  lower: {
    A: [main('squat', 1), sec('hinge', 2), sec('lunge', 4), acc('hamstrings', 3), acc('calves', 5), core(6), acc('quads', 7)],
    B: [main('hinge', 1), sec('squat', 2), acc('hamstrings', 3), acc('calves', 4), acc('glutes', 5), core(6), sec('lunge', 7)],
  },
  // Potisk/poteg brez trupa: trup je na dnevih za noge (2-3x na teden je dovolj).
  push: {
    A: [main('push_h', 1), sec('push_v', 2), sec('push_h', 3), acc('shoulders', 4), acc('triceps', 5), acc('chest', 6), acc('triceps', 7)],
    B: [main('push_v', 1), sec('push_h', 2), sec('push_h', 3), acc('triceps', 4), acc('shoulders', 5), acc('chest', 6), acc('triceps', 7)],
  },
  pull: {
    A: [main('pull_v', 1), sec('pull_h', 2), sec('pull_v', 3), acc('rear_delts', 4), acc('biceps', 5), acc('biceps', 6), acc('upper_back', 7)],
    B: [main('pull_h', 1), sec('pull_v', 2), sec('pull_h', 3), acc('biceps', 4), acc('rear_delts', 5), acc('lats', 6), acc('biceps', 7)],
  },
  legs: {
    A: [main('squat', 1), sec('hinge', 2), sec('lunge', 3), acc('quads', 4), acc('calves', 5), acc('hamstrings', 6), core(7), acc('glutes', 8)],
    B: [main('hinge', 1), sec('squat', 2), sec('lunge', 3), acc('hamstrings', 4), acc('calves', 5), acc('glutes', 6), core(7), acc('quads', 8)],
  },
};

/** Ali slot dovoli težko obremenitev hrbtenice (le glavni počep in predklon). */
function spineAllowed(slot: Slot): boolean {
  if (slot.spine) return slot.spine === 'ok';
  return slot.role === 'main' && (slot.pattern === 'squat' || slot.pattern === 'hinge');
}

/** Vaja težko obremeni hrbtenico (v knjižnici označena kot neprimerna pri težavah s križem). */
export function loadsSpine(ex: Pick<Exercise, 'avoidFor'>): boolean {
  return ex.avoidFor.includes('lower_back');
}

export function prescriptionFor(
  role: Role,
  ex: Pick<Exercise, 'timed' | 'unilateral'>,
  profile: Pick<ProfileInput, 'goal' | 'level'>,
): Omit<PlannedExerciseDraft, 'exerciseId' | 'order'> {
  const params = ROLE_PARAMS[profile.goal];
  const p = params[role];
  let reps = p.reps;
  let restSec = p.restSec;
  // začetnik se glavnih vaj uči v višjem območju ponovitev (tehnika, manjše tveganje)
  if (role === 'main' && profile.level === 'beginner') {
    reps = params.secondary.reps;
    restSec = Math.max(params.secondary.restSec, p.restSec - 30);
  }
  // enonožne/enoročne vaje ne pod 6 ponovitev
  if (ex.unilateral && reps[0] < 6) reps = [6, Math.max(10, reps[1])];
  const [repMin, repMax] = ex.timed ? TIMED_REPS[profile.level] : reps;
  return { sets: p.sets[profile.level], repMin, repMax, restSec };
}

/** Ocena trajanja ene vaje v minutah. */
export function exerciseMinutes(role: Role, pe: Pick<PlannedExerciseDraft, 'sets' | 'restSec' | 'repMax'>, timed = false): number {
  const work = timed ? pe.repMax + 10 : WORK_SEC[role];
  return (role === 'main' ? RAMP_MIN : 0) + (pe.sets * (work + pe.restSec)) / 60;
}

/** Ocena trajanja treninga (z ogrevanjem) v minutah. */
export function estimateMinutes(
  day: { exercises: (PlannedExerciseDraft & { role?: Role })[] },
  exById: Map<string, Pick<Exercise, 'timed'>>,
): number {
  return (
    WARMUP_MIN +
    day.exercises.reduce((n, pe) => n + exerciseMinutes(pe.role ?? 'secondary', pe, !!exById.get(pe.exerciseId)?.timed), 0)
  );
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
  if (slot.role === 'accessory') return ex.pattern === 'isolation' && ex.primaryMuscle === slot.muscle;
  return ex.pattern === slot.pattern;
}

const TARGET_DIFFICULTY: Record<Level, number> = { beginner: 1, intermediate: 2, advanced: 3 };

/** Glavne vaje sledijo ravni (napreden → drog), pomožne raje stabilne različice, izolacijske najstabilnejše. */
function targetDifficulty(role: Role, level: Level, goal?: Goal): number {
  const t = TARGET_DIFFICULTY[level];
  if (role === 'main') return goal === 'strength' && level !== 'beginner' ? 3 : t;
  if (role === 'secondary') return Math.min(t, 2);
  return 1;
}

/** Oprema, s katero se da dodajati težo (za napredovanje). */
const LOADED_GEAR: Gear[] = ['dumbbell', 'kettlebell', 'barbell', 'machine', 'cable'];
function hasLoadedGear(profile: Pick<ProfileInput, 'equipment' | 'gear'>): boolean {
  const g = availableGear(profile);
  return LOADED_GEAR.some((x) => g.has(x));
}
/** Vaja z lastno težo ali elastiko (razen trupa): pri napredovanju omejena, zato ima obremenjena prednost. */
function isLight(ex: Pick<Exercise, 'equipment' | 'pattern'>): boolean {
  return (ex.equipment === 'bodyweight' || ex.equipment === 'band') && ex.pattern !== 'core';
}

/** Nadomestni slot, ko za vzorec ni nobene vaje (npr. koleno → brez počepov): vaje za kolk. */
const FALLBACK: Partial<Record<Exclude<Pattern, 'isolation'>, (s: Slot) => Slot>> = {
  squat: (s) => ({ ...s, pattern: 'hinge', spine: 'low' }),
  lunge: (s) => ({ role: 'accessory', muscle: 'glutes', prio: s.prio }),
};

/** Slot za vajo (za zamenjave). */
export function slotFor(ex: Exercise): Slot {
  if (ex.pattern === 'isolation') return { role: 'accessory', muscle: ex.primaryMuscle, prio: 1 };
  if (ex.pattern === 'core') return { role: 'core', pattern: 'core', prio: 1 };
  return { role: 'secondary', pattern: ex.pattern, prio: 1, spine: 'ok' };
}

/**
 * Kandidati za slot: najprej priljubljene, nato (pri `spine: 'low'`) vaje brez težke obremenitve hrbtenice,
 * nato po primernosti za vlogo in raven, nato po vrstnem redu v knjižnici.
 */
export function rankCandidates(
  slot: Slot,
  exercises: Exercise[],
  profile: ProfileInput,
  favorites: readonly string[] = [],
): Exercise[] {
  const target = targetDifficulty(slot.role, profile.level, profile.goal);
  const fav = new Set(favorites);
  const lowSpine = !spineAllowed(slot);
  const loaded = hasLoadedGear(profile);
  return exercises
    .map((ex, idx) => ({
      ex,
      idx,
      f: fav.has(ex.id) ? 0 : 1,
      sp: lowSpine && loadsSpine(ex) ? 1 : 0,
      lt: loaded && isLight(ex) ? 1 : 0,
      // glavna vaja dneva: raje dvonožna/dvoročna (večja obremenitev, lažje napredovanje)
      uni: slot.role === 'main' && ex.unilateral ? 1 : 0,
      d: Math.abs(ex.difficulty - target),
      // ob enaki oddaljenosti: glavne vaje raje zahtevnejše (prosti drog), ostale raje stabilnejše
      tie: slot.role === 'main' ? -ex.difficulty : ex.difficulty,
    }))
    .filter(({ ex }) => slotMatches(ex, slot) && isAllowed(ex, profile))
    .sort((a, b) => a.sp - b.sp || a.f - b.f || a.lt - b.lt || a.uni - b.uni || a.d - b.d || a.tie - b.tie || a.idx - b.idx)
    .map(({ ex }) => ex);
}

function rotate<T>(arr: T[], k: number): T[] {
  if (arr.length === 0) return arr;
  const s = ((k % arr.length) + arr.length) % arr.length;
  return arr.slice(s).concat(arr.slice(0, s));
}

/** Trajanje programa v tednih in razbremenilni (deload) teden na koncu (začetniki ga ne potrebujejo). */
export function weeksFor(level: Level): { weeks: number; deloadWeek?: number } {
  if (level === 'beginner') return { weeks: 8 };
  if (level === 'intermediate') return { weeks: 6, deloadWeek: 6 };
  return { weeks: 5, deloadWeek: 5 };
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
  const plan = chooseSplit(profile.daysPerWeek);
  const budget = profile.sessionMinutes;
  // Vaje, uporabljene kjerkoli v programu – enaki vzorci na različnih dneh dobijo različne vaje.
  const usedInProgram = new Set<string>();

  const days = plan.days.map((d, dayIdx) => {
    const template = DAY_TEMPLATES[d.dayType][d.variant] ?? DAY_TEMPLATES[d.dayType].A ?? [];
    const usedInDay = new Set<string>();
    type Pick = { pos: number; prio: number; role: Role; timed: boolean; pe: Omit<PlannedExerciseDraft, 'order'>; target: number };
    const chosen: Pick[] = [];
    let minutes = WARMUP_MIN;
    const perSet = (c: Pick) => ((c.timed ? c.pe.repMax + 10 : WORK_SEC[c.role]) + c.pe.restSec) / 60;

    // Vaje po prioriteti v dveh stopnjah: najprej ključne (prio ≤ 6), nato dodatne.
    // V vsaki stopnji: 1) pokritost – vsaka vaja z 2 serijama, dokler je časa;
    // 2) obseg – serije do predpisa, po prioriteti (glavne vaje najprej v celoti).
    const raise = (list: Pick[], limit: (c: Pick) => number) => {
      for (const c of [...list].sort((a, b) => a.prio - b.prio || a.pos - b.pos))
        while (c.pe.sets < limit(c) && minutes + perSet(c) <= budget) {
          c.pe.sets++;
          minutes += perSet(c);
        }
    };
    const byPrio = template.map((slot, pos) => ({ slot, pos })).sort((a, b) => a.slot.prio - b.slot.prio || a.pos - b.pos);
    for (const tier of [byPrio.filter((x) => x.slot.prio <= CORE_PRIO), byPrio.filter((x) => x.slot.prio > CORE_PRIO)]) {
      const added: Pick[] = [];
      for (const item of tier) {
        const { pos } = item;
        let slot = item.slot;
        let ranked = rankCandidates(slot, exercises, profile, options.favorites);
        const fb = slot.pattern ? FALLBACK[slot.pattern] : undefined;
        if (ranked.length === 0 && fb) {
          slot = fb(slot);
          ranked = rankCandidates(slot, exercises, profile, options.favorites);
        }
        if (ranked.length === 0) continue;
        // variant zamakne le znotraj najboljše skupine, da ostane izbira smiselna
        const t = targetDifficulty(slot.role, profile.level, profile.goal);
        const lowSpine = !spineAllowed(slot);
        const loaded = hasLoadedGear(profile);
        const key = (e: Exercise) =>
          `${lowSpine && loadsSpine(e) ? 1 : 0}:${fav.has(e.id) ? 0 : 1}:${loaded && isLight(e) ? 1 : 0}:${slot.role === 'main' && e.unilateral ? 1 : 0}:${Math.abs(e.difficulty - t)}:${e.difficulty}`;
        const top = ranked.filter((e) => key(e) === key(ranked[0]));
        const ordered = [...rotate(top, variant + (variant ? dayIdx + pos : 0)), ...ranked.slice(top.length)];
        // raje ponovi obremenjeno vajo z drugega dne kot da izbere lažjo z lastno težo
        const heavy = (e: Exercise) => !(loaded && isLight(e));
        const pick =
          ordered.find((e) => heavy(e) && !usedInProgram.has(e.id) && !usedInDay.has(e.id)) ??
          ordered.find((e) => heavy(e) && !usedInDay.has(e.id)) ??
          ordered.find((e) => !usedInProgram.has(e.id) && !usedInDay.has(e.id)) ??
          ordered.find((e) => !usedInDay.has(e.id));
        if (!pick) continue;

        const full = { exerciseId: pick.id, ...prescriptionFor(slot.role, pick, profile) };
        const pe = { ...full, sets: Math.min(MIN_SETS, full.sets) };
        const cost = exerciseMinutes(slot.role, pe, !!pick.timed);
        if (chosen.length > 0 && minutes + cost > budget) continue;
        minutes += cost;
        usedInProgram.add(pick.id);
        usedInDay.add(pick.id);
        const c: Pick = { pos, prio: slot.prio, role: slot.role, timed: !!pick.timed, pe, target: full.sets };
        chosen.push(c);
        added.push(c);
      }
      raise(added, (c) => c.target);
    }
    // 3) dolgi treningi (≥75 min, do 4 dni): glavne in pomožne vaje dobijo še serijo več (največ 5);
    //    pri 5–6 dneh je obseg že dovolj velik, več serij bi bilo odvečno.
    if (budget >= 75 && plan.days.length <= 4)
      raise(chosen, (c) => (c.role === 'main' || c.role === 'secondary' ? Math.min(5, c.target + 1) : c.target));
    // 4) če je trening še vedno precej krajši od izbranega (malo opreme, kratki počitki), dodaj serije vsem vajam
    //    (le do 4 dni; pri 5–6 dneh je tedenski obseg dovolj velik tudi s krajšim treningom)
    const cap = (c: Pick, extra: number) => Math.min(c.role === 'main' || c.role === 'secondary' ? 5 : 4, c.target + extra);
    if (plan.days.length <= 4 && minutes < UNDERFILL * budget) raise(chosen, (c) => cap(c, 1));
    if (plan.days.length <= 4 && minutes < UNDERFILL * budget) raise(chosen, (c) => cap(c, 2));
    if (plan.days.length <= 4 && minutes < UNDERFILL * budget) raise(chosen, (c) => Math.min(5, c.target + 3));

    const planned: PlannedExerciseDraft[] = chosen
      .sort((a, b) => a.pos - b.pos)
      .map((c, i) => ({ ...c.pe, order: i }));
    return { order: dayIdx, name: d.name, dayType: d.dayType, exercises: planned };
  });

  const { weeks, deloadWeek } = weeksFor(profile.level);
  return {
    name: `${SPLIT_LABEL[plan.split]}, ${plan.days.length} dni, ${weeks} tednov`,
    split: plan.split,
    weeks,
    ...(deloadWeek ? { deloadWeek } : {}),
    days,
  };
}

/** Vloga vaje glede na tip: izolacijska → accessory, trup → core, sicer pomožna osnovna. */
export function roleOf(ex: Pick<Exercise, 'pattern'>): Role {
  return ex.pattern === 'isolation' ? 'accessory' : ex.pattern === 'core' ? 'core' : 'secondary';
}

/** Serije, ponovitve in počitek za vajo, ki jo uporabnik doda sam (enaka pravila kot generator). */
export function plannedFor(
  ex: Exercise,
  profile: Pick<ProfileInput, 'goal' | 'level'>,
): Omit<PlannedExerciseDraft, 'exerciseId' | 'order'> {
  return prescriptionFor(roleOf(ex), ex, profile);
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
  const slot = slotFor(exercise);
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
