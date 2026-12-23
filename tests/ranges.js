const assert = require('node:assert/strict');
const { parseRange, checkRange, newestMatch, support } = require('../site/ranges');

function evaluate(expression, inputs) {
  const bounds = parseRange(expression);
  return inputs.map(input => checkRange(input, bounds));
}
const summer = '>=20260601 <20260901';
const rows = evaluate(summer, ['20260531', '20260601', '20260831.1', '20260901', '20260229', '0000']);
assert.deepEqual(rows.map(r => r.status), ['outside', 'matches', 'matches', 'outside', 'invalid', 'unsupported']);
assert.deepEqual(newestMatch(rows), ['20260831.1']);
assert.deepEqual(newestMatch(evaluate(summer, ['20260901.rc.1', '20260831'])), ['20260901.rc.1']);
assert.deepEqual(newestMatch(evaluate('=2026', ['202601', '2026'])), ['2026']);
assert.deepEqual(newestMatch(evaluate('>2025 <=2026', ['2025', '2026'])), ['2026']);
assert.deepEqual(newestMatch(evaluate('>=2026 <2025', ['2024', '2026'])), []);
assert.deepEqual(newestMatch(evaluate('=20260601', ['20260601', '2026-06-01', '20260601'])), ['20260601', '2026-06-01']);
assert.deepEqual(newestMatch(evaluate('>=2026', ['20260601.2', '20260601.10'])), ['20260601.10']);
const unordered = ['20260601.beta', '20260601.rc'];
for (const list of [unordered, [...unordered].reverse()]) {
  assert.equal(newestMatch(evaluate('>=2026', list)), null);
  assert.deepEqual(newestMatch(evaluate('>=2026', [...list, '20260602'])), ['20260602']);
}
assert.equal(evaluate('>=20260601.rc', ['20260601.beta'])[0].status, 'ambiguous');
assert.equal(evaluate('>=20260601.rc <2025', ['20260601.beta'])[0].status, 'outside');
assert.equal(newestMatch(evaluate('>=20260601.rc', unordered)), null);
assert.deepEqual(newestMatch(evaluate('>=20260601.rc', [...unordered, '20260602'])), ['20260602']);
for (const expr of ['', '2026', '>= 2026', '^2026', '~2026', '>=2026 || <2025', '>=20260229', '>=0000', '==2026', '>=2026 <']) {
  assert.throws(() => parseRange(expr), Error, expr);
}
assert.match(support('2024-02-28', 2, '2024-02-29'), /^Supported .*2024-03-01$/);
assert.match(support('20260601.1', 30, '2026-07-01'), /^Expired .*2026-07-01$/);
assert.match(support('20261231', 1, '2026-12-30'), /^Upcoming .*2027-01-01$/);
assert.match(support('2026', 30, '2026-01-01'), /daily release/);
assert.match(support('99991231', 1, '9999-12-31'), /beyond/);
console.log('Range, precedence and support window tests passed');
