import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Screen } from '../../components/Screen';
import { label } from '../../i18n';
import { useApp } from '../../store/app';
import { BackupSection } from './BackupSection';

export function Settings() {
  const nav = useNavigate();
  const { repo, profile, setUnit, resetAll } = useApp();
  const [confirm, setConfirm] = useState(false);

  return (
    <Screen title="Nastavitve" back bottom="none">
      <section className="card p-4">
        <p className="eyebrow">Shranjevanje</p>
        <p className="mt-1 flex items-center gap-2 font-medium">
          <Icon name="cloud" size={20} className={repo?.kind === 'memory' ? 'text-warn' : 'text-ok'} />
          {repo?.kind === 'claude' ? 'V Claudu, zasebno za tvoj račun' : repo?.kind === 'local' ? 'Na tej napravi' : 'Začasno, samo v tem zavihku'}
        </p>
        <p className="mt-1 text-sm text-muted">
          {repo?.kind === 'claude'
            ? 'Isti podatki na telefonu in računalniku. Vidiš jih samo ti.'
            : repo?.kind === 'local'
              ? 'Deluje brez povezave in brez prijave. Podatki se ne sinhronizirajo z drugimi napravami, zato jih redno izvozi.'
              : 'Brskalnik ne dovoli trajnega shranjevanja. Izvozi podatke pred zaprtjem.'}
        </p>
      </section>

      {profile && (
        <section className="card mt-4 p-4">
          <p className="eyebrow">Profil</p>
          <p className="mt-1">
            {label('goal', profile.goal)} · {label('level', profile.level).toLowerCase()} · {profile.daysPerWeek} dni ·{' '}
            {profile.sessionMinutes} min
          </p>
          <Link to="/onboarding" className="btn-ghost mt-3 w-full">
            Uredi profil in sestavi nov program
          </Link>
          <p className="eyebrow mt-5">Enote</p>
          <div className="mt-2 flex gap-2">
            {(['kg', 'lb'] as const).map((u) => (
              <button key={u} type="button" className="chip min-w-[64px] justify-center" aria-pressed={profile.unit === u} onClick={() => setUnit(u)}>
                {u}
              </button>
            ))}
          </div>
        </section>
      )}

      <BackupSection />

      <section className="mt-6">
        {confirm ? (
          <div className="card flex flex-wrap items-center gap-2 border border-bad/50 p-3">
            <p className="min-w-0 flex-1 text-sm">Izbrišem profil, programe in vse treninge? Tega ni mogoče razveljaviti.</p>
            <button type="button" className="btn-ghost" onClick={() => setConfirm(false)}>
              Prekliči
            </button>
            <button
              type="button"
              className="btn bg-bad text-white"
              onClick={async () => {
                await resetAll();
                nav('/welcome', { replace: true });
              }}
            >
              Izbriši vse
            </button>
          </div>
        ) : (
          <button type="button" className="btn-quiet w-full text-bad" onClick={() => setConfirm(true)}>
            Ponastavi vse podatke
          </button>
        )}
      </section>
    </Screen>
  );
}
