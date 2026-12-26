# DateVer - Date-Based Versioning Specification

[![DateVer](https://date-ver.com/badge.svg)](https://date-ver.com/)

Version numbers based on release dates, not semantic meaning.

## What is DateVer?

DateVer is a versioning specification that uses calendar dates instead of
semantic versioning. Instead of `1.2.3` or `2.0.0`, versions are `20251115`,
`202511`, or `2025`.

## Quick Examples

```
2025          # Released sometime in 2025
202511        # Released in November 2025
20251115      # Released on November 15, 2025
20251115.1    # Second release on November 15, 2025
20251115-beta # Beta release for November 15, 2025
```

## Why DateVer?

- **Automatic**: Version is the release date. No decisions needed.
- **Meaningful**: Users know immediately how fresh the release is.
- **Flexible**: Choose yearly, monthly, or daily granularity.
- **Simple**: No breaking change semantics to track.

## When to Use DateVer

**Good fit:**
- Applications with regular release schedules
- Operating systems and distributions (Ubuntu 24.04)
- Tools where freshness matters more than compatibility
- Internal tools and utilities

**Also works for:**

- Libraries that publish a support policy in time (deprecation and support
  windows; see the spec's Libraries and compatibility section)

**Not a good fit:**

- Libraries whose dependents rely on the version number alone to tell them
  when an upgrade is safe
- APIs where compatibility signals matter
- Projects following strict semver contracts

## Read the Spec

See [DATE-VER.md](DATE-VER.md) for the complete specification. It also maps
Date-Ver onto RubyGems, PyPI, Cargo, npm and Go versions.

## Projects Using DateVer

- [DateVer specification revisions](https://date-ver.com/spec/)
- [yaml-janitor release tag v20260406.3](https://github.com/ducks/yaml-janitor/tree/v20260406.3)

See [Using DateVer](site/using.md) for package mappings, shell and GitHub
Actions examples. [Generate or validate a version](https://date-ver.com/tools/)
or [copy a badge](https://date-ver.com/badges/). Badges are informational.

## Implementing DateVer

https://date-ver.com/regex/ includes a parser FAQ, JavaScript and Python
examples, and links to /grammar.ebnf and /grammar.abnf. The grammars cover
the generator's four separators. Apply calendar and release-history checks
separately. The numbered rules remain authoritative.

## Development

Use a full clone. Run `nix-shell`, or install Python 3.11+, the packages in
`requirements.txt`, Node 20+, GNU Make, Git and GNU coreutils. After setup,
the build and tests run offline. There are no browser libraries or npm installs.

- `make dev` builds and serves http://127.0.0.1:8000. Rebuild after edits.
- `make build` replaces the generated `dist/` tree. Only that tree is public.
- `make test` runs the Action, published fixtures, structural checks, link
  checks, snapshot hashes and a second build for byte comparison.
- `make release` prepares and validates the Pages artifact. Pushing main
  triggers the Pages workflow. The Make target neither tags nor publishes.

### Automatic toolkit releases

A push to main runs the release checks and deploys Pages. After a successful
deployment, the same workflow publishes a GitHub release for the exact
deployed commit if it is still the tip of main. The first tag each UTC day
is YYYYMMDD. Later tags append .1, .2 and so on. Runs are serialized.
Reruns skip commits that already have a daily DateVer tag, even on later
days. The release job alone gets write access to repository contents.

GitHub generates the release notes and source archives. Toolkit tags
track website changes independently of the specification revision.
To retry a failed publication, rerun the failed job in GitHub Actions.

### Specification releases

[DATE-VER.md](DATE-VER.md) is canonical. Read [the audit](AUDIT.md) before
changing behavior. Do not edit generated pages. The archive uses Git blobs
and repository dates. The two 1.0.0 pages have distinct permanent paths.
The prior HTML layout now lives in site/page.html and site/style.css.

For an approved revision, commit the new Markdown with its UTC DateVer
label first on your working branch. Add that commit to the top of history
in site/build.py and add the matching site/VERSION directory with the
structured annotations and vector inputs. The build extracts numbered rules
and package rows directly. Each input tuple gives operation, input, expected,
rule and optional explanation. Consumers should use the named fields in
[/test-vectors.json](https://date-ver.com/test-vectors.json).

Review `make build` output. Append hashes for the new dist/spec/VERSION/
files to tests/published.sha256 with `sha256sum`. Refresh only the current
schema and fixture entries when those files change. Retain all previous
snapshot hashes. Run `make release` before merging the branch.

## Contributing

Found an issue with the spec? Have suggestions? Open an issue or PR.

## License

Creative Commons - CC BY 4.0

## Dependency ranges

Run `make dev` and open http://127.0.0.1:8000/tools/ranges/ to check one
version or a list against bounds such as `>=20260601 <20260901`. The
calculator reuses the toolkit comparator, keeps unknown results explicit
and reports equally ranked matches together. Optional UTC support days
use a project policy independent of the range. This syntax is local to
the toolkit. See site/ranges.md for examples and prerelease behavior.
