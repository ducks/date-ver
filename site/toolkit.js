'use strict';

const core = typeof module === 'undefined'
  ? { parseDateVer, compareParsed } : require('../.github/actions/validate/core');

const units = ['year', 'month', 'day'];
const numeric = value => /^\d+$/.test(value);
const stages = ['alpha', 'beta', 'rc'];

function inspect(input) {
  const parsed = core.parseDateVer(input, true);
  if (/^0000/.test(input) || /\s/u.test(input) ||
      /^\d{4}(?:\d{2}){0,2}[a-zA-Z]/.test(input)) {
    return { status: 'unsupported', error: 'Year zero, whitespace or a possible letter delimiter is outside the toolkit profile.' };
  }
  if (!parsed.valid) return { status: 'invalid', error: parsed.error };
  const { identifiers, form, granularity } = parsed;
  const ids = identifiers.slice();
  const sequence = numeric(ids[0]) ? ids.shift() : '';
  const pre = stages.includes(ids[0]) && (ids.length === 1 ||
    (ids.length === 2 && numeric(ids[1]))) ? ids.join('.') : '';
  return { ...parsed, input, status: 'valid', sequence, pre,
    unknown: !!ids.length && !pre,
    delimiter: input.match(/[^A-Za-z0-9]/u)?.[0] || '.',
    format: ['YYYY', 'MM', 'DD'].slice(0, granularity).join(form) };
}

function generate(iso, precision, form, sequence = '', pre = '', delimiter = '.') {
  const full = inspect(iso);
  if (!full.valid || full.granularity !== 3 || full.form !== '-' || full.identifiers.length)
    throw Error('Choose a valid four-digit calendar date.');
  const base = iso.split('-').slice(0, precision).join(form);
  const ids = sequence ? [sequence] : [];
  if (sequence && !numeric(sequence)) throw Error('Use a numeric sequence.');
  if (pre) {
    if (!/^[A-Za-z0-9]+(\.[A-Za-z0-9]+)*$/.test(pre) || numeric(pre.split('.')[0]))
      throw Error('Use a label such as rc.1. A number alone looks like a sequence.');
    ids.push(...pre.split('.'));
  }
  const result = inspect([base, ...ids].join(form || delimiter));
  if (sequence.length === 2 && (precision === 1 || (precision === 2 && form)))
    throw Error('Rule 5 reserves that two-digit position for the month or day. Choose a finer release policy.');
  if (!result.valid) throw Error(result.error);
  return result.input;
}

// Return the documented spelling only. Absence of a mapping says nothing
// about what a package manager might accept outside this profile.
function mapping(v, target) {
  if (target === 'DateVer') return v.input;
  if (['Git', 'GitHub', 'OCI', 'Nix'].includes(target)) {
    if (target === 'OCI' && (v.input.length > 128 || /[^\w.-]/.test(v.input))) return null;
    if (target === 'Nix' && /[^\w.-]/.test(v.input)) return null;
    if (['Git', 'GitHub'].includes(target) && /[^\w./-]/.test(v.input)) return null;
    return v.input;
  }
  if (v.unknown || v.sequence === '0' || v.date[0] < 1000) return null;
  const date = v.date.map((n, i) => String(n).padStart(i ? 2 : 4, '0')).join('');
  const seq = v.sequence ? '.' + v.sequence : '';
  if (target === 'RubyGems') return date + seq + (v.pre ? '.' + v.pre : '');
  if (v.granularity !== 3) return null;
  if (target === 'PyPI') {
    const [label, number] = v.pre.split('.');
    if (label && !number) return null;
    return date + seq + (label ? ({alpha:'a', beta:'b', rc:'rc'}[label] + number) : '');
  }
  const n = v.sequence || '0';
  if (target === 'Cargo' && BigInt(n) > 18446744073709551615n) return null;
  if (target === 'npm' && (!Number.isSafeInteger(Number(n)) || v.input.length + 4 > 256)) return null;
  const base = target === 'Go' ? 'v0.' + date + '.' + n : date + '.' + n + '.0';
  return base + (v.pre ? '-' + v.pre : '');
}

function compare(left, right) {
  const a = inspect(left), b = inspect(right);
  if (!a.valid || !b.valid) throw Error(a.error || b.error);
  const order = core.compareParsed(a, b);
  if (a.date.join() !== b.date.join()) {
    if (a.granularity !== b.granularity) {
      const shorter = a.granularity < b.granularity ? a : b;
      const longer = shorter === a ? b : a;
      if (shorter.date.every((x,i) => longer.date[i] === x)) {
        if (shorter.identifiers.length) return [null, 'An identifier and a finer date occupy the same position.'];
        return [order, 'The finer date comes later within the same period (rule 6).'];
      }
    }
    return [order, 'The first differing calendar component decides (rule 6).'];
  }
  if (!order) return [0, 'The date and identifiers match. Check project form separately (rule 2).'];
  if (a.unknown || b.unknown) return [null, 'The role or precedence of this identifier is unspecified.'];
  if (a.sequence !== b.sequence) {
    if ((!a.sequence && a.pre) || (!b.sequence && b.pre))
      return [null, 'A sequence and a prerelease label occupy the same position.'];
    return [order, 'Numeric sequences advance within the period (rule 6).'];
  }
  if (!a.pre || !b.pre) return [order, 'A prerelease precedes its final release (rule 5).'];
  const [x, y] = [a, b].map(v => v.pre.split('.')[0]);
  if (x === y) return [order, 'The numeric prerelease sequence decides (rule 6).'];
  if ([x,y].includes('rc')) return [null, 'No relative rank for rc is specified.'];
  return [order, 'Rule 6 places alpha before beta.'];
}

function nextVersion(input, iso, policy) {
  const v = inspect(input);
  if (!v.valid) throw Error(v.error);
  const build = (seq, pre) => generate(iso, v.granularity, v.form, seq, pre, v.delimiter);
  const base = build('', '');
  const date = input.split(v.delimiter).slice(0, v.form ? v.granularity : 1).join(v.form);
  if (base < date) throw Error('The target period is earlier.');
  if (base > date) return base;
  if (v.unknown) throw Error('Unknown identifier role. Choose the next release manually.');
  if (policy === 'wait') throw Error('Choose a later period under this policy.');
  if (policy === 'preview') {
    if (!v.pre) throw Error('A preview of this release would precede the final.');
    const [stage, n = '0'] = v.pre.split('.');
    return build(v.sequence, stage + '.' + (BigInt(n) + 1n));
  }
  return v.pre ? build(v.sequence, '') : build(String(BigInt(v.sequence || 0) + 1n), '');
}

if (typeof module !== 'undefined') module.exports = { inspect, generate, mapping, compare, nextVersion };
