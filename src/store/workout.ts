// Aktivni trening in časovnik počitka. Vsaka potrjena serija se takoj shrani;
// neuspeli zapisi ostanejo v spominu in se ponavljajo, dokler se signal ne vrne.

import { create } from 'zustand';
import { uuid } from '../db/repo';
import { plannedFor } from '../domain/generator';
import { suggestNext, type SetResult, type Suggestion } from '../domain/progression';
import { deloadSets, isDeloadWeek } from '../domain/schedule';
import type { Exercise, PlannedExercise, ProgramDay, Workout, WorkoutSet } from '../domain/types';
import { exerciseHistory, todayISO, useApp } from './app';

export interface SetDraft {
  id: string;
  setNumber: number;
  weight: number | null;
  reps: number;
  completed: boolean;
  persisted: boolean; // obstaja v bazi
}

export interface Entry {
  key: string;
  exerciseId: string;
  planned?: PlannedExercise;
  /** Cilj za vaje, dodane med treningom (brez načrta). */
  target?: { sets: number; repMin: number; repMax: number; restSec: number };
  sets: SetDraft[];
  /** Serije zadnjega opravljenega treninga te vaje. */
  previous: SetResult[] | null;
  /** Začetek prejšnjega treninga te vaje (ISO). */
  previousDate: string | null;
  history: SetResult[][];
  suggestion: Suggestion;
}

export interface Rest {
  endsAt: number;
  total: number;
}

interface WorkoutState {
  active: { workout: Workout; day?: ProgramDay; entries: Entry[] } | null;
  rest: Rest | null;
  pending: number; // zapisi, ki še čakajo
  offline: boolean;
  saveError: string | null;

  start(day: ProgramDay): Promise<void>;
  resume(workout: Workout): Promise<void>;
  updateSet(key: string, idx: number, patch: Partial<Pick<SetDraft, 'weight' | 'reps'>>): void;
  toggleSet(key: string, idx: number): void;
  addSet(key: string): void;
  removeSet(key: string, idx: number): void;
  swapExercise(key: string, exerciseId: string): Promise<void>;
  addExercise(exerciseId: string): Promise<void>;
  startRest(sec: number): void;
  adjustRest(deltaSec: number): void;
  stopRest(): void;
  finish(notes?: string): Promise<Workout | null>;
  discard(): Promise<void>;
}

const app = () => useApp.getState();
const stepFor = (unit: 'kg' | 'lb', lower: boolean) => (unit === 'lb' ? (lower ? 10 : 5) : lower ? 5 : 2.5);

// ── Zapisovalnik z vrsto in ponavljanjem ──────────────────────────────────────
type Job = () => Promise<unknown>;
const jobs = new Map<string, Job>(); // zadnji zapis na ključ zmaga
let running = false;
let failures = 0;

function enqueue(key: string, job: Job) {
  jobs.set(key, job);
  useWorkout.setState({ pending: jobs.size });
  void pump();
}

async function pump() {
  if (running) return;
  running = true;
  while (jobs.size > 0) {
    const [key, job] = jobs.entries().next().value as [string, Job];
    try {
      await job();
      if (jobs.get(key) === job) jobs.delete(key);
      failures = 0;
      useWorkout.setState({ pending: jobs.size, offline: false });
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code && ['invalid_argument', 'quota_exceeded', 'revoked', 'not_granted', 'transform_error'].includes(code)) {
        // trajna napaka: ponavljanje ne pomaga
        jobs.delete(key);
        useWorkout.setState({ pending: jobs.size, saveError: code });
        continue;
      }
      failures++;
      useWorkout.setState({ offline: true });
      await new Promise((r) => setTimeout(r, Math.min(30000, 1000 * 2 ** Math.min(failures, 5))));
    }
  }
  running = false;
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    failures = 0;
    void pump();
  });
}

const debounces = new Map<string, ReturnType<typeof setTimeout>>();
function debounce(key: string, ms: number, fn: () => void) {
  clearTimeout(debounces.get(key));
  debounces.set(key, setTimeout(fn, ms));
}

// ── Pomožne ──────────────────────────────────────────────────────────────────
function toResult(s: WorkoutSet): SetResult {
  return { weight: s.weight, reps: s.reps, completed: s.completed, isWarmup: s.isWarmup };
}

