# Data Provenance

## What this page publishes

| Figure | Value | Origin |
|---|---|---|
| Support baseline | `99% CSAT / 100% SLA` | Michael Hoang's own support record: 10+ years, 35 to 50 complex weekly tickets |
| Draft quality | `47% zero-edit rate` | 122 live B2B tickets handled with a human-gated drafting workflow, 5x monthly volume growth, 3 reopened |
| Calibration lab | `1,170-run eval lab` | A personal LLM evaluation lab: Brier Skill Score 0.708, 0 unhandled errors |
| Certifications | `10 active certifications` | Cloud, IAM, and Security credentials listed in `claims.json` |
| Flagship evals | `296/296` | Sum of the six public golden and synthetic suites: 56 + 50 + 60 + 50 + 30 + 50 |
| Leak rate | `0.00%` | Secret, PII, and wildcard leak checks reported by those suites |

The baseline figures are aggregate counts. No ticket text, customer identity, or employer document is stored in this repository or in any linked flagship.

## Synthetic data across the flagships

Every flagship generates its demo data deterministically from seed `20261207`. Domains use RFC 2606 reserved names such as `.example` and `.invalid`. Control catalogs in VendorAuditAI come from public-domain NIST SP 800-53 Rev 5 and NIST CSF 2.0 material. Nothing in any suite is derived from customer or vendor data.

## How parity is enforced

`claims.json` is the only place a figure is typed by hand. `scripts/verify_claims.py` checks it against:

1. every `data-claim` node in `index.html` and in the built `dist/index.html`,
2. the metrics block in `README.md`,
3. the competency table in the profile README (`MikeDominic92/README.md`),
4. `golden/results.json`, which is recomputed from `claims.json` and compared byte for byte.

A mismatch anywhere fails `make verify` and CI.

## Diagrams

`docs/arch-light.png`, `docs/arch-dark.png`, and the copies under `public/diagrams/` are rendered by `scripts/render_diagrams.mjs` from `claims.json` with fonts loaded from `node_modules`. No third-party image service is involved.
