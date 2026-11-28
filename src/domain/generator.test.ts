import { describe, expect, it } from 'vitest';
import exercisesJson from '../data/exercises.json';
import {
  chooseSplit,
  DAY_TEMPLATES,
  estimateMinutes,
  favoritesFirst,
  findAlternatives,
  generateProgram,
  isAllowed,
  loadsSpine,
  plannedFor,
  ROLE_PARAMS,
} from './generator';
import type { Exercise, Goal, Level, Muscle, ProfileInput, ProgramDraft } from './types';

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

/** Neposredne serije na teden (mišica je glavna pri vaji). */
function weeklySets(p: ProgramDraft): Partial<Record<Muscle, number>> {
  const v: Partial<Record<Muscle, number>> = {};
  for (const d of p.days) for (const pe of d.exercises) {
    const m = byId.get(pe.exerciseId)!.primaryMuscle;
    v[m] = (v[m] ?? 0) + pe.sets;
  }
  return v;
}
/** Število dni na teden, ko mišica dela (kot glavna ali pomožna). */
function daysHit(p: ProgramDraft, m: Muscle): number {
  return p.days.filter((d) =>
    d.exercises.some((pe) => {
      const e = byId.get(pe.exerciseId)!;
      return e.primaryMuscle === m || e.secondaryMuscles.includes(m);
    }),
  ).length;
}
const ids = (p: ProgramDraft) => p.days.flatMap((d) => d.exercises.map((e) => e.exerciseId));

describe('knjižnica vaj', () => {
  it('ima vsaj 80 vaj z unikatnimi id-ji in veljavnimi zamenjavami', () => {
    expect(exercises.length).toBeGreaterThanOrEqual(80);
    expect(new Set(exercises.map((e) => e.id)).size).toBe(exercises.length);
    for (const e of exercises) for (const a of e.alternatives) expect(byId.has(a)).toBe(true);
  });

  it('vsak vzorec in mišica iz predlog ima vsaj eno vajo v telovadnici', () => {
    for (const variants of Object.values(DAY_TEMPLATES))
      for (const slots of Object.values(variants))
        for (const s of slots!) {
          const ok = exercises.some((e) =>
            s.role === 'accessory' ? e.pattern === 'isolation' && e.primaryMuscle === s.muscle : e.pattern === s.pattern,
          );
          expect(ok, JSON.stringify(s)).toBe(true);
        }
  });
});

describe('chooseSplit', () => {
  it.each([
    [2, 'full_body', ['Celo telo A', 'Celo telo B']],
    [3, 'full_emphasis', ['A · Prsi, ramena, triceps', 'B · Hrbet in biceps', 'C · Noge in zadnjica']],
    [4, 'upper_lower', ['Zgornji del A', 'Spodnji del A', 'Zgornji del B', 'Spodnji del B']],
    [5, 'ul_ppl', ['Zgornji del', 'Spodnji del', 'Potisk', 'Poteg', 'Noge']],
    [6, 'ppl', ['Potisk A', 'Poteg A', 'Noge A', 'Potisk B', 'Poteg B', 'Noge B']],
  ])('%i dni → %s', (days, split, names) => {
    const p = chooseSplit(days);
    expect(p.split).toBe(split);
    expect(p.days.map((d) => d.name)).toEqual(names);
  });
});