async function buildEntry(
  exerciseId: string,
  planned: PlannedExercise | undefined,
  workoutId: string,
  existing: WorkoutSet[] = [],
  extra?: { sets: number; repMin: number; repMax: number; restSec: number },
  deload = false,
): Promise<Entry> {
  const { repo, workouts, profile, exById } = app();
  const ex: Exercise | undefined = exById[exerciseId];
  const unit = profile?.unit ?? 'kg';
  const hist = repo ? await exerciseHistory(repo, exerciseId, workouts, workoutId) : [];
  const history = hist.map((h) => h.sets.map(toResult));
  const baseSets = planned?.sets ?? extra?.sets ?? 3;
  const target = {
    sets: deload ? deloadSets(baseSets) : baseSets,
    repMin: planned?.repMin ?? extra?.repMin ?? 8,
    repMax: planned?.repMax ?? extra?.repMax ?? 12,
    isLower: ex?.isLower ?? false,
    startWeight: planned?.startWeight,
  };
  let suggestion = suggestNext(target, history, {
    upperStep: stepFor(unit, false),
    lowerStep: stepFor(unit, true),
    rounding: unit === 'lb' ? 5 : 2.5,
  });
  const lastWeight = history[0]?.find((s) => s.completed)?.weight ?? null;
  // razbremenilni teden: ista teža kot zadnjič, ponovitve na spodnji meji
  if (deload) suggestion = { weight: lastWeight ?? suggestion.weight, reps: target.repMin, reason: 'deload' };
  const prefillWeight = suggestion.weight ?? lastWeight;

  const sets: SetDraft[] =
    existing.length > 0
      ? existing
          .sort((a, b) => a.setNumber - b.setNumber)
          .map((s) => ({ id: s.id, setNumber: s.setNumber, weight: s.weight, reps: s.reps, completed: s.completed, persisted: true }))
      : Array.from({ length: target.sets }, (_, i) => ({
          id: uuid(),
          setNumber: i + 1,
          weight: prefillWeight,
          reps: suggestion.reps,
          completed: false,
          persisted: false,
        }));

  return {
    key: uuid(),
    exerciseId,
    planned,
    target: planned ? undefined : { ...target, restSec: extra?.restSec ?? 90 },
    sets,
    previous: history[0] ?? null,
    previousDate: hist[0]?.workout.startedAt ?? null,
    history,
    suggestion,
  };
}

function saveWorkoutDoc(w: Workout) {
  const { repo } = app();
  if (!repo) return;
  app().upsertWorkout(w);
  enqueue(`workout:${w.id}`, () => repo.save('workouts', w));
}

function persistSet(workoutId: string, entry: Entry, s: SetDraft) {
  const { repo } = app();
  if (!repo) return;
  const rec = {
    id: s.id,
    workoutId,
    exerciseId: entry.exerciseId,
    setNumber: s.setNumber,
    weight: s.weight ?? 0,
    reps: s.reps,
    isWarmup: false,
    completed: s.completed,
  };
  enqueue(`set:${s.id}`, () => repo.save('sets', rec));
}

function planOf(entries: Entry[]): Workout['plan'] {
  return entries.map((e) => ({ plannedExerciseId: e.planned?.id, exerciseId: e.exerciseId }));
}

