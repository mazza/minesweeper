# Minesweeper

[**Play**](https://mazza.github.io/minesweeper/)

A Minesweeper for practicing deduction. The first opening is always a safe clearing. No-Guess refuses a board that still needs a coin flip.

![Minesweeper, English interface](docs/tela.png)

## Play

Open the [site](https://mazza.github.io/minesweeper/). Open a cell. Its number is how many mines touch it. A blank cell opens its neighbors.

The first open, and the eight cells around it, are never mines. Mines are placed after that click. Flag a mine with a right-click, with `F` on a focused cell, or with a long press. The Open / Flag control switches the primary tap. When a revealed number already has that many neighboring flags, clicking it opens the remaining neighbors.

You win when every safe cell is open. Flags are not required. On a loss, the detonated mine is highlighted and incorrect flags are crossed out.

The clock starts on the first real opening. It does not count time spent building a No-Guess board, and it pauses while the tab is hidden. Arrow keys move. Enter or Space opens the focused cell. `Ctrl+F`, `Cmd+F`, and `Alt` chords stay with the browser.

The record stays in this browser (`localStorage`, key `minesweeper.v1`). There is no account. A different device does not carry the record.

English is the first paint and the fallback. Brazilian Portuguese follows when the browser asks for `pt`. The selector switches language at any time. In Portuguese the title is *Campo Minado* and the tagline is *Treinando Campo Minado*.

## Levels

| Level | Board | Mines | What it trains |
| --- | --- | --- | --- |
| Beginner | 9×9 | 10 | The frontier. A 1 beside one unknown is a mine; flag it and the rest of that 1 opens. |
| Intermediate | 16×16 | 40 | The 1-2-1. The 2 between two 1s forces the cell in front of it. |
| Expert | 30×16, or 16×30 on a narrow screen | 99 | Long borders and set subtraction. |
| No-Guess | 12×12 | 22 | A board the solver can finish from counting and subsets, with no coin flip. |

On a phone, a wide expert board scrolls inside its frame. The counters stay on the page.

## Run it

Node 22.

```bash
npm ci
npm run dev
```

Serves `http://127.0.0.1:5173`.

```bash
npm run build
npm run preview
```

A local build uses `/`. The published site is served from `/minesweeper/`.

`npm test` checks the fair opening, the flood, and that a No-Guess board can be finished from the frontier.

## Layout

- React 19 and Vite. The game runs entirely in the browser.
- `src/game/logic.ts` places the mines after the first click, floods with a queue, and accepts a No-Guess board only when the solver can open every safe cell. The solver does not read mine positions to decide a deduction.
- `src/components/game.tsx` is the board, the clock, and the controls.
- `src/game/audio.ts` is Web Audio, with a mute control.
- `src/game/storage.ts` keeps best times, wins, language, and mute.
- `src/i18n/` is typed English and Brazilian Portuguese. English is the first paint and the fallback.

### Adding a language

1. Add the id to `LOCALE_IDS` in `src/i18n/locale.ts`, and to `LOCALE_SHORT` and `LOCALE_LABEL`. Put the preferred fallback for that language first. A bare `pt` tag uses the first Portuguese entry when the browser does not name a region, and a later exact tag such as `pt-PT` still wins when it is in the list.
2. Add every string to the `Dictionary` type, then add `en.ts` and a new dictionary.
3. Register the dictionary in `src/i18n/index.ts`.

The header selector reads `LOCALE_IDS`, so the new language appears on its own.

## License

Original source, documentation, and original artwork in this repository are dedicated to the public domain under [CC0 1.0](LICENSE).

Dependencies and the typefaces loaded in the browser are **not** part of that dedication. They keep their own licenses. See [NOTICE.md](NOTICE.md).

This is an independent implementation of the classic puzzle. It is not affiliated with Microsoft.

## Credits

Daniel de Mazza C. Mendes. Fraunces and Outfit.
