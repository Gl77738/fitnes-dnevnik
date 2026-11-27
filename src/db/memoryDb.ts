// Lokalni razvoj in testi (brez Clauda). Neobvezno shrani v localStorage.

import { clean, matches, stamp, type CollectionMap, type CollectionName, type Repo } from './repo';

type Store = Partial<Record<CollectionName, Record<string, unknown>>>;

export function createMemoryDb(opts: { persistKey?: string } = {}): Repo {
  let store: Store = {};
  const key = opts.persistKey;
  if (key) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) store = JSON.parse(raw);
    } catch {
      /* brez shrambe */
    }
  }
  const persist = () => {
    if (!key) return;
    try {
      localStorage.setItem(key, JSON.stringify(store));
    } catch {
      /* brez shrambe */
    }
  };
  const col = <K extends CollectionName>(name: K) => (store[name] ??= {}) as Record<string, CollectionMap[K]>;

  return {
    kind: 'memory',
    async get(name, id) {
      const v = col(name)[id];
      return v ? structuredClone(v) : null;
    },
    async list(name, filter) {
      return Object.values(col(name))
        .filter((x) => matches(x, filter))
        .map((x) => structuredClone(x));
    },
    async save(name, item) {
      const rec = clean(stamp(item)) as CollectionMap[typeof name];
      col(name)[rec.id] = rec;
      persist();
      return structuredClone(rec);
    },
    async delete(name, id) {
      delete col(name)[id];
      persist();
    },
  };
}
