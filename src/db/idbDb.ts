// Samostojna verzija (PWA): podatki v IndexedDB na napravi. Deluje brez povezave in brez Clauda.

import { clean, matches, stamp, type CollectionMap, type CollectionName, type Repo } from './repo';

const DB_NAME = 'fitnes-dnevnik';
const STORE = 'docs';

interface Row {
  key: string; // `${col}/${id}`
  col: CollectionName;
  doc: unknown;
}

function req<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

function open(factory: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = factory.open(DB_NAME, 1);
    r.onupgradeneeded = () => {
      const store = r.result.createObjectStore(STORE, { keyPath: 'key' });
      store.createIndex('col', 'col');
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

export async function createIdbDb(factory: IDBFactory = indexedDB): Promise<Repo> {
  const db = await open(factory);
  const tx = (mode: IDBTransactionMode) => db.transaction(STORE, mode).objectStore(STORE);

  return {
    kind: 'local',
    async get(col, id) {
      const row = (await req(tx('readonly').get(`${col}/${id}`))) as Row | undefined;
      return row ? (row.doc as CollectionMap[typeof col]) : null;
    },
    async list(col, filter) {
      const rows = (await req(tx('readonly').index('col').getAll(col))) as Row[];
      return rows.map((r) => r.doc as CollectionMap[typeof col]).filter((d) => matches(d, filter));
    },
    async save(col, item) {
      const rec = clean(stamp(item)) as CollectionMap[typeof col];
      await req(tx('readwrite').put({ key: `${col}/${rec.id}`, col, doc: rec } satisfies Row));
      return rec;
    },
    async delete(col, id) {
      await req(tx('readwrite').delete(`${col}/${id}`));
    },
  };
}

/** Prosi brskalnik, naj podatkov ne briše ob pomanjkanju prostora. */
export async function requestPersistence(): Promise<boolean> {
  try {
    if (await navigator.storage?.persisted?.()) return true;
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
