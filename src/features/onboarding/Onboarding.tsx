import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { StickyAction } from '../../components/Screen';
import { ALL_GEAR, type EquipmentAccess, type Gear, type Goal, type Level, type Limitation, type ProfileInput } from '../../domain/types';
import { label } from '../../i18n';
import { useApp } from '../../store/app';

const GOALS: Goal[] = ['strength', 'hypertrophy', 'fatloss', 'conditioning', 'health'];
const LEVELS: Level[] = ['beginner', 'intermediate', 'advanced'];
const ACCESS: EquipmentAccess[] = ['home', 'gym'];
const LIMITS: Limitation[] = ['knee', 'lower_back', 'shoulder', 'wrist'];
const MINUTES = [30, 45, 60, 90] as const;

const STEPS = ['Cilj', 'Raven', 'Dnevi in čas', 'Oprema', 'Omejitve'];

function Option({
  selected,
  title,
  hint,
  onClick,
  multi,
}: {
  selected: boolean;
  title: string;
  hint?: string;
  onClick: () => void;
  multi?: boolean;
}) {
  return (
    <button
      type="button"
      role={multi ? 'checkbox' : 'radio'}
      aria-checked={selected}
      onClick={onClick}
      className={`card flex min-h-[64px] w-full items-center gap-3 border-2 p-4 text-left transition-colors ${
        selected ? 'border-accent' : 'border-transparent'
      }`}
    >
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        {hint && <span className="block text-sm text-muted">{hint}</span>}
      </span>
      <span
        className={`flex h-6 w-6 shrink-0 items-center justify-center ${multi ? 'rounded-md' : 'rounded-full'} border-2 ${
          selected ? 'border-accent bg-accent text-accent-fg' : 'border-line'
        }`}
      >
        {selected && <Icon name="check" size={16} />}
      </span>
    </button>
  );
}

function Group({ label: l, children }: { label: string; children: ReactNode }) {
  return (
    <div role="radiogroup" aria-label={l} className="grid gap-2">
      {children}
    </div>
  );
}

