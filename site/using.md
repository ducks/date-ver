Start with the [generator](/tools/generate/). Pick one date form and a UTC release schedule. Keep a changelog and document your support window. For this example, the first release is `20251115`, the next is `20251115.1`, and a preview of the first was `20251115.rc.1`.

## Native versions and mappings

Use the [specification table](/#package-ecosystems) for package spellings. A mapping can use syntax that fails native validation. Compare published versions with the target package manager too.

- [RubyGems](https://guides.rubygems.org/specification-reference/#version) accepts `spec.version = "20251115.1"` and `20251115.rc.1`. Hyphens introduce prerelease segments. Slashes fail. A trailing zero can compare equal to the bare release.
- [Cargo](https://doc.rust-lang.org/cargo/reference/manifest.html#the-version-field) uses `version = "20251115.1.0"` under `[package]`. The middle number counts repeats from zero.
- [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#version) uses `"version": "20251115.1.0"` in package.json. For either SemVer target use `20251115.0.0-rc.1` for the preview. A caret range stays on one day. Choose dependency bounds based on your support policy.
- [PyPI](https://packaging.python.org/en/latest/specifications/version-specifiers/) accepts `version = "20251115.1"` in pyproject.toml. Publish the preview as `20251115rc1`. PEP 440 normalizes numeric padding and compares release tuples with zero padding. Avoid treating `.0` as a distinct repeat.
- [Go modules](https://go.dev/ref/mod#versions) can tag `v0.20251115.1` for a root module on a v0 path. Use `v0.20251115.0-rc.1` for the preview. Major versions from v2 generally require a matching path suffix. v0 also signals an unstable API.
- [Git tags](https://git-scm.com/docs/git-check-ref-format) can use `20251115.1` directly. A slash creates a path component. A leading v is a tag convention outside native DateVer.
- [GitHub Releases](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases) attach notes to a Git tag. Select the existing `20251115.rc.1` tag and explicitly mark the release as a prerelease.
- [OCI tags](https://github.com/opencontainers/distribution-spec/blob/main/spec.md#pulling-manifests) can use `example/app:20251115.1`. Tags allow up to 128 ASCII letters, digits, underscores, periods and hyphens, starting with a letter, digit or underscore. Slashes belong in the repository path.
- [Nixpkgs](https://nixos.org/manual/nixpkgs/stable/) derivations can set `pname = "example";` and `version = "20251115.1";` separately. Keep the upstream tag prefix in the fetcher. Check ordering with `nix eval --expr 'builtins.compareVersions "20251115" "20251115.1"'` before relying on it.

## Automate a release

Run this POSIX shell example from a DateVer checkout with Node installed. It checks the UTC candidate and creates a local annotated tag. Set PREVIOUS to your last version and SEQUENCE to a repeat number if needed. Review the tag before pushing.

```sh
set -eu
version="$(date -u +%Y%m%d)${SEQUENCE:+.$SEQUENCE}"
INPUT_VERSION="$version" INPUT_PREVIOUS="${PREVIOUS:-}" node .github/actions/validate/index.js
git check-ref-format "refs/tags/$version"
git tag -a "$version" -m "Release $version"
```

For GitHub Actions, gate the publishing job on validation of an unprefixed tag. The example pins the validator to the reviewed revision. Set the optional previous input from your release record to check history. Use the ecosystem input for mapped tags.

```yaml
name: Check release
on:
  push:
    tags: ['*']
permissions:
  contents: read
jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: ducks/date-ver/.github/actions/validate@b2c8ae30e2ae6eb6d097cd8939a7320aa7309a06
        with:
          version: ${{ github.ref_name }}
          ecosystem: date-ver
```

The [Action](https://github.com/ducks/date-ver/tree/main/.github/actions/validate) supports date-ver, semver, go and pep440. Its native parser accepts dots, hyphens and slashes and years 1000–9999. Its label ordering is an implementation choice. For other inputs, review the [rules](/#date-ver-specification) and [fixtures](/test-vectors.json).

## DateVer in the wild

DateVer itself publishes [dated revisions](/spec/). The repository also identifies [yaml-janitor](https://github.com/ducks/yaml-janitor/tree/v20260406.3) as a user. Its tag `v20260406.3` wraps the native version `20260406.3`.

Suggest a project with a public release and a link documenting its policy. Label proposed integrations separately. Articles and third-party implementations are welcome as resources. A [badge](/badges/) alone does not establish adoption.
