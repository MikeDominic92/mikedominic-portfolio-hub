# Portfolio Hub Design System (Prototype B: 100% basement.studio Swiss Architectural Dossier)

A high-precision architectural showcase dossier for six live flagship systems, authored strictly from verified Mobbin Pro **basement.studio** site sections (`28a88d90`, `a3cf46f9`, `cb9e9fe7`, `ada390ad`, `caa1a6b1`, `a793b991`, `46c7d616`, `a2f3898a`, `f7f82a0b`) and styled in Warm Paper, True Charcoal, and Institutional Cobalt. Every token mirrors `tokens.json` (W3C Design Tokens Community Group format, 2025.10) and drives `src/styles.css` via CSS custom properties.

## 10x Structural Choice

Instead of combining separate studio brands between showcase and directories, Prototype B uses pure basement.studio Swiss architectural grammar from topbar to colossal display colophon: contiguous `1px` cell matrices, wireframe architectural accent geometry, tight `3x2` showcase tiles paired with an unclipped `Grid | Rows` switcher (`ada390ad`), boxed-tag capabilities columns (`a793b991` / `46c7d616`), a hatched contact strip (`a2f3898a`), and the `HOANG.26` monumental baseline footer (`f7f82a0b`).

## Principles

1. **Pure basement.studio architectural grid.** Crisp `4 to 8 px` micro-radius geometry, `1px` contiguous matrix hairlines, tabular monospace counters (`06` / `Key design decision 1 of 3`), and bold tight-tracked sans section manifestos frame technical evidence with high visual density.
2. **Instant unclipped Grid and Rows inspection.** Readers toggle between a `3x2` showcase grid and a three-column horizontal architectural Rows table (`System | Domain & Root Cause | Eval & Stack`) via zero-JS `:has()` CSS switching with `44x44 px` mobile hit targets. Rows mode renders full multi-line descriptions and isolated root causes cleanly without `line-clamp` clipping or glyph truncation.
3. **Hero manifesto beside matrix telemetry.** Left column carries identity, role thesis, two CTAs (`Explore 6 Live Systems` and `KOPAI Consulting`), and compact plain-English `01..03` Problem & root cause steps over a subtle inline SVG wireframe backdrop. Right column arranges live proof KPIs (`99% CSAT / 100% SLA`, `47% zero-edit rate`, `296/296`, `0.00%`) and pass bars inside a contiguous bordered matrix. Seed `20261207` lives strictly in `#verification`.
4. **Capabilities columns and ruled design decisions (`a793b991` / `46c7d616`).** Active certifications render across three top-ruled capability blocks with rectangular credential pills rather than generic SaaS lists or outside studio patterns. Key design decisions follow the `46c7d616` horizontal hairline strip pattern with inset cobalt top rules.
5. **Monumental HOANG.26 colophon (`f7f82a0b`).** Features a subtle diagonal-hatch direct contact strip above an oversized full-width `HOANG.26` display rule, balanced three-column footer index, and inline provenance controls.
6. **Warm Paper, True Charcoal, Institutional Cobalt.** Zero synthetic Tailwind slate (`#080C14`, `#0F1624`, `#60A5FA`, `#F6F8FC`). Day sits on Warm Paper `#FAF9F6` with `#1B45B8` cobalt; Night sits on True Charcoal `#0B0B0C` with `#3B82F6` cobalt. Topbar stays crisp opaque matte; blur applies exclusively to `#state-popover`.

## Color

| Role | Light (Day) | Dark (Night) | Use |
|---|---|---|---|
| `canvas` | `#FAF9F6` | `#0B0B0C` | Page background |
| `surface` | `#FFFFFF` | `#141416` | Matrix cells, showcase tiles, ledger |
| `surface-sunken` | `#F2EFE9` | `#1B1B1E` | Browser bars, command box, tag pills |
| `border` | `#E5E1D8` | `rgba(255,255,255,0.12)` | Hairline structural grid lines |
| `border-strong` | `#C9C3B8` | `rgba(255,255,255,0.24)` | Top rules, hover borders, dividers |
| `ink` | `#141413` | `#F4F3EF` | Headings, wordmarks, primary copy |
| `ink-muted` | `#57554F` | `#A3A29C` | Metadata, counters, secondary descriptions |
| `accent` | `#1B45B8` | `#3B82F6` | Primary CTAs, focus rings, step numerals |
| `accent-ink` | `#1B45B8` | `#7EB2FF` | Cobalt text on soft tinted controls |
| `accent-soft` | `#EBF0FC` | `rgba(59,130,246,0.14)` | Focus indicators and category badges |
| `on-accent` | `#FFFFFF` | `#09090B` | Text on filled accent controls |
| `verified` | `#047857` | `#34D399` | Pass ratios and eval indicators |

## Type

| Family | Package | Roles |
|---|---|---|
| Libre Baskerville 400/700 | `@fontsource/libre-baskerville` | Hero `#name-title`, flagship titles |
| Manrope Variable | `@fontsource-variable/manrope` | Swiss display section headings (`h2`), monumental footer, body, UI controls |
| Geist Mono Variable | `@fontsource-variable/geist-mono` | Telemetry, index numerals, tags, metadata (`tabular-nums`) |

## Space, radius, elevation

* Spacing steps: 4, 8, 12, 16, 24, 32, 48, 64 px.
* Radius: 4 px controls/tags/toggles, 6 px browser frames, 8 px architectural tiles (strictly non-zero on every interactive element and card).
* Elevation: hairline edges plus subtle `0 1px 2px` / dark rim highlight `rgba(255,255,255,0.06)`.
* Layout: `max-width: 1240px`, 24 px desktop/tablet gutters (16 px under 480 px).

## Accessibility floor

WCAG 2.2 AA with zero axe violations across Light and Dark modes at 320x728, 390x844, 768x1024, 1440x900, and 1920x1080; zero horizontal overflow; 44x44 px minimum mobile touch targets; zero clipped text in Grid or Rows mode; visible 2 px `:focus-visible` outlines.
