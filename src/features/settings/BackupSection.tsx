import { useRef, useState } from 'react';
import { Icon } from '../../components/Icon';
import { backupFilename, exportAll, importAll, validateBackup, type Backup } from '../../db/backup';
import { saveFile } from '../../lib/download';
import { fmtDate, plural } from '../../lib/format';

const T = ['trening', 'treninga', 'treningi', 'treningov'] as [string, string, string, string];
const S = ['serija', 'seriji', 'serije', 'serij'] as [string, string, string, string];
const P = ['program', 'programa', 'programi', 'programov'] as [string, string, string, string];
const count = (n: number, f: [string, string, string, string]) => `${n} ${plural(n, f)}`;
import { useApp } from '../../store/app';

const LAST_KEY = 'fitnes-last-export';
const readLast = () => {
  try {
    return localStorage.getItem(LAST_KEY);
  } catch {
    return null;
  }
};

/** Izvoz in uvoz JSON: varnostna kopija in selitev med Claudom in samostojno aplikacijo. */
export function BackupSection() {
  const { repo, init } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'bad'; text: string } | null>(null);
  const [pending, setPending] = useState<Backup | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [last, setLast] = useState(readLast);

  const doExport = async () => {
    if (!repo) return;
    setMsg(null);
    setBusy('Pripravljam izvoz …');
    try {
      const data = await exportAll(repo);
      const res = await saveFile(backupFilename(), JSON.stringify(data));
      if (res.ok) {
        const now = new Date().toISOString();
        try {
          localStorage.setItem(LAST_KEY, now);
        } catch {
          /* brez shrambe */
        }
        setLast(now);
        setMsg({ kind: 'ok', text: `Izvoženo: ${count((data.data.workouts ?? []).length, T)}, ${count((data.data.sets ?? []).length, S)}.` });
      } else setMsg({ kind: 'bad', text: res.message });
    } catch {
      setMsg({ kind: 'bad', text: 'Podatkov ni bilo mogoče prebrati. Preveri povezavo in poskusi znova.' });
    } finally {
      setBusy(null);
    }
  };

  const onFile = async (f: File | undefined) => {
    setMsg(null);
    setPending(null);
    if (!f) return;
    try {
      const v = validateBackup(JSON.parse(await f.text()));
      if (!v.ok) setMsg({ kind: 'bad', text: v.reason });
      else setPending(v.backup);
    } catch {
      setMsg({ kind: 'bad', text: 'Datoteke ni mogoče prebrati. Izberi .json izvoz iz Fitnes dnevnika.' });
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const doImport = async () => {
    if (!repo || !pending) return;
    setBusy('Uvažam …');
    try {
      const s = await importAll(repo, pending, (d, t) => setBusy(`Uvažam … ${d}/${t}`));
      setPending(null);
      await init();
      setMsg({ kind: 'ok', text: `Uvoženo: ${count(s.workouts, T)}, ${count(s.sets, S)}, ${count(s.programs, P)}.` });
    } catch {
      setMsg({ kind: 'bad', text: 'Uvoz se je ustavil. Podatki so morda delni; poskusi znova z isto datoteko.' });
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="card mt-4 p-4">
      <p className="eyebrow">Varnostna kopija</p>
      <p className="mt-1 text-sm text-muted">
        Izvoz shrani vse treninge, programe in profil v datoteko .json. Z uvozom jih preneseš v drugo verzijo aplikacije, npr. iz Claude
        v samostojno aplikacijo na telefonu.
      </p>
      {last && <p className="mt-2 text-sm">Zadnji izvoz na tej napravi: {fmtDate(last)}</p>}
      <div className="mt-3 grid gap-2">
        <button type="button" className="btn-ghost w-full" disabled={!!busy} onClick={doExport}>
          <Icon name="cloud" size={20} /> Izvozi podatke
        </button>
        <label htmlFor="import-file" className="btn-ghost w-full cursor-pointer">
          Uvozi iz datoteke
        </label>
        <input
          id="import-file"
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
      </div>
      {pending && (
        <div className="mt-3 rounded-xl border border-warn/60 p-3">
          <p className="text-sm">
            Datoteka z dne {fmtDate(pending.exportedAt)}: {count((pending.data.workouts ?? []).length, T)},{' '}
            {count((pending.data.sets ?? []).length, S)}. <strong>Uvoz zamenja vse trenutne podatke v tej aplikaciji.</strong>
          </p>
          <div className="mt-2 flex gap-2">
            <button type="button" className="btn-ghost flex-1" onClick={() => setPending(null)}>
              Prekliči
            </button>
            <button type="button" className="btn-primary flex-1" disabled={!!busy} onClick={doImport}>
              Zamenjaj in uvozi
            </button>
          </div>
        </div>
      )}
      {busy && <p className="mt-2 text-sm text-muted" role="status">{busy}</p>}
      {msg && (
        <p className={`mt-2 text-sm ${msg.kind === 'ok' ? 'text-ok' : 'text-bad'}`} role="status">
          {msg.text}
        </p>
      )}
    </section>
  );
}
