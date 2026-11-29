// Stanje aplikacije: povezava z bazo, profil, aktivni program, knjižnica vaj, zgodovina.

import { create } from 'zustand';
import builtin from '../data/exercises.json';
import { connectClaude } from '../db/claudeDb';
import { createIdbDb, requestPersistence } from '../db/idbDb';
import { createMemoryDb } from '../db/memoryDb';
import type { Repo } from '../db/repo';
import { generateProgram, plannedFor } from '../domain/generator';
import { getPreset, presetToDraft } from '../domain/presets';
import type {
  Exercise,
  PlannedExercise,
  Profile,
  ProfileInput,
  Program,
  ProgramDay,
  ProgramDraft,
  Workout,
  WorkoutSet,
} from '../domain/types';

export const BUILTIN_EXERCISES = builtin as Exercise[];
const PROFILE_ID = 'me';
/** Samostojna verzija (PWA), zgrajena z `npm run build:standalone`. */
export const STANDALONE = import.meta.env.VITE_STANDALONE === '1';

export const todayISO = (d = new Date()) => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
};

interface AppState {
  status: 'loading' | 'ready' | 'error';
  error?: string;
  repo: Repo | null;
  profile: Profile | null;
  program: Program | null;
  days: ProgramDay[];
  planned: Record<string, PlannedExercise[]>; // po programDayId, urejeno
  exercises: Exercise[];
  exById: Record<string, Exercise>;
  workouts: Workout[]; // najnovejši prvi

  /** Osnutek programa za zaslon »Predlog programa«. */
  draft: { profile: ProfileInput; program: ProgramDraft; variant: number } | null;

  init(): Promise<void>;
  createDraft(profile: ProfileInput, variant?: number): void;
  /** Osnutek iz pripravljenega programa; vrne false, če predloge ni. */
  createPresetDraft(presetId: string): boolean;
  updateDraft(program: ProgramDraft): void;
  acceptDraft(): Promise<void>;
  setUnit(unit: Profile['unit']): Promise<void>;
  swapPlanned(plannedId: string, exerciseId: string): Promise<void>;
  addPlanned(dayId: string, exerciseId: string): Promise<void>;
  removePlanned(plannedId: string): Promise<void>;
  toggleFavorite(exerciseId: string): Promise<void>;
  advanceDay(fromIndex?: number): Promise<void>;
  reloadWorkouts(): Promise<void>;
  upsertWorkout(w: Workout): void;
  deleteWorkout(id: string): Promise<void>;
  resetAll(): Promise<void>;
}

function indexExercises(list: Exercise[]) {
  return Object.fromEntries(list.map((e) => [e.id, e]));
}

const sortWorkouts = (ws: Workout[]) => [...ws].sort((a, b) => (b.startedAt || '').localeCompare(a.startedAt || ''));

