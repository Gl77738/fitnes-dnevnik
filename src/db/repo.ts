// En vmesnik za ves dostop do podatkov. Zasloni in logika kličejo samo tega.
// Faza 1–3: claudeDb (baza strani v Claudu). Faza 4: zamenja se le implementacija.

import type {
  Entity,
  Exercise,
  PlannedExercise,
  Profile,
  Program,
  ProgramDay,
  Workout,
  WorkoutSet,
} from '../domain/types';

export interface CollectionMap {
  profile: Profile;
  exercises: Exercise & Entity; // le lastne vaje; vgrajene so v exercises.json
  programs: Program;
  programDays: ProgramDay;
  plannedExercises: PlannedExercise;
  workouts: Workout;
  sets: WorkoutSet;
}
export type CollectionName = keyof CollectionMap;
export const COLLECTIONS: CollectionName[] = [
  'profile',
  'exercises',
  'programs',
  'programDays',
  'plannedExercises',
  'workouts',
  'sets',
];

export type NewRecord<T extends Entity> = Omit<T, 'id' | 'createdAt' | 'updatedAt'> & Partial<Entity>;
export type Filter<T> = Partial<Record<keyof T & string, string | number | boolean>>;

export interface Repo {
  readonly kind: 'claude' | 'local' | 'memory';
  get<K extends CollectionName>(col: K, id: string): Promise<CollectionMap[K] | null>;
  list<K extends CollectionName>(col: K, filter?: Filter<CollectionMap[K]>): Promise<CollectionMap[K][]>;
  save<K extends CollectionName>(col: K, item: NewRecord<CollectionMap[K]>): Promise<CollectionMap[K]>;
  delete(col: CollectionName, id: string): Promise<void>;
}

export function uuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/** Doda id, createdAt in updatedAt. */
export function stamp<T extends Entity>(item: NewRecord<T>, now = new Date().toISOString()): T {
  return {
    ...item,
    id: item.id ?? uuid(),
    createdAt: item.createdAt ?? now,
    updatedAt: now,
  } as T;
}

export function matches<T>(item: T, filter?: Filter<T>): boolean {
  if (!filter) return true;
  return Object.entries(filter).every(([k, v]) => (item as Record<string, unknown>)[k] === v);
}

/** Odstrani undefined (JSON baza jih ne sprejme). */
export function clean<T extends object>(o: T): T {
  return JSON.parse(JSON.stringify(o));
}
