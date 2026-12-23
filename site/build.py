"""Run from the repository root with the published revisions available in Git."""
import json
import re
import shutil
import subprocess
from html import escape
from pathlib import Path

import html5lib
import markdown

from grammar import downloads

out = Path('dist')
site = Path('site')
host = 'https://date-ver.com'
pages = []
# The directory key disambiguates the two pages that displayed 1.0.0.
history = [
    ('20261220', 'fbd8d8a', 'Project form, precision, identifier boundaries, libraries and package mappings.'),
    ('20251116', 'c65f4a3', 'Simplified separators and tightened identifier syntax.'),
    ('20251115', '149d03a', 'First date label. The separator revision retained its text.'),
    ('1.0.0-cd29be7', 'cd29be7', 'Added consistent date separators under the original label.'),
    ('1.0.0', '26054ad', 'Initial specification.'),
]
current = history[0][0]
artifacts = ['spec.md', 'spec.txt', 'spec.json', 'schema.json', 'test-vectors.json',
             'grammar.ebnf', 'grammar.abnf', 'regex/']


def command(*args):
    return subprocess.check_output(args, text=True).strip()


def write(path, data):
    file = out / path.lstrip('/')
    file.parent.mkdir(parents=True, exist_ok=True)
    if isinstance(data, dict):
        data = json.dumps(data, indent=2, ensure_ascii=False) + '\n'
    file.write_text(data)


def render(source):
    # The original GFM uses tight lists and three-space sublists.
    source = source.replace(':\n- ', ':\n\n- ').replace('\n   - ', '\n    - ')
    html = markdown.markdown(source, extensions=['tables', 'toc', 'fenced_code', 'sane_lists'])
    return html.replace('<table>', '<div class="table-wrap"><table>').replace('</table>', '</table></div>')


def links(prefix='/', names=artifacts):
    return '<nav>' + ''.join(f'<a href="{prefix}{name}">{name}</a>' for name in names) + '</nav>'


def page(path, title, content, version='', scripts=''):
    pages.append(path)
    if version:
        subtitle = f'<p class="spec-version">Date-Ver {version}</p>'
    else:
        subtitle = f'<h2>{escape(title)}</h2>'
    # Published revision HTML is frozen. theme.js adds the home link there.
    heading = 'Date Versioning' if version and path != '/' else '<a href="/">Date Versioning</a>'
    write(path + 'index.html', (site/'page.html').read_text().format(
        title=title, host=host, path=path, spec_path=path if version else '/',
        scripts=scripts, heading=heading, subtitle=subtitle, content=content))


def badges():
    gallery = '<p>A badge links to the specification. It does not certify compliance. <a href="/tools/generate/">Download a custom version badge</a>.</p>'
    for i, name in enumerate(['badge', 'badges/datever', 'badges/flat', 'badges/flat-square']):
        path = '/' + name + '.svg'
        square = str(name.endswith('square')).lower()
        write(path, command('node', '-p', f"require('./site/badge')(undefined,{square})") + '\n')
        url = host + path
        gallery += f'<article><h2>{name.split("/")[-1]}</h2><a href="{path}"><img src="{path}" alt="versioning: datever"></a>'
        for kind, snippet in [
            ('Markdown', f'[![DateVer]({url})]({host}/)'),
            ('HTML', f'<a href="{host}/"><img src="{url}" alt="DateVer"></a>')
        ]:
            key = kind + str(i)
            gallery += f'<label>{kind}<textarea readonly rows="3" id="{key}">{escape(snippet)}</textarea></label><button data-copy="{key}">Copy {kind}</button>'
        gallery += '</article>'
    page('/badges/', 'DateVer badges', gallery, scripts=copy)


def fixture_examples(key):
    cases = []
    for op, value, expected, rule, *why in json.loads((site/key/'vectors.json').read_text()):
        case = dict(operation=op, input=value, expected=expected, rule=rule)
        if why:
            case['explanation'] = why[0]
        cases.append(case)
    return cases, {status: [c['input'] for c in cases if c['expected'] == status]
                   for status in ('valid', 'invalid')}


