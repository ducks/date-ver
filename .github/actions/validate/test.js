// Run with: node test.js
const { parseDateVer, validateDateVer, compareParsed, validateSuccessor, toDateVer, check: checkVersion } = require('./index.js');

let passed = 0;
let failed = 0;

function check(ok, desc, detail) {
  if (ok) {
    console.log(`ok   ${desc}`);
    passed++;
  } else {
    console.log(`FAIL ${desc}${detail ? `\n     ${detail}` : ''}`);
    failed++;
  }
}

const valid = [
  ['2025', 'Year only'],
  ['202511', 'Year-month'],
  ['20251116', 'Year-month-day'],
  ['2025.11.16', 'With dots'],
  ['2025-11-16', 'With hyphens'],
  ['2025/11/16', 'With slashes'],
  ['2025.11', 'Separated year-month'],
  ['20251116.1', 'With sequence number'],
  ['20251116.alpha', 'With pre-release'],
  ['20251116.alpha.1', 'With pre-release and number'],
  ['20251116-beta', 'Unseparated date, hyphen before identifier'],
  ['2025-11-16-rc-2', 'With hyphens throughout'],
  ['2025/11/15/beta/1', 'Slashes throughout'],
  ['2025.1', 'Year with sequence number'],
  ['20240229', 'Leap day'],
];
for (const [version, desc] of valid) {
  const r = validateDateVer(version);
  check(r.valid, `${desc}: "${version}"`, r.error);
}

const invalid = [
  ['2025.11-16', 'Mixed separators'],
  ['20251301', 'Invalid month (13)'],
  ['20250231', 'Invalid day (Feb 31)'],
  ['20250229', 'Not a leap year'],
  ['2025.13', 'Separated invalid month'],
  ['20251116.01', 'Leading zero in identifier'],
  ['20251116..1', 'Empty component'],
  ['20251116.', 'Trailing separator'],
  ['20251116@alpha', 'Invalid character in identifier'],
  ['202511161', 'Identifier without a separator'],
  ['2025111', 'Seven digits'],
  ['', 'Empty string'],
  ['999', 'Year too short'],
  ['v20251116', 'Prefix'],
];
for (const [version, desc] of invalid) {
  check(!validateDateVer(version).valid, `rejects ${desc}: "${version}"`);
}

// Rule 6 examples, each pair older < newer.
const ordered = [
  ['2024', '2025'],
  ['202510', '202511'],
  ['20251114', '20251115'],
  ['2025', '202501'],
  ['202501', '20250101'],
  ['20251115', '20251115.1'],
  ['20251115.1', '20251115.2'],
  ['20251115.2', '20251115.10'],
  ['20251115.alpha', '20251115.beta'],
  ['20251115.beta', '20251115'],
  ['2025.11.15', '2025.11.16'],
];
for (const [older, newer] of ordered) {
  const a = parseDateVer(older);
  const b = parseDateVer(newer);
  check(compareParsed(a, b) === -1 && compareParsed(b, a) === 1, `${older} < ${newer}`);
}
check(compareParsed(parseDateVer('2025.11.15'), parseDateVer('20251115')) === 0, '2025.11.15 and 20251115 are the same date');

// The `previous` input: rules 2, 6 and 7 across releases.
const successors = [
  ['20251115', '20251116', true, 'Next day'],
  ['20251115', '20251115.1', true, 'Same-day sequence'],
  ['2024', '202505', true, 'Finer granularity'],
  ['202505', '20250601', true, 'Finer again'],
  ['20250601', '202512', false, 'Coarser granularity (rule 7)'],
  ['20251115', '2025.11.16', false, 'Form changed (rule 2)'],
  ['2025-11-15', '2025.11.16', false, 'Separator changed (rule 2)'],
  ['20251116', '20251115', false, 'Older'],
  ['20251115', '20251115', false, 'Same version'],
  ['20251115', '20251115.rc.1', false, 'Pre-release after its release'],
];
for (const [previous, version, expected, desc] of successors) {
  const r = validateSuccessor(previous, version);
  check(r.valid === expected, `${desc}: ${previous} -> ${version}`, r.error);
}

// The ecosystems' forms, read back to Date-Ver.
const mapped = [
  ['semver', '20251115.0.0', '20251115'],
  ['semver', '20251115.1.0', '20251115.1'],
  ['semver', '20251115.0.0-rc.1', '20251115.rc.1'],
  ['semver', '20251115.1.0-beta.2', '20251115.1.beta.2'],
  ['go', 'v0.20251115.0', '20251115'],
  ['go', 'v0.20251115.3-rc.1', '20251115.3.rc.1'],
  ['pep440', '20251115', '20251115'],
  ['pep440', '20251115.1', '20251115.1'],
  ['pep440', '20251115rc1', '20251115.rc.1'],
  ['date-ver', '2025.11.15', '2025.11.15'],
];
for (const [ecosystem, version, expected] of mapped) {
  const r = toDateVer(version, ecosystem);
  check(r.valid && r.version === expected, `${ecosystem} ${version} is ${expected}`, JSON.stringify(r));
}
const unmapped = [
  ['semver', '20251115', 'Needs three components'],
  ['semver', '20251115.0.1', 'Patch must be 0'],
  ['semver', '2025.11.15', 'Dotted date'],
  ['go', 'v20251115.0.0', 'Major version in the module path'],
  ['pep440', '2025.11.15', 'Dotted date'],
  ['cargo', '20251115.0.0', 'Unknown ecosystem name'],
];
for (const [ecosystem, version, desc] of unmapped) {
  check(!toDateVer(version, ecosystem).valid, `rejects ${ecosystem} ${desc}: "${version}"`);
}
check(!checkVersion('20250231.0.0', '', 'semver').valid, 'semver form with an invalid date is rejected');
check(checkVersion('20251115.0.0', '20251115.0.0-rc.1', 'semver').valid, 'semver release follows its rc');
check(!checkVersion('20251115.0.0-rc.1', '20251115.0.0', 'semver').valid, 'semver rc does not follow its release');

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
