# Contributing

The game source is dedicated to the public domain under CC0. By contributing, you agree that your contribution is also dedicated under CC0, except for any third-party material you clearly mark with its own license.

## Development

```bash
npm ci
npm test
npm run dev
```

`npm run dev` serves the game at `http://127.0.0.1:5173/`.

## Checks

```bash
npm test
npm run typecheck
npm run build
```

The Pages workflow builds with `PAGES_BASE=/minesweeper/` so asset URLs work on GitHub Pages. A local build without that variable uses `/`.

## Adding a language

1. Add the BCP 47 id to `LOCALE_IDS`, `LOCALE_SHORT`, and `LOCALE_LABEL` in `src/i18n/locale.ts`.
2. Add a dictionary file that satisfies `Dictionary` in `src/i18n/types.ts`.
3. Register it in `src/i18n/index.ts`.
4. Extend `src/i18n/locale.test.ts` if the new tag changes matching.

A bare language tag maps to the only registered variant. If several variants exist, a later exact tag wins before the first registered variant.
