import { describe, expect, it } from 'vitest';
import exercisesJson from '../data/exercises.json';
import { PRESETS, presetToDraft } from './presets';
import type { Exercise } from './types';

const byId = new Map((exercisesJson as Exercise[]).map((e) => [e.id, e]));

describe('predloge programov', () => {
  it('vse vaje obstajajo v knjižnici in imajo smiseln predpis', () => {
    for (const p of PRESETS)
      for (const d of p.days)
        for (const [id, sets, min, max, rest] of d.rows) {
          expect(byId.has(id), `${p.id}: ${id}`).toBe(true);
          expect(sets).toBeGreaterThanOrEqual(1);
          expect(min).toBeLessThanOrEqual(max);
          expect(rest).toBeGreaterThanOrEqual(30);
        }
  });

  it('A/B/C s slike: 3 dnevi, pravilne vaje in serije', () => {
    const d = presetToDraft(PRESETS[0]);
    expect(d.split).toBe('preset');
    expect(d.presetId).toBe('abc-celovit-razvoj');
    expect(d.days.map((x) => x.exercises.length)).toEqual([7, 7, 9]);
    expect(d.days[0].exercises[0]).toMatchObject({ exerciseId: 'back-squat', sets: 4, repMin: 6, repMax: 8, order: 0 });
    expect(d.days[0].exercises[3].note).toBe('na nogo');
    expect(d.days[2].exercises[d.days[2].exercises.length - 1]).toMatchObject({ exerciseId: 'standing-calf-raise', sets: 4, repMin: 15, repMax: 15 });
  });

  it('predloga ne vsebuje podvojenih vaj znotraj dneva', () => {
    for (const p of PRESETS)
      for (const d of p.days) expect(new Set(d.rows.map((r) => r[0])).size).toBe(d.rows.length);
  });
});
