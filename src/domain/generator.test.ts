import { describe, expect, it } from 'vitest';
import exercisesJson from '../data/exercises.json';
import {
  chooseSplit,
  exerciseCount,
  favoritesFirst,
  findAlternatives,
  generateProgram,
  plannedFor,
  isAllowed,
  trimSlots,
  DAY_SLOTS,
} from './generator';
import type { Exercise, ProfileInput } from './types';

const exercises = exercisesJson as Exercise[];
const byId = new Map(exercises.map((e) => [e.id, e]));

const base: ProfileInput = {
  goal: 'hypertrophy',
  level: 'intermediate',
  daysPerWeek: 4,
  sessionMinutes: 60,
  equipment: ['gym'],
  limitations: [],
  unit: 'kg',
};

describe('knjižnica vaj', () => {
  it('ima vsaj 80 vaj z unikatnimi id-ji in veljavnimi zamenjavami', () => {
    expect(exercises.length).toBeGreaterThanOrEqual(80);
    expect(new Set(exercises.map((e) => e.id)).size).toBe(exercises.length);
    for (const e of exercises) for (const a of e.alternatives) expect(byId.has(a)).toBe(true);
  });
});

describe('chooseSplit', () => {
  it.each([
    [2, 'full_body', ['Full body A', 'Full body B']],
    [3, 'full_body', ['Full body A', 'Full body B', 'Full body A']],
    [4, 'upper_lower', ['Upper A', 'Lower A', 'Upper B', 'Lower B']],
    [5, 'ul_ppl', ['Upper', 'Lower', 'Push', 'Pull', 'Legs']],
    [6, 'ppl', ['Push A', 'Pull A', 'Legs A', 'Push B', 'Pull B', 'Legs B']],
  ])('%i dni → %s', (days, split, names) => {
    const p = chooseSplit(days);
    expect(p.split).toBe(split);
    expect(p.days.map((d) => d.name)).toEqual(names);
  });
});

describe('obseg glede na čas', () => {
  it('30/45/60/90 min → 4/5/6/7–8 vaj', () => {
    expect(exerciseCount(30, 'intermediate')).toBe(4);
    expect(exerciseCount(45, 'intermediate')).toBe(5);
    expect(exerciseCount(60, 'intermediate')).toBe(6);
    expect(exerciseCount(90, 'beginner')).toBe(7);
    expect(exerciseCount(90, 'advanced')).toBe(8);
  });

  it('najprej odreže izolacijske vaje', () => {
    const t = trimSlots(DAY_SLOTS.upper.A, 4);
    expect(t.every((s) => s.kind === 'compound')).toBe(true);
    expect(t).toHaveLength(4);
  });

  it('generirani dnevi imajo pričakovano število vaj', () => {
    for (const [min, n] of [[30, 4], [45, 5], [60, 6]] as const) {
      const p = generateProgram({ ...base, sessionMinutes: min }, exercises);
      for (const d of p.days) expect(d.exercises).toHaveLength(n);
    }
  });
});

