# Hey Sailor ⛵

Step-by-step sailing education app. Vite + React + TypeScript, Zustand, i18next (TR/EN/FR/IT/ES/RU), PWA.

```
npm install
npm run dev       # local dev server
npm run build     # type-check + production build
npm run check:i18n  # verify all 6 locale files have identical keys
```

## Structure
- `src/levels/level1..4` — one folder per level (Level 1 is complete; 2–4 are built in later stages)
- `src/sim/` — physics (polar diagram helpers so far)
- `src/content/` — language-independent content data (lesson/question ids + correct answers, glossary ids)
- `src/locales/{tr,en,fr,it,es,ru}.json` — all UI text and lesson/question/glossary text
- `src/components/` — shared UI

Progress and profile are stored locally in `localStorage` (`heysailor.v2`). Deployed to GitHub Pages by `.github/workflows/deploy.yml`.
