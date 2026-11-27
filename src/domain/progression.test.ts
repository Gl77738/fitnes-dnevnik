import { describe, expect, it } from 'vitest';
import { suggestNext, type SetResult } from './progression';

const s = (weight: number, reps: number, completed = true): SetResult => ({ weight, reps, completed });
const upper = { sets: 3, repMin: 6, repMax: 10, isLower: false };
const lower = { ...upper, isLower: true };

describe('suggestNext (dvojna progresija)', () => {
  it('brez zgodovine: začetna teža ni znana, cilj repMin', () => {
    expect(suggestNext(upper, [])).toEqual({ weight: null, reps: 6, reason: 'first' });
    expect(suggestNext({ ...upper, startWeight: 20 }, [])).toEqual({ weight: 20, reps: 6, reason: 'first' });
  });

  it('vse serije z repMax → +2,5 kg zgoraj, ponovitve na repMin', () => {
    expect(suggestNext(upper, [[s(50, 10), s(50, 10), s(50, 10)]])).toEqual({ weight: 52.5, reps: 6, reason: 'increase' });
  });

  it('vse serije z repMax → +5 kg spodaj', () => {
    expect(suggestNext(lower, [[s(100, 10), s(100, 11), s(100, 10)]]).weight).toBe(105);
  });

  it('manj serij od načrta ne šteje za povečanje', () => {
    expect(suggestNext(upper, [[s(50, 10), s(50, 10)]]).reason).toBe('repeat');
  });

  it('nepotrjene serije se ne štejejo', () => {
    expect(suggestNext(upper, [[s(50, 10), s(50, 10), s(50, 10), s(50, 3, false)]]).reason).toBe('increase');
  });

  it('sicer ista teža in ena ponovitev več (do repMax)', () => {
    expect(suggestNext(upper, [[s(50, 8), s(50, 7), s(50, 7)]])).toEqual({ weight: 50, reps: 8, reason: 'repeat' });
    expect(suggestNext(upper, [[s(50, 10), s(50, 10), s(50, 9)]]).reps).toBe(10);
  });

  it('pod repMin dva treninga zapored → −10 % (zaokroženo na 2,5 kg)', () => {
    const r = suggestNext(upper, [[s(60, 6), s(60, 5), s(60, 4)], [s(60, 6), s(60, 5), s(60, 5)]]);
    expect(r).toEqual({ weight: 55, reps: 6, reason: 'decrease' });
  });

  it('pod repMin le enkrat → ista teža', () => {
    const r = suggestNext(upper, [[s(60, 6), s(60, 5), s(60, 4)], [s(60, 7), s(60, 6), s(60, 6)]]);
    expect(r).toEqual({ weight: 60, reps: 6, reason: 'repeat' });
  });

  it('znižanje je vsaj en korak zaokroževanja', () => {
    const r = suggestNext(upper, [[s(10, 3), s(10, 3), s(10, 3)], [s(10, 4), s(10, 4), s(10, 4)]]);
    expect(r.weight).toBe(7.5);
  });

  it('vaja z lastno težo ostane brez teže', () => {
    expect(suggestNext(upper, [[s(0, 10), s(0, 10), s(0, 12)]])).toEqual({ weight: 0, reps: 10, reason: 'increase' });
  });

  it('upošteva prilagojen korak (lb)', () => {
    expect(suggestNext(upper, [[s(100, 10), s(100, 10), s(100, 10)]], { upperStep: 5 }).weight).toBe(105);
  });

  it('preskoči treninge brez opravljenih serij', () => {
    const r = suggestNext(upper, [[s(50, 3, false)], [s(50, 10), s(50, 10), s(50, 10)]]);
    expect(r.reason).toBe('increase');
  });
});
