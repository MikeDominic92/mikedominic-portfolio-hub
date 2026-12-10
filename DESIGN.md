# Portfolio Hub Design System

An executive engineering showcase for six live flagship systems. The page reads like a product
site, not a resume: real app screenshots in browser frames, verified figures set in mono, and one
accent hue. Every value below is mirrored in `tokens.json` (W3C Design Tokens Community Group
format, 2025.10) and consumed by `src/styles.css` as CSS custom properties.

## Principles

1. **Proof before prose.** The first screen shows four verified figures and a live bar chart of
   eval coverage. Each figure carries a `data-claim` key, and `scripts/verify_claims.py` fails CI if
   any figure drifts from `claims.json`.
2. **Show the product.** Every flagship card leads with a 1440x900 screenshot of the live app in a
   browser frame with its real domain in the address bar.
3. **One accent, no glow.** Institutional royal blue is the only brand hue. Emerald means
   "verified" and nothing else. No purple, no neon, no gradients behind text.
4. **Matte surfaces behind reading copy.** The sticky top bar is crisp opaque matte (`#FFFFFF`
   light, `#08111A` dark with a 1px hairline border), so `backdrop-filter` appears only on the
   unfolded LiquidGlass State and Export popover, which falls back to a solid surface under
   `prefers-reduced-transparency`.
5. **Zero framework runtime.** Static HTML renders the full page with JavaScript disabled. One small
   module adds theme, lens, filter, and state tools under `script-src 'self'`.

## Color

| Role | Light | Dark | Use |
|---|---|---|---|
| `canvas` | `#F6F8FC` | `#080C14` | Page background |
| `surface` | `#FFFFFF` | `#0F1624` | Cards, hero proof card, ledger |
| `surface-sunken` | `#EEF2F8` | `#0B111C` | Browser chrome, code block, input |
| `border` | `#E2E8F0` | `rgba(148,163,184,0.16)` | Every 1px hairline |
| `border-strong` | `#CBD5E1` | `rgba(148,163,184,0.28)` | Hover and focus outlines on cards |
| `ink` | `#0B1220` | `#E6EDF7` | Headlines and body |
| `ink-muted` | `#475569` | `#9AA8BC` | Secondary copy (7:1 or better on both surfaces) |
| `accent` | `#1B45B8` | `#60A5FA` | Primary buttons, active lens, links, chart bars |
| `accent-soft` | `#E8EEFB` | `rgba(96,165,250,0.12)` | Active pill fill, eyebrow pills |
| `on-accent` | `#FFFFFF` | `#06101F` | Text on primary buttons |
| `verified` | `#047857` | `#34D399` | Status dots and eval badges, always beside a text label |

Dark mode is selected, not inverted: each dark value is its own step checked against `#0F1624`.
Themes resolve through CSS `light-dark()` and `color-scheme`, so the OS preference applies with
zero JavaScript and the manual toggle only flips `color-scheme` on `<html>`.

## Type

| Family | Package | Roles |
|---|---|---|
| Libre Baskerville 400/700 | `@fontsource/libre-baskerville` | Hero name, section titles, flagship titles |
| Manrope Variable | `@fontsource-variable/manrope` | Body, navigation, buttons, filter controls |
| Geist Mono Variable | `@fontsource-variable/geist-mono` | Figures, eval fractions, seeds, domains, tech tags (`tabular-nums`) |

All three are self-hosted, latin subset only. No other family loads on this page.

Scale (rem): 0.75 caption, 0.8125 mono tag, 0.9375 UI, 1 body, 1.125 lead, 1.5 card title,
2 section title, clamp(2.5, 6vw, 4) hero name.

## Space, radius, elevation

* Spacing steps: 4, 8, 12, 16, 24, 32, 48, 64, 96 px.
* Radius: 6 px controls and tags, 10 px browser frames, 14 px cards, 999 px pills.
* Light elevation: `0 1px 2px` plus `0 8px 24px` slate shadows at 4 to 8 percent opacity.
* Dark elevation: `inset 0 1px 0 rgba(255,255,255,0.05)` rim highlight plus a deep black drop.
* Layout: `max-width: 1240px`, 24 px gutters (16 px under 480 px).

## Motion

150 to 220 ms `ease-out` on color, border, shadow, and the screenshot zoom (`scale: 1.015`, hover
devices only). `prefers-reduced-motion: reduce` removes every transition and smooth scroll.

## Components

* **Top bar** (64 px, sticky, opaque matte): monogram and wordmark, anchors to Systems, Verification,
  and Background, GitHub and Email buttons, LiquidGlass State and Export popover, theme toggle.
* **Hero band** (58/42 split, stacked under 960 px): location pill, name, role, two line bio, three
  CTAs; right side is a 2x2 proof card with status dots and an SVG eval coverage chart.
* **Lens bar**: segmented pills that rewrite `?for=` in place, a search field, and a live count.
* **Flagship card**: browser frame screenshot, category pill, number, title, domain, summary, tech
  tags, eval badge, proof line, Launch Live App primary button, GitHub Code, Architecture, and a
  30 second test pill.
* **Verification band**: light and dark systems diagram beside the verification ledger, then the
  reproduce command.
* **Background**: certification groups as cards, education, and three engineering decisions.

## Accessibility floor

WCAG 2.2 AA with zero axe violations in both themes at 1440x900, 390x844, and 360x800; no
horizontal overflow; every touch target at least 44 by 44 px on mobile; visible 2 px focus rings;
color is never the only signal (status dots sit beside text, chart bars carry text values).