export const useApp = create<AppState>((set, get) => ({
  status: 'loading',
  repo: null,
  profile: null,
  program: null,
  days: [],
  planned: {},
  exercises: BUILTIN_EXERCISES,
  exById: indexExercises(BUILTIN_EXERCISES),
  workouts: [],
  draft: null,

  async init() {
    try {
      // V Claudu: baza strani. Samostojno (PWA) ali brez Clauda: IndexedDB na napravi.
      const repo =
        (STANDALONE ? null : await connectClaude()) ??
        (await createIdbDb().catch(() => null)) ??
        createMemoryDb({ persistKey: 'fitnes-dev-db' });
      if (repo.kind === 'local') void requestPersistence();
      set({ repo });
      const [profile, programs, custom, workouts] = await Promise.all([
        repo.get('profile', PROFILE_ID),
        repo.list('programs', { isActive: true }),
        repo.list('exercises'),
        repo.list('workouts'),
      ]);
      const exercises = [...BUILTIN_EXERCISES, ...(custom as Exercise[]).map((e) => ({ ...e, custom: true }))];
      const program = programs.sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null;
      let days: ProgramDay[] = [];
      let planned: Record<string, PlannedExercise[]> = {};
      if (program) ({ days, planned } = await loadProgram(repo, program.id));
      set({
        status: 'ready',
        profile,
        program,
        days,
        planned,
        exercises,
        exById: indexExercises(exercises),
        workouts: sortWorkouts(workouts),
      });
    } catch (e) {
      set({ status: 'error', error: e instanceof Error ? e.message : String(e) });
    }
  },

  createPresetDraft(presetId) {
    const preset = getPreset(presetId);
    if (!preset) return false;
    const existing = get().profile;
    const profile: ProfileInput = existing
      ? {
          goal: existing.goal,
          level: existing.level,
          daysPerWeek: preset.daysPerWeek,
          sessionMinutes: existing.sessionMinutes,
          equipment: existing.equipment,
          ...(existing.gear ? { gear: existing.gear } : {}),
          limitations: existing.limitations,
          unit: existing.unit,
          ...(existing.bodyweight ? { bodyweight: existing.bodyweight } : {}),
        }
      : {
          goal: 'hypertrophy',
          level: 'intermediate',
          daysPerWeek: preset.daysPerWeek,
          sessionMinutes: 60,
          equipment: ['gym'],
          limitations: [],
          unit: 'kg',
        };
    set({ draft: { profile, variant: 0, program: presetToDraft(preset) } });
    return true;
  },

  createDraft(profile, variant = 0) {
    const favorites = get().profile?.favorites ?? [];
    set({ draft: { profile, variant, program: generateProgram(profile, get().exercises, { variant, favorites }) } });
  },

  updateDraft(program) {
    const d = get().draft;
    if (d) set({ draft: { ...d, program } });
  },

  async acceptDraft() {
    const { repo, draft, program: old, profile: oldProfile } = get();
    if (!repo || !draft) return;
    const profile = await repo.save('profile', {
      ...draft.profile,
      favorites: oldProfile?.favorites ?? [],
      id: PROFILE_ID,
      createdAt: oldProfile?.createdAt,
    });
    if (old) await repo.save('programs', { ...old, isActive: false });
    const program = await repo.save('programs', {
      name: draft.program.name,
      split: draft.program.split,
      weeks: draft.program.weeks,
      ...(draft.program.deloadWeek ? { deloadWeek: draft.program.deloadWeek } : {}),
      ...(draft.program.presetId ? { presetId: draft.program.presetId } : {}),
      startDate: todayISO(),
      isActive: true,
      generatorInput: draft.profile,
      nextDayIndex: 0,
    });
    const days: ProgramDay[] = [];
    const planned: Record<string, PlannedExercise[]> = {};
    for (const d of draft.program.days) {
      const day = await repo.save('programDays', {
        programId: program.id,
        order: d.order,
        name: d.name,
        dayType: d.dayType,
      });
      days.push(day);
      planned[day.id] = await Promise.all(
        d.exercises.map((pe) => repo.save('plannedExercises', { ...pe, programDayId: day.id })),
      );
    }
    set({ profile, program, days, planned, draft: null });
  },

  async setUnit(unit) {
    const { repo, profile } = get();
    if (!repo || !profile || profile.unit === unit) return;
    set({ profile: await repo.save('profile', { ...profile, unit }) });
  },

  async swapPlanned(plannedId, exerciseId) {
    const { repo, planned } = get();
    if (!repo) return;
    for (const [dayId, list] of Object.entries(planned)) {
      const pe = list.find((p) => p.id === plannedId);
      if (!pe) continue;
      const saved = await repo.save('plannedExercises', { ...pe, exerciseId });
      set({ planned: { ...planned, [dayId]: list.map((p) => (p.id === plannedId ? saved : p)) } });
      return;
    }
  },

  async addPlanned(dayId, exerciseId) {
    const { repo, planned, exById, program } = get();
    const ex = exById[exerciseId];
    if (!repo || !ex || !program) return;
    const list = planned[dayId] ?? [];
    const saved = await repo.save('plannedExercises', {
      ...plannedFor(ex, program.generatorInput),
      programDayId: dayId,
      exerciseId,
      order: list.length ? Math.max(...list.map((p) => p.order)) + 1 : 0,
    });
    set({ planned: { ...get().planned, [dayId]: [...list, saved] } });
  },

  async removePlanned(plannedId) {
    const { repo, planned } = get();
    if (!repo) return;
    for (const [dayId, list] of Object.entries(planned)) {
      if (!list.some((p) => p.id === plannedId)) continue;
      set({ planned: { ...planned, [dayId]: list.filter((p) => p.id !== plannedId) } });
      await repo.delete('plannedExercises', plannedId);
      return;
    }
  },

  async toggleFavorite(exerciseId) {
    const { repo, profile } = get();
    if (!repo || !profile) return;
    const cur = profile.favorites ?? [];
    const favorites = cur.includes(exerciseId) ? cur.filter((x) => x !== exerciseId) : [...cur, exerciseId];
    const next = { ...profile, favorites };
    set({ profile: next }); // takoj v vmesniku
    try {
      set({ profile: await repo.save('profile', next) });
    } catch (e) {
      set({ profile }); // povrni ob napaki
      throw e;
    }
  },

  async advanceDay(fromIndex) {
    const { repo, program, days } = get();
    if (!repo || !program || days.length === 0) return;
    const current = fromIndex ?? program.nextDayIndex ?? 0;
    const next = (current + 1) % days.length;
    set({ program: { ...program, nextDayIndex: next } });
    set({ program: await repo.save('programs', { ...program, nextDayIndex: next }) });
  },

  async reloadWorkouts() {
    const { repo } = get();
    if (!repo) return;
    set({ workouts: sortWorkouts(await repo.list('workouts')) });
  },

  upsertWorkout(w) {
    const rest = get().workouts.filter((x) => x.id !== w.id);
    set({ workouts: sortWorkouts([w, ...rest]) });
  },

  async deleteWorkout(id) {
    const { repo } = get();
    if (!repo) return;
    const sets = await repo.list('sets', { workoutId: id });
    for (const s of sets) await repo.delete('sets', s.id);
    await repo.delete('workouts', id);
    set({ workouts: get().workouts.filter((w) => w.id !== id) });
  },

  async resetAll() {
    const { repo } = get();
    if (!repo) return;
    for (const col of ['sets', 'workouts', 'plannedExercises', 'programDays', 'programs', 'profile'] as const) {
      const items = await repo.list(col);
      for (const it of items) await repo.delete(col, it.id);
    }
    set({ profile: null, program: null, days: [], planned: {}, workouts: [], draft: null });
  },
}));

