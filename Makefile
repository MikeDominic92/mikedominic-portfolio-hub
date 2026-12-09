# Reviewer contract: `make verify` from a fresh clone runs every gate and fails closed.
.PHONY: verify setup typecheck build parity hygiene pytest e2e diagrams clean

verify: setup typecheck build parity hygiene pytest e2e
	@echo "make verify: all gates passed"

setup:
	npm ci --no-audit --no-fund
	uv sync --locked
	npx playwright install chromium

typecheck:
	npm run typecheck

# Vite build followed by scripts/check_dist.mjs: zero .map files, JS < 3072 bytes, no inline code.
build:
	npm run build

parity:
	python3 scripts/verify_claims.py

hygiene:
	python3 scripts/check_confidentiality.py

pytest:
	uv run pytest -q -rs --disable-socket

e2e:
	npx playwright test --reporter=line

diagrams:
	node scripts/render_diagrams.mjs

clean:
	rm -rf dist qa-artifacts playwright-report test-results