describe('generateProgram', () => {
  it('je determinističen', () => {
    expect(generateProgram(base, exercises)).toEqual(generateProgram(base, exercises));
  });

  it('uporabi parametre cilja (mišična masa)', () => {
    const p = generateProgram(base, exercises);
    const first = p.days[0].exercises[0];
    expect(byId.get(first.exerciseId)!.type).toBe('compound');
    expect([first.repMin, first.repMax]).toEqual([6, 10]);
    expect(first.sets).toBe(3);
    expect(first.restSec).toBe(120);
    const isoEx = p.days[0].exercises.find((e) => byId.get(e.exerciseId)!.type === 'isolation')!;
    expect([isoEx.repMin, isoEx.repMax]).toEqual([10, 15]);
    expect(isoEx.restSec).toBe(90);
  });

  it('moč: 3–6 ponovitev, napreden dobi 5 serij', () => {
    const p = generateProgram({ ...base, goal: 'strength', level: 'advanced' }, exercises);
    const first = p.days[0].exercises[0];
    expect([first.repMin, first.repMax, first.sets]).toEqual([3, 6, 5]);
  });

  it('upošteva opremo', () => {
    const home: ProfileInput = { ...base, equipment: ['home'] };
    const p = generateProgram(home, exercises);
    for (const d of p.days)
      for (const pe of d.exercises) expect(['bodyweight', 'band']).toContain(byId.get(pe.exerciseId)!.equipment);
  });

  it('upošteva omejitve (koleno → brez počepov in izpadnih korakov)', () => {
    const p = generateProgram({ ...base, limitations: ['knee'] }, exercises);
    for (const d of p.days)
      for (const pe of d.exercises) {
        const ex = byId.get(pe.exerciseId)!;
        expect(ex.avoidFor).not.toContain('knee');
        expect(['squat', 'lunge']).not.toContain(ex.pattern);
      }
  });

  it('začetnik dobi stabilne različice, napreden drogove', () => {
    const beginner = generateProgram({ ...base, level: 'beginner' }, exercises);
    const advanced = generateProgram({ ...base, level: 'advanced' }, exercises);
    const firstUpperB = byId.get(beginner.days[0].exercises[0].exerciseId)!;
    const firstUpperA = byId.get(advanced.days[0].exercises[0].exerciseId)!;
    expect(firstUpperB.difficulty).toBe(1);
    expect(firstUpperA.equipment).toBe('barbell');
  });

  it('vaje se v A/B dnevih ne ponavljajo', () => {
    const p = generateProgram(base, exercises);
    const a = p.days.find((d) => d.name === 'Upper A')!.exercises.map((e) => e.exerciseId);
    const b = p.days.find((d) => d.name === 'Upper B')!.exercises.map((e) => e.exerciseId);
    expect(a.filter((id) => b.includes(id))).toEqual([]);
  });

  it('znotraj dneva ni podvojenih vaj', () => {
    for (const days of [2, 3, 4, 5, 6]) {
      const p = generateProgram({ ...base, daysPerWeek: days, sessionMinutes: 90 }, exercises);
      for (const d of p.days) {
        const ids = d.exercises.map((e) => e.exerciseId);
        expect(new Set(ids).size).toBe(ids.length);
      }
    }
  });

  it('ime programa opiše razdelitev, dneve in tedne', () => {
    expect(generateProgram(base, exercises).name).toBe('Upper/Lower, 4 dni, 6 tednov');
  });

  it('variant da drugačen, a enako veljaven program', () => {
    const p0 = generateProgram(base, exercises);
    const p1 = generateProgram(base, exercises, { variant: 1 });
    expect(p1).not.toEqual(p0);
    expect(p1.days.map((d) => d.exercises.length)).toEqual(p0.days.map((d) => d.exercises.length));
  });
});

