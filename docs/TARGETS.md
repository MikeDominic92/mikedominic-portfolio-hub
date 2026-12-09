# Focus Lenses: Competency Mapping

The page accepts `?for=<lens>` and `?profile=<preset>`. A lens only changes which rows appear first and the one-line focus note under the role line. It never changes a metric, an eval count, a link, or the order of anything outside the project index, and it never displays a logo or an organization name.

## Lenses

| Lens | Query | Competencies demonstrated | Rows listed first |
|---|---|---|---|
| Support & SQL | `?for=support-rca` | SQL lineage debugging, join fan-out and NULL traps, grounded knowledge citations, `SKILL.md` governance, human-gated replies, gateway incident triage | ResolveGraph, GatewayPulse |
| Solutions | `?for=solutions` or `?for=se` | SAML 2.0 and X.509 diagnostics, SCIM 2.0 conflict triage, webhook signature checks, HRIS CSV dry runs, SQL root cause analysis | OnboardBridge, ResolveGraph |
| IAM & GRC | `?for=grc` | AWS IAM policy evaluation, Okta separation of duties, just-in-time access, OSCAL evidence, NIST SP 800-53 and CSF 2.0 vendor review | AegisJIT, VendorAuditAI |
| People AI | `?for=people-ai` | Pre-prompt PII tokenization, RBAC tool permissions, tamper-evident decision logs, least-privilege identity controls | GuardFlow, AegisJIT |
| LLM Gateway | `?for=gateway` | WHATWG SSE parsing, failover faults, latency clustering, Wilson intervals, Brier Skill Score, SQL root cause analysis | GatewayPulse, ResolveGraph |

The remaining rows follow in their default order (`01` through `06`) under one hairline break.

## Preset compatibility

The flagship apps already accept `?profile=` presets. The hub honours the same slugs so one link works everywhere, and resolves each to a lens from the table above. The slug itself is never rendered.

| Preset slug | Resolves to |
|---|---|
| `support-rca`, `circana-ai-skills-desk`, `afresh-supply-chain-sql` | `support-rca` |
| `solutions`, `se`, `ethena-compliance-saas`, `helpscout-solutions-mcp`, `doppler-secrets-onboarding`, `lms-hris-onboarding` | `solutions` |
| `grc`, `tines-grc-automation`, `exegy-drata-compliance`, `torq-cloud-security`, `vendor-risk-grc` | `grc` |
| `people-ai`, `deepgram-people-ai-ops` | `people-ai` |
| `gateway`, `openrouter-multi-provider` | `gateway` |

Precedence: `?for=` wins over `?profile=`. Unknown values resolve to the All lens.

## Source of truth

Lens orders and slugs are defined in `claims.json` (`lenses`, `lens_aliases`) and mirrored on the lens links in `index.html` (`data-order`, `data-alias`). `scripts/verify_claims.py` fails if the two disagree, and the Playwright suite opens every lens and every preset to confirm the first rows.
