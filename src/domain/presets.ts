// Pripravljeni programi (predloge). Uporabnik jih izbere namesto generatorja;
// po sprejemu delujejo kot vsak drug program (vnos serij, progresija, zgodovina).

import type { DayType, PlannedExerciseDraft, ProgramDraft } from './types';

type Row = [exerciseId: string, sets: number, repMin: number, repMax: number, restSec: number, note?: string];

export interface PresetDay {
  name: string;
  dayType: DayType;
  focus: string;
  rows: Row[];
}

export interface Preset {
  id: string;
  name: string;
  /** Kratek opis za kartico. */
  summary: string;
  daysPerWeek: number;
  weeks: number;
  deloadWeek?: number;
  level: string;
  days: PresetDay[];
}

export const PRESETS: Preset[] = [
  {
    id: 'abc-celovit-razvoj',
    name: 'Celovit razvoj A/B/C',
    summary: 'Potisk, poteg in noge s poudarkom, 3 treningi na teden. Moč, mišična masa in definicija.',
    daysPerWeek: 3,
    weeks: 8,
    deloadWeek: 8,
    level: 'Srednji do napreden',
    days: [
      {
        name: 'A · Potisk + noge',
        dayType: 'emph_push',
        focus: 'Prsi, ramena, triceps + noge',
        rows: [
          ['back-squat', 4, 6, 8, 120],
          ['bench-press', 4, 6, 8, 120],
          ['db-shoulder-press', 3, 8, 10, 90],
          ['bulgarian-split-squat', 3, 10, 12, 90, 'na nogo'],
          ['dips', 3, 10, 12, 90, 'ali ozek potisk s prsi'],
          ['lateral-raise', 3, 12, 15, 60],
          ['plank', 3, 30, 60, 60, 'do odpovedi; ali dvig kolen v visenju'],
        ],
      },
      {
        name: 'B · Poteg',
        dayType: 'emph_pull',
        focus: 'Hrbet, biceps + zadnja loža',
        rows: [
          ['deadlift', 4, 6, 8, 120],
          ['barbell-row', 4, 8, 10, 90],
          ['lat-pulldown', 3, 8, 10, 90, 'ali zgibi'],
          ['db-row', 3, 10, 12, 90, 'na roko'],
          ['incline-db-curl', 3, 10, 12, 60, 'dolga glava bicepsa'],
          ['ez-bar-curl', 3, 10, 12, 60, 'kratka glava bicepsa'],
          ['russian-twist', 3, 15, 15, 60],
        ],
      },
      {
        name: 'C · Noge + ramena/roke',
        dayType: 'emph_legs',
        focus: 'Noge, ramena in roke (izolacija)',
        rows: [
          ['front-squat', 4, 8, 10, 120, 'ali nožna preša'],
          ['incline-db-press', 4, 8, 10, 90],
          ['leg-extension', 3, 12, 12, 60, 'superseta z upogibanjem nog'],
          ['leg-curl', 3, 12, 12, 60, 'superseta z iztegovanjem nog'],
          ['face-pull', 3, 12, 15, 60],
          ['arnold-press', 3, 10, 12, 60],
          ['overhead-triceps-extension', 3, 10, 12, 60],
          ['hammer-curl', 3, 10, 12, 60],
          ['standing-calf-raise', 4, 15, 15, 60],
        ],
      },
    ],
  },
];

export function getPreset(id: string): Preset | undefined {
  return PRESETS.find((p) => p.id === id);
}

/** Predloga → osnutek programa (enaka oblika kot pri generatorju). */
export function presetToDraft(preset: Preset): ProgramDraft {
  return {
    name: preset.name,
    split: 'preset',
    weeks: preset.weeks,
    ...(preset.deloadWeek ? { deloadWeek: preset.deloadWeek } : {}),
    presetId: preset.id,
    days: preset.days.map((d, i) => ({
      order: i,
      name: d.name,
      dayType: d.dayType,
      exercises: d.rows.map(
        ([exerciseId, sets, repMin, repMax, restSec, note], order): PlannedExerciseDraft => ({
          exerciseId,
          order,
          sets,
          repMin,
          repMax,
          restSec,
          ...(note ? { note } : {}),
        }),
      ),
    })),
  };
}