def fixtures():
    cases, examples = fixture_examples(current)
    write('test-vectors.json', dict(formatVersion=1, specification=current, cases=cases,
          operations={'validate': 'Native syntax. Unsupported means outside the test profile.',
                      'compare': '[left,right] gives -1, 0, 1 or null for indeterminate.',
                      'successor': '[previous,next] gives a boolean for project history.',
                      'map': '[native,target] gives documented spelling or null if unavailable.'}))
    write('schema.json', json.loads((site/'schema.json').read_text()))
    return examples


def specification(key, commit, examples):
    filename = 'DATEVER.md' if commit == '26054ad' else 'DATE-VER.md'
    original = subprocess.check_output(['git', 'show', f'{commit}:{filename}']).decode()
    version = key.split('-')[0]
    published = command('git', 'show', '-s', '--format=%cs', commit)
    if not (site/key).exists():
        assert f' {version}</p>' in command('git', 'show', f'{commit}:index.html')
    source = original
    if key == current:
        source = Path('DATE-VER.md').read_text()
        assert source == original, 'Published snapshot changed. Register a new approved revision in history.'
        assert f'\nDate-Ver {key}\n' in source
    rules = re.findall(r'^\d+\. (.*(?:\n   - .*)*)', source, re.M)
    path = '/spec/' + key + '/'
    data = dict(version=version, published=published, url=host+path, sourceCommit=commit,
                rules={str(i): text for i, text in enumerate(rules, 1)})
    profile = site / key / 'profile.json'
    if profile.exists():
        data.update(json.loads(profile.read_text()))
        data['examples'] = examples if key == current else fixture_examples(key)[1]
        data['ecosystems'] = [dict(zip(['ecosystem','use','prerelease','avoid'], map(str.strip, row.split('|'))))
                              for row in re.findall(r'^\| (.*) \|$', source, re.M)[1:]]
    plain = html5lib.parseFragment(render(source), namespaceHTMLElements=False)
    for item in plain.iter('ol'):
        for number, child in enumerate(item, 1):
            child.text = f'{number}. ' + (child.text or '').lstrip()
    for cell in plain.iter():
        if cell.tag in ('th', 'td'):
            cell.tail = ' | '
    text = ''.join(plain.itertext()).strip() + '\n'
    summary, rest = source.split('## Summary\n', 1)[1].split('## Introduction', 1)
    body = '<blockquote>' + escape(summary.strip()) + '</blockquote>' + render('## Introduction' + rest)
    body = body.replace('Jake Goldsborough.', '<a href="https://jakegoldsborough.com">Jake Goldsborough</a>.')
    for prefix in ([path, '/'] if key == current else [path]):
        write(prefix+'spec.md', source)
        write(prefix+'spec.txt', text)
        write(prefix+'spec.json', data)
    page(path, 'Date Versioning', f'<p>Revision dated {published}. <a href="/spec/">All revisions</a></p>' +
         links(path, artifacts[:3]) + body, version)
    if key == current:
        page('/', 'Date Versioning', body + '<h2>Downloads</h2>' + links(), version)
        write('DATE-VER.md', source)
    return published, path


def archive(examples):
    content = f'<p>First published 2025-11-15. Current revision <a href="/spec/{current}/">{current}</a>. Dates reflect repository history.</p>' + links()
    content += '<p>The schema checks candidate strings only. Check calendar validity, project history and precedence separately. Fixture format 1 describes each operation in the file.</p><h2>Changelog</h2>'
    for key, commit, description in history:
        date, path = specification(key, commit, examples)
        content += f'<h3><a href="{path}">{key.split("-")[0]}</a> · {date}</h3><p>{description} <a href="https://github.com/ducks/date-ver/commit/{commit}">{commit}</a></p>'
    page('/spec/', 'Specification archive', content)


if out.exists():
    shutil.rmtree(out)
out.mkdir()
shutil.copytree('fonts', out/'fonts')
for asset in [*site.glob('*.js'), site/'style.css', site/'favicon.svg', Path('.github/actions/validate/core.js'), Path('README.md'), Path('shell.nix')]:
    shutil.copy(asset, out)