export function Onboarding() {
  const nav = useNavigate();
  const existing = useApp((s) => s.profile);
  const createDraft = useApp((s) => s.createDraft);
  const [step, setStep] = useState(0);
  const [p, setP] = useState<ProfileInput>(() => ({
    goal: existing?.goal ?? 'hypertrophy',
    level: existing?.level ?? 'beginner',
    daysPerWeek: existing?.daysPerWeek ?? 3,
    sessionMinutes: existing?.sessionMinutes ?? 60,
    // stara izbira »proste uteži« postane »doma« z ustrezno opremo
    equipment: existing?.equipment?.[0] === 'weights' ? ['home'] : (existing?.equipment ?? ['gym']),
    gear:
      existing?.gear ??
      (existing?.equipment?.[0] === 'weights'
        ? ['dumbbell', 'kettlebell', 'barbell', 'rack', 'bench', 'pullup_bar', 'band']
        : existing?.equipment?.[0] === 'home'
          ? ['band']
          : []),
    limitations: existing?.limitations ?? [],
    unit: existing?.unit ?? 'kg',
    bodyweight: existing?.bodyweight,
  }));
  const up = (patch: Partial<ProfileInput>) => setP((x) => ({ ...x, ...patch }));

  const toggleGear = (g: Gear) =>
    up({ gear: (p.gear ?? []).includes(g) ? (p.gear ?? []).filter((x) => x !== g) : [...(p.gear ?? []), g] });

  const next = () => {
    if (step < STEPS.length - 1) return setStep(step + 1);
    // v telovadnici je na voljo vsa oprema; seznam velja le za dom
    createDraft(p.equipment[0] === 'gym' ? { ...p, gear: undefined } : { ...p, gear: p.gear ?? [] });
    nav('/proposal');
  };
  const back = () => (step === 0 ? nav(-1) : setStep(step - 1));

  return (
    <div className="gutter mx-auto max-w-3xl pb-[calc(110px+env(safe-area-inset-bottom,0px))]">
      <header className="flex min-h-[64px] items-center gap-2 pt-2">
        <button type="button" className="btn-quiet -ml-3 px-2" aria-label="Nazaj" onClick={back}>
          <Icon name="back" />
        </button>
        <div className="flex flex-1 gap-1.5" aria-label={`Korak ${step + 1} od ${STEPS.length}`}>
          {STEPS.map((s, i) => (
            <span key={s} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-accent' : 'bg-raised'}`} />
          ))}
        </div>
        <span className="num w-10 text-right text-lg text-muted">
          {step + 1}/{STEPS.length}
        </span>
      </header>

      <p className="eyebrow mt-4">{STEPS[step]}</p>
      {step === 0 && (
        <>
          <h1 className="heading mb-5 mt-1 text-[32px] leading-tight">Kaj želiš doseči?</h1>
          <Group label="Cilj">
            {GOALS.map((g) => (
              <Option key={g} selected={p.goal === g} title={label('goal', g)} hint={label('goalHint', g)} onClick={() => up({ goal: g })} />
            ))}
          </Group>
        </>
      )}
      {step === 1 && (
        <>
          <h1 className="heading mb-5 mt-1 text-[32px] leading-tight">Koliko izkušenj imaš?</h1>
          <Group label="Raven">
            {LEVELS.map((l) => (
              <Option key={l} selected={p.level === l} title={label('level', l)} hint={label('levelHint', l)} onClick={() => up({ level: l })} />
            ))}
          </Group>
        </>
      )}
      {step === 2 && (
        <>
          <h1 className="heading mb-5 mt-1 text-[32px] leading-tight">Koliko časa imaš?</h1>
          <p className="mb-2 font-semibold">Dni na teden</p>
          <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label="Dni na teden">
            {[2, 3, 4, 5, 6].map((d) => (
              <button
                key={d}
                type="button"
                role="radio"
                aria-checked={p.daysPerWeek === d}
                onClick={() => up({ daysPerWeek: d })}
                className={`num min-h-[56px] rounded-xl border-2 text-2xl font-semibold ${
                  p.daysPerWeek === d ? 'border-accent bg-accent/15' : 'border-transparent bg-surface'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
          <p className="mb-2 mt-6 font-semibold">Čas na trening</p>
          <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Čas na trening">
            {MINUTES.map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={p.sessionMinutes === m}
                onClick={() => up({ sessionMinutes: m })}
                className={`min-h-[56px] rounded-xl border-2 ${
                  p.sessionMinutes === m ? 'border-accent bg-accent/15' : 'border-transparent bg-surface'
                }`}
              >
                <span className="num text-2xl font-semibold">{m}</span> <span className="text-sm text-muted">min</span>
              </button>
            ))}
          </div>
          <p className="mt-4 text-sm text-muted">
            {
              {
                2: 'Celo telo A/B',
                3: 'Celo telo s poudarki: prsi in ramena · hrbet in biceps · noge',
                4: 'Zgornji/spodnji del × 2',
                5: 'Zgornji/spodnji del + potisk/poteg/noge',
                6: 'Potisk/poteg/noge × 2',
              }[p.daysPerWeek]
            }
            . Število vaj in serij se prilagodi času treninga.
          </p>
        </>
      )}
      {step === 3 && (
        <>
          <h1 className="heading mb-5 mt-1 text-[32px] leading-tight">Kje treniraš?</h1>
          <Group label="Kje treniraš">
            {ACCESS.map((a) => (
              <Option key={a} selected={p.equipment[0] === a} title={label('access', a)} hint={label('accessHint', a)} onClick={() => up({ equipment: [a] })} />
            ))}
          </Group>
          {p.equipment[0] === 'home' && (
            <div className="mt-6">
              <p className="font-semibold">Katero opremo imaš doma?</p>
              <p className="mb-3 text-sm text-muted">Označi vse, kar imaš. Vaje z lastno težo so vedno vključene.</p>
              <div className="grid grid-cols-2 gap-2" role="group" aria-label="Oprema doma">
                {ALL_GEAR.map((g) => {
                  const on = (p.gear ?? []).includes(g);
                  return (
                    <button
                      key={g}
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      onClick={() => toggleGear(g)}
                      className={`flex min-h-[64px] items-start gap-2 rounded-xl border-2 bg-surface p-2.5 text-left transition-colors ${
                        on ? 'border-accent' : 'border-transparent'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 ${
                          on ? 'border-accent bg-accent text-accent-fg' : 'border-line'
                        }`}
                      >
                        {on && <Icon name="check" size={14} />}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold leading-tight">{label('gear', g)}</span>
                        <span className="mt-0.5 block text-xs leading-snug text-muted">{label('gearHint', g)}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 text-sm text-muted" aria-live="polite">
                {(p.gear ?? []).length === 0
                  ? 'Brez opreme: program bo sestavljen iz vaj z lastno težo.'
                  : `Izbrano: ${(p.gear ?? []).map((g) => label('gear', g).toLowerCase()).join(', ')}.`}
              </p>
            </div>
          )}
          <p className="mb-2 mt-6 font-semibold">Enote</p>
          <div className="flex gap-2">
            {(['kg', 'lb'] as const).map((u) => (
              <button key={u} type="button" aria-pressed={p.unit === u} className="chip min-w-[64px] justify-center" onClick={() => up({ unit: u })}>
                {u}
              </button>
            ))}
          </div>
        </>
      )}
      {step === 4 && (
        <>
          <h1 className="heading mb-1 mt-1 text-[32px] leading-tight">Kaj naj izpustimo?</h1>
          <p className="mb-5 text-muted">Označi, kar te boli ali omejuje. Vaje, ki to obremenjujejo, ne bodo predlagane.</p>
          <div className="grid gap-2">
            <Option multi selected={p.limitations.length === 0} title="Brez omejitev" onClick={() => up({ limitations: [] })} />
            {LIMITS.map((l) => (
              <Option
                key={l}
                multi
                selected={p.limitations.includes(l)}
                title={label('limitation', l)}
                hint={label('limitationHint', l)}
                onClick={() =>
                  up({ limitations: p.limitations.includes(l) ? p.limitations.filter((x) => x !== l) : [...p.limitations, l] })
                }
              />
            ))}
          </div>
        </>
      )}

      <StickyAction>
        <button type="button" className="btn-primary w-full text-lg" onClick={next}>
          {step < STEPS.length - 1 ? 'Naprej' : 'Sestavi program'}
        </button>
      </StickyAction>
    </div>
  );
}
