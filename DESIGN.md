# Portfolio Hub Design System (Studio Editorial v2)

An independent software studio showcase for Michael Hoang across Support AI Engineering, Technical Solutions Engineering (TSE), and Security Audit & IAM Governance. Built on static semantic HTML, zero bloat progressive enhancement, and the `claims.json` parity contract.

## Visual Thesis

Quiet Warm Ivory (`#F7F5F0`) in Day and Architectural Obsidian (`#0A0A0B`) in Night replace multi-panel gray dashboards with two tonal surface tiers, wide typographic hierarchy, and clean hairline rhythm. Libre Baskerville anchors the claim-first H1, section H2s, and flagship titles; Manrope Variable drives crisp body and controls; Geist Mono Variable handles tabular metrics, proof counters, and certification codes.

## Structural Choices

1. **Calm 4-link studio top bar.** Wordmark `Michael Hoang` (`MH` monogram), four calm navigation links (`Systems`, `Proof`, `Certifications`, `Contact`), and a single Light/Dark theme toggle (`#theme-btn`). No `State & Export` popover, no synthetic `STUDIO DOSSIER` metadata, and zero glass blur behind content or navigation.
2. **45/55 split claim-first Hero.** Left 45% opens with high-contrast Michael Hoang identity eyebrow (`Support AI Specialist, TSE & Security Auditor`), the Libre Baskerville H1 thesis (`AI support that ships without edits or leaks.`), plain-English scope summary without duplicated metric figures, one carbon primary CTA (`Explore 6 Live Systems`), and understated Email and GitHub text links (`KOPAI Consulting` lives strictly in the footer). Right 55% elevates one crisp 16:10 workstation stage (`ResolveGraph` Triage Studio & Live SQLite WASM Console, zero overlap with showcase cards) above one consolidated proof bar (`296/296 verified checks across 6 systems, 0.00% leaks`).
3. **Open-canvas typographic Authority and Security Cert strip.** Directly below the Hero, four large tabular numerals (`99%`, `100%`, `47%`, `0.00%`) sit in an open hairline-divided typographic row (zero nested card boxes), followed by a crisp inline **10 Active Security Certifications** ribbon right near the fold (`SC-100 · AZ-500 · AWS Security Specialty · GCP Security · SC-300 · CyberArk Defender PAM · Okta Certified Pro · SailPoint IdentityIQ · Security+ · CCNA`).
4. **Role-grouped asymmetric showcase (5-layer cards).** Six flagship apps group cleanly under Coach's three target disciplines with generous `96px` band breathing room: `01 Support AI Engineering` (`ResolveGraph` and `GatewayPulse` wide pair), `02 Technical Solutions Engineering` (`OnboardBridge` asymmetric horizontal spotlight), and `03 Security Audit & IAM Governance` (`AegisJIT` horizontal lead spotlight + `VendorAuditAI` & `GuardFlow` wide pair). Every card keeps strict 5-layer restraint: clean 16:10 image (zero macOS 3-dot chrome), quiet role kicker + Libre Baskerville title, single concise outcome sentence, single monospace proof line, and one carbon `Launch live app` button alongside inline text links (`Live Console`, `Architecture`, `GitHub Code`).
5. **Restrained luxury surface palette and zero bright-blue button walls.** Primary CTAs render in high-contrast carbon ink (`#111110` Day / `#F5F3EE` Night). Restrained warm vermilion (`#A3371E` Day / `#EB785B` Night) marks tiny role kickers and active focus states; muted emerald (`#0F766E` Day / `#34D399` Night) signals verified check ticks.

## Color Tokens (Mirrors `tokens.json`)

| Role | Light (Day) | Dark (Night) | Use |
| --- | --- | --- | --- |
| `canvas` | `#F7F5F0` | `#0A0A0B` | Warm studio ivory / obsidian canvas |
| `surface` | `#FFFFFF` | `#141416` | Elevated matte card surface |
| `surface-sunken` | `#EFECE4` | `#1B1A1E` | Tonal inset proof bar and footer strip |
| `border` | `rgba(17,17,16,0.11)` | `rgba(245,243,238,0.10)` | Quiet structural hairlines |
| `border-strong` | `rgba(17,17,16,0.22)` | `rgba(245,243,238,0.20)` | Subtle interactive boundaries |
| `ink` | `#111110` | `#F5F3EE` | Primary headings, wordmark, carbon CTA fill |
| `ink-muted` | `#4A4843` | `#A8A59E` | High-contrast body copy and labels (`>= 7.4:1`) |
| `accent` | `#A3371E` | `#EB785B` | Role kickers and quiet editorial emphasis |
| `verified` | `#0F766E` | `#34D399` | Verification check marks and passing indicators |

## Type Discipline

| Family | Package | Strict Role |
| --- | --- | --- |
| Libre Baskerville 400/700 | `@fontsource/libre-baskerville` | Hero H1, Section H2s, Flagship Titles, Closing CTA H2 |
| Manrope Variable | `@fontsource-variable/manrope` | Eyebrows, body copy (`16 to 18px`), buttons, navigation |
| Geist Mono Variable | `@fontsource-variable/geist-mono` | Tabular numerals, role kickers, proof lines, cert codes |

## Accessibility & Verification Floor

WCAG 2.2 AA with zero axe violations across Light and Dark modes at `320x728` through `1920x1080`; minimum `7:1` body contrast where editorial ink sits on ivory/obsidian; zero horizontal overflow; minimum `44x44px` mobile touch targets; zero glass blur behind content; `296/296` `claims.json` parity; JS bundle strictly lightweight (`< 3072 B` gzip).
