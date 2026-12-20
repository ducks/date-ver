// Validates Date-Ver versions (DATE-VER.md). No dependencies: a JavaScript
// action runs from the checked-in files, without an npm install.

const SEPARATORS = /[.\-\/]/;

/**
 * Parses a Date-Ver version.
 * @param {string} version
 * @returns {{valid: true, form: string, granularity: number, date: number[], identifiers: string[]} | {valid: false, error: string}}
 */
function parseDateVer(version) {
  if (!version || typeof version !== 'string') {
    return { valid: false, error: 'Version must be a non-empty string' };
  }

  const separatorMatch = version.match(SEPARATORS);
  const separator = separatorMatch ? separatorMatch[0] : null;
  if (separator && !version.match(/[.\-\/]/g).every(s => s === separator)) {
    return { valid: false, error: 'Mixed separators detected. Use one separator consistently throughout the version.' };
  }
  const tokens = separator ? version.split(separator) : [version];
  if (tokens.some(t => t === '')) {
    return { valid: false, error: 'Empty components detected. Identifiers must not be empty.' };
  }

  // The date: YYYY, YYYYMM or YYYYMMDD in the first token, or YYYY[sep]MM[sep]DD.
  let date;
  let form;
  let rest;
  if (/^\d{4}$/.test(tokens[0])) {
    date = [tokens[0]];
    let i = 1;
    while (i < tokens.length && date.length < 3 && /^\d{2}$/.test(tokens[i])) {
      date.push(tokens[i]);
      i++;
    }
    form = date.length > 1 ? separator : '';
    rest = tokens.slice(i);
  } else if (/^\d{6}$|^\d{8}$/.test(tokens[0])) {
    const d = tokens[0];
    date = d.length === 6 ? [d.slice(0, 4), d.slice(4, 6)] : [d.slice(0, 4), d.slice(4, 6), d.slice(6, 8)];
    form = '';
    rest = tokens.slice(1);
  } else if (/^\d+$/.test(tokens[0])) {
    return { valid: false, error: 'Date must be YYYY (4 digits), YYYYMM (6 digits), or YYYYMMDD (8 digits), and identifiers must be separated from it' };
  } else {
    return { valid: false, error: 'Version must start with a date (YYYY, YYYYMM, or YYYYMMDD)' };
  }

  const [year, month, day] = date.map(n => parseInt(n, 10));
  if (year < 1000) {
    return { valid: false, error: 'Year must be between 1000 and 9999' };
  }
  if (month !== undefined && (month < 1 || month > 12)) {
    return { valid: false, error: `Invalid month: ${month}. Month must be between 01 and 12.` };
  }
  if (day !== undefined) {
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    if (day < 1 || day > daysInMonth) {
      return { valid: false, error: `Invalid day: ${day}. ${year}-${String(month).padStart(2, '0')} has ${daysInMonth} days.` };
    }
  }

  for (const id of rest) {
    if (!/^[A-Za-z0-9]+$/.test(id)) {
      return { valid: false, error: `Identifier "${id}" must be ASCII alphanumerics [0-9A-Za-z] only.` };
    }
    if (/^\d+$/.test(id) && id.length > 1 && id.startsWith('0')) {
      return { valid: false, error: `Numeric identifier ${id} has leading zeros. Numeric identifiers must not contain leading zeros.` };
    }
  }

  return {
    valid: true,
    form,
    granularity: date.length,
    date: [year, month, day].filter(n => n !== undefined),
    identifiers: rest,
  };
}

/**
 * Validates a Date-Ver version string.
 * @param {string} version
 * @returns {{valid: boolean, error?: string}}
 */
function validateDateVer(version) {
  const parsed = parseDateVer(version);
  return parsed.valid ? { valid: true } : { valid: false, error: parsed.error };
}

const isNumeric = id => /^\d+$/.test(id);

/**
 * Compares two parsed versions by rule 6: -1, 0 or 1.
 */
function compareParsed(a, b) {
  for (let i = 0; i < 3; i++) {
    const x = a.date[i];
    const y = b.date[i];
    if (x === undefined && y === undefined) break;
    // A more specific version is newer within the same period.
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    if (x !== y) return x < y ? -1 : 1;
  }
  const n = Math.max(a.identifiers.length, b.identifiers.length);
  for (let i = 0; i < n; i++) {
    const x = a.identifiers[i];
    const y = b.identifiers[i];
    if (x === y) continue;
    // An extra sequence number is newer (20251115 < 20251115.1); an extra
    // pre-release identifier is older (20251115.alpha < 20251115).
    if (x === undefined) return isNumeric(y) ? -1 : 1;
    if (y === undefined) return isNumeric(x) ? 1 : -1;
    if (isNumeric(x) && isNumeric(y)) return parseInt(x, 10) < parseInt(y, 10) ? -1 : 1;
    if (isNumeric(x) !== isNumeric(y)) return isNumeric(x) ? -1 : 1;
    return x < y ? -1 : 1;
  }
  return 0;
}

