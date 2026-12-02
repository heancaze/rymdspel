# AGENTS.md – regler för AI-assistenten

Projekt: mobilt, tickbaserat rymdspel (EVE-inspirerat, ett solsystem) som körs i webbläsaren. Full beskrivning finns i `SPEC.md`. Den är sanningskällan.

## Arbetssätt
1. Ta **en** uppgift i taget från bygglistan i `SPEC.md` (sektion 12). Gör inget utöver uppgiften.
2. Läs den relevanta SPEC-sektionen före kodning. Om spec är otydlig eller motsäger sig: **fråga**, gissa inte.
3. Ändra aldrig `SPEC.md` på egen hand. Föreslå ändringen och vänta på godkännande.
4. Avsluta varje uppgift med: tester gröna, `npm run build` utan fel, kort sammanfattning (vad ändrades, vilka filer, hur det testas manuellt på telefon).
5. Små commits, en per uppgift. Meddelande: `M3: travel orders` (milstolpe + kort text).

## Teknik (låst)
- TypeScript (strict), Vite, Preact, Vitest, vite-plugin-pwa. Canvas används **bara** för kartan.
- Inga andra beroenden utan godkännande. Allt ska vara gratis. Inga externa tjänster, inga nätverksanrop vid körning.
- Statisk build, publiceras på GitHub Pages/Cloudflare Pages.
- Testas i Firefox. Använd inga funktioner som bara finns i Chrome.

## Arkitektur
```
src/core/   ren spellogik, ingen DOM/Preact/localStorage, deterministisk, testad
src/data/   JSON: items, ships, modules, skills, locations, missions, pirates
src/ui/     Preact-komponenter, inga spelregler här
src/map/    canvas-kartan
src/save/   spara, ladda, migrera, exportera, importera
src/i18n/   sv.json (all text visas via nyckel)
```
- `core` exponerar `applyAction(state, action, now)` och `advance(state, now)`. Båda är rena funktioner som returnerar nytt state.
- Tid skickas alltid in som parameter (`now`), använd aldrig `Date.now()` i `core`.
- Slump kommer från seedad RNG i state (`rngState`), aldrig `Math.random()` i `core`.
- Alla balanssiffror ligger i `src/data/*.json`, inte i kod.

## Kodregler
- Kod, kommentarer och id:n på engelska (`ore_ferrite`). All spelartext på svenska via `sv.json`. Inga hårdkodade strängar i UI.
- Mobile-first: baseline 360×640 stående. Tryckytor ≥ 44 px, ingen hover, ingen drag-krav, text ≥ 16 px.
- Vanliga åtgärder högst 2 tryck.
- Spelets state är serialiserbart JSON (inga klasser, Map eller funktioner i state).
- Budget: bundle ≤ 200 KB gzip. Ingen stor animation, spara batteri.

## Tester
- Varje regel i `core` får minst ett Vitest-test (marknad, strid, resor, offline-catchup, spar-migrering).
- Offline-catchup testas: `advance(state, t+X)` ska ge samma resultat som många små steg.

## Definition of done
Spec-kriterierna för uppgiften uppfyllda, tester gröna, bygger, inga TypeScript-fel, ingen oanvänd kod, fungerar på telefon i stående läge.
