// Validates Date-Ver versions (DATE-VER.md). No dependencies: a JavaScript
// action runs from the checked-in files, without an npm install.

const SEPARATORS = /[.\-\/]/;

/**
 * Parses a Date-Ver version.
 * @param {string} version
 * @returns {{valid: true, form: string, granularity: number, date: number[], identifiers: string[]} | {valid: false, error: string}}
 */
function parseDateVer(version, toolkit = false) {
  if (!version || typeof version !== 'string') {
    return { valid: false, error: 'Version must be a non-empty string' };
  }

  const separatorMatch = version.match(toolkit ? /[^A-Za-z0-9]/u : SEPARATORS);
  const separator = separatorMatch ? separatorMatch[0] : null;
  if (separator && !version.match(toolkit ? /[^A-Za-z0-9]/gu : /[.\-\/]/g).every(s => s === separator)) {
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
  if (!toolkit && year < 1000) {
    return { valid: false, error: 'Year must be between 1000 and 9999' };
  }
  if (month !== undefined && (month < 1 || month > 12)) {
    return { valid: false, error: `Invalid month: ${month}. Month must be between 01 and 12.` };
  }
  if (day !== undefined) {
    const daysInMonth = new Date(Date.UTC(year + 400, month, 0)).getUTCDate();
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
    if (isNumeric(x) && isNumeric(y)) return (x.length === y.length ? x < y : x.length < y.length) ? -1 : 1;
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

if (typeof module !== "undefined") module.exports = { parseDateVer, validateDateVer, compareParsed, validateSuccessor };
