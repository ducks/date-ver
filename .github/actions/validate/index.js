const { parseDateVer, validateDateVer, compareParsed, validateSuccessor } = require('./core');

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
