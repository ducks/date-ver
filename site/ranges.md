## Reading a range

This calculator uses explicit comparisons as a toolkit convention. The
[DateVer rules](/#date-ver-specification) define version precedence.
Package managers have their own [dependency syntax and mappings](/using/).

| Expression | Meaning |
|---|---|
| `>=20260101` | That release and later versions |
| `>=20260601 <20260901` | From the June 1 final up to, but excluding, the September 1 final |
| `>20260831 <=20260831.2` | Includes sequences 1 and 2 after the bare date |
| `=2026` | Equal precedence to the year-only version |

Bounds compare **versions**. For example, `20260901.rc.1` precedes
`20260901` and can pass the second range. There is no automatic
prerelease exclusion. A year alone does not match all its months.

If one bound fails, that release is outside the range. If none fail and a
comparison is unresolved, the result is ambiguous. Equal versions share
the newest position. The calculator checks each release independently.
Check project form and release history separately.

## Support windows

For a project promising 30 days from June 1, June 30 is the last supported
day and July 1 is the first unsupported day. Enter the project's actual
policy. A version alone cannot establish support or API compatibility.
