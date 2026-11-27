import { describe, expect, it } from 'vitest';
import { e1rm, newRecords, records, volume, type StatSet } from './stats';

const s = (exerciseId: string, weight: number, reps: number, completed = true): StatSet => ({
  exerciseId,
  weight,
  reps,
  completed,
});

describe('stats', () => {
  it('Epley 1RM', () => {
    expect(e1rm(100, 5)).toBeCloseTo(116.67, 2);
    expect(e1rm(100, 1)).toBe(100);
    expect(e1rm(0, 10)).toBe(0);
  });

  it('volumen šteje le opravljene delovne serije', () => {
    expect(volume([s('a', 50, 10), s('a', 50, 8), s('a', 50, 8, false)])).toBe(900);
  });

  it('rekordi', () => {
    const r = records([s('a', 50, 10), s('a', 60, 5), s('a', 50, 12)]);
    expect(r.maxWeight).toBe(60);
    expect(r.repsAtWeight).toEqual({ '50': 12, '60': 5 });
  });

  it('novi rekordi glede na prejšnje treninge', () => {
    const prev = [s('a', 60, 5), s('b', 40, 8)];
    const cur = [s('a', 62.5, 5), s('b', 40, 10), s('c', 20, 10)];
    expect(newRecords(prev, cur)).toEqual([
      { exerciseId: 'a', kind: 'weight', value: 62.5 },
      { exerciseId: 'b', kind: 'e1rm', value: 53.3 },
    ]);
  });
});
