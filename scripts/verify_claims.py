#!/usr/bin/env python3
"""Claim parity gate: claims.json is the single source for every published figure.

Parity checks
  1. claims.json is internally consistent (eval sums, per-flagship pass counts).
  2. Every data-claim node in index.html (and dist/index.html when built) matches claims.json.
  3. Lens priorities and preset aliases on the index.html lens links match claims.json.
  4. The README.md metrics block is byte-identical to the block rendered from claims.json.
  5. The profile README (../MikeDominic92/README.md) carries the same figures.
  6. golden/results.json equals the deterministic results recomputed here.
  7. netlify.toml carries the exact production header policy.
  8. KOPAI links in both HTML files and both READMEs match consulting.url.

Usage:
  python3 scripts/verify_claims.py          # verify, exit 1 on any drift
  python3 scripts/verify_claims.py --write  # regenerate golden/results.json and the README block
"""

from __future__ import annotations

import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PROFILE_README = ROOT.parent / "MikeDominic92" / "README.md"
CLAIMS = ROOT / "claims.json"
GOLDEN = ROOT / "golden" / "results.json"

CSP = (
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; "
    "font-src 'self'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; "
    "base-uri 'self'; form-action 'self'"
)
HEADERS = {
    "Content-Security-Policy": CSP,
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
}

METRIC_ROWS = [
    ("Golden and synthetic eval checks", "verification.eval_checks", "golden/results.json"),
    ("Secret, PII, and wildcard leak rate", "verification.leak_rate", "golden/results.json"),
    ("Deterministic synthetic seed", "verification.seed", "claims.json"),
    ("Support baseline", "baseline.csat_sla.value", "claims.json"),
    ("Draft quality", "baseline.zero_edit.value", "claims.json"),
    ("Calibration lab", "baseline.eval_lab.value", "claims.json"),
    ("Brier Skill Score", "verification.bss", "claims.json"),
    ("Certifications", "baseline.certifications.value", "claims.json"),
]


def load_claims() -> dict:
    return json.loads(CLAIMS.read_text(encoding="utf-8"))


def resolve(claims: dict, path: str):
    node = claims
    for key in path.split("."):
        node = node[int(key)] if isinstance(node, list) else node[key]
    return node