// ── Trgovina ─────────────────────────────────────────────────────────────────
export const useWorkout = create<WorkoutState>((set, get) => {
  const mutate = (key: string, fn: (e: Entry) => Entry) => {
    const a = get().active;
    if (!a) return;
    set({ active: { ...a, entries: a.entries.map((e) => (e.key === key ? fn(e) : e)) } });
  };
  const entryOf = (key: string) => get().active?.entries.find((e) => e.key === key);

  return {
    active: null,
    rest: null,
    pending: 0,
    offline: false,
    saveError: null,

    async start(day) {
      const { planned, program } = app();
      const list = planned[day.id] ?? [];
      const now = new Date().toISOString();
      const workout: Workout = {
        id: uuid(),
        createdAt: now,
        updatedAt: now,
        programId: program?.id,
        programDayId: day.id,
        dayName: day.name,
        date: todayISO(),
        startedAt: now,
        finishedAt: null,
        ...(program && isDeloadWeek(program) ? { deload: true } : {}),
      };
      const entries = await Promise.all(
        list.map((pe) => buildEntry(pe.exerciseId, pe, workout.id, [], undefined, !!workout.deload)),
      );
      workout.plan = planOf(entries);
      set({ active: { workout, day, entries }, rest: null });
      saveWorkoutDoc(workout);
    },

    async resume(workout) {
      const { repo, days, planned } = app();
      if (!repo) return;
      const day = days.find((d) => d.id === workout.programDayId);
      const sets = await repo.list('sets', { workoutId: workout.id });
      const plannedById = new Map((day ? planned[day.id] ?? [] : []).map((p) => [p.id, p]));
      const plan =
        workout.plan ?? (day ? (planned[day.id] ?? []).map((p) => ({ plannedExerciseId: p.id, exerciseId: p.exerciseId })) : []);
      const seen = new Set(plan.map((p) => p.exerciseId));
      for (const s of sets) if (!seen.has(s.exerciseId)) (seen.add(s.exerciseId), plan.push({ exerciseId: s.exerciseId }));
      const entries = await Promise.all(
        plan.map((p) =>
          buildEntry(
            p.exerciseId,
            p.plannedExerciseId ? plannedById.get(p.plannedExerciseId) : undefined,
            workout.id,
            sets.filter((s) => s.exerciseId === p.exerciseId),
            undefined,
            !!workout.deload,
          ),
        ),
      );
      set({ active: { workout, day, entries }, rest: null });
    },

    updateSet(key, idx, patch) {
      const a = get().active;
      if (!a) return;
      mutate(key, (e) => {
        const sets = e.sets.map((s, i) => {
          if (i === idx) return { ...s, ...patch };
          // prva vpisana teža se prenese na naslednje še nepotrjene serije brez teže
          if (i > idx && patch.weight !== undefined && !s.completed && (s.weight === null || s.weight === e.sets[idx].weight))
            return { ...s, weight: patch.weight };
          return s;
        });
        return { ...e, sets };
      });
      const e = entryOf(key)!;
      const s = e.sets[idx];
      if (s.persisted) debounce(s.id, 700, () => persistSet(a.workout.id, entryOf(key) ?? e, entryOf(key)?.sets[idx] ?? s));
    },

    toggleSet(key, idx) {
      const a = get().active;
      if (!a) return;
      mutate(key, (e) => ({
        ...e,
        sets: e.sets.map((s, i) => (i === idx ? { ...s, completed: !s.completed, persisted: true } : s)),
      }));
      const e = entryOf(key)!;
      const s = e.sets[idx];
      persistSet(a.workout.id, e, s);
      if (s.completed) {
        try {
          navigator.vibrate?.(30);
        } catch {
          /* ni podprto */
        }
        get().startRest(e.planned?.restSec ?? e.target?.restSec ?? 90);
      }
    },

    addSet(key) {
      mutate(key, (e) => {
        const last = e.sets[e.sets.length - 1];
        return {
          ...e,
          sets: [
            ...e.sets,
            {
              id: uuid(),
              setNumber: (last?.setNumber ?? 0) + 1,
              weight: last?.weight ?? e.suggestion.weight,
              reps: last?.reps ?? e.suggestion.reps,
              completed: false,
              persisted: false,
            },
          ],
        };
      });
    },

    removeSet(key, idx) {
      const a = get().active;
      const e = entryOf(key);
      if (!a || !e) return;
      const s = e.sets[idx];
      mutate(key, (x) => ({
        ...x,
        sets: x.sets.filter((_, i) => i !== idx).map((y, i) => ({ ...y, setNumber: i + 1 })),
      }));
      const { repo } = app();
      if (repo && s.persisted) {
        jobs.delete(`set:${s.id}`);
        enqueue(`del:${s.id}`, () => repo.delete('sets', s.id));
      }
      // preštevilčene serije, ki so že v bazi, posodobi
      const after = entryOf(key)!;
      after.sets.forEach((y, i) => {
        if (i >= idx && y.persisted) persistSet(a.workout.id, after, y);
      });
    },

    async swapExercise(key, exerciseId) {
      const a = get().active;
      const e = entryOf(key);
      if (!a || !e) return;
      const { repo } = app();
      // že shranjene serije stare vaje odstrani
      for (const s of e.sets)
        if (s.persisted && repo) {
          jobs.delete(`set:${s.id}`);
          enqueue(`del:${s.id}`, () => repo.delete('sets', s.id));
        }
      const fresh = await buildEntry(exerciseId, e.planned, a.workout.id, [], e.target, !!a.workout.deload);
      const cur = get().active!;
      const entries = cur.entries.map((x) => (x.key === key ? { ...fresh, key } : x));
      const workout = { ...cur.workout, plan: planOf(entries) };
      set({ active: { ...cur, workout, entries } });
      saveWorkoutDoc(workout);
    },

    async addExercise(exerciseId) {
      const a = get().active;
      if (!a) return;
      const { exById, profile } = app();
      const ex = exById[exerciseId];
      // dodatna vaja dobi serije/ponovitve po pravilih cilja, a ni del programa
      const params = ex && profile ? plannedFor(ex, profile) : null;
      const fresh = await buildEntry(exerciseId, undefined, a.workout.id, [], params ?? undefined, !!a.workout.deload);
      const cur = get().active!;
      const entries = [...cur.entries, fresh];
      const workout = { ...cur.workout, plan: planOf(entries) };
      set({ active: { ...cur, workout, entries } });
      saveWorkoutDoc(workout);
    },

    startRest(sec) {
      set({ rest: { endsAt: Date.now() + sec * 1000, total: sec } });
    },
    adjustRest(delta) {
      const r = get().rest;
      if (!r) return;
      const endsAt = Math.max(Date.now(), r.endsAt + delta * 1000);
      set({ rest: { endsAt, total: Math.max(1, r.total + delta) } });
    },
    stopRest() {
      set({ rest: null });
    },

    async finish(notes) {
      const a = get().active;
      if (!a) return null;
      // nepotrjene serije s podatki se ne shranijo; potrjene so že v vrsti
      const workout: Workout = { ...a.workout, notes: notes || undefined, finishedAt: new Date().toISOString() };
      saveWorkoutDoc(workout);
      const dayIdx = app().days.findIndex((d) => d.id === a.workout.programDayId);
      if (dayIdx >= 0) void app().advanceDay(dayIdx);
      set({ active: null, rest: null });
      return workout;
    },

    async discard() {
      const a = get().active;
      if (!a) return;
      for (const e of a.entries) for (const s of e.sets) jobs.delete(`set:${s.id}`);
      jobs.delete(`workout:${a.workout.id}`);
      set({ active: null, rest: null, pending: jobs.size });
      await app().deleteWorkout(a.workout.id);
    },
  };
});
