"""Parity and hygiene: claims.json <-> index.html <-> README.md <-> profile README <-> golden <-> netlify.toml.

Runs offline: pytest-socket blocks every socket for the whole session.
"""

from __future__ import annotations

import gzip
import json
import socket
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import check_confidentiality as conf  # noqa: E402
import verify_claims as vc  # noqa: E402


@pytest.fixture(scope="module")
def claims() -> dict:
    return vc.load_claims()


@pytest.mark.filterwarnings("ignore:A test tried to use socket")
def test_network_is_blocked():
    with pytest.raises(Exception, match="(?i)socket"):
        socket.socket(socket.AF_INET, socket.SOCK_STREAM)


def test_claims_are_internally_consistent(claims):
    assert vc.check_internal(claims) == []
    assert sum(f["eval_passed"] for f in claims["flagships"].values()) == 296
    assert [f["eval"] for f in claims["flagships"].values()] == ["56/56", "50/50", "60/60", "50/50", "30/30", "50/50"]
    assert claims["verification"]["seed"] == "20261207"
    assert claims["identity"]["email"] == "dommhoang.ai@gmail.com"
    assert claims["consulting"]["url"] == "https://kopai.netlify.app/"
    assert claims["consulting"]["label"] == "KOPAI Consulting"


def test_baseline_metrics_are_exact(claims):
    b = claims["baseline"]
    assert b["csat_sla"]["value"] == "99% CSAT / 100% SLA"
    assert b["zero_edit"]["value"] == "47% zero-edit rate"
    assert b["eval_lab"]["value"] == "1,170-run eval lab"
    assert b["certifications"]["value"] == "10 active certifications"


def test_lens_orders_match_the_published_priorities(claims):
    first_two = {k: [claims["flagships"][i]["name"] for i in v["order"]] for k, v in claims["lenses"].items()}
    assert first_two == {
        "support-rca": ["ResolveGraph", "GatewayPulse"],
        "solutions": ["OnboardBridge", "ResolveGraph"],
        "grc": ["AegisJIT", "VendorAuditAI"],
        "people-ai": ["GuardFlow", "AegisJIT"],
        "gateway": ["GatewayPulse", "ResolveGraph"],
    }
    assert claims["lens_aliases"]["se"] == "solutions"


def test_index_html_data_claims_match(claims):
    errs, n = vc.check_html(claims, ROOT / "index.html")
    assert errs == []
    assert n >= 40


def test_consulting_url_drift_fails_each_surface(claims):
    url = "https://different.example/"
    changed = {**claims, "consulting": {**claims["consulting"], "url": url}}
    html_errors, _ = vc.check_html(changed, ROOT / "index.html")
    for errors in (html_errors, vc.check_readme(changed), vc.check_profile(changed)):
        assert any("KOPAI" in error and url in error for error in errors), errors


def test_one_incorrect_consulting_link_fails_parity(claims, tmp_path):
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    page = tmp_path / "index.html"
    page.write_text(html.replace(claims["consulting"]["url"], "#wrong", 1), encoding="utf-8")
    errors, _ = vc.check_html(claims, page)
    assert len(errors) == 1 and "#wrong" in errors[0]


def test_built_dist_matches_when_present(claims):
    dist = ROOT / "dist" / "index.html"
    if not dist.exists():
        pytest.skip("dist/ not built; run npm run build to include the built page")
    errs, _ = vc.check_html(claims, dist)
    assert errs == []
    assert not list((ROOT / "dist").rglob("*.map"))
    js_files = list((ROOT / "dist").rglob("*.js"))
    js = sum(p.stat().st_size for p in js_files)
    js_gz = sum(len(gzip.compress(p.read_bytes(), compresslevel=9)) for p in js_files)
    assert js < 6144
    assert js_gz < 3072


def test_readme_metrics_block_matches_claims_and_golden(claims):
    assert vc.check_readme(claims) == []
    block = vc.readme_block((ROOT / "README.md").read_text(encoding="utf-8"))
    golden = json.loads((ROOT / "golden" / "results.json").read_text(encoding="utf-8"))
    assert golden["consulting_url"] == claims["consulting"]["url"]
    assert f"`{golden['eval_checks']['display']}`" in block
    assert f"`{golden['leak_rate']}`" in block


