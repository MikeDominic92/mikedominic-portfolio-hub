# Architecture

This document explains why the Portfolio Hub is shaped the way it is. For the step-by-step checks, see the README; for the alternatives that lost, see [DECISIONS.md](./DECISIONS.md).

## A page that is finished before any script runs

The hub has one job: let a reviewer find the right flagship in a few seconds and trust the numbers next to it. Both goals favour plain HTML. `index.html` contains the masthead, three baseline metrics, all six flagship rows with their links, the systems diagram, the verification ledger, ten certifications, and the decision notes. A browser with JavaScript disabled renders all of it, and the Playwright zero-JS test asserts every title, metric, link, and the diagram's decoded width.

Controls that cannot work without a script (theme button, State and Export menu, filter box, footer reset) ship with the `hidden` attribute and a `data-js` marker. The script removes `hidden` when it starts, so a reader without JavaScript never sees a dead button.

## Layout

```text
+------+-----------------------------------------------+
| 01   |  meta bar: location | theme | State & Export  |
| 02   |  Michael Hoang                                 |
| 03   |  role line · lead sentence                     |
| 04   |  metric band (3 figures, hairlines top/bottom) |
| 05   |  GitHub · Email · Systems                      |
| 06   |  02 Flagship Systems: lenses, filter, 6 rows   |
| rail |  03 diagram · 04 ledger · 05 certs · 06 notes  |
+------+-----------------------------------------------+
```

At 960px and wider the index rail is a sticky 64px column with a right hairline. Below 960px it becomes a sticky six-column jump bar. That bar is the only surface with a frosted backdrop, and `prefers-reduced-transparency` or `prefers-contrast: more` replaces the frost with a solid fill. Prose, tables, the diagram, and the filter always sit on a matte background; the Playwright matrix asserts `backdrop-filter: none` on every content node.

Rows are separated by whitespace, not boxes. Hairlines appear only where a domain group starts (rows 01, 03, and 06) or, when a lens is active, between the matching rows and the rest (`data-group-break="true"`).

## Color and type

Two palettes are declared as custom properties. Light is the default. `@media (prefers-color-scheme: dark)` applies the dark palette with zero JavaScript unless `data-theme="light"` is set, and `data-theme="dark"` forces it regardless of the OS. The diagram uses two `<img>` elements switched by the same selectors, so the picture always matches the page.

Three self-hosted families are loaded, latin subset only: Libre Baskerville for headings, Manrope for body copy, Geist Mono for figures, numerals, and commands. Every figure uses `font-variant-numeric: tabular-nums` so the hover rule never shifts a digit.

## Progressive enhancement budget

`src/main.ts` compiles to under 3,072 bytes. It does five things:

1. Reads and validates `portfoliohub:v1:state` (`{ v, seed, theme, focus, query }`). Anything that fails validation is discarded in favour of defaults.
2. Resolves `?for=` first, then `?profile=`. Values are lowercased and matched against `data-lens` and `data-alias` on the lens links; unknown values, including `__proto__` or markup, resolve to the neutral All lens.
3. Reorders the existing `<li>` nodes by the lens's `data-order` numerals and marks the first non-matching row with `data-group-break`.
4. Filters rows by `textContent` on every `input` event. It never writes `innerHTML`, so pasted markup stays inert text.
5. Handles Reset Demo, Export State (a local Blob download), and Import State (parsed, validated, size-capped at 100 KB).

Lens priorities and preset aliases live in HTML attributes rather than in the script. That keeps the script small and lets `scripts/verify_claims.py` compare them with `claims.json`.

## Network boundary

The Content Security Policy allows only same-origin scripts, styles, fonts, images, and connections. The build has no inline code, `vite.config.ts` disables the module preload polyfill and sourcemaps, and `scripts/check_dist.mjs` asserts all of that after every build. During tests, `vite preview` serves `dist/` with the header set parsed from `netlify.toml`, and the suite fails on any request that leaves `127.0.0.1` or any response at HTTP 400 or above.

## Diagram pipeline

`scripts/render_diagrams.mjs` builds an HTML canvas at 1200x640 (rendered at 2x, so each PNG is 2400x1280) from `claims.json`, embeds the three font files as data URLs, and screenshots it with Playwright in both palettes. Before writing each PNG it audits the canvas for clipped text, text spilling past a box border, overlapping row elements, boxes outside the frame, and fonts that failed to load, and fails if a PNG reaches 400 KB. Outputs:

| File | Use |
|---|---|
| `docs/arch-light.png`, `docs/arch-dark.png` | This README |
| `public/diagrams/systems-light.png`, `systems-dark.png` | The page |
| `../MikeDominic92/docs/systems-light.png`, `systems-dark.png` | Profile README card, with baseline figures in the left column |

## Cross-flagship parity

`claims.json` holds identity, baseline metrics, verification figures, lens orders, aliases, six flagship records, and ten certifications. `scripts/verify_claims.py` derives `golden/results.json` from it and checks four surfaces: the page, the built page, this README's metrics block, and the profile README's proof table. `tests/test_parity_and_hygiene.py` runs the same checks under pytest with sockets disabled, and the Playwright zero-JS test re-checks every `data-claim` node in a real browser.
