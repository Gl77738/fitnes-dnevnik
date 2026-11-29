import { Link } from 'react-router-dom';
import { StickyAction } from '../../components/Screen';

export function Welcome() {
  return (
    <div className="gutter mx-auto flex min-h-[calc(100dvh-env(safe-area-inset-top,0px))] max-w-3xl flex-col pb-[calc(110px+env(safe-area-inset-bottom,0px))] pt-10">
      <p className="eyebrow">Fitnes dnevnik</p>
      <h1 className="heading mt-3 text-[44px] leading-[0.95]">
        Tvoj cilj.
        <br />
        Tvoj program.
        <br />
        <span className="text-accent">Vsaka serija zapisana.</span>
      </h1>
      <p className="mt-5 max-w-[34ch] text-muted">
        Odgovori na pet kratkih vprašanj in dobiš program za 4–8 tednov. Med treningom vpisuješ težo in ponovitve, aplikacija pa
        predlaga, kdaj dodati težo.
      </p>
      <ol className="mt-8 grid gap-3 text-sm">
        {[
          ['Cilj in raven', 'moč, mišice, hujšanje ali kondicija'],
          ['Dnevi, čas in oprema', 'od 2 do 6 dni, doma ali v telovadnici'],
          ['Program', 'Full body, Upper/Lower ali Push/Pull/Legs'],
        ].map(([a, b], i) => (
          <li key={a} className="card flex items-center gap-4 p-4">
            <span className="num flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-raised text-xl font-bold text-accent">
              {i + 1}
            </span>
            <span>
              <span className="block font-semibold">{a}</span>
              <span className="text-muted">{b}</span>
            </span>
          </li>
        ))}
      </ol>
      <Link to="/presets" className="card mt-6 flex min-h-tap items-center justify-between gap-3 px-4 py-3">
        <span>
          <span className="block font-semibold">Ali izberi pripravljen program</span>
          <span className="block text-sm text-muted">Npr. Celovit razvoj A/B/C, 3 treningi na teden</span>
        </span>
        <span aria-hidden className="text-accent">→</span>
      </Link>
      <p className="mt-6 text-sm text-muted">
        Že imaš izvožene podatke?{' '}
        <Link to="/settings" className="font-semibold text-accent underline-offset-2 hover:underline">
          Uvozi jih v nastavitvah
        </Link>
        .
      </p>
      <StickyAction>
        <Link to="/onboarding" className="btn-primary w-full text-lg">
          Začni
        </Link>
      </StickyAction>
    </div>
  );
}
