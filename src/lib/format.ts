export const fmtNum = (n: number, d = 1) =>
  (Math.round(n * 10 ** d) / 10 ** d).toLocaleString('sl-SI', { maximumFractionDigits: d });

export const fmtWeight = (w: number | null | undefined, unit: string) =>
  w === null || w === undefined ? '–' : w === 0 ? 'lastna teža' : `${fmtNum(w, 2)} ${unit}`;

export const fmtDate = (iso: string) =>
  new Date(iso.length === 10 ? iso + 'T12:00:00' : iso).toLocaleDateString('sl-SI', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

export const fmtDuration = (ms: number) => {
  const m = Math.max(0, Math.round(ms / 60000));
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
};

export const fmtRest = (s: number) => (s % 60 === 0 ? `${s / 60} min` : s > 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} min` : `${s} s`);

/** Slovenska dvojina/množina: 1 trening, 2 treninga, 3 treningi, 5 treningov. */
export function plural(n: number, forms: [string, string, string, string]) {
  const m = n % 100;
  if (m === 1) return forms[0];
  if (m === 2) return forms[1];
  if (m === 3 || m === 4) return forms[2];
  return forms[3];
}

/** Ponedeljek tekočega tedna (YYYY-MM-DD). */
export function weekStart(d = new Date()) {
  const x = new Date(d);
  const day = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - day);
  x.setHours(0, 0, 0, 0);
  return x;
}
