// Faza 1–3: baza strani v Claudu. Vse zbirke so pod data/users/<id>/ (zasebno za uporabnika).
// Pot: data/users/<id>/app/<zbirka>/<dokument>  (dokument »app« drži podzbirke)

import { clean, stamp, type CollectionMap, type CollectionName, type Repo } from './repo';

// Minimalni tipi capability-ja db (glej claude.d.ts / db.d.ts)
interface DocSnap {
  id: string;
  exists: boolean;
  data(): Record<string, unknown> | undefined;
}
interface QuerySnap {
  docs: DocSnap[];
}
interface Query {
  where(field: string, op: string, value: unknown): Query;
  get(): Promise<QuerySnap>;
}
interface DocRef {
  get(): Promise<DocSnap>;
  set(data: Record<string, unknown>): Promise<void>;
  delete(): Promise<void>;
  collection(path: string): CollRef;
}
interface CollRef extends Query {
  doc(id?: string): DocRef;
}
export interface ClaudeDb {
  doc(path: string): DocRef;
  collection(path: string): CollRef;
}
interface ClaudeUser {
  id(): Promise<string | null>;
}
interface ClaudeGlobal {
  use(name: 'db'): Promise<ClaudeDb | null>;
  use(name: 'user'): Promise<ClaudeUser | null>;
}

declare global {
  interface Window {
    claude?: ClaudeGlobal;
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Ponovi enkrat ob prehodni napaki (`unavailable`), kot priporoča platforma. */
async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    const code = (e as { code?: string })?.code;
    if (code === 'unavailable' || code === undefined) {
      await sleep(400 + Math.random() * 600);
      return fn();
    }
    throw e;
  }
}

/** Zaporedje zapisov na isti dokument (en zapis naenkrat na dokument). */
function createDocQueue() {
  const tails = new Map<string, Promise<unknown>>();
  return <T>(key: string, fn: () => Promise<T>): Promise<T> => {
    const prev = tails.get(key) ?? Promise.resolve();
    const next = prev.catch(() => undefined).then(fn);
    tails.set(key, next);
    next.finally(() => {
      if (tails.get(key) === next) tails.delete(key);
    });
    return next;
  };
}

export function createClaudeDb(db: ClaudeDb, userId: string): Repo {
  const root = db.doc(`data/users/${userId}/app`);
  const coll = (name: CollectionName) => root.collection(name);
  const queue = createDocQueue();

  return {
    kind: 'claude',
    async get(name, id) {
      const snap = await withRetry(() => coll(name).doc(id).get());
      return snap.exists ? (snap.data() as unknown as CollectionMap[typeof name]) : null;
    },
    async list(name, filter) {
      let q: Query = coll(name);
      for (const [k, v] of Object.entries(filter ?? {})) q = q.where(k, '==', v);
      const snap = await withRetry(() => q.get());
      return snap.docs.filter((d) => d.exists).map((d) => d.data() as unknown as CollectionMap[typeof name]);
    },
    async save(name, item) {
      const rec = clean(stamp(item)) as CollectionMap[typeof name];
      await queue(`${name}/${rec.id}`, () =>
        withRetry(() => coll(name).doc(rec.id).set(rec as unknown as Record<string, unknown>)),
      );
      return rec;
    },
    async delete(name, id) {
      await queue(`${name}/${id}`, () => withRetry(() => coll(name).doc(id).delete()));
    },
  };
}

/**
 * Poskusi odpreti bazo v Claudu. Vrne null, če stran ne teče v Claudu,
 * uporabnik ni prijavljen ali zmožnost ni dodeljena.
 */
export async function connectClaude(): Promise<Repo | null> {
  const claude = typeof window !== 'undefined' ? window.claude : undefined;
  if (!claude?.use) return null;
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    if (!db || !user) return null;
    const id = await user.id();
    if (!id) return null;
    return createClaudeDb(db, id);
  } catch {
    return null;
  }
}