class _ClaimParser(HTMLParser):
    """Collects claim text, lens attributes, and consulting links from static HTML."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.stack: list[tuple[str, str | None]] = []
        self.open: list[list] = []
        self.pairs: list[tuple[str, str]] = []
        self.lenses: list[dict[str, str]] = []
        self.consulting_links: list[str] = []

    VOID = {"meta", "link", "img", "input", "br", "hr", "source"}

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "a" and "data-kopai-link" in a:
            self.consulting_links.append(a.get("href") or "")
        if "data-lens" in a:
            self.lenses.append({k: v or "" for k, v in a.items()})
        if tag in self.VOID:
            return
        claim = a.get("data-claim")
        self.stack.append((tag, claim))
        if claim:
            self.open.append([claim, []])

    def handle_endtag(self, tag):
        while self.stack:
            t, claim = self.stack.pop()
            if claim:
                key, parts = self.open.pop()
                self.pairs.append((key, re.sub(r"\s+", " ", "".join(parts)).strip()))
            if t == tag:
                break

    def handle_data(self, data):
        for entry in self.open:
            entry[1].append(data)


def parse_html(path: Path) -> _ClaimParser:
    p = _ClaimParser()
    p.feed(path.read_text(encoding="utf-8"))
    return p


def render_metrics_block(claims: dict) -> str:
    lines = ["<!-- metrics:start -->", "| Metric | Value | Source |", "|---|---|---|"]
    for label, path, source in METRIC_ROWS:
        lines.append(f"| {label} | `{resolve(claims, path)}` | `{source}` |")
    lines.append("<!-- metrics:end -->")
    return "\n".join(lines)


def build_results(claims: dict) -> dict:
    flagships = claims["flagships"]
    passed = sum(f["eval_passed"] for f in flagships.values())
    html = parse_html(ROOT / "index.html")
    return {
        "schema": 1,
        "generated_by": "python3 scripts/verify_claims.py --write",
        "last_verified": claims["last_verified"],
        "consulting_url": claims["consulting"]["url"],
        "seed": int(claims["verification"]["seed"]),
        "eval_checks": {
            "passed": passed,
            "total": passed,
            "display": f"{passed}/{passed}",
            "per_flagship": {f["name"]: f["eval"] for f in flagships.values()},
        },
        "leak_rate": claims["verification"]["leak_rate"],
        "baseline": {k: v["value"] for k, v in claims["baseline"].items()},
        "calibration": {"runs": claims["verification"]["calibration_runs"], "bss": claims["verification"]["bss"]},
        "lens_order": {
            lens: [flagships[i]["name"] for i in spec["order"]] for lens, spec in claims["lenses"].items()
        },
        "parity_surfaces": {
            "index_html_data_claims": len(html.pairs),
            "readme_metric_rows": len(METRIC_ROWS),
            "profile_readme_flagship_rows": len(flagships),
            "certifications": len(claims["certifications"]),
        },
    }


def check_internal(claims: dict) -> list[str]:
    errs = []
    flagships = claims["flagships"]
    v = claims["verification"]
    total = sum(f["eval_passed"] for f in flagships.values())
    if total != v["eval_checks_passed"] or total != v["eval_checks_total"]:
        errs.append(f"eval sum {total} != verification {v['eval_checks_passed']}/{v['eval_checks_total']}")
    if v["eval_checks"] != f"{total}/{total}":
        errs.append(f"eval_checks display {v['eval_checks']} != {total}/{total}")
    for fid, f in flagships.items():
        if f["eval"] != f"{f['eval_passed']}/{f['eval_passed']}":
            errs.append(f"{fid}: eval {f['eval']} != eval_passed {f['eval_passed']}")
        if len(f["chips"]) > 3:
            errs.append(f"{fid}: more than 3 tech chips")
    if [f["index"] for f in flagships.values()] != [f"{i:02d}" for i in range(1, len(flagships) + 1)]:
        errs.append("flagship index numerals are not 01..06 in order")
    if len(claims["certifications"]) != 10:
        errs.append("expected 10 active certifications")
    return errs


def check_html(claims: dict, path: Path) -> tuple[list[str], int]:
    errs = []
    p = parse_html(path)
    url = claims["consulting"]["url"]
    if not p.consulting_links:
        errs.append(f"{path.name}: missing KOPAI link to {url}")
    for href in p.consulting_links:
        if href != url:
            errs.append(f"{path.name}: KOPAI href {href!r} != {url!r}")
    for key, text in p.pairs:
        try:
            want = str(resolve(claims, key))
        except (KeyError, IndexError, ValueError):
            errs.append(f"{path.name}: data-claim {key} does not exist in claims.json")
            continue
        if text != want:
            errs.append(f"{path.name}: {key} renders {text!r}, claims.json says {want!r}")
    keys = {k for k, _ in p.pairs}
    for fid in claims["flagships"]:
        for field in ("eval", "proof"):
            if f"flagships.{fid}.{field}" not in keys:
                errs.append(f"{path.name}: missing data-claim flagships.{fid}.{field}")
    for i in range(len(claims["certifications"])):
        if f"certifications.{i}.name" not in keys:
            errs.append(f"{path.name}: missing certification {i}")
    # Lens configuration parity.
    numerals = {fid: f["index"][-1] for fid, f in claims["flagships"].items()}
    seen = {}
    for link in p.lenses:
        lens = link["data-lens"]
        if not lens:
            continue
        seen[lens] = link
        spec = claims["lenses"].get(lens)
        if spec is None:
            errs.append(f"{path.name}: lens {lens} is not in claims.json")
            continue
        want_order = "".join(numerals[i] for i in spec["order"])
        if link.get("data-order") != want_order:
            errs.append(f"{path.name}: lens {lens} data-order {link.get('data-order')} != {want_order}")
        want_alias = sorted(a for a, t in claims["lens_aliases"].items() if t == lens)
        if sorted(link.get("data-alias", "").split()) != want_alias:
            errs.append(f"{path.name}: lens {lens} aliases drift from claims.json")
    if set(seen) != set(claims["lenses"]):
        errs.append(f"{path.name}: lens links {sorted(seen)} != claims lenses {sorted(claims['lenses'])}")
    return errs, len(p.pairs)


def readme_block(text: str) -> str | None:
    m = re.search(r"<!-- metrics:start -->.*?<!-- metrics:end -->", text, re.S)
    return m.group(0) if m else None


def check_consulting_link(claims: dict, text: str, source: str) -> list[str]:
    url = claims["consulting"]["url"]
    if f"]({url})" not in text:
        return [f"{source}: missing KOPAI link to {url}"]
    return []


def check_readme(claims: dict) -> list[str]:
    text = (ROOT / "README.md").read_text(encoding="utf-8")
    errs = check_consulting_link(claims, text, "README.md")
    block = readme_block(text)
    if block is None:
        errs.append("README.md: metrics block markers missing")
    elif block != render_metrics_block(claims):
        errs.append("README.md: metrics block drifted from claims.json (run --write)")
    return errs


def check_profile(claims: dict) -> list[str]:
    if not PROFILE_README.exists():
        return [f"profile README missing at {PROFILE_README}"]
    text = PROFILE_README.read_text(encoding="utf-8")
    errs = check_consulting_link(claims, text, "profile README")
    lines = text.splitlines()
    if len(lines) > 65:
        errs.append(f"profile README has {len(lines)} lines (limit 65)")
    for f in claims["flagships"].values():
        row = next((ln for ln in lines if ln.startswith("|") and f["name"] in ln), None)
        if row is None:
            errs.append(f"profile README: no table row for {f['name']}")
            continue
        for needle in (f"`{f['eval']}`", f["live"], f["code"], f["decisions"]):
            if needle not in row:
                errs.append(f"profile README: {f['name']} row missing {needle}")
    for needle in ("99% CSAT", "100% SLA", "47% zero-edit rate", "122", "1,170", "BSS 0.708", "10+ years"):
        if needle not in text:
            errs.append(f"profile README: missing baseline figure {needle!r}")
    for c in claims["certifications"]:
        if c["name"] not in text:
            errs.append(f"profile README: missing certification {c['name']}")
    if claims["education"] not in text:
        errs.append("profile README: missing education line")
    if f"Last verified: {claims['last_verified']}" not in text:
        errs.append("profile README: missing Last verified stamp")
    return errs


def check_golden(claims: dict) -> list[str]:
    if not GOLDEN.exists():
        return ["golden/results.json missing (run --write)"]
    committed = json.loads(GOLDEN.read_text(encoding="utf-8"))
    if committed != build_results(claims):
        return ["golden/results.json differs from recomputed results (run --write)"]
    return []


def check_netlify() -> list[str]:
    toml = (ROOT / "netlify.toml").read_text(encoding="utf-8")
    errs = []
    for name, value in HEADERS.items():
        if f'{name} = "{value}"' not in toml:
            errs.append(f"netlify.toml: {name} missing or changed")
    for banned in ("Cross-Origin-Opener-Policy", "Cross-Origin-Embedder-Policy", "force = true", "unsafe-inline", "unsafe-eval"):
        if banned in toml:
            errs.append(f"netlify.toml: contains {banned}")
    for needle in ('publish = "dist"', 'command = "npm ci && npm run build"', "immutable"):
        if needle not in toml:
            errs.append(f"netlify.toml: missing {needle}")
    return errs


def write(claims: dict) -> None:
    GOLDEN.parent.mkdir(parents=True, exist_ok=True)
    GOLDEN.write_text(json.dumps(build_results(claims), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    readme = ROOT / "README.md"
    text = readme.read_text(encoding="utf-8")
    block = readme_block(text)
    if block is not None:
        readme.write_text(text.replace(block, render_metrics_block(claims)), encoding="utf-8")


def run() -> tuple[list[str], dict]:
    claims = load_claims()
    errs = check_internal(claims)
    html_errs, n_claims = check_html(claims, ROOT / "index.html")
    errs += html_errs
    dist = ROOT / "dist" / "index.html"
    dist_claims = None
    if dist.exists():
        dist_errs, dist_claims = check_html(claims, dist)
        errs += [f"dist/{e}" for e in dist_errs]
    errs += check_readme(claims) + check_profile(claims) + check_golden(claims) + check_netlify()
    stats = {
        "eval_checks": claims["verification"]["eval_checks"],
        "data_claims": n_claims,
        "dist_data_claims": dist_claims,
        "readme_rows": len(METRIC_ROWS),
        "flagships": len(claims["flagships"]),
    }
    return errs, stats


def main(argv: list[str]) -> int:
    if "--write" in argv:
        write(load_claims())
        print("wrote golden/results.json and README.md metrics block")
    errs, stats = run()
    print(
        f"claims parity: {stats['eval_checks']} eval checks, {stats['data_claims']} data-claim nodes "
        f"(dist {stats['dist_data_claims']}), {stats['readme_rows']} README metric rows, "
        f"{stats['flagships']} profile rows"
    )
    for e in errs:
        print(f"FAIL {e}")
    print("claims parity: PASS" if not errs else f"claims parity: {len(errs)} failure(s)")
    return 1 if errs else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
