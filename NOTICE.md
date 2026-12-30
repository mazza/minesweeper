# Notices

The original Minesweeper source, documentation, and artwork in this repository are dedicated to the public domain under the CC0 1.0 Universal dedication in `LICENSE`.

That dedication does **not** relicense third-party components. They remain under the licenses named below. Do not strip those notices when you redistribute a build that includes them.

## Runtime and build dependencies

| Component | License | Used for |
|---|---|---|
| React and React DOM | MIT | User interface |
| Lucide (`lucide-react`) | ISC | Flag, mine, and control icons |
| Vite | MIT | Development server and production build |
| `@vitejs/plugin-react` | MIT | React transform |
| Tailwind CSS and `@tailwindcss/vite` | MIT | Styling |
| TypeScript | Apache License 2.0 | Type checking |
| `@types/node`, `@types/react`, `@types/react-dom` | MIT | Type declarations |

Install each package to read its full license text in `node_modules/<package>/LICENSE`.

## Fonts

The page loads two fonts from Google Fonts. The font files are **not** included in this repository and are **not** covered by CC0.

| Font | License | Role |
|---|---|---|
| [Fraunces](https://github.com/undercasetype/fraunces) | SIL Open Font License 1.1 | Display headings |
| [Outfit](https://github.com/Outfitio/Outfit-Fonts) | SIL Open Font License 1.1 | Interface text |

If the fonts cannot load, the page falls back to Georgia and the system UI font. Redistributing the font files themselves requires complying with the SIL Open Font License, including keeping its copyright and license notices.

## Name

Minesweeper is a classic puzzle. This is an independent implementation. It is not affiliated with Microsoft or any other publisher of a Minesweeper product.
