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

describe('vse razdelitve: pokritost mišic (mišična masa, 60 min)', () => {
  const groups: Record<string, Muscle[]> = {
    prsi: ['chest'],
    hrbet: ['lats', 'upper_back'],
    ramena: ['shoulders', 'rear_delts'],
    biceps: ['biceps'],
    triceps: ['triceps'],
    kvadricepsi: ['quads'],
    'zadnja loža in zadnjica': ['hamstrings', 'glutes'],
    meča: ['calves'],
  };
  const sum = (v: Partial<Record<Muscle, number>>, ms: Muscle[]) => ms.reduce((n, m) => n + (v[m] ?? 0), 0);
  // najmanj neposrednih serij na teden; pri 2 dneh je obseg nujno manjši
  const MIN: Record<number, Record<string, number>> = {
    2: { prsi: 6, hrbet: 6, ramena: 3, biceps: 3, triceps: 3, kvadricepsi: 6, 'zadnja loža in zadnjica': 6, meča: 2 },
    3: { prsi: 9, hrbet: 9, ramena: 6, biceps: 3, triceps: 3, kvadricepsi: 9, 'zadnja loža in zadnjica': 6, meča: 3 },
    4: { prsi: 9, hrbet: 9, ramena: 6, biceps: 3, triceps: 3, kvadricepsi: 9, 'zadnja loža in zadnjica': 9, meča: 3 },
    5: { prsi: 9, hrbet: 9, ramena: 6, biceps: 6, triceps: 6, kvadricepsi: 9, 'zadnja loža in zadnjica': 9, meča: 3 },
    6: { prsi: 12, hrbet: 12, ramena: 9, biceps: 6, triceps: 6, kvadricepsi: 12, 'zadnja loža in zadnjica': 12, meča: 3 },
  };

  for (const level of ['intermediate', 'advanced'] as Level[])
    for (const daysPerWeek of [2, 3, 4, 5, 6]) {
      const p = generateProgram({ ...base, level, daysPerWeek }, exercises);
      const v = weeklySets(p);

      it(`${daysPerWeek} dni (${level}): vsaka skupina ima dovolj serij in ne preveč`, () => {
        for (const [g, ms] of Object.entries(groups)) {
          expect(sum(v, ms), `${g}`).toBeGreaterThanOrEqual(MIN[daysPerWeek][g]);
          expect(sum(v, ms), `${g} preveč`).toBeLessThanOrEqual(24);
        }
      });

      it(`${daysPerWeek} dni (${level}): večje skupine delajo vsaj 2 dni na teden`, () => {
        for (const m of ['chest', 'lats', 'quads', 'hamstrings', 'shoulders'] as Muscle[])
          expect(daysHit(p, m), m).toBeGreaterThanOrEqual(2);
      });

      it(`${daysPerWeek} dni (${level}): trup največ 3-krat na teden`, () => {
        const coreDays = p.days.filter((d) => d.exercises.some((pe) => byId.get(pe.exerciseId)!.pattern === 'core')).length;
        expect(coreDays).toBeLessThanOrEqual(3);
      });

      it(`${daysPerWeek} dni (${level}): težka obremenitev hrbtenice le na dnevih za noge`, () => {
        for (const d of p.days) {
          const spinal = d.exercises.filter((pe) => loadsSpine(byId.get(pe.exerciseId)!)).length;
          if (['upper', 'push', 'pull', 'emph_push', 'emph_pull'].includes(d.dayType)) expect(spinal, d.name).toBe(0);
          else expect(spinal, d.name).toBeLessThanOrEqual(2);
        }
      });
    }

  it('pri 2–4 dneh 90 min pomeni več obsega kot 60 min, pri 5–6 dneh ne pretiravamo', () => {
    const total = (daysPerWeek: number, sessionMinutes: 60 | 90) =>
      generateProgram({ ...base, daysPerWeek, sessionMinutes }, exercises).days.flatMap((d) => d.exercises).reduce((n, e) => n + e.sets, 0);
    for (const d of [2, 3, 4]) expect(total(d, 90), String(d)).toBeGreaterThan(total(d, 60));
    for (const d of [5, 6]) expect(total(d, 90), String(d)).toBe(total(d, 60));
  });

  it('pri 45 min ima vsaka razdelitev od 3 dni naprej delo za roke in noge', () => {
    for (const daysPerWeek of [3, 4, 5, 6]) {
      const v = weeklySets(generateProgram({ ...base, daysPerWeek, sessionMinutes: 45 }, exercises));
      for (const g of ['biceps', 'triceps', 'kvadricepsi', 'zadnja loža in zadnjica'])
        expect(sum(v, groups[g]), `${daysPerWeek} dni: ${g}`).toBeGreaterThan(0);
    }
  });

  it('doma z ročkami in klopjo (3 in 4 dni) je pokrito vse razen meč s strojem', () => {
    for (const daysPerWeek of [3, 4]) {
      const v = weeklySets(
        generateProgram({ ...base, daysPerWeek, equipment: ['home'], gear: ['dumbbell', 'bench', 'pullup_bar'] }, exercises),
      );
      for (const g of ['prsi', 'hrbet', 'ramena', 'biceps', 'triceps', 'kvadricepsi', 'zadnja loža in zadnjica'])
        expect(sum(v, groups[g]), `${daysPerWeek} dni doma: ${g}`).toBeGreaterThan(0);
    }
  });
});

