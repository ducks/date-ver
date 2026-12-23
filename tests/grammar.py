"""Exercise both published grammars and the rendered example code offline."""
import json
import re
import subprocess
from functools import cache
from pathlib import Path

import html5lib

root = Path('dist')


def compile_grammar(path, abnf):
    """Expand the nonrecursive subset used by the two downloads."""
    assignment, alternative = (' = ', ' / ') if abnf else (' ::= ', ' | ')
    lines = path.read_text().splitlines()
    rules = dict(line.split(assignment) for line in lines[1:])

    def token(word):
        if re.fullmatch(r'"."', word):
            return re.escape(word[1])
        if abnf:
            if word.startswith('%x'):
                lo, hi = word[2:].split('-')
                return f'[{chr(int(lo, 16))}-{chr(int(hi, 16))}]'
            if word.startswith('*'):
                return expand(word[1:]) + '*'
            if word.startswith('[') and word.endswith(']'):
                return expand(word[1:-1]) + '?'
        else:
            if re.fullmatch(r'\[.-.\]', word):
                return word
            if word[-1] in '*?':
                return expand(word[:-1]) + word[-1]
        return expand(word)

    @cache
    def expand(name):
        choices = rules[name].split(alternative)
        return '(?:' + '|'.join(''.join(map(token, c.split())) for c in choices) + ')'

    return re.compile(expand('version'))


abnf = compile_grammar(root/'grammar.abnf', True)
ebnf = compile_grammar(root/'grammar.ebnf', False)
cases = {}
for case in json.loads((root/'test-vectors.json').read_text())['cases']:
    if case['operation'] == 'validate':
        # Calendar checks and year-zero policy are outside both grammars.
        cases[case['input']] = case['expected'] == 'valid' or case['rule'] == 4 or case['input'] in ('0000', '2025.13')
for sep in '.-/_':
    for suffix in ('1', '0', '123', '01x', 'a01', '11', '11.29', '11.29.10', '11.1', '11.1.01a'):
        cases['2025' + sep + suffix.replace('.', sep)] = True
    for suffix in ('', '001', '11.001', '11.15.01', '11.15..1', '11.15.a.', '11.15.é'):
        cases['2025' + sep + suffix.replace('.', sep)] = False
    cases['202511' + sep + '12'] = True
    cases['202511' + sep + '01'] = False
cases.update({'2025\n': False, ' 2025': False, '2025@11': False, '2025.11.15.1-rc': False})
for value, expected in cases.items():
    for grammar in (abnf, ebnf):
        assert bool(grammar.fullmatch(value)) == expected, value

doc = html5lib.parse((root/'regex/index.html').read_text(), namespaceHTMLElements=False)
blocks = {node.get('class'): node.text for node in doc.findall('.//pre/code')}
assert blocks['language-text'].strip() == (root/'regex/pattern.txt').read_text()
examples = {}
exec(blocks['language-python'], examples)
js = blocks['language-js'] + '\nconsole.log(JSON.stringify(' + json.dumps(list(cases)) + '.map(candidate)))'
results = json.loads(subprocess.check_output(['node', '-e', js]))
for value, result in zip(cases, results, strict=True):
    assert examples['candidate'](value) == result, value
    if cases[value]:
        assert result, value
for value in ('2025\n', ' 2025', '2025.11-15', '2025.11.15.1-rc', '20251115..1', '202511151'):
    assert not examples['candidate'](value), value
print(f'Both grammars and both regex examples checked against {len(cases)} inputs')
