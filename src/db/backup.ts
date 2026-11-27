// Izvoz in uvoz vseh podatkov v JSON (varnostna kopija in selitev med Claudom in samostojno verzijo).

import { COLLECTIONS, type CollectionName, type Repo } from './repo';

export const BACKUP_APP = 'fitnes-dnevnik';
export const BACKUP_VERSION = 1;

export interface Backup {
  app: typeof BACKUP_APP;
  version: number;
  exportedAt: string;
  data: Partial<Record<CollectionName, unknown[]>>;
}

export async function exportAll(repo: Repo, now = new Date()): Promise<Backup> {
  const data: Backup['data'] = {};
  for (const col of COLLECTIONS) data[col] = await repo.list(col);
  return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: now.toISOString(), data };
}

export function backupFilename(now = new Date()): string {
  return `fitnes-dnevnik-${now.toISOString().slice(0, 10)}.json`;
}

export interface ImportSummary {
  workouts: number;
  sets: number;
  programs: number;
}

/** Preveri obliko datoteke; vrne razlog, če ni veljavna. */
export function validateBackup(raw: unknown): { ok: true; backup: Backup } | { ok: false; reason: string } {
  const b = raw as Partial<Backup> | null;
  if (!b || typeof b !== 'object' || b.app !== BACKUP_APP) return { ok: false, reason: 'To ni izvoz iz Fitnes dnevnika.' };
  if (typeof b.version !== 'number' || b.version > BACKUP_VERSION)
    return { ok: false, reason: 'Datoteka je iz novejše verzije aplikacije. Najprej posodobi aplikacijo.' };
  if (!b.data || typeof b.data !== 'object') return { ok: false, reason: 'Datoteka nima podatkov.' };
  for (const [col, list] of Object.entries(b.data)) {
    if (!COLLECTIONS.includes(col as CollectionName)) return { ok: false, reason: `Neznana zbirka »${col}«.` };
    if (!Array.isArray(list) || list.some((d) => !d || typeof (d as { id?: unknown }).id !== 'string'))
      return { ok: false, reason: `Zbirka »${col}« je poškodovana.` };
  }
  return { ok: true, backup: b as Backup };
}

/** Zamenja VSE obstoječe podatke s podatki iz izvoza. */
export async function importAll(
  repo: Repo,
  backup: Backup,
  onProgress?: (done: number, total: number) => void,
): Promise<ImportSummary> {
  const total = COLLECTIONS.reduce((n, c) => n + (backup.data[c]?.length ?? 0), 0);
  let done = 0;
  for (const col of COLLECTIONS) {
    for (const old of await repo.list(col)) await repo.delete(col, old.id);
  }
  for (const col of COLLECTIONS) {
    for (const doc of backup.data[col] ?? []) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await repo.save(col, doc as any);
      onProgress?.(++done, total);
    }
  }
  return {
    workouts: (backup.data.workouts ?? []).filter((w) => (w as { finishedAt?: unknown }).finishedAt).length,
    sets: backup.data.sets?.length ?? 0,
    programs: backup.data.programs?.length ?? 0,
  };
}