/**
 * Checks that `version` may follow `previous`: the same form (rule 2), no
 * coarser granularity (rule 7), and newer (rule 6).
 * @returns {{valid: boolean, error?: string}}
 */
function validateSuccessor(previous, version) {
  const prev = parseDateVer(previous);
  if (!prev.valid) return { valid: false, error: `Previous version ${previous} is not valid Date-Ver: ${prev.error}` };
  const next = parseDateVer(version);
  if (!next.valid) return { valid: false, error: next.error };
  if (prev.form !== next.form) {
    const describe = f => (f ? `"${f}" between date components` : 'no separator in the date');
    return { valid: false, error: `Form changed from ${describe(prev.form)} to ${describe(next.form)}. Every release must use the same form (rule 2).` };
  }
  if (next.granularity < prev.granularity) {
    return { valid: false, error: 'Granularity got coarser. A project may move to a finer granularity but not back (rule 7).' };
  }
  if (compareParsed(next, prev) <= 0) {
    return { valid: false, error: `${version} is not newer than ${previous}.` };
  }
  return { valid: true };
}

// The package ecosystems' forms (DATE-VER.md, Package ecosystems), each read
// back to the Date-Ver version it maps: a sequence of 0 is the day's first
// release (20251115.0.0 is 20251115), and a pre-release follows the date and
// sequence (20251115.1.0-rc.1 is 20251115.1.rc.1).
const ECOSYSTEMS = {
  semver: /^(\d{8})\.(0|[1-9]\d*)\.0(?:-([0-9A-Za-z]+(?:\.[0-9A-Za-z]+)*))?$/,
  go: /^v0\.(\d{8})\.(0|[1-9]\d*)(?:-([0-9A-Za-z]+(?:\.[0-9A-Za-z]+)*))?$/,
  pep440: /^(\d{8})(?:\.(0|[1-9]\d*))?(?:(a|b|rc)(0|[1-9]\d*))?$/,
};

/**
 * Reads an ecosystem's form back to its Date-Ver version.
 * @param {string} version
 * @param {string} ecosystem - 'date-ver' (as written), 'semver' (Cargo, npm), 'go' or 'pep440'
 * @returns {{valid: true, version: string} | {valid: false, error: string}}
 */
function toDateVer(version, ecosystem) {
  if (!ecosystem || ecosystem === 'date-ver') return { valid: true, version };
  const pattern = ECOSYSTEMS[ecosystem];
  if (!pattern) {
    return { valid: false, error: `Unknown ecosystem "${ecosystem}". Use date-ver, semver, go or pep440.` };
  }
  const m = (version || '').match(pattern);
  if (!m) {
    const expected = { semver: 'YYYYMMDD.N.0[-pre]', go: 'v0.YYYYMMDD.N[-pre]', pep440: 'YYYYMMDD[.N][a|b|rcN]' }[ecosystem];
    return { valid: false, error: `Not a ${ecosystem} Date-Ver form (${expected}).` };
  }
  const [, date, sequence, pre, preNumber] = m;
  const parts = [date];
  if (sequence && sequence !== '0') parts.push(sequence);
  if (ecosystem === 'pep440') {
    if (pre) parts.push(pre, preNumber);
  } else if (pre) {
    parts.push(...pre.split('.'));
  }
  return { valid: true, version: parts.join('.') };
}

// GitHub's workflow command escaping for messages.
const escape = s => String(s).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');

function check(version, previous, ecosystem) {
  const mapped = toDateVer(version, ecosystem);
  if (!mapped.valid) return mapped;
  if (mapped.version !== version) console.log(`As Date-Ver: ${mapped.version}`);
  const result = validateDateVer(mapped.version);
  if (!result.valid || !previous) return result;
  const mappedPrevious = toDateVer(previous, ecosystem);
  if (!mappedPrevious.valid) {
    return { valid: false, error: `Previous version ${previous}: ${mappedPrevious.error}` };
  }
  console.log(`Checking it may follow: ${previous}`);
  return validateSuccessor(mappedPrevious.version, mapped.version);
}

function run() {
  const version = (process.env.INPUT_VERSION || '').trim();
  const previous = (process.env.INPUT_PREVIOUS || '').trim();
  const ecosystem = (process.env.INPUT_ECOSYSTEM || 'date-ver').trim();
  console.log(`Validating version: ${version}`);
  const result = check(version, previous, ecosystem);
  if (result.valid) {
    console.log(`${version} is a valid Date-Ver version`);
  } else {
    console.log(`::error::${escape(`${version} is not valid Date-Ver: ${result.error}`)}`);
    process.exitCode = 1;
  }
}

module.exports = { parseDateVer, validateDateVer, compareParsed, validateSuccessor, toDateVer, check };

if (require.main === module) {
  run();
}
