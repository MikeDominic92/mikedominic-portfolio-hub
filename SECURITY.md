# Security

## Clean-room guarantee

This repository contains one static page, its stylesheet, an optional enhancement script, build tooling, and tests. It contains no credentials, API keys, tokens, customer records, vendor documents, or employer material. Every number it publishes comes from `claims.json`, and every flagship it links to runs on synthetic data generated from seed `20261207`.

`scripts/check_confidentiality.py` runs in CI and in `make verify`. It fails the build on secret patterns (cloud keys, GitHub tokens, private keys), unlisted email addresses, phone numbers, hashed employer tokens, sourcemaps in `dist/`, and git author emails that are not GitHub noreply addresses.

## HTTP header policy

`netlify.toml` targets a Mozilla HTTP Observatory grade of A+:

| Header | Value |
|---|---|
| `Content-Security-Policy` | `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'` |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `no-referrer` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` |

The policy has no `'unsafe-inline'` and no `'unsafe-eval'`. The build emits zero inline scripts and zero inline styles, and `scripts/check_dist.mjs` fails if that changes. Cross-Origin-Opener-Policy and Cross-Origin-Embedder-Policy are deliberately absent because nothing here needs cross-origin isolation, and COEP would break outbound links to the flagship demos.

`vite preview` replays the same header set (read straight from `netlify.toml`), so the Playwright suite runs under the production CSP and fails on any violation or any request that leaves `127.0.0.1`.

## Reporting a vulnerability

Email [dommhoang.ai@gmail.com](mailto:dommhoang.ai@gmail.com) with a description and reproduction steps. Please do not open a public issue for a suspected vulnerability. Expect an acknowledgement within three business days.