describe('oprema doma', () => {
  const home = (gear: ProfileInput['gear']): ProfileInput => ({ ...base, equipment: ['home'], gear });
  const ids = (p: ReturnType<typeof generateProgram>) => p.days.flatMap((d) => d.exercises.map((e) => e.exerciseId));

  it('brez opreme: samo vaje z lastno težo', () => {
    for (const id of ids(generateProgram(home([]), exercises))) expect(byId.get(id)!.requires).toEqual([]);
  });

  it('ročke brez klopi: ni potiska na klopi, so pa vaje z ročkami', () => {
    const profile = home(['dumbbell']);
    expect(isAllowed(byId.get('db-bench-press')!, profile)).toBe(false);
    expect(isAllowed(byId.get('db-row')!, profile)).toBe(true);
    const used = ids(generateProgram(profile, exercises));
    expect(used.some((id) => byId.get(id)!.equipment === 'dumbbell')).toBe(true);
    for (const id of used) expect(['bodyweight', 'dumbbell']).toContain(byId.get(id)!.equipment);
  });

  it('ročke + klop omogočita potisk s prsi z ročkama', () => {
    expect(isAllowed(byId.get('db-bench-press')!, home(['dumbbell', 'bench']))).toBe(true);
  });

  it('drog brez stojala: ni počepa z drogom; s stojalom je', () => {
    expect(isAllowed(byId.get('back-squat')!, home(['barbell']))).toBe(false);
    expect(isAllowed(byId.get('back-squat')!, home(['barbell', 'rack']))).toBe(true);
    expect(isAllowed(byId.get('romanian-deadlift')!, home(['barbell']))).toBe(true);
  });

  it('švedske lestve ali drog za zgibe omogočita dvig kolen v visenju', () => {
    expect(isAllowed(byId.get('hanging-knee-raise')!, home([]))).toBe(false);
    expect(isAllowed(byId.get('hanging-knee-raise')!, home(['wall_bars']))).toBe(true);
    expect(isAllowed(byId.get('hanging-knee-raise')!, home(['pullup_bar']))).toBe(true);
    expect(isAllowed(byId.get('pull-up')!, home(['wall_bars']))).toBe(false);
  });

  it('telovadnica ima vso opremo ne glede na seznam', () => {
    expect(isAllowed(byId.get('leg-press')!, { ...base, equipment: ['gym'], gear: [] })).toBe(true);
  });

  it('stari profili brez seznama opreme delujejo kot prej', () => {
    expect(isAllowed(byId.get('back-squat')!, { ...base, equipment: ['weights'] })).toBe(true);
    expect(isAllowed(byId.get('leg-press')!, { ...base, equipment: ['weights'] })).toBe(false);
  });
});

describe('priljubljene vaje', () => {
  it('generator izbere priljubljeno vajo, če ustreza opremi in omejitvam', () => {
    const p0 = generateProgram(base, exercises);
    expect(p0.days[0].exercises[0].exerciseId).not.toBe('dips');
    const p = generateProgram(base, exercises, { favorites: ['dips'] });
    expect(p.days[0].exercises[0].exerciseId).toBe('dips');
  });

  it('neprimerna priljubljena (oprema) se ne izbere', () => {
    const p = generateProgram({ ...base, equipment: ['home'] }, exercises, { favorites: ['bench-press'] });
    expect(p.days.flatMap((d) => d.exercises.map((e) => e.exerciseId))).not.toContain('bench-press');
  });

  it('generator ostane determinističen tudi s priljubljenimi', () => {
    const o = { favorites: ['dips', 'face-pull'] };
    expect(generateProgram(base, exercises, o)).toEqual(generateProgram(base, exercises, o));
  });

  it('zamenjave in seznami imajo priljubljene na vrhu', () => {
    const bench = byId.get('bench-press')!;
    expect(findAlternatives(bench, exercises, base, [], ['push-up'])[0].id).toBe('push-up');
    expect(favoritesFirst([{ id: 'a' }, { id: 'b' }, { id: 'c' }], ['c']).map((x) => x.id)).toEqual(['c', 'a', 'b']);
  });

  it('plannedFor uporabi pravila cilja', () => {
    expect(plannedFor(byId.get('bench-press')!, { goal: 'strength', level: 'advanced' })).toEqual({
      sets: 5,
      repMin: 3,
      repMax: 6,
      restSec: 180,
    });
    expect(plannedFor(byId.get('db-curl')!, { goal: 'hypertrophy', level: 'beginner' })).toEqual({
      sets: 3,
      repMin: 10,
      repMax: 15,
      restSec: 90,
    });
  });
});

describe('findAlternatives', () => {
  it('predlaga dovoljene vaje istega vzorca', () => {
    const bench = byId.get('bench-press')!;
    const alts = findAlternatives(bench, exercises, { ...base, equipment: ['weights'] });
    expect(alts.length).toBeGreaterThan(0);
    for (const a of alts) {
      expect(a.pattern).toBe('push_h');
      expect(isAllowed(a, { equipment: ['weights'], limitations: [] })).toBe(true);
      expect(a.id).not.toBe('bench-press');
    }
  });
});
