# Portfolio Hub Design System (Prototype B: Swiss Engineering Dossier)

A high-precision Swiss engineering dossier for six live flagship systems. Prototype B pairs tight architectural showcase grids and a live `Grid | Rows` layout switcher with a crisp three-column typographic proof directory, built in Warm Paper, True Charcoal, and Institutional Cobalt. Every token mirrors `tokens.json` (W3C Design Tokens Community Group format, 2025.10) and drives `src/styles.css` via CSS custom properties.

## 10x Structural Choice

The obvious 1x baseline stacked rounded SaaS cards without spatial density or view switching. Prototype B structures the entire page as an architectural Swiss dossier: an asymmetric hairline-ruled header split, a three-column tight showcase grid (`3x2`) with a zero-JS `Grid | Rows` toggle that switches the index into a three-column typographic proof table, and hairline-ruled proof directories for credentials and architectural decisions.

## Principles

1. **Architectural dossier grid.** Tight 4 to 8 px Swiss corners, crisp 1 px hairline borders, and tabular monospace index numerals organize identity, telemetry, and live systems without rounded bubble clutter.
2. **Instant Grid and Rows inspection.** Readers toggle between a 3-column visual Showcase Grid and a compact Locomotive-style Typographic Proof Index using native CSS `:has()` radio switching across desktop, tablet, and mobile viewports with zero added JavaScript bytes and full 44x44 px touch targets. Uncropped `1440x900` posters render at rest; motion reels activate on pointer hover or focus.
3. **Proof before prose, clean hero disclosure.** Verified figures (`99% CSAT / 100% SLA`, `47% zero-edit rate`, `296/296` passing evals, `0.00%` PII and secret leak, and all six flagship eval bars) sit inside an architectural Telemetry Spec Sheet beside the two-CTA hero (`Explore 6 Live Systems` and `KOPAI Consulting`). Synthetic seed provenance (`20261207`) lives inside the Verification Ledger table.
4. **Warm Paper, True Charcoal, Institutional Cobalt.** Zero synthetic navy (`#080C14`, `#0F1624`, `#60A5FA`, `#F6F8FC`). Day mode uses Warm Paper (`#FAF9F6`) with `#FFFFFF` surfaces and `#1B45B8` cobalt. Night mode uses True Charcoal (`#0B0B0C`) with `#141416` surfaces and `#3B82F6` cobalt. Emerald (`#047857` / `#34D399`) denotes verified eval state beside text labels.
5. **Matte reading layers, single optical blur.** The 64 px sticky topbar, spec sheet, grid tiles, typographic directories, and colophon stay crisp opaque matte (`0` backdrop blur). `backdrop-filter` applies strictly to the unfolded LiquidGlass State and Export popover.
6. **Zero framework runtime.** Static HTML renders completely with JavaScript disabled; the optional enhancement script stays under 3 KB gzipped under `script-src 'self'`.

## Color

| Role | Light (Day) | Dark (Night) | Use |
|---|---|---|---|
| `canvas` | `#FAF9F6` | `#0B0B0C` | Page background |
| `surface` | `#FFFFFF` | `#141416` | Dossier spec sheet, grid tiles, ledger |
| `surface-sunken` | `#F2EFE9` | `#1B1B1E` | Browser chrome, code block, filter input |
| `topbar-bg` | `#FAF9F6` | `#0B0B0C` | 64 px opaque sticky header |
| `border` | `#E5E1D8` | `rgba(255,255,255,0.12)` | Architectural 1 px hairline rules |
| `border-strong` | `#C9C3B8` | `rgba(255,255,255,0.24)` | Hover and focus boundaries |
| `ink` | `#141413` | `#F4F3EF` | Headlines and primary body |
| `ink-muted` | `#57554F` | `#A3A29C` | Secondary labels and metadata |
| `accent` | `#1B45B8` | `#3B82F6` | Primary CTAs, focus rings, step numerals |
| `accent-ink` | `#1B45B8` | `#7EB2FF` | Cobalt text on soft tinted pills |
| `accent-soft` | `#EBF0FC` | `rgba(59,130,246,0.14)` | Domain pills and active lens backgrounds |
| `on-accent` | `#FFFFFF` | `#09090B` | Text on primary accent buttons |
| `verified` | `#047857` | `#34D399` | Status dots and eval pass indicators |

## Type

| Family | Package | Roles |
|---|---|---|
| Libre Baskerville 400/700 | `@fontsource/libre-baskerville` | Hero name, section headings, flagship titles |
| Manrope Variable | `@fontsource-variable/manrope` | Body, navigation, buttons, directory copy |
| Geist Mono Variable | `@fontsource-variable/geist-mono` | Numerals, eval counts, domains, tech chips (`tabular-nums`) |

## Space, radius, elevation

* Spacing steps: 4, 8, 12, 16, 24, 32, 48, 64, 96 px.
* Radius: 4 px controls, tags, and segmented toggles; 6 px browser frames; 8 px architectural tiles (non-zero across every control and frame).
* Light elevation: `0 1px 2px rgba(20,20,19,0.05)` tight paper edge.
* Dark elevation: `inset 0 1px 0 rgba(255,255,255,0.06)` rim highlight plus charcoal shadow.
* Layout: `max-width: 1240px`, 24 px gutters (16 px under 480 px).

## Motion

150 to 220 ms `cubic-bezier(0.23, 1, 0.32, 1)` on hover elevation, border accent, and screenshot zoom (`scale: 1.015`, pointer hover only). `prefers-reduced-motion: reduce` removes motion and smooth scroll.

## Components

* **Top bar** (64 px, sticky, opaque matte): `MH` monogram and wordmark, Systems, Verification, Background, KOPAI, GitHub, Email, LiquidGlass State and Export popover, theme toggle.
* **Swiss Hero Dossier** (58/42 hairline split): Location pill, `Michael Hoang`, role line, RCA thesis, two CTAs, inline 3-step RCA protocol strip; paired with right-hand Telemetry Spec Sheet (`296/296` focal readout, 2x2 KPIs, 6-bar eval matrix).
* **Index Toolbar**: Lens filter tabs, search input, and native `Grid | Rows` view toggle (`44x44 px` touch targets).
* **Showcase Grid & Typographic Rows**: `3x2` architectural showcase tiles (default) or `3-column` horizontal proof rows (`System + Thumb | Domain + Bottleneck | Eval + Stack + Actions`), every preview preserving 16:10 `1440x900` framing.
* **Verification & Typographic Proof Directories**: Warm Paper / True Charcoal diagrams, Verification Ledger (`verification.seed` preserved), and three-column ruled directories for Active Certifications and Engineering Decisions.

## Accessibility floor

WCAG 2.2 AA with zero axe violations across Light and Dark modes at 320x728, 390x844, 768x1024, 1440x900, and 1920x1080; zero horizontal overflow; 44x44 px mobile touch targets; visible 2 px `:focus-visible` outlines.
