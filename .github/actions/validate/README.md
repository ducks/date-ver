# Date-Ver Validate Action

A GitHub Action that validates version strings against the [Date-Ver specification](https://date-ver.com/).

## Usage

Add this to your workflow file (e.g., `.github/workflows/validate-version.yml`):

```yaml
name: Validate Version
on: [push, pull_request]

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Validate Date-Ver
        uses: ducks/date-ver/.github/actions/validate@main
        with:
          version: '20251116'
```

The action has no dependencies, so it runs from the repository as checked in.

## Inputs

### `version` (required)

The version string to validate. Can be in any of these formats:

- `20251116` (no separator)
- `2025.11.16` (dots)
- `2025-11-16` (hyphens)
- `2025/11/16` (slashes)
- `20251116.alpha.1` (with identifiers)
- `2025-11-16-rc-2` (pre-release)

### `previous` (optional)

The previous release. When given, the version must also be allowed to
follow it: the same form (rule 2: `20251115` cannot be followed by
`2025.11.16`), no coarser granularity (rule 7: `20250601` cannot be followed
by `202512`), and newer.

### `ecosystem` (optional, default `date-ver`)

The form the versions are written in, from the spec's
[package ecosystems](https://date-ver.com/#package-ecosystems) table. Each
form is read back to its Date-Ver version before it is checked:

- `date-ver`: as written
- `semver` (Cargo, npm): `YYYYMMDD.N.0[-pre]`, so `20251115.1.0` is
  `20251115.1` and `20251115.0.0-rc.1` is `20251115.rc.1`
- `go`: `v0.YYYYMMDD.N[-pre]`
- `pep440`: `YYYYMMDD[.N][a|b|rcN]`, so `20251115rc1` is `20251115.rc.1`

## Examples

### Validate a hardcoded version

```yaml
- uses: ducks/date-ver/.github/actions/validate@main
  with:
    version: '20251116'
```

### Read version from a file

```yaml
- name: Read version
  id: version
  run: echo "value=$(cat VERSION)" >> $GITHUB_OUTPUT

- uses: ducks/date-ver/.github/actions/validate@main
  with:
    version: ${{ steps.version.outputs.value }}
```

### Validate package.json version

```yaml
- name: Read package.json version
  id: package
  run: echo "version=$(node -p "require('./package.json').version")" >> $GITHUB_OUTPUT

- uses: ducks/date-ver/.github/actions/validate@main
  with:
    version: ${{ steps.package.outputs.version }}
    ecosystem: semver
```

### Check a release against the last tag

```yaml
- uses: actions/checkout@v4
  with:
    fetch-depth: 0

- name: Last tag
  id: last
  run: echo "tag=$(git describe --tags --abbrev=0 HEAD^ 2>/dev/null)" >> $GITHUB_OUTPUT

- uses: ducks/date-ver/.github/actions/validate@main
  with:
    version: ${{ github.ref_name }}
    previous: ${{ steps.last.outputs.tag }}
```

## What it validates

- Identifiers separated from the date (`202511161` is not valid)
- With `previous`: the same form, no coarser granularity, newer

- Date format (YYYY, YYYYMM, or YYYYMMDD)
- Valid calendar dates (no Feb 31, no month 13, etc.)
- Consistent separator usage (no mixing dots and hyphens)
- Alphanumeric identifiers only
- No empty components
- No leading zeros in numeric identifiers

## License

CC BY 4.0
