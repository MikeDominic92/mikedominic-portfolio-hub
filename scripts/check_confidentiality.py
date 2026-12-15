#!/usr/bin/env python3
"""Clean-room and copy hygiene gate for the Portfolio Hub and the profile README repo.

Scans this repo (including dist/ when built) and ../MikeDominic92 for:
  punctuation dashes, LinkedIn links, phone numbers, AI copy cliches, job-hunt ranking words,
  emojis in prose, hashed employer tokens, secrets, unlisted email addresses, sourcemaps in dist/,
  legacy stack and third-party stat card names (all files, dist/ included), non-noreply git
  author emails, and git messages carrying Co-Authored-By trailers, assistant names, or unlisted emails. It also computes pairwise 5-word shingle Jaccard similarity
  between both READMEs and every sibling flagship README found next to this repo (limit 0.35).

Usage: python3 scripts/check_confidentiality.py [--json]
"""

from __future__ import annotations

import hashlib
import itertools
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WORKSPACE = ROOT.parent
PROFILE = WORKSPACE / "MikeDominic92"
SIBLINGS = [
    "triage-sql-knowledge-plane",
    "onboard-bridge-workbench",
    "agentic-iam-grc-control-plane",
    "people-ops-mcp-orchestrator",
    "gateway-pulse-eval-observatory",
    "vendor-audit-evidence-pipeline",
]
JACCARD_LIMIT = 0.35

SKIP_DIRS = {".git", "node_modules", ".venv", "qa-artifacts", "playwright-report", "test-results", "__pycache__", ".pytest_cache"}
BINARY = {".png", ".woff2", ".woff", ".ico", ".jpg", ".jpeg", ".gif", ".webp", ".zip", ".webm", ".mp4"}
PROSE = {".md", ".html", ".svg", ".txt", ".json", ".toml"}
LOCKFILES = {"package-lock.json", "uv.lock"}
# Files that must spell out the denylist in order to enforce it.
RULE_SOURCES = {
    "scripts/check_confidentiality.py",
    "scripts/check_dist.mjs",
    "tests/test_parity_and_hygiene.py",
    "e2e/portfolio.spec.ts",
    ".github/workflows/ci.yml",
}

DASHES = re.compile("[" + chr(0x2014) + chr(0x2013) + chr(0x2212) + "]")
SPACED_HYPHEN = re.compile(r"(?<=\S) - (?=\S)")
LINKEDIN = re.compile(r"linked\s*in", re.I)
PHONE = re.compile(r"(?<![\w.])(?:\+?1[\s.]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}(?![\w.])")
SLOP = re.compile(
    r"\b(seamless\w*|robust\w*|cutting-edge|leverag\w*|empower\w*|unleash\w*|supercharg\w*|transform\w*|"
    r"command center|at a glance|static preview|animate-pulse|built with|"
    r"100% client-side webassembly processing)\b",
    re.I,
)
JOB_HUNT = re.compile(r"\brank\s*#?\s*\d|\btier\s*\d|\b(dream|backup|safety|reach)\b", re.I)
EMOJI = re.compile("[\U0001F300-\U0001FAFF\U00002600-\U000027BF\U0001F000-\U0001F2FF\U0000FE0F]")
EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
ALLOWED_EMAILS = {
    "dommhoang.ai@gmail.com",
    "193601977+mikedominic92@users.noreply.github.com",
}
ALLOWED_GIT_EMAILS = ALLOWED_EMAILS | {"mdcheung92" + "@gmail.com"}
ALLOWED_EMAIL_DOMAINS = (".example", ".invalid", "example.com", "example.org")
SECRETS = re.compile(
    r"AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{40,}|sk-[A-Za-z0-9]{24,}|"
    r"xox[abprs]-[A-Za-z0-9-]{10,}|AIza[0-9A-Za-z_-]{35}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----"
)
# SHA-256 of lowercase employer and client tokens. Hashing keeps the names out of the public repo.
EMPLOYER_TOKEN_HASHES = {
    "cbdd10d72000b3a4068a0ea6c99aec6b306c0d49beb065c105143ee2e815256f",
}
TOKEN = re.compile(r"[a-z0-9]+")
# Rejected stacks and hot-linked stat services: zero mentions anywhere, including every file in dist/.
LEGACY = re.compile(r"Three\.js|Next\.js|MatrixRain|github-readme-stats|vercel\.app", re.I)
# Commit messages: no co-author trailers and no assistant or vendor attributions.
GIT_TRAILER = re.compile(r"^\s*co-authored-by\s*:", re.I)
GIT_ATTRIBUTION = re.compile(r"\b(claude|anthropic)\b", re.I)


