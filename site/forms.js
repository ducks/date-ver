'use strict';

const get = id => document.getElementById(id);
const target = get('target');
const today = new Date().toISOString().slice(0, 10);
for (const field of document.querySelectorAll('[type=date]')) field.value = today;

function describe(v) {
  if (!v.valid) return v.status + ' — ' + v.error;
  const date = v.date.map((n,i) => units[i] + ' ' + n).join(', ');
  const role = v.unknown ? 'Unclassified identifiers: ' + v.identifiers.join(', ') :
    'Sequence: ' + (v.sequence || 'none') + '. Prerelease: ' + (v.pre || 'none');
  const info = ['Valid calendar period. ' + v.format + ' (' + units[v.granularity-1] + '), ' + date + '.', role + '.'];
  const mapped = mapping(v, target.value);
  if (!mapped) info.push('No safe mapping provided for ' + target.value + '. Check its constraints before publishing.');
  else if (mapped !== v.input) info.push(target.value + ' mapping: ' + mapped + '. Publishing the original may fail or change its meaning.');
  else if (target.value !== 'DateVer') info.push('Uses the same spelling for ' + target.value + '.');
  if (['npm','Cargo'].includes(target.value)) info.push('Each day changes the major version.');
  if (target.value === 'PyPI' && /\.0$/.test(v.input)) info.push('Trailing zeros can compare equal on PyPI.');
  if (v.date[0] < 1000 || !['.', '/', '-'].includes(v.delimiter)) info.push('Outside the GitHub Action profile.');
  return info.join('\n');
}

function render(form) {
  const data = Object.fromEntries(new FormData(form));
  const output = form.querySelector('output');
  try {
    if (form.id === 'generate') {
      get('native').value = get('mapped').value = '';
      const copy = form.querySelector('[data-copy=mapped]');
      get('mappedLabel').hidden = copy.hidden = get('download').hidden = true;
      form.elements.delimiter.disabled = !!data.form;
      const value = generate(data.day, Number(data.precision), data.form, data.sequence, data.pre, data.delimiter);
      get('native').value = value;
      const v = inspect(value);
      const mapped = mapping(v, target.value);
      if (mapped && mapped !== value) {
        get('mapped').value = mapped;
        get('mappedLabel').hidden = copy.hidden = false;
      }
      get('download').href = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(badge(value));
      get('download').hidden = false;
      output.textContent = describe(v);
    } else if (form.id === 'validate') {
      output.textContent = describe(inspect(data.version));
    } else if (form.id === 'compare') {
      const [rank, reason] = compare(data.left, data.right);
      output.textContent = (rank === null ? 'Ambiguous' : ['First is earlier','Equal precedence','First is later'][rank+1]) + '. ' + reason;
    } else {
      output.textContent = nextVersion(data.version, data.day, data.policy);
    }
  } catch (error) {
    output.textContent = error.message;
  }
}
for (const form of document.forms) {
  form.onsubmit = event => { event.preventDefault(); render(form); };
  form.oninput = () => render(form);
  render(form);
}
target.onchange = () => { render(get('generate')); render(get('validate')); };
