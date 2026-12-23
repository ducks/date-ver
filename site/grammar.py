"""Informative syntax for the four separators offered by the generator."""
import re

SEPARATORS = {'dot': '.', 'dash': '-', 'slash': '/', 'underscore': '_'}


def productions():
    # W3C-style EBNF. Keep suffixes separate until both date positions are
    # occupied, so month/day tokens cannot fall back to numeric identifiers.
    yield 'version', ' | '.join(['compact', *(name + 'Version' for name in SEPARATORS)])
    yield 'compact', 'year | year month | year month day'
    yield 'year', 'digit digit digit digit'
    yield 'month', 'digit digit'
    yield 'day', 'digit digit'
    yield 'digit', '[0-9]'
    yield 'nonzero', '[1-9]'
    yield 'letter', '[A-Z] | [a-z]'
    yield 'alnum', 'letter | digit'
    yield 'label', 'digit* letter alnum*'
    yield 'identifier', '"0" | nonzero digit* | label'
    yield 'shortSlot', 'digit | nonzero digit digit digit* | label'
    for name, sep in SEPARATORS.items():
        yield name, f'"{sep}"'
        yield name + 'Id', f'{name} identifier'
        yield name + 'Suffix', f'{name} shortSlot {name}Id*'
        yield name + 'Month', f'year {name} month'
        yield name + 'Day', f'{name}Month {name} day'
        yield name + 'Version', ' | '.join([
            f'year {name}Suffix',
            f'{name}Month {name}Suffix?',
            f'{name}Day {name}Id*',
            f'year month day? {name}Id {name}Id*',
        ])


def abnf(expression):
    # Only postfix repetition of rule names and ASCII ranges occur here.
    expression = expression.replace(' | ', ' / ')
    expression = re.sub(r'([a-zA-Z]+)\*', r'*\1', expression)
    expression = re.sub(r'([a-zA-Z]+)\?', r'[\1]', expression)
    return re.sub(r'\[(.)-(.)\]', lambda m: '%%x%02X-%02X' %
                  (ord(m[1]), ord(m[2])), expression)


def downloads(version):
    note = (f'DateVer {version}, informative generator syntax. Start at version. '
            'Check real dates separately. See https://date-ver.com/regex/')
    rules = list(productions())
    yield 'grammar.ebnf', f'/* {note} */\n' + ''.join(
        f'{name} ::= {expr}\n' for name, expr in rules)
    yield 'grammar.abnf', f'; {note}\r\n' + ''.join(
        f'{name} = {abnf(expr)}\r\n' for name, expr in rules)
    # A compact first pass for engines with backreferences. The first capture
    # is the delimiter. Token boundaries and dates still require parsing.
    chars = ''.join(re.escape(c) for c in SEPARATORS.values())
    pattern = rf'[0-9]{{4}}(?:[0-9]{{2}}){{0,2}}(?:([{chars}])[A-Za-z0-9]+(?:\1[A-Za-z0-9]+)*)?'
    yield 'regex/pattern.txt', pattern
