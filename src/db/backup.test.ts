import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { backupFilename, exportAll, importAll, validateBackup } from './backup';
import { createIdbDb } from './idbDb';
import { createMemoryDb } from './memoryDb';

const set = (workoutId: string) => ({ workoutId, exerciseId: 'e', setNumber: 1, weight: 50, reps: 8, isWarmup: false, completed: true });

describe('idbDb', () => {
  it('save / get / list s filtrom / delete (ločene zbirke)', async () => {
    const repo = await createIdbDb();
    const w = await repo.save('workouts', { date: '2026-11-27', startedAt: 'a', programDayId: 'd1' });
    await repo.save('workouts', { date: '2026-11-28', startedAt: 'b', programDayId: 'd2' });
    await repo.save('sets', set(w.id));
    expect(await repo.get('workouts', w.id)).toMatchObject({ date: '2026-11-27' });
    expect(await repo.list('workouts')).toHaveLength(2);
    expect(await repo.list('workouts', { programDayId: 'd2' })).toHaveLength(1);
    expect(await repo.list('sets')).toHaveLength(1);
    await repo.delete('workouts', w.id);
    expect(await repo.get('workouts', w.id)).toBeNull();
  });

  it('podatki ostanejo po ponovnem odprtju', async () => {
    const a = await createIdbDb();
    const p = await a.save('profile', { id: 'me', goal: 'strength', level: 'beginner', daysPerWeek: 3, sessionMinutes: 60, equipment: ['gym'], limitations: [], unit: 'kg', favorites: ['dips'] });
    const b = await createIdbDb();
    expect((await b.get('profile', p.id))?.favorites).toEqual(['dips']);
  });
});

describe('izvoz in uvoz', () => {
  it('izvoz iz ene baze in uvoz v drugo ohrani id-je in vsebino', async () => {
    const src = createMemoryDb();
    const w = await src.save('workouts', { date: '2026-11-27', startedAt: 'a', finishedAt: 'b' });
    await src.save('sets', set(w.id));
    const backup = JSON.parse(JSON.stringify(await exportAll(src)));
    const v = validateBackup(backup);
    expect(v.ok).toBe(true);

    const dst = createMemoryDb();
    await dst.save('workouts', { date: '2020-01-01', startedAt: 'x' }); // star podatek se zamenja
    const summary = await importAll(dst, (v as { backup: typeof backup }).backup);
    expect(summary).toEqual({ workouts: 1, sets: 1, programs: 0 });
    const ws = await dst.list('workouts');
    expect(ws.map((x) => x.id)).toEqual([w.id]);
    expect(ws[0].createdAt).toBe(w.createdAt);
    expect((await dst.list('sets', { workoutId: w.id }))[0].weight).toBe(50);
  });

  it('zavrne tuje ali poškodovane datoteke', () => {
    expect(validateBackup({ foo: 1 }).ok).toBe(false);
    expect(validateBackup({ app: 'fitnes-dnevnik', version: 99, data: {} }).ok).toBe(false);
    expect(validateBackup({ app: 'fitnes-dnevnik', version: 1, data: { sets: [{}] } }).ok).toBe(false);
    expect(validateBackup({ app: 'fitnes-dnevnik', version: 1, data: { hacks: [] } }).ok).toBe(false);
  });

  it('ime datoteke vsebuje datum', () => {
    expect(backupFilename(new Date('2026-11-27T10:00:00Z'))).toBe('fitnes-dnevnik-2026-11-27.json');
  });
});