def iter_files(base: Path):
    for path in sorted(base.rglob("*")):
        rel = path.relative_to(base)
        if any(part in SKIP_DIRS for part in rel.parts) or not path.is_file():
            continue
        yield path, rel.as_posix()


def scan_file(path: Path, rel: str, label: str) -> list[dict]:
    findings: list[dict] = []
    if path.suffix in BINARY:
        return findings
    try:
        text = path.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        return findings

    def add(rule: str, line_no: int, snippet: str) -> None:
        findings.append({"repo": label, "file": rel, "line": line_no, "rule": rule, "text": snippet.strip()[:100]})

    is_rule_source = rel in RULE_SOURCES
    is_lock = path.name in LOCKFILES
    is_prose = path.suffix in PROSE and not is_lock
    for n, line in enumerate(text.splitlines(), 1):
        if DASHES.search(line):
            add("punctuation-dash", n, line)
        if is_prose and SPACED_HYPHEN.search(re.sub(r"^\s*[-*] ", "", line)):
            add("spaced-hyphen", n, line)
        if SECRETS.search(line):
            add("secret", n, "<redacted>")
        if is_lock:
            continue
        if not is_rule_source:
            if LEGACY.search(line):
                add("legacy-string", n, line)
            if LINKEDIN.search(line):
                add("linkedin", n, line)
            if SLOP.search(line):
                add("ai-cliche", n, line)
            if JOB_HUNT.search(line):
                add("job-hunt-word", n, line)
            if EMOJI.search(line):
                add("emoji", n, line)
        if PHONE.search(line):
            add("phone-number", n, line)
        for email in EMAIL.findall(line):
            e = email.lower()
            if e not in ALLOWED_EMAILS and not e.endswith(ALLOWED_EMAIL_DOMAINS) and not e.startswith("noreply@"):
                add("unlisted-email", n, email)
        for tok in TOKEN.findall(line.lower()):
            if hashlib.sha256(tok.encode()).hexdigest() in EMPLOYER_TOKEN_HASHES:
                add("employer-token", n, "<hashed match>")
    return findings


def scan_repo(base: Path, label: str) -> tuple[list[dict], int]:
    findings: list[dict] = []
    count = 0
    for path, rel in iter_files(base):
        count += 1
        if rel.startswith("dist/") and rel.endswith(".map"):
            findings.append({"repo": label, "file": rel, "line": 0, "rule": "sourcemap-in-dist", "text": rel})
        findings += scan_file(path, rel, label)
    return findings, count


def git_author_findings(base: Path, label: str) -> list[dict]:
    if not (base / ".git").exists():
        return []
    proc = subprocess.run(
        ["git", "-C", str(base), "log", "--all", "--format=%ae%n%ce"],
        capture_output=True,
        text=True,
        check=False,
    )
    emails = {e.strip().lower() for e in proc.stdout.splitlines() if e.strip()}
    return [
        {"repo": label, "file": ".git", "line": 0, "rule": "git-author-email", "text": e}
        for e in sorted(emails)
        if e not in ALLOWED_GIT_EMAILS and not e.endswith("@users.noreply.github.com")
    ]