describe('3 dni: celo telo s poudarki (izkušen, mišična masa, 60 min)', () => {
  const p = generateProgram({ ...base, level: 'advanced', daysPerWeek: 3 }, exercises);
  const v = weeklySets(p);

  it('vsaka večja skupina dobi dovolj neposrednih serij', () => {
    expect(v.chest ?? 0).toBeGreaterThanOrEqual(9);
    expect((v.lats ?? 0) + (v.upper_back ?? 0)).toBeGreaterThanOrEqual(9);
    expect(v.quads ?? 0).toBeGreaterThanOrEqual(9);
    expect((v.hamstrings ?? 0) + (v.glutes ?? 0)).toBeGreaterThanOrEqual(6);
    expect((v.shoulders ?? 0) + (v.rear_delts ?? 0)).toBeGreaterThanOrEqual(9);
  });

  it('roke, stranske in zadnje rame ter meča imajo neposredno delo', () => {
    for (const m of ['biceps', 'triceps', 'rear_delts', 'calves'] as Muscle[]) expect(v[m] ?? 0, m).toBeGreaterThanOrEqual(3);
    expect(p.days.flatMap((d) => d.exercises).some((pe) => byId.get(pe.exerciseId)!.id.includes('lateral-raise'))).toBe(true);
  });

  it('večje skupine delajo vsaj 2 dni na teden', () => {
    for (const m of ['chest', 'lats', 'quads', 'hamstrings', 'shoulders', 'triceps', 'biceps'] as Muscle[])
      expect(daysHit(p, m), m).toBeGreaterThanOrEqual(2);
  });

  it('vsak dan ima svoj poudarek: glavna vaja je potisk, poteg oz. počep', () => {
    expect(byId.get(p.days[0].exercises[0].exerciseId)!.pattern).toBe('push_h');
    expect(byId.get(p.days[1].exercises[0].exerciseId)!.pattern).toBe('pull_v');
    expect(byId.get(p.days[2].exercises[0].exerciseId)!.pattern).toBe('squat');
  });

  it('težka obremenitev hrbtenice samo na dnevu za noge', () => {
    expect(p.days[0].exercises.filter((pe) => loadsSpine(byId.get(pe.exerciseId)!))).toEqual([]);
    expect(p.days[1].exercises.filter((pe) => loadsSpine(byId.get(pe.exerciseId)!))).toEqual([]);
    expect(ids(p).filter((id) => loadsSpine(byId.get(id)!)).length).toBeLessThanOrEqual(2);
  });

  it('vloge imajo svoj predpis', () => {
    const first = p.days[0].exercises[0];
    expect([first.repMin, first.repMax, first.restSec]).toEqual([5, 8, 150]);
    const iso = p.days[0].exercises.find((pe) => byId.get(pe.exerciseId)!.pattern === 'isolation')!;
    expect([iso.repMin, iso.repMax, iso.restSec]).toEqual([10, 15, 60]);
  });

  it('deska se meri v sekundah', () => {
    const timed = p.days.flatMap((d) => d.exercises).filter((pe) => byId.get(pe.exerciseId)!.timed);
    expect(timed.length).toBeGreaterThan(0);
    for (const pe of timed) expect(pe.repMin).toBeGreaterThanOrEqual(20);
  });

  it('ima razbremenilni teden na koncu', () => {
    expect(p.weeks).toBe(5);
    expect(p.deloadWeek).toBe(5);
  });
});

describe('čas treninga', () => {
  const goals: Goal[] = ['strength', 'hypertrophy', 'fatloss', 'conditioning', 'health'];
  const levels: Level[] = ['beginner', 'intermediate', 'advanced'];
  it('ocenjeni čas ne preseže izbranega (vsi cilji, ravni, dnevi, trajanja)', () => {
    for (const goal of goals)
      for (const level of levels)
        for (const daysPerWeek of [2, 3, 4, 5, 6])
          for (const sessionMinutes of [30, 45, 60, 90] as const) {
            const p = generateProgram({ ...base, goal, level, daysPerWeek, sessionMinutes }, exercises);
            for (const d of p.days) {
              expect(d.exercises.length, `${goal}/${level}/${daysPerWeek}/${sessionMinutes}`).toBeGreaterThanOrEqual(2);
              expect(estimateMinutes(d, byId), `${goal}/${level}/${daysPerWeek}/${sessionMinutes} ${d.name}`).toBeLessThanOrEqual(
                sessionMinutes + 1,
              );
            }
          }
  });

  it('pri 60 min ostanejo izolacijske vaje (ni samo osnovnih vaj)', () => {
    for (const daysPerWeek of [2, 3, 4, 5, 6]) {
      const p = generateProgram({ ...base, daysPerWeek }, exercises);
      expect(ids(p).some((id) => byId.get(id)!.pattern === 'isolation'), String(daysPerWeek)).toBe(true);
    }
  });

  it('več časa pomeni več dela', () => {
    const total = (m: 30 | 90) => generateProgram({ ...base, sessionMinutes: m }, exercises).days.flatMap((d) => d.exercises).reduce((n, e) => n + e.sets, 0);
    expect(total(90)).toBeGreaterThan(total(30));
  });
});