async function loadProgram(repo: Repo, programId: string) {
  const days = (await repo.list('programDays', { programId })).sort((a, b) => a.order - b.order);
  const lists = await Promise.all(days.map((d) => repo.list('plannedExercises', { programDayId: d.id })));
  const planned: Record<string, PlannedExercise[]> = {};
  days.forEach((d, i) => (planned[d.id] = lists[i].sort((a, b) => a.order - b.order)));
  return { days, planned };
}

/** Zgodovina vaje: opravljeni treningi (najnovejši prvi), vsak s svojimi serijami. */
export async function exerciseHistory(
  repo: Repo,
  exerciseId: string,
  workouts: Workout[],
  excludeWorkoutId?: string,
): Promise<{ workout: Workout; sets: WorkoutSet[] }[]> {
  const sets = await repo.list('sets', { exerciseId });
  const byW = new Map<string, WorkoutSet[]>();
  for (const s of sets) {
    if (s.workoutId === excludeWorkoutId) continue;
    (byW.get(s.workoutId) ?? byW.set(s.workoutId, []).get(s.workoutId)!).push(s);
  }
  return workouts
    .filter((w) => w.finishedAt && byW.has(w.id))
    .map((w) => ({ workout: w, sets: byW.get(w.id)!.sort((a, b) => a.setNumber - b.setNumber) }));
}
