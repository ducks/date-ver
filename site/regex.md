Use the [numbered rules](/#date-ver-specification) to decide conformance.
These implementation notes for DateVer VERSION describe the forms offered
by the [generator](/tools/generate/). The specification leaves some choices open.

## Grammar downloads

- [EBNF](/grammar.ebnf) uses W3C-style productions. Start at `version`. A question mark means optional and a star means zero or more.
- [ABNF](/grammar.abnf) expresses the same rules with ASCII character ranges. Match the entire input from `version`.
- [Reference pattern](/regex/pattern.txt) provides a shorter first pass for engines with backreferences.

Both grammars cover compact dates and four separators. The table shows where the project tools overlap.

| Separator | Example | Generator | GitHub Action |
|---|---|---|---|
| None | `20251115` | Yes | Yes |
| Dot | `2025.11.15` | Yes | Yes |
| Hyphen | `2025-11-15` | Yes | Yes |
| Slash | `2025/11/15` | Yes | Yes |
| Underscore | `2025_11_15` | Yes | No |

Rule 2 permits a consistent single character without listing an alphabet.
A failed match outside this set can mean the input needs another parser.
The browser validator accepts additional punctuation.

## Reference regex

```text
PATTERN
```

The first capture holds the separator. Each following separator must match it.
Keep the input intact, including whitespace. Use a whole-string match.

### JavaScript

```js
const pattern = new RegExp(String.raw`^PATTERN$`, 'u');
const candidate = value => pattern.test(value);
```

### Python

```python
import re

pattern = re.compile(r'PATTERN')
def candidate(value):
    return pattern.fullmatch(value) is not None
```

For engines without backreferences, split on the first separator and
check each token. Run the [fixtures](/test-vectors.json) against the
complete implementation.

## What each check catches

| Input | Regex | Grammar | Calendar and identifier checks |
|---|---|---|---|
| `2024-02-29` | Pass | Pass | Valid leap day |
| `2025-02-29` | Pass | Pass | Invalid day |
| `2025.13` | Pass | Pass | Invalid month |
| `20251115.01` | Pass | Fail | Numeric identifier has a leading zero |
| `20251115.a01` | Pass | Pass | Valid alphanumeric identifier |
| `2025/11-15` | Fail | Fail | Mixed separators |

## Implementation FAQ

### When is a number part of the date?

After a four-digit year, consume a separated two-digit month and then a
two-digit day when present. Check the calendar after choosing these fields.
Rule 5 makes `2025.11` November and `2025.1` a year with identifier 1.
The grammar calls an identifier in an available date position `shortSlot`.
It excludes exactly two numeric digits. After a compact month, `202511.12`
has identifier 12. The first token already fixed the compact date.

### What happens after sequence 9?

A daily version can go from `20251115.9` to `20251115.10`. With a yearly
base, `2025.10` means October. With a separated monthly base, `2025.11.10`
means November 10. The calculator stops at those boundaries. Consider
finer precision under rule 7 before the next release and keep the same form.

### Can I use year zero or sequence zero?

The grammar checks four year digits. The specification leaves year zero
unresolved. The toolkit reports it as unsupported and the Action accepts
years 1000 through 9999. A single `0` meets the numeric identifier syntax,
but package mappings may already use zero for the first release.

### Does every label mean a prerelease?

Rule 5 permits prereleases and metadata without reserving labels for either.
The toolkit recognizes alpha, beta and rc by convention. Rule 6 shows
alpha before beta. It gives no general ordering for other labels.
Preserve unknown identifiers and report ambiguous comparisons.

### Is a valid version always a valid next release?

Check the release history separately. Rules 2 and 7 require one project
form and forbid going back to coarser precision. For example,
`202512` is valid by itself but cannot follow `20251115`.

### What if a published release is wrong?

A practical policy is to preserve the original artifact, document the
problem and publish a correction with a new version. DateVer leaves
withdrawals, backports and artifact replacement to project policy.
