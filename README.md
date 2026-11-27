# Fitnes dnevnik

Mobile-first fitnes aplikacija: vprašalnik → program (Full body, Upper/Lower, PPL), aktivni trening z vnosom serij, časovnikom počitka in dvojno progresijo, knjižnica 103 vaj s slikami in zemljevidom mišic, priljubljene vaje.

## Dve verziji

| Verzija | Podatki | Build |
|---|---|---|
| Samostojna (PWA, GitHub Pages) | IndexedDB na napravi, deluje brez povezave | `npm run build:standalone` → `dist-standalone/` |
| Claude artifact | Claude db (`data/users/<id>/`), sinhronizirano med napravami | `npm run build` → `dist/` |

Podatke med verzijama preneseš z izvozom/uvozom JSON v Nastavitvah.

## Razvoj

```bash
npm install
npm run dev      # lokalno
npm test         # Vitest: generator, progresija, statistika, baze, izvoz/uvoz
```

Logika (`src/domain`) je čista in brez Reacta. Ves dostop do podatkov gre skozi `src/db/repo.ts` (`claudeDb`, `idbDb`, `memoryDb`).

## Slike vaj

Fotografije so iz [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (Unlicense, javna domena). Povezave vaj na slike so v `scripts/exercise-images.json`; vaje, kjer slika prikazuje podoben gib, imajo `imageApprox: true`.
