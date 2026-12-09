# Engineering Decisions

Each entry records what was chosen, what lost, and the evidence that settled it.

## D1. Static HTML monograph instead of a heavy SSR and WebGL template

**Rejected:** the legacy homepage, an SSR React router project with a WebGL security sphere, a falling-glyph canvas, a loader animation, and a ticker.

**Why it lost:** the page's job is to list six systems and three numbers. The old stack shipped a server runtime, a WebGL scene, and client hydration for that job, which meant a long wait on mid-range phones, a blank page without JavaScript, and a framework attack surface (the React Server Components advisory cycle of 2025) that a static index does not need.

**Chosen:** one hand-written `index.html`, one stylesheet, and an optional script under 3 KB. The page is complete with JavaScript disabled, which the zero-JS Playwright test proves on every run.

## D2. Self-hosted diagrams instead of external stats widgets

**Rejected:** hot-linked stat, streak, and trophy cards from hosted card generators.

**Why it lost:** external dynamic SVG profile card services began returning HTTP `503` errors and the profile showed broken image icons. Even when it worked, the cards measured commit volume, which says nothing about whether a system is correct.

**Chosen:** `scripts/render_diagrams.mjs` renders a Light and Dark PNG pair from `claims.json` using the page's own fonts and tokens. The files are committed, under 400 KB each, and identical on GitHub and on the site.

## D3. Static HTML source instead of client-only SPA hydration

**Rejected:** rendering the project index at runtime from a JSON file, which would have let one data file drive both the list and the tests.

**Why it lost:** a runtime-rendered list is empty for readers without JavaScript, for link-preview crawlers, and for the first paint on a slow connection. It also moves the risk of a rendering bug onto the one page that must never fail.

**Chosen:** the HTML is the source and `claims.json` is the audit. Every figure carries a `data-claim` key, and `scripts/verify_claims.py` fails CI if the text differs from the claim by one byte.

## D4. One `claims.json` instead of numbers typed in several places

**Rejected:** writing figures directly into the page, the README, the profile README, and the resume.

**Why it lost:** figures drift. A reviewer who reads 47% on the page and 45% on a resume stops trusting both.

**Chosen:** a single JSON file, a golden results file recomputed from it, and four checked surfaces.

## Failure modes fixed

### F1. `<picture>` dark source ignored the manual theme toggle

`<source media="(prefers-color-scheme: dark)">` follows the operating system only. With the OS in light mode and the page toggled to dark, the diagram stayed white on a near-black page. The page now ships both `<img>` elements and shows one with the same selectors that switch the color tokens (`:root[data-theme="dark"]`, and the media query guarded by `:not([data-theme="light"])`). The Playwright test toggles in both directions against both OS schemes and asserts which image is visible.

### F2. iOS Safari auto-zoom on the filter field

Body copy is 15px, and the first filter input inherited it. iOS Safari zooms into any focused input under 16px, which shifted the whole page sideways on phones. The input is fixed at 16px at every width.

### F3. Safari storage eviction and honest persistence copy

Safari's Intelligent Tracking Prevention can delete script-written storage after seven days without a visit. The footer therefore says preferences persist "until reset" in this browser profile and makes no permanence claim. When `localStorage.setItem` throws (`QuotaExceededError` or `SecurityError`), the script keeps state in memory and shows "Storage blocked: state lasts for this tab only." A Playwright test forces that path.

### F4. JavaScript budget breach from an embedded alias table

The first build emitted 3,765 bytes against a 3,072 byte budget. Most of the overage was the table that maps `?profile=` preset slugs to lenses. The table moved into `data-alias` and `data-order` attributes on the lens links, the script dropped below 3,000 bytes, and the Python parity test can now compare the table with `claims.json` directly.

### F5. Blank diagrams in full-page QA screenshots

The diagrams use `decoding="async"`. Full-page screenshots captured the frame before decode, so QA images showed an empty bordered box while the DOM reported `complete` and a nonzero `naturalWidth`. The suite now awaits `img.decode()` before each capture.

### F6. Two copies of `playwright-core` broke the type check

`@axe-core/playwright` resolved a newer `playwright-core` than `@playwright/test`, and `tsc` rejected passing one `Page` type to the other. An npm `overrides` entry pins `playwright-core` to `1.65.1`, which also matches the cached Chromium build.

### F7. The suite tested someone else's server

On a shared build machine, another checkout was also serving `vite preview`. With Playwright's `reuseExistingServer` enabled, the suite attached to that foreign app on the default port and failed with missing elements; on the next run, a machine-wide `pkill -f "vite preview"` from that checkout stopped this server mid-suite. The config now never reuses a server it did not start, the port can be moved with `PREVIEW_PORT` (default `4173`), and `npm run preview` starts Vite's preview server through its JS API in `scripts/preview.mjs`, so the process command line no longer matches that cleanup pattern.

## Tradeoffs accepted

**Theme flash for returning dark-mode readers.** A strict `script-src 'self'` forbids the usual inline snippet that sets the theme before first paint. A reader who chose Dark Mode while their OS is light sees one light frame before the module script applies the stored theme. Readers whose OS is already dark see no flash, because CSS alone handles that case. Keeping the CSP at A+ was worth one frame.

**Stored focus applies on a bare URL.** If a reader picks a lens and later opens the plain URL, the stored lens returns. Reset Demo clears it, and an explicit `?for=` always wins.
