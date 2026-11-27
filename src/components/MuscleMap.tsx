// Shematski prikaz telesa spredaj in zadaj. Glavne mišice so obarvane polno, pomožne svetleje.
import type { Muscle } from '../domain/types';
import { label } from '../i18n';

type Shape = { m: Muscle[] | null; d: string; mirror?: boolean };

// Leva polovica figure (x < 50); mirror: true jo prezrcali še na desno stran.
const FRONT: Shape[] = [
  { m: null, d: 'M50 4a9.5 9.5 0 1 1 0 19a9.5 9.5 0 1 1 0-19Z' }, // glava
  { m: null, d: 'M45.5 22h9v8h-9Z' }, // vrat
  { m: ['upper_back'], d: 'M45.5 27 L38 31.5 L45.5 31.5 Z', mirror: true }, // trapez (spredaj viden rob)
  { m: ['shoulders'], d: 'M37 31.5 Q28 31 26 40 Q26.5 45 30 46 Q35 42 37.5 36 Z', mirror: true },
  { m: ['chest'], d: 'M49.2 33 L38.5 33 Q34 38 35 46 Q38 52.5 49.2 51.5 Z', mirror: true },
  { m: ['biceps'], d: 'M29.5 47.5 Q25 50 24.5 60 Q25 66 28 67 Q31.5 63 32 54 Q32 49 29.5 47.5 Z', mirror: true },
  { m: ['forearms'], d: 'M27.5 69 Q23 71 21.5 82 Q21 90 23 93 Q26.5 92 28.5 83 Q30 74 27.5 69 Z', mirror: true },
  { m: null, d: 'M22.5 95 a3.6 4.2 0 1 0 0.1 0Z', mirror: true }, // dlan
  { m: ['abs'], d: 'M44 54 h12 v34 q-6 4 -12 0 Z' }, // ravna trebušna
  { m: ['abs'], d: 'M42.5 54 Q37 56 36.5 66 Q37 80 42.5 88 Z', mirror: true }, // poševne
  { m: ['quads'], d: 'M41.5 93 Q35.5 100 35.5 118 Q37 134 41 141 L47 141 Q49.5 120 49 99 Q46 93 41.5 93 Z', mirror: true },
  { m: null, d: 'M40.5 143 h7 v6 h-7Z', mirror: true }, // koleno
  { m: ['calves'], d: 'M40.5 151 Q37.5 160 38.5 172 Q40 182 42 185 L46 185 Q48 170 47.5 152 Z', mirror: true },
  { m: null, d: 'M41 187 h6 l2 6 h-10 Z', mirror: true }, // stopalo
];

const BACK: Shape[] = [
  { m: null, d: 'M50 4a9.5 9.5 0 1 1 0 19a9.5 9.5 0 1 1 0-19Z' },
  { m: null, d: 'M45.5 22h9v6h-9Z' },
  { m: ['upper_back'], d: 'M49.2 25 L38 31.5 Q41 40 49.2 50 Z', mirror: true },
  { m: ['rear_delts', 'shoulders'], d: 'M37 31.5 Q28 31 26 40 Q26.5 45 30 46 Q35 42 37.5 36 Z', mirror: true },
  { m: ['lats'], d: 'M38.5 37 Q34 45 36 58 Q39 68 45 74 L49.2 70 L49.2 52 Q42 44 38.5 37 Z', mirror: true },
  { m: ['triceps'], d: 'M29.5 47.5 Q25 50 24.5 60 Q25 66 28 67 Q31.5 63 32 54 Q32 49 29.5 47.5 Z', mirror: true },
  { m: ['forearms'], d: 'M27.5 69 Q23 71 21.5 82 Q21 90 23 93 Q26.5 92 28.5 83 Q30 74 27.5 69 Z', mirror: true },
  { m: null, d: 'M22.5 95 a3.6 4.2 0 1 0 0.1 0Z', mirror: true },
  { m: ['lower_back'], d: 'M49.2 72 L43.5 76.5 Q42 83 43 89 L49.2 89 Z', mirror: true },
  { m: ['glutes'], d: 'M49.2 90 L41 90 Q35.5 95 36.5 104 Q40 110 49.2 108 Z', mirror: true },
  { m: ['hamstrings'], d: 'M37 107 Q35.5 120 38 134 Q40 140 41.5 141 L47.5 141 Q49.5 126 49 110 Q42 111 37 107 Z', mirror: true },
  { m: null, d: 'M40.5 143 h7 v5 h-7Z', mirror: true },
  { m: ['calves'], d: 'M40.5 149 Q36 156 37 167 Q39 175 42 178 L46.5 178 Q49 166 48 150 Z', mirror: true },
  { m: null, d: 'M42 179 h5 v6 h-5Z', mirror: true },
  { m: null, d: 'M41 187 h6 l2 6 h-10 Z', mirror: true },
];

interface Props {
  primary: Muscle;
  secondary: Muscle[];
  className?: string;
  /** Pokaži legendo z imeni mišic. */
  legend?: boolean;
}

export function MuscleMap({ primary, secondary, className = '', legend = true }: Props) {
  const level = (ms: Muscle[] | null) => {
    if (!ms) return 0;
    if (ms.includes(primary)) return 2;
    if (ms.some((m) => secondary.includes(m))) return 1;
    return 0;
  };
  const fill = (l: number) => (l === 2 ? 'rgb(var(--accent))' : l === 1 ? 'rgb(var(--accent) / 0.55)' : 'rgb(var(--raised))');

  const figure = (shapes: Shape[], x: number, title: string) => (
    <g transform={`translate(${x} 0)`}>
      {shapes.map((s, i) => {
        const f = fill(level(s.m));
        const common = { fill: f, stroke: 'rgb(var(--line))', strokeWidth: 0.8, strokeLinejoin: 'round' as const };
        return (
          <g key={i}>
            <path d={s.d} {...common} />
            {s.mirror && <path d={s.d} transform="translate(100 0) scale(-1 1)" {...common} />}
          </g>
        );
      })}
      <text x={50} y={206} textAnchor="middle" fontSize={9} fill="rgb(var(--muted))" fontFamily="Inter, system-ui, sans-serif">
        {title}
      </text>
    </g>
  );

  const names = [primary, ...secondary].map((m) => label('muscle', m));
  return (
    <figure className={className}>
      <svg viewBox="0 0 216 210" className="mx-auto block h-auto w-full max-w-[280px]" role="img" aria-label={`Delujoče mišice: ${names.join(', ')}`}>
        {figure(FRONT, 0, 'spredaj')}
        {figure(BACK, 116, 'zadaj')}
      </svg>
      {legend && (
        <figcaption className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm">
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-accent" aria-hidden /> {label('muscle', primary)}
          </span>
          {secondary.length > 0 && (
            <span className="flex items-center gap-1.5 text-muted">
              <span className="h-3 w-3 rounded-sm bg-accent/55" aria-hidden /> {secondary.map((m) => label('muscle', m)).join(', ')}
            </span>
          )}
        </figcaption>
      )}
    </figure>
  );
}
