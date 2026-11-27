import { describe, expect, it } from 'vitest';
import { createMemoryDb } from './memoryDb';
import { createClaudeDb, type ClaudeDb } from './claudeDb';

/** Ponaredek capability-ja db, ki beleži poti. */
function fakeClaudeDb() {
  const docs = new Map<string, Record<string, unknown>>();
  const paths: string[] = [];
  const docRef = (path: string): ReturnType<ClaudeDb['doc']> => ({
    async get() {
      const d = docs.get(path);
      return { id: path.split('/').pop()!, exists: !!d, data: () => d };
    },
    async set(data) {
      paths.push(path);
      docs.set(path, data);
    },
    async delete() {
      docs.delete(path);
    },
    collection: (sub) => collRef(`${path}/${sub}`),
  });
  const collRef = (path: string, filters: [string, unknown][] = []): ReturnType<ClaudeDb['collection']> => ({
    doc: (id?: string) => docRef(`${path}/${id ?? 'x'}`),
    where: (f, _op, v) => collRef(path, [...filters, [f, v]]),
    async get() {
      const out = [...docs.entries()]
        .filter(([p]) => p.startsWith(path + '/') && p.split('/').length === path.split('/').length + 1)
        .filter(([, d]) => filters.every(([f, v]) => d[f] === v))
        .map(([p, d]) => ({ id: p.split('/').pop()!, exists: true, data: () => d }));
      return { docs: out };
    },
  });
  const db: ClaudeDb = { doc: docRef, collection: (p) => collRef(p) };
  return { db, paths };
}

for (const [label, make] of [
  ['memoryDb', () => ({ repo: createMemoryDb(), paths: [] as string[] })],
  [
    'claudeDb',
    () => {
      const f = fakeClaudeDb();
      return { repo: createClaudeDb(f.db, 'u1'), paths: f.paths };
    },
  ],
] as const) {
  describe(label, () => {
    it('save / get / list s filtrom / delete', async () => {
      const { repo } = make();
      const w = await repo.save('workouts', { date: '2026-11-27', startedAt: 'x', programDayId: 'd1' });
      expect(w.id).toBeTruthy();
      expect(w.createdAt).toBeTruthy();
      await repo.save('workouts', { date: '2026-11-28', startedAt: 'y', programDayId: 'd2' });
      expect(await repo.get('workouts', w.id)).toMatchObject({ date: '2026-11-27' });
      expect(await repo.list('workouts', { programDayId: 'd2' })).toHaveLength(1);
      expect(await repo.list('workouts')).toHaveLength(2);
      await repo.delete('workouts', w.id);
      expect(await repo.get('workouts', w.id)).toBeNull();
    });

    it('posodobitev ohrani createdAt', async () => {
      const { repo } = make();
      const w = await repo.save('workouts', { date: '2026-11-27', startedAt: 'x' });
      const u = await repo.save('workouts', { ...w, notes: 'ok' });
      expect(u.createdAt).toBe(w.createdAt);
      expect((await repo.get('workouts', w.id))!.notes).toBe('ok');
    });
  });
}

describe('claudeDb poti', () => {
  it('piše pod data/users/<id>/', async () => {
    const f = fakeClaudeDb();
    const repo = createClaudeDb(f.db, 'u1');
    const s = await repo.save('sets', {
      workoutId: 'w',
      exerciseId: 'e',
      setNumber: 1,
      weight: 50,
      reps: 8,
      isWarmup: false,
      completed: true,
    });
    expect(f.paths).toEqual([`data/users/u1/app/sets/${s.id}`]);
    expect(f.paths[0].split('/').length % 2).toBe(0); // dokument = sodo število segmentov
  });
});
