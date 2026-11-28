// Tedni programa in razbremenilni teden (čiste funkcije).

/** Teden programa (1 = prvi teden) glede na začetni datum (YYYY-MM-DD). */
export function programWeek(startDate: string, now: Date = new Date()): number {
  const start = new Date(startDate + 'T00:00:00');
  const days = Math.floor((now.getTime() - start.getTime()) / 864e5);
  return Math.max(1, Math.floor(days / 7) + 1);
}

/** Ali je ta teden razbremenilni (polovica serij, ista teža). */
export function isDeloadWeek(program: { startDate: string; deloadWeek?: number }, now: Date = new Date()): boolean {
  return !!program.deloadWeek && programWeek(program.startDate, now) === program.deloadWeek;
}

/** Serije v razbremenilnem tednu: polovica, zaokroženo navzgor. */
export function deloadSets(sets: number): number {
  return Math.max(1, Math.ceil(sets / 2));
}