describe('strokovna pravila izbire vaj', () => {
  const goals: Goal[] = ['strength', 'hypertrophy', 'fatloss', 'conditioning', 'health'];
  const levels: Level[] = ['beginner', 'intermediate', 'advanced'];
  const all = (f: (p: ProgramDraft, profile: ProfileInput) => void, extra: Partial<ProfileInput> = {}) => {
    for (const goal of goals)
      for (const level of levels)
        for (const daysPerWeek of [2, 3, 4, 5, 6]) {
          const profile = { ...base, goal, level, daysPerWeek, ...extra };
          f(generateProgram(profile, exercises), profile);
        }
  };
  const light = (e: Exercise) => (e.equipment === 'bodyweight' || e.equipment === 'band') && e.pattern !== 'core';

  it('v telovadnici ni vaj z lastno težo ali elastiko (razen trupa)', () => {
    all((p, pr) => {
      for (const id of ids(p)) expect(light(byId.get(id)!), `${pr.goal}/${pr.level}/${pr.daysPerWeek}: ${id}`).toBe(false);
    });
  });

  it('doma z ročkami in klopjo imajo osnovni gibi zunanjo obremenitev (če je za gib na voljo)', () => {
    all(
      (p, pr) => {
        for (const d of p.days)
          for (const pe of d.exercises) {
            const e = byId.get(pe.exerciseId)!;
            if (!['push_h', 'push_v', 'squat', 'hinge', 'lunge', 'pull_h'].includes(e.pattern) || !light(e)) continue;
            // lažja vaja je dovoljena le, če so vse obremenjene vaje za ta gib ta dan že uporabljene
            const loadedOptions = exercises.filter((x) => x.pattern === e.pattern && !light(x) && isAllowed(x, pr));
            const inDay = new Set(d.exercises.map((x) => x.exerciseId));
            expect(loadedOptions.every((x) => inDay.has(x.id)), `${pr.goal}/${pr.level}/${pr.daysPerWeek} ${d.name}: ${e.id}`).toBe(true);
          }
      },
      { equipment: ['home'], gear: ['dumbbell', 'bench'] },
    );
  });

  it('začetnik se glavnih vaj uči v višjem območju ponovitev', () => {
    for (const goal of goals) {
      const p = generateProgram({ ...base, goal, level: 'beginner' }, exercises);
      const first = p.days[0].exercises[0];
      expect(first.repMin, goal).toBe(ROLE_PARAMS[goal].secondary.reps[0]);
    }
  });

  it('moč: glavne vaje z drogom že na srednji ravni', () => {
    const p = generateProgram({ ...base, goal: 'strength', level: 'intermediate', daysPerWeek: 3 }, exercises);
    expect(byId.get(p.days[0].exercises[0].exerciseId)!.equipment).toBe('barbell');
    expect(byId.get(p.days[2].exercises[0].exerciseId)!.equipment).toBe('barbell');
  });

  it('enonožne in enoročne vaje nikoli pod 6 ponovitev', () => {
    all((p) => {
      for (const d of p.days) for (const pe of d.exercises) if (byId.get(pe.exerciseId)!.unilateral) expect(pe.repMin).toBeGreaterThanOrEqual(6);
    });
  });

  it('koleno: dan za noge ima vseeno vaje za spodnji del (kolk, zadnja loža, zadnjica, meča)', () => {
    const lower = new Set<Muscle>(['hamstrings', 'glutes', 'calves', 'quads']);
    for (const daysPerWeek of [2, 3, 4, 5, 6]) {
      const p = generateProgram({ ...base, daysPerWeek, limitations: ['knee'] }, exercises);
      for (const d of p.days.filter((x) => ['emph_legs', 'lower', 'legs'].includes(x.dayType))) {
        const n = d.exercises.filter((pe) => lower.has(byId.get(pe.exerciseId)!.primaryMuscle)).length;
        expect(n, `${daysPerWeek} dni, ${d.name}`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('križ: nobene vaje, ki težko obremeni hrbtenico (tudi sprednji počep ne)', () => {
    all(
      (p) => {
        for (const id of ids(p)) expect(loadsSpine(byId.get(id)!), id).toBe(false);
      },
      { limitations: ['lower_back'] },
    );
  });

  it('trening do 4 dni porabi vsaj dve tretjini izbranega časa (telovadnica in dom z ročkami)', () => {
    for (const extra of [{}, { equipment: ['home'], gear: ['dumbbell', 'bench'] }] as Partial<ProfileInput>[])
      for (const goal of goals)
        for (const level of levels)
          for (const daysPerWeek of [2, 3, 4])
            for (const sessionMinutes of [45, 60] as const) {
              const p = generateProgram({ ...base, goal, level, daysPerWeek, sessionMinutes, ...extra }, exercises);
              for (const d of p.days)
                expect(estimateMinutes(d, byId), `${extra.equipment ?? 'gym'} ${goal}/${level}/${daysPerWeek}/${sessionMinutes} ${d.name}`).toBeGreaterThanOrEqual(
                  (2 / 3) * sessionMinutes - 0.01,
                );
            }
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
