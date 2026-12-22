const assert = require('node:assert/strict');
const { inspect, generate, compare, nextVersion, mapping } = require('../site/toolkit');
const { validateSuccessor, toDateVer } = require('../.github/actions/validate');
const vectors = require('../dist/test-vectors.json');
const operations = {
  validate: input => inspect(input).status,
  compare: pair => compare(...pair)[0],
  successor: pair => validateSuccessor(...pair).valid,
  map: ([input,target]) => mapping(inspect(input),target),
};
for (const test of vectors.cases) {
  const { operation, input, expected } = test;
  assert.deepEqual(operations[operation](input), expected, JSON.stringify(test));
  if (operation === 'compare') {
    const reverse = compare(input[1], input[0])[0];
    assert.equal(reverse, expected ? -expected : expected);
  }
  if (operation === 'map' && expected) {
    const ecosystem = {Cargo:'semver',npm:'semver',Go:'go',PyPI:'pep440'}[input[1]];
    assert.equal(toDateVer(expected, ecosystem).version, input[0]);
  }
}
assert.equal(generate('2024-02-29', 3, '/', '1', 'rc.2'), '2024/02/29/1/rc/2');
assert.equal(generate('2024-02-29', 2, ''), '202402');
assert.throws(() => generate('2023-02-29', 1, ''));
assert.throws(() => generate('2024-02-29', 1, '', '11'));
assert.equal(nextVersion('2024-02-29-2','2024-02-29','stable'), '2024-02-29-3');
assert.equal(nextVersion('2024.02.rc.1','2024-02-23','preview'), '2024.02.rc.2');
assert.equal(nextVersion('2024.02.rc.1','2024-02-23','stable'), '2024.02');
assert.equal(nextVersion('20241231.8','2025-01-01','stable'), '20250101');
assert.equal(nextVersion('2024.1','2024-12-12','stable'), '2024.2');
assert.throws(() => nextVersion('2024.02.9','2024-02-23','stable'));
assert.throws(() => nextVersion('2024','2023-02-23','stable'));
assert.throws(() => nextVersion('2024','2024-02-23','wait'));
assert.equal(compare('20251115.9007199254740992','20251115.9007199254740993')[0], -1);
assert.equal(mapping(inspect('2025/02/11'),'OCI'), null);
assert.equal(inspect('2025_02_11').status, 'valid');
console.log(vectors.cases.length + ' fixtures and toolkit checks passed');