def test_golden_results_regenerate_identically(claims):
    assert vc.check_golden(claims) == []


def test_profile_readme_parity(claims):
    assert vc.check_profile(claims) == []


def test_readme_structure(claims):
    text = (ROOT / "README.md").read_text(encoding="utf-8")
    links = next(line for line in text.splitlines() if line.startswith("[Live site]"))
    assert f"[KOPAI Consulting]({claims['consulting']['url']})" in links
    for flagship in claims["flagships"].values():
        assert f"| {flagship['name']} |" in text
    for heading in ("# Michael Hoang Portfolio Hub", "## 30-Second Browser Test", "## 3-Minute Local Verification", "## Engineering Decisions & Tradeoffs"):
        assert heading in text
    assert "> [!NOTE]" in text
    assert text.count("style=flat-square") == 3
    assert './docs/arch-dark.png' in text and './docs/arch-light.png' in text
    assert "@@" not in text


def test_netlify_headers_target_observatory_a_plus():
    assert vc.check_netlify() == []


def test_docs_present():
    for rel in ("LICENSE", "SECURITY.md", "DATA_PROVENANCE.md", "docs/ARCHITECTURE.md", "docs/DECISIONS.md", "docs/TARGETS.md", ".nvmrc"):
        assert (ROOT / rel).is_file(), rel
    assert (ROOT / ".nvmrc").read_text().strip() == "24"
    assert "Copyright (c) 2026 Michael Hoang" in (ROOT / "LICENSE").read_text()
    decisions = (ROOT / "docs" / "DECISIONS.md").read_text()
    assert decisions.count("**Rejected:**") >= 3


@pytest.mark.parametrize("name", ["arch-light.png", "arch-dark.png"])
def test_diagrams_are_committed_and_sized(name):
    for path in (ROOT / "docs" / name, ROOT / "public" / "diagrams" / name.replace("arch", "systems")):
        size = path.stat().st_size
        assert 20 * 1024 < size < 1024 * 1024, path
        assert path.read_bytes()[:8] == b"\x89PNG\r\n\x1a\n"


def test_package_has_no_heavy_runtimes():
    pkg = json.loads((ROOT / "package.json").read_text())
    deps = {**pkg.get("dependencies", {}), **pkg.get("devDependencies", {})}
    for banned in ("react", "next", "three", "leaflet", "framer-motion", "tailwindcss"):
        assert banned not in deps
    fonts = sorted(d for d in deps if d.startswith("@fontsource"))
    assert fonts == ["@fontsource-variable/geist-mono", "@fontsource-variable/manrope", "@fontsource/libre-baskerville"]


def test_confidentiality_and_copy_hygiene():
    result = conf.run()
    assert result["findings"] == [], result["findings"][:10]
    assert result["max_jaccard"] <= conf.JACCARD_LIMIT


def test_confidentiality_rules_fire_on_bad_input(tmp_path):
    bad = tmp_path / "bad.md"
    bad.write_text(
        "We lev" + "erage seam" + "less AI " + chr(0x2014) + " see linked" + "in.com/x\n"
        "Call 215-555" + "-0134 for the back" + "up plan, Ra" + "nk #1 Ti" + "er 2\n"
        "key AKIA" + "ABCDEFGHIJKLMNOP and a " + "- b\n"
        "mail someone" + "@corp-mail.com about " + "cl" + "eo\n",
        encoding="utf-8",
    )
    rules = {f["rule"] for f in conf.scan_file(bad, "bad.md", "fixture")}
    assert {"ai-cliche", "punctuation-dash", "linkedin", "phone-number", "job-hunt-word", "secret", "spaced-hyphen", "unlisted-email", "employer-token"} <= rules


def test_readme_jaccard_metric():
    assert conf.jaccard("a b c d e f", "a b c d e f") == 1.0
    assert conf.jaccard("a b c d e f", "u v w x y z") == 0.0
