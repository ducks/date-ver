# Date Versioning Specification (Date-Ver)

Date-Ver 20261220

## Summary

Given a version number YEAR, YEAR-MONTH, or YEAR-MONTH-DAY, represent the date when the version was released. Date-Ver uses calendar dates instead of semantic meaning to identify software releases.

## Introduction

In the world of software management, version numbers communicate release ordering and compatibility. Semantic Versioning (SemVer) uses MAJOR.MINOR.PATCH to signal breaking changes and feature additions. Date Versioning (Date-Ver) takes a different approach: version numbers represent when the release happened, not what changed.

Date-Ver is ideal for:
- Projects with time-based release schedules
- Applications where "what changed" matters less than "when it was released"
- Systems where users care about freshness over compatibility
- Libraries that state their compatibility as a support window in time (see [Libraries and compatibility](#libraries-and-compatibility))
- Projects that want automatic, meaningful version numbers

A Date-Ver version number takes the form YYYYMMDD, YYYYMM, or YYYY, allowing projects to choose their preferred granularity.

## Date-Ver Specification

The key words "MUST", "MUST NOT", "REQUIRED", "SHALL", "SHALL NOT", "SHOULD", "SHOULD NOT", "RECOMMENDED", "MAY", and "OPTIONAL" in this document are to be interpreted as described in RFC 2119.

1. A Date-Ver version MUST take the form YYYY, YYYYMM, or YYYYMMDD where YYYY is a four-digit year, MM is a two-digit month (01-12), and DD is a two-digit day (01-31). Each component MUST be zero-padded to its full width.

2. Components MAY be separated by a single character separator. If a separator is used, the same separator MUST be used consistently throughout the version. Valid examples: 20251115, 2025.11.15, 2025-11-15, 2025/11/15. Invalid: 2025.11-15 (mixed separators). Versions with different separators denote the same date: 20251115, 2025.11.15 and 2025-11-15 are all November 15, 2025. A project MUST use the same form (the same separator, or none) for every release, because tools that compare versions treat the forms as different numbers: to RubyGems, 2025.11.16 sorts before 20251115.

3. A version using year-only format (YYYY) represents any release in that year. A version using year-month format (YYYYMM) represents any release in that month. A version using year-month-day format (YYYYMMDD) represents a release on that specific day.

4. Versions MUST represent valid dates. Invalid dates like 20251301 (month 13) or 20250231 (February 31) are forbidden.

5. Additional identifiers MAY be appended to the date. They MUST be separated from the date and from each other by a separator: the date's own separator if it has one; if it has none, any one separator, used consistently. Identifiers can be sequence numbers, pre-release identifiers, or build metadata. Examples: 20251115.1, 20251115.alpha.1, 2025-11-15-rc-2, 2025/11/15/beta/1. Invalid: 202511151 (no separator before the identifier). When the date is separated, a two-digit number after the year is its month and a two-digit number after the month is its day: 2025.11 is November 2025, not release 11 of 2025. Each identifier MUST comprise only ASCII alphanumerics [0-9A-Za-z] and MUST NOT be empty. Numeric identifiers MUST NOT contain leading zeros. Pre-release identifiers have lower precedence than versions without them.

6. Precedence is determined by comparing each component from left to right. More specific versions (with more components) have higher precedence than less specific versions within the same time period. Examples:
   - 2024 < 2025
   - 202510 < 202511
   - 20251114 < 20251115
   - 2025 < 202501 < 20250101
   - 20251115 < 20251115.1 < 20251115.2
   - 20251115.alpha < 20251115.beta < 20251115

7. A project MAY move to a finer granularity between releases (YYYY to YYYYMM to YYYYMMDD) but MUST NOT move back to a coarser one. This is valid: 2024 → 202505 → 20250601. This is not: 20250601 → 202512. Tools that compare versions as numbers see 202512 as smaller than 20250601, so a coarser version after a finer one sorts as older even when it is newer.

## Package ecosystems

Most package managers have their own version grammar, and a published version has to satisfy it. Where an ecosystem cannot hold a Date-Ver version as written, use the mapping below. The mapped version is still the release date first.

| Ecosystem | Use | Pre-release | Avoid |
|---|---|---|---|
| RubyGems | `20251115`, `20251115.1`, or `2025.11.15` | `20251115.rc.1` | hyphens (`2025-11-15` becomes the pre-release `2025.pre.11.pre.15`), slashes (rejected) |
| PyPI (PEP 440) | `20251115`, `20251115.1` | `20251115rc1` (`20251115.rc.1` is normalized to this) | dotted dates (`2025.01.05` is normalized to `2025.1.5`), hyphens and slashes (rejected) |
| Cargo, npm (SemVer) | `YYYYMMDD.N.0`: `20251115.0.0`, then `20251115.1.0` for a second release that day | `20251115.0.0-rc.1` | `20251115` (needs three components), zero-padded dotted dates (`2025.01.05` is rejected) |
| Go modules | `v0.YYYYMMDD.N`: `v0.20251115.0` | `v0.20251115.0-rc.1` | `v20251115.0.0`: a major version of 2 or more must also appear in the module path (`/v20251115`), so every release would be a new module |

SemVer ecosystems read `YYYYMMDD.N.0` as a major version per day. Their default range (`^20251115.0.0`) then matches only that day's releases, so dependents SHOULD declare a lower bound instead (`>=20251115.0.0`), as described below. Mapped versions follow the ecosystem's grammar rather than rule 5 (20251115.0.0-rc.1 uses two separators), and each reads back to the Date-Ver version it stands for: 20251115.1.0 is 20251115.1, 20251115.0.0-rc.1 is 20251115.rc.1.

## Libraries and compatibility

A Date-Ver version does not say whether a release breaks compatibility. A library using Date-Ver SHOULD say it in time instead, with a published support policy:

- **Deprecation window.** Anything removed or changed incompatibly is first deprecated in a release, and the change ships no sooner than a stated period after it (for example, 6 months).
- **Support window.** Releases from a stated period are supported (for example, the last 12 months), so users can read from the version alone whether theirs still is.
- **Changelog.** Each release lists its deprecations and the removals that came due.

Dependents then constrain by date: a lower bound at the oldest release with the features they need (`>= 20251115`), and, if they want to avoid removals, an upper bound at the end of the deprecation window they rely on.

## Why Use Date-Ver?

**Automatic versioning**: The version number is the release date. No decisions needed.

**Time-based releases**: Projects that ship on schedules (monthly, quarterly, yearly) get meaningful version numbers automatically.

**No breaking change anxiety**: Version numbers don't signal compatibility, reducing pressure to avoid major version bumps.

**Clear freshness**: Users instantly know how old a release is, and with a support policy, whether it is still supported.

## FAQ

### How do I handle timezone differences?

Use UTC for determining the date. Document this in your project.

### What if I release twice on the same day?

Use sequence numbers: 20251115.1, 20251115.2. In SemVer ecosystems: 20251115.0.0, 20251115.1.0.

### Can I mix granularities?

You can move to a finer one: 2024, then 202505, then 20250601. More specific versions are always considered newer within the same period. Once you are on a finer granularity, stay on it (rule 7).

### What about pre-releases?

Append identifiers using your chosen separator: 20251115.alpha.1, 2025-11-15-rc-2. Check the [ecosystem table](#package-ecosystems) for the form your package manager accepts.

### Should I use Date-Ver or SemVer?

Use SemVer if your dependents rely on the version number itself to tell them when an upgrade is safe.
Use Date-Ver if you care about release timing (applications, utilities, distributions), or for a library that publishes a support policy in time.

### Does Date-Ver work with existing tools?

Yes, within the rules above. Tools compare versions component by component as numbers, not as strings. A project that keeps one form (rule 2) and never moves to a coarser granularity (rule 7) sorts in release order everywhere. For package managers with their own grammar, see [Package ecosystems](#package-ecosystems).

## About

Date-Ver specification authored by Jake Goldsborough.

Inspired by Semantic Versioning and Calendar Versioning.

## License

Creative Commons - CC BY 4.0
https://creativecommons.org/licenses/by/4.0/
