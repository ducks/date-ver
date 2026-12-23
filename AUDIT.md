# Audit of main at b2c8ae3

The [published page](https://date-ver.com/) and DATE-VER.md identify
20261220. README points to the Markdown. The hand-maintained index repeats it.
Pages uploads the checkout on main. There are no local release tags or build
step. The Nix shell lists Node and a linter. CI exercises the dependency-free
Action and its own test cases.

Rules 1–4 and 7 cover four-digit years, optional two-digit months and days,
real calendar dates, a consistent optional single character and a fixed project
form. Precision can increase. Rule 5 reserves two-digit separated month/day
positions. Additional identifiers share one delimiter, are nonempty ASCII
alphanumerics and have no leading zeros when numeric. Rule 6 compares components
left to right, then specificity. Numeric sequences advance, prereleases precede
their final, and alpha precedes beta in the example. UTC and repeated daily
releases with .1, .2 are FAQ guidance. No mandatory default format is named.

## Questions for specification review

- Which characters count as separators? The Action recognizes dot, slash and
  hyphen. Punctuation such as underscore also fits the prose. Alphanumeric
  delimiters can overlap data. Should year 0000 count? The Action rejects all
  years below 1000. Keep that legacy profile distinct from the web parser.
- How does a project identify metadata versus prereleases? No general label
  ordering, metadata precedence or sequence ceiling is specified. The Action's
  lexical and mixed-type comparisons are implementation choices. Restrict
  public comparison to clear cases. Treat alpha, beta and rc as example labels.
- Year-only and separated monthly sequences 10–99 occupy date positions.
  Never silently change period. A year alone gives no separator evidence.
  Sequence zero is syntactically possible but may collapse into a package
  mapping's first release. Package managers can also normalize zeros.
- Two different texts carried 1.0.0. Keep both by commit. Dates are repository
  dates, since deployment timestamps are unavailable.

No matching gem was present locally or found under datever or date-ver on
RubyGems. Verify RubyGems behavior with Gem::Version directly. The independent
[StuxGroup project](https://github.com/StuxGroup/DateVersioning) offers multiple
downloads, utilities and badge links. Its grammar is unrelated to this build.

## Implementation plan

Generate badges, derive downloads from Markdown, test fixtures against shared
Action code, add local forms and Git snapshots, then comparison, release
guidance, discovery and evidence-based adoption links. Gate Pages on an offline
build and checks. Keep the current Markdown byte-identical.

## Implementation FAQ and grammar review

The generator subset in site/grammar.py is informative. The two grammar
downloads share productions. They constrain numeric padding and reserve
two-digit date fields while leaving calendar checks to the parser. See
site/regex.md for examples and release recovery guidance. This adds no
requirements on other implementations.

Before expanding the normative rules, decide whether to define release
immutability, withdrawals, backports and the event that determines a
release date. Existing FAQ guidance on UTC does not distinguish build time
from publication time. Keep those choices in project policy for now.
