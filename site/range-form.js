'use strict';

const rangeForm = document.getElementById('range-form');
const fields = rangeForm.elements;
const summary = rangeForm.querySelector('output');
const results = document.getElementById('range-results');
fields.asOf.value = new Date().toISOString().slice(0, 10);

function calculate() {
  results.replaceChildren();
  try {
    const bounds = parseRange(fields.expression.value);
    const inputs = fields.releases.value.split(/\r?\n/).map(v => v.trim()).filter(Boolean);
    if (!inputs.length) throw Error('Enter at least one release.');
    const days = fields.days.valueAsNumber;
    if (fields.days.value && (!Number.isSafeInteger(days) || days < 1 || !/^\d{4}-\d\d-\d\d$/.test(fields.asOf.value)))
      throw Error('For support dates, enter whole positive days and a four-digit comparison year.');
    const rows = inputs.map(value => checkRange(value, bounds));
    const newest = newestMatch(rows);
    const count = rows.filter(row => row.status === 'matches').length;
    const skipped = rows.filter(row => ['invalid', 'unsupported'].includes(row.status)).length;
    summary.textContent = count + ' of ' + rows.length + ' match. ' +
      (newest === null ? 'Newest match is ambiguous.' :
        newest.length ? 'Newest by precedence — ' + newest.join(' = ') + '.' : 'No matching release.') +
      (skipped ? ' Skipped ' + skipped + ' invalid or unsupported entries.' : '');
    for (const row of rows) {
      const item = document.createElement('li');
      const label = document.createElement('strong');
      label.textContent = row.value + ' — ' + row.status;
      item.append(label, document.createElement('br'), row.reason);
      const policy = days && support(row.value, days, fields.asOf.value);
      if (policy) item.append(document.createElement('br'), policy);
      results.append(item);
    }
  } catch (error) {
    summary.textContent = error.message;
  }
}
rangeForm.onsubmit = event => { event.preventDefault(); calculate(); };
rangeForm.oninput = () => {
  results.replaceChildren();
  summary.textContent = 'Choose Check releases to update the results.';
};
calculate();
