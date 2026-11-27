import sl from './sl.json';

type Dict = typeof sl;
type Section = keyof Dict;

/** Prevod oznake iz sl.json, npr. label('muscle', 'chest') → »Prsi«. EN pride v fazi 2. */
export function label<S extends Section>(section: S, key: string): string {
  const s = sl[section] as Record<string, string>;
  return s[key] ?? key;
}

export const dict = sl;
