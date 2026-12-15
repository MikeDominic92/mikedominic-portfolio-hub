# Michael Hoang Portfolio Hub

Explore six flagship systems in your browser. Each one isolates a different engineering bottleneck. CI checks the published figures against `claims.json`, including the `296/296` eval total.

[![CI](https://img.shields.io/github/actions/workflow/status/MikeDominic92/mikedominic-portfolio-hub/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/MikeDominic92/mikedominic-portfolio-hub/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-1B45B8?style=flat-square)](./LICENSE)
[![Eval parity](https://img.shields.io/badge/eval%20parity-296%2F296-1B45B8?style=flat-square)](./golden/results.json)

[Live site](https://mikedominic-portfolio-26.netlify.app) · [KOPAI Consulting](https://kopai.netlify.app/) · [30-Second Browser Test](#30-second-browser-test) · [3-Minute Local Verification](#3-minute-local-verification) · [Architecture](./docs/ARCHITECTURE.md) · [Decisions](./docs/DECISIONS.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/arch-dark.png">
  <img alt="Systems overview: the Portfolio Hub routes five focus lenses to six flagships in three domain groups, and every eval count flows into one claims.json parity contract." src="./docs/arch-light.png" width="760">
</picture>

> [!NOTE]
> Scope: this repository is the index page only. It holds no backend, no analytics, and no customer data. Each flagship it links to keeps its own engine, synthetic data (seed `20261207`), and eval suite in its own repository. The page makes zero external network requests (`connect-src 'self'`), and theme, lens, and filter choices stay in this browser profile until you press Reset Demo.

## Root cause analysis (RCA)

Replay the request, find the first unexpected result, then write a test that fails if the fault returns.

| Flagship | Bottleneck it isolates |
|---|---|
| ResolveGraph | SQL joins that duplicate rows, NULL values that hide matches, and conflicting support guidance |
| OnboardBridge | Expired SAML signing certificates, SCIM sync drift, and webhook signature mismatches |
| AegisJIT | Standing wildcard grants in AWS IAM and conflicting Okta permissions |
| GuardFlow | Personal and compensation data that would enter an AI prompt |
| VendorAuditAI | Vendor control claims without supporting quotes and injected instructions in evidence |
| GatewayPulse | Stalls before the first streamed token and latency spikes during HTTP 429 responses |

## 30-Second Browser Test

1. Open [mikedominic-portfolio-26.netlify.app](https://mikedominic-portfolio-26.netlify.app) and type `SAML` into the Filter box under Flagship Systems. Only OnboardBridge stays listed, and the status line reads `Showing 1 of 6 systems`. Type `<script>x</script>` and an inline notice explains that nothing matched; no script runs.
2. Clear the filter and open [`?for=grc`](https://mikedominic-portfolio-26.netlify.app/?for=grc). AegisJIT moves to the first row and VendorAuditAI to the second, under a single hairline break. Metrics, eval counts, and links do not change.
3. Press Dark Mode, type `OSCAL`, then press `F5`. Theme, lens, and filter come back from `localStorage` key `portfoliohub:v1:state`. Press Reset Demo in the footer: the URL loses its query, the filter empties, the theme returns to your OS setting, and rows return to `01` through `06`.

## 3-Minute Local Verification

Use Node 24, Python 3.12, and [uv](https://docs.astral.sh/uv/). The parity check reads the profile README from a sibling checkout.

```bash
test -f MikeDominic92/README.md || git clone --depth 1 https://github.com/MikeDominic92/MikeDominic92.git
git clone https://github.com/MikeDominic92/mikedominic-portfolio-hub.git && cd mikedominic-portfolio-hub
make verify    # npm ci, uv sync --locked, typecheck, build, budget, parity, hygiene, pytest, Playwright
```

A successful run ends with `make verify: all gates passed`. Playwright checks nine viewport sizes in light and dark modes, including mobile tap targets and axe WCAG 2.2 AA rules.

Run `python3 scripts/verify_claims.py --write` to regenerate the table below and `golden/results.json` from `claims.json`. CI checks both outputs, the source and compiled HTML, and the profile README. It also checks that the KOPAI links in both pages and both READMEs point to the same URL.

<!-- metrics:start -->
| Metric | Value | Source |
|---|---|---|
| Golden and synthetic eval checks | `296/296` | `golden/results.json` |
| Secret, PII, and wildcard leak rate | `0.00%` | `golden/results.json` |
| Deterministic synthetic seed | `20261207` | `claims.json` |
| Support baseline | `99% CSAT / 100% SLA` | `claims.json` |
| Draft quality | `47% zero-edit rate` | `claims.json` |
| Calibration lab | `1,170-run eval lab` | `claims.json` |
| Brier Skill Score | `0.708` | `claims.json` |
| Certifications | `10 active certifications` | `claims.json` |
<!-- metrics:end -->

## Engineering Decisions & Tradeoffs

Rejected alternatives:

* **A heavy SSR and WebGL template.** The legacy homepage needed an SSR React router, a WebGL sphere, and a falling-glyph canvas to show one name and six links. A reviewer on a phone waited for a sphere. The replacement is one HTML file that is complete with JavaScript off.
* **External stats widgets.** Hosted dynamic SVG profile card services began returning HTTP `503` and left broken image icons on the profile page. Both diagrams are now PNGs rendered locally by `scripts/render_diagrams.mjs` from the same fonts and tokens as the page.
* **Client-only SPA hydration.** Rendering the index from JSON at runtime would hide all six systems from anyone without JavaScript and from link previews. The static HTML is the source; the script only reorders and filters nodes that already exist.

Failure modes found and fixed while building it:

* **`<picture>` ignored the manual theme toggle.** `prefers-color-scheme` inside `<source media>` follows the OS only, so a reader who chose Dark Mode on a light OS saw a white diagram on a dark page. The page now ships both images and switches them with the same CSS selectors that switch the color tokens.
* **JavaScript budget breach.** The first build emitted 3,765 bytes because the preset alias table lived in the script. Moving lens priorities and aliases into `data-order` and `data-alias` attributes on the lens links cut it below the 3,072 byte gzipped JS budget and made the table checkable by the Python parity test.
* **Blank diagrams in full-page QA screenshots.** `decoding="async"` let Chromium capture the frame before the PNG was decoded, so screenshots showed an empty hairline box while the DOM reported a loaded image. The Playwright suite now awaits `img.decode()` before every capture.
* **iOS Safari zooms into small inputs.** A 15px filter field triggered auto-zoom on focus. The input is pinned at 16px.
* **Storage honesty.** Safari can evict script-written storage after seven days without a visit. The footer says preferences persist "until reset" in this browser profile rather than promising permanence, and blocked storage degrades to tab-only state with a visible notice.

The full log, including the theme flash tradeoff that strict `script-src 'self'` imposes, is in [docs/DECISIONS.md](./docs/DECISIONS.md).

## Repository map

| Path | Purpose |
|---|---|
| `index.html` | The whole page, readable with JavaScript disabled |
| `src/styles.css` | Tokens, layout, Light and Dark switching, mobile targets |
| `src/main.ts` | Optional theme, lens, filter, reset, export, and import |
| `claims.json` | Every published figure, link, and lens order |
| `golden/results.json` | Deterministic parity output checked by pytest |
| `scripts/` | Diagram renderer, dist budget, claim parity, confidentiality scan |
| `e2e/portfolio.spec.ts` | Zero-JS paint, lenses, nine viewports in light and dark modes, axe, fuzz, persistence |
| `docs/TARGETS.md` | Neutral competency to lens mapping for `?for=` and `?profile=` |

Contact: [dommhoang.ai@gmail.com](mailto:dommhoang.ai@gmail.com) · [GitHub](https://github.com/MikeDominic92) · MIT License