describe('generateProgram', () => {
  it('je determinističen', () => {
    expect(generateProgram(base, exercises)).toEqual(generateProgram(base, exercises));
  });

  it('moč: glavna vaja 3–5 ponovitev, 3 min počitka', () => {
    const p = generateProgram({ ...base, goal: 'strength', level: 'advanced' }, exercises);
    const first = p.days[0].exercises[0];
    expect([first.repMin, first.repMax, first.restSec]).toEqual([3, 5, 180]);
    expect(first.sets).toBe(ROLE_PARAMS.strength.main.sets.advanced);
  });

  it('upošteva opremo (stari profil »doma« = lastna teža in elastike)', () => {
    const p = generateProgram({ ...base, equipment: ['home'] }, exercises);
    for (const id of ids(p)) expect(['bodyweight', 'band']).toContain(byId.get(id)!.equipment);
  });

  it('upošteva omejitve (koleno → brez počepov in izpadnih korakov)', () => {
    for (const daysPerWeek of [2, 3, 4, 6])
      for (const id of ids(generateProgram({ ...base, daysPerWeek, limitations: ['knee'] }, exercises))) {
        const ex = byId.get(id)!;
        expect(ex.avoidFor).not.toContain('knee');
        expect(['squat', 'lunge']).not.toContain(ex.pattern);
      }
  });

  it('začetnik dobi stabilne različice, napreden drogove pri glavnih vajah', () => {
    const beginner = generateProgram({ ...base, level: 'beginner' }, exercises);
    const advanced = generateProgram({ ...base, level: 'advanced' }, exercises);
    expect(byId.get(beginner.days[0].exercises[0].exerciseId)!.difficulty).toBe(1);
    expect(byId.get(advanced.days[0].exercises[0].exerciseId)!.equipment).toBe('barbell');
  });

  it('vaje se v A/B dnevih ne ponavljajo', () => {
    const p = generateProgram(base, exercises);
    const a = p.days.find((d) => d.name === 'Zgornji del A')!.exercises.map((e) => e.exerciseId);
    const b = p.days.find((d) => d.name === 'Zgornji del B')!.exercises.map((e) => e.exerciseId);
    expect(a.filter((id) => b.includes(id))).toEqual([]);
  });

  it('znotraj dneva ni podvojenih vaj', () => {
    for (const days of [2, 3, 4, 5, 6]) {
      const p = generateProgram({ ...base, daysPerWeek: days, sessionMinutes: 90 }, exercises);
      for (const d of p.days) {
        const list = d.exercises.map((e) => e.exerciseId);
        expect(new Set(list).size).toBe(list.length);
      }
    }
  });

  it('ime programa opiše razdelitev, dneve in tedne', () => {
    expect(generateProgram(base, exercises).name).toBe('Zgornji/spodnji del, 4 dni, 6 tednov');
    expect(generateProgram({ ...base, daysPerWeek: 3 }, exercises).name).toBe('Celo telo s poudarki, 3 dni, 6 tednov');
  });

  it('začetnik nima razbremenilnega tedna', () => {
    const p = generateProgram({ ...base, level: 'beginner' }, exercises);
    expect(p.weeks).toBe(8);
    expect(p.deloadWeek).toBeUndefined();
  });

  it('variant da drugačen, a enako veljaven program', () => {
    const p0 = generateProgram(base, exercises);
    const p1 = generateProgram(base, exercises, { variant: 1 });
    expect(p1).not.toEqual(p0);
    expect(p1.days.length).toBe(p0.days.length);
  });
});

describe('oprema doma', () => {
  const home = (gear: ProfileInput['gear']): ProfileInput => ({ ...base, equipment: ['home'], gear });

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
      sets: 3,
      repMin: 5,
      repMax: 8,
      restSec: 150,
    });
    expect(plannedFor(byId.get('db-curl')!, { goal: 'hypertrophy', level: 'beginner' })).toEqual({
      sets: 2,
      repMin: 10,
      repMax: 15,
      restSec: 60,
    });
    expect(plannedFor(byId.get('plank')!, { goal: 'hypertrophy', level: 'advanced' })).toMatchObject({ repMin: 30, repMax: 45 });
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