def git_message_findings(base: Path, label: str) -> list[dict]:
    """Every commit message on every ref: zero Co-Authored-By lines, attributions, or unlisted emails."""
    if not (base / ".git").exists():
        return []
    proc = subprocess.run(
        ["git", "-C", str(base), "log", "--all", "--format=%H%n%B%x00"],
        capture_output=True,
        text=True,
        check=False,
    )
    findings: list[dict] = []
    for entry in proc.stdout.split("\x00"):
        lines = entry.strip().splitlines()
        if not lines:
            continue
        sha, body = lines[0][:12], lines[1:]
        for n, line in enumerate(body, 1):
            if GIT_TRAILER.search(line):
                findings.append({"repo": label, "file": f"git:{sha}", "line": n, "rule": "git-coauthor-trailer", "text": line})
            if GIT_ATTRIBUTION.search(line):
                findings.append({"repo": label, "file": f"git:{sha}", "line": n, "rule": "git-attribution", "text": line})
            for email in EMAIL.findall(line):
                if email.lower() not in ALLOWED_GIT_EMAILS:
                    findings.append({"repo": label, "file": f"git:{sha}", "line": n, "rule": "git-message-email", "text": email})
    return findings


def shingles(text: str, k: int = 5) -> set[tuple[str, ...]]:
    words = re.findall(r"[a-z0-9]+", text.lower())
    return {tuple(words[i : i + k]) for i in range(max(0, len(words) - k + 1))}


def jaccard(a: str, b: str) -> float:
    sa, sb = shingles(a), shingles(b)
    return len(sa & sb) / len(sa | sb) if sa | sb else 0.0


def readme_similarity() -> list[dict]:
    ours = {"mikedominic-portfolio-hub": ROOT / "README.md", "MikeDominic92": PROFILE / "README.md"}
    others = {name: WORKSPACE / name / "README.md" for name in SIBLINGS}
    texts = {k: p.read_text(encoding="utf-8") for k, p in {**ours, **others}.items() if p.exists()}
    rows = []
    for a, b in itertools.combinations(sorted(texts), 2):
        if a not in ours and b not in ours:
            continue
        rows.append({"pair": f"{a} | {b}", "jaccard": round(jaccard(texts[a], texts[b]), 4)})
    return rows


def run() -> dict:
    findings: list[dict] = []
    files = 0
    for base, label in ((ROOT, "mikedominic-portfolio-hub"), (PROFILE, "MikeDominic92")):
        if not base.exists():
            findings.append({"repo": label, "file": "", "line": 0, "rule": "repo-missing", "text": str(base)})
            continue
        f, n = scan_repo(base, label)
        findings += f + git_author_findings(base, label) + git_message_findings(base, label)
        files += n
    sims = readme_similarity()
    for s in sims:
        if s["jaccard"] > JACCARD_LIMIT:
            findings.append({"repo": "readmes", "file": s["pair"], "line": 0, "rule": "readme-jaccard", "text": str(s["jaccard"])})
    return {
        "files_scanned": files,
        "dist_scanned": (ROOT / "dist").exists(),
        "findings": findings,
        "jaccard": sims,
        "max_jaccard": max((s["jaccard"] for s in sims), default=0.0),
    }


def main(argv: list[str]) -> int:
    result = run()
    if "--json" in argv:
        print(json.dumps(result, indent=2))
    else:
        print(
            f"confidentiality: {result['files_scanned']} files across both repos "
            f"(dist/ {'included' if result['dist_scanned'] else 'not built'}), {len(result['findings'])} findings"
        )
        for s in result["jaccard"]:
            print(f"  jaccard {s['jaccard']:.4f}  {s['pair']}")
        for f in result["findings"]:
            print(f"FAIL {f['rule']}: {f['repo']}/{f['file']}:{f['line']} {f['text']}")
        print(f"confidentiality: max README Jaccard {result['max_jaccard']:.4f} (limit {JACCARD_LIMIT})")
        print("confidentiality: PASS" if not result["findings"] else "confidentiality: FAIL")
    return 1 if result["findings"] else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
