.PHONY: build dev test release

build:
	python3 site/build.py

dev: build
	python3 -m http.server --bind 127.0.0.1 --directory dist 8000

test: build
	node .github/actions/validate/test.js
	node tests/toolkit.js
	node tests/ranges.js
	python3 tests/site.py
	python3 tests/grammar.py
	python3 tests/publish.py
	@set -eu; manifest=$$(mktemp); trap 'rm -f "$$manifest"' EXIT; \
	  find dist -type f -exec sha256sum {} + | LC_ALL=C sort > "$$manifest"; \
	  python3 site/build.py; \
	  find dist -type f -exec sha256sum {} + | LC_ALL=C sort | diff - "$$manifest"

release: test
	@echo "Validated Pages artifact in dist/ for $$(sed -n '3p' DATE-VER.md)"
