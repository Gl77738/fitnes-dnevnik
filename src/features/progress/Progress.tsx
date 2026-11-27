import { Screen, SettingsLink } from '../../components/Screen';
import { useApp } from '../../store/app';

export function Progress() {
  const count = useApp((s) => s.workouts.filter((w) => w.finishedAt).length);
  return (
    <Screen title="Napredek" actions={<SettingsLink />}>
      <div className="card p-5">
        <p className="eyebrow">Opravljeni treningi</p>
        <p className="num mt-1 text-[48px] font-bold leading-none">{count}</p>
      </div>
      <div className="card mt-4 p-5">
        <p className="font-semibold">Grafi pridejo v fazi 2</p>
        <p className="mt-1 text-muted">
          Teža in ocenjeni 1RM po vaji, osebni rekordi in tedenski volumen po mišičnih skupinah. Podatki se zbirajo že zdaj, z vsako
          potrjeno serijo.
        </p>
      </div>
    </Screen>
  );
}
