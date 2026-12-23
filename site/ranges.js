'use strict';

const versions = typeof module === 'undefined' ? { inspect, compare } : require('./toolkit');
const operators = {
  '<': n => n < 0,
  '<=': n => n <= 0,
  '=': n => n === 0,
  '>=': n => n >= 0,
  '>': n => n > 0,
};

function parseRange(expression) {
  if (!expression.trim()) throw Error('Enter at least one comparison.');
  return expression.trim().split(/\s+/).map(term => {
    const match = /^(<=|>=|=|<|>)(.+)$/.exec(term);
    if (!match) throw Error('Use an operator directly before each version, for example >=20260101 <20270101.');
    const [, op, bound] = match;
    const parsed = versions.inspect(bound);
    if (!parsed.valid) throw Error('Check ' + term + ' — ' + parsed.error);
    return { term, bound, matches: operators[op] };
  });
}

function checkRange(value, bounds) {
  const parsed = versions.inspect(value);
  if (!parsed.valid) return { value, status: parsed.status, reason: parsed.error };
  let uncertain;
  for (const { term, bound, matches } of bounds) {
    const [order, reason] = versions.compare(value, bound);
    if (order === null) uncertain = term + ' — ' + reason;
    else if (!matches(order)) return { value, status: 'outside', reason: term + ' — ' + reason };
  }
  return uncertain ? { value, status: 'ambiguous', reason: uncertain } :
    { value, status: 'matches', reason: 'Meets every bound.' };
}

// A partial order cannot safely be passed to Array.sort. Verify the proposed
// maximum against every possible match, including unresolved candidates.
function newestMatch(rows) {
  const matches = rows.filter(row => row.status === 'matches');
  if (!matches.length) return rows.some(row => row.status === 'ambiguous') ? null : [];
  let best = matches[0].value;
  for (const { value } of matches) {
    if (versions.compare(value, best)[0] === 1) best = value;
  }
  const tied = new Set();
  for (const { value, status } of rows) {
    if (status !== 'matches' && status !== 'ambiguous') continue;
    const [order] = versions.compare(value, best);
    if (order === null || order > 0) return null;
    if (status === 'matches' && order === 0) tied.add(value);
  }
  return [...tied];
}

// Optional project policy, counted in UTC calendar days including release day.
function support(value, days, asOf) {
  const v = versions.inspect(value);
  if (!v.valid) return '';
  if (v.granularity !== 3) return 'A daily release date is needed for support dates.';
  const start = v.date.map((n,i) => String(n).padStart(i ? 2 : 4, '0')).join('-');
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + days);
  if (!Number.isFinite(end.getTime()) || end.getUTCFullYear() > 9999)
    return 'Support end is beyond the four-digit calendar.';
  const cutoff = end.toISOString().slice(0, 10);
  const state = asOf < start ? 'Upcoming' : asOf < cutoff ? 'Supported' : 'Expired';
  return state + ' · first unsupported day ' + cutoff;
}

if (typeof module !== 'undefined') {
  module.exports = { parseRange, checkRange, newestMatch, support };
}
