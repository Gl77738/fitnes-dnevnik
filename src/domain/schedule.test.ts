import { describe, expect, it } from 'vitest';
import { deloadSets, isDeloadWeek, programWeek } from './schedule';

describe('tedni programa', () => {
  it('šteje tedne od začetka', () => {
    expect(programWeek('2026-11-02', new Date('2026-11-02T10:00:00'))).toBe(1);
    expect(programWeek('2026-11-02', new Date('2026-11-08T22:00:00'))).toBe(1);
    expect(programWeek('2026-11-02', new Date('2026-11-09T08:00:00'))).toBe(2);
    expect(programWeek('2026-11-02', new Date('2026-10-30T08:00:00'))).toBe(1);
  });

  it('razbremenilni teden', () => {
    const p = { startDate: '2026-11-02', deloadWeek: 5 };
    expect(isDeloadWeek(p, new Date('2026-11-29T10:00:00'))).toBe(false); // teden 4
    expect(isDeloadWeek(p, new Date('2026-11-30T10:00:00'))).toBe(true); // teden 5
    expect(isDeloadWeek({ startDate: '2026-11-02' }, new Date('2026-11-30T10:00:00'))).toBe(false);
  });

  it('polovica serij', () => {
    expect([deloadSets(4), deloadSets(3), deloadSets(2), deloadSets(1)]).toEqual([2, 2, 1, 1]);
  });
});