copy = '<script defer src="/copy.js"></script>'
badges()
archive(fixtures())
tools = {
    'generate': ('Generate a version', 'Choose a UTC release date, format and package ecosystem. Export a version badge.'),
    'validate': ('Validate a version', 'Check calendar dates, identifiers and package compatibility.'),
    'compare': ('Compare versions', 'Check precedence and see when the rules leave the order open.'),
    'next': ('Next release', 'Calculate the next version for a target date and release policy.'),
    'ranges': ('Dependency ranges', 'Find matching releases and estimate support dates.'),
}
entries = ''.join(f'<dt><a id="{slug}" href="/tools/{slug}/">{name}</a></dt><dd>{description}</dd>\n'
                  for slug, (name, description) in tools.items())
page('/tools/', 'DateVer tools', (site/'tools.html').read_text().format(entries=entries),
     scripts='<script defer src="/tool-links.js"></script>')

ranges = (site/'ranges.md').read_text()
target = (site/'target.html').read_text()
for slug, (name, description) in tools.items():
    nav = '<nav aria-label="Tools">' + ''.join(
        f'<a href="/tools/{key}/"' + (' aria-current="page"' if key == slug else '') + f'>{label}</a>'
        for key, (label, _) in tools.items()) + '</nav>'
    content = nav + f'<p>{description}</p>'
    assets = ['core', 'toolkit']
    if slug == 'ranges':
        content += (site/'ranges.html').read_text() + render(ranges)
        assets.extend(['ranges', 'range-form'])
    else:
        content += '<noscript>Enable JavaScript for local calculations or read the <a href="/#date-ver-specification">rules</a>.</noscript>'
        content += (site/f'{slug}.html').read_text().format(target=target)
        if slug == 'generate':
            assets.extend(['badge', 'copy'])
        assets.append('forms')
    scripts = ''.join(f'<script defer src="/{asset}.js"></script>' for asset in assets)
    page(f'/tools/{slug}/', name, content, scripts=scripts)

tool_links = '\n'.join(f'- [{name}]({host}/tools/{slug}/)' for slug, (name, _) in tools.items())
syntax = dict(downloads(current))
for path, content in syntax.items():
    write(path, content)
reference = (site/'regex.md').read_text().replace('VERSION', current).replace(
    'PATTERN', syntax['regex/pattern.txt'])
page('/regex/', 'Grammar and regex', render(reference))

guide = (site/'using.md').read_text()
page('/using/', 'Using DateVer', render(guide))
intro = f"""# DateVer {current}

> DateVer identifies releases by calendar date. Use it when release timing and freshness matter. Publish compatibility and support policies separately.

- [Canonical specification]({host}/)
- [Markdown]({host}/spec.md)
- [Plain text]({host}/spec.txt)
- [Rules and mappings]({host}/spec.json)
- [Archive]({host}/spec/)
- [Candidate string schema]({host}/schema.json)
- [Grammar, regex and implementation FAQ]({host}/regex/)
- [EBNF]({host}/grammar.ebnf)
- [ABNF]({host}/grammar.abnf)
- [Conformance cases]({host}/test-vectors.json)
- [Local browser tools]({host}/tools/)
{tool_links}
- [Release automation]({host}/using/)
- [Full documentation]({host}/llms-full.txt)

Validate field widths, real calendar dates, delimiter consistency and identifier boundaries with rules 1–5. Check precedence and project history separately with rules 6–7. Run the fixtures and preserve indeterminate results. The schema only checks shape.

For automated releases take the UTC date, handle same-period repeats, validate against the previous tag and map to the package format before publishing. These notes are informative.
"""
write('llms.txt', intro)
write('llms-full.txt', intro + '\n' + Path('DATE-VER.md').read_text() +
      '\n# Using DateVer\n\n' + (guide + '\n# Grammar and regex\n\n' + reference +
       '\n# Dependency ranges\n\n' + ranges).replace('](/', '](' + host + '/'))
write('sitemap.xml', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      ''.join(f'<url><loc>{host}{path}</loc></url>\n' for path in pages) + '</urlset>\n')
write('robots.txt', f'User-agent: *\nAllow: /\nSitemap: {host}/sitemap.xml\n')
