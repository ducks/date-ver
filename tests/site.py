"""Offline checks for every published file and internal link."""
import hashlib
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urljoin, urlsplit

import html5lib
import jsonschema
import markdown

root = Path('dist')
host = 'https://date-ver.com'
documents = {}
links = []
tool_paths = {f'/tools/{slug}/' for slug in ('generate', 'validate', 'compare', 'next', 'ranges')}
parser = html5lib.HTMLParser(strict=True, namespaceHTMLElements=False)
for file in sorted(root.rglob('*')):
    if not file.is_file():
        continue
    path = '/' + file.relative_to(root).as_posix()
    suffix = file.suffix
    if suffix == '.json':
        obj = json.loads(file.read_text())
        assert obj
    elif suffix in ('.xml', '.svg'):
        node = ET.parse(file).getroot()
        if suffix == ".svg" and file.name != "favicon.svg":
            assert node.get('aria-label') == 'versioning: datever'
            assert len(file.read_bytes()) < 1024
    elif suffix == '.md':
        source = file.read_text()
        assert source.startswith('# ') and source.count('```') % 2 == 0
        parser.parseFragment(markdown.markdown(source, extensions=['tables', 'fenced_code']))
    elif suffix == '.html':
        path = path.removesuffix('index.html')
        try:
            doc = parser.parse(file.read_text())
        except Exception as e:
            raise ValueError(file) from e
        assert len(doc.findall('.//h1')) == 1 and doc.find('.//title').text
        assert doc.find('.//link[@rel="canonical"]').get('href') == host + path
        heading = doc.find('.//header/h1')
        assert ''.join(heading.itertext()) == 'Date Versioning'
        if path == '/spec/' or not path.startswith('/spec/'):
            assert heading.find('a').get('href') == '/'
        if path == '/' or path.startswith('/spec/') and path != '/spec/':
            assert doc.find('.//header/p[@class="spec-version"]').text.startswith('Date-Ver ')
        else:
            assert doc.find('.//header/h2').text == doc.find('.//title').text.removesuffix(' - DateVer')
        if path == '/tools/':
            assert not doc.findall('.//form')
            assert {a.get('href') for a in doc.findall('.//dt/a')} == tool_paths
            for a in doc.findall('.//dt/a'):
                assert a.get('href') == f"/tools/{a.get('id')}/"
        elif path in tool_paths:
            assert len(doc.findall('.//form')) == 1
            assert len(doc.findall('.//output')) == 1
            nav = doc.find('.//nav[@aria-label="Tools"]')
            assert {a.get('href') for a in nav} == tool_paths
            assert [a.get('href') for a in nav if a.get('aria-current')] == [path]
            assert (doc.find('.//select[@id="target"]') is not None) == (
                path in ('/tools/generate/', '/tools/validate/'))
        ids = [element.get('id') for element in doc.iter() if element.get('id')]
        assert len(ids) == len(set(ids))
        documents[path] = set(ids)
        for element in doc.iter():
            url = element.get('href') or element.get('src')
            if url:
                links.append((path, url))
            if element.tag in ('script', 'img', 'link') and element.get('rel') != 'canonical':
                assert not url or url.startswith('/') and not url.startswith('//')

for path, url in links:
    target = urlsplit(urljoin(host + path, url))
    if target.hostname == 'date-ver.com':
        assert target.path in documents or (root/target.path[1:]).is_file(), (path, url)
        if target.fragment:
            assert target.fragment in documents[target.path], (path, url)
assert {x.text for x in ET.parse(root/'sitemap.xml').findall('.//{*}loc')} == {host+p for p in documents}
schema = json.loads((root/'schema.json').read_text())
jsonschema.Draft202012Validator.check_schema(schema)
spec = json.loads((root/'spec.json').read_text())
assert spec['version'] == json.loads((root/'test-vectors.json').read_text())['specification']
assert len(spec['rules']) == 7 and len(spec['ecosystems']) == 4
for version in spec['examples']['valid']:
    jsonschema.validate(version, schema)
assert Path('DATE-VER.md').read_bytes() == (root/'spec.md').read_bytes()
for name in ['spec.md', 'spec.txt', 'spec.json']:
    assert (root/name).read_bytes() == (root/'spec'/spec['version']/name).read_bytes()
for snapshot in (root/'spec').glob('*/spec.md'):
    data = json.loads(snapshot.with_suffix('.json').read_text())
    numbers = re.findall(r'^(\d+)\. ', snapshot.read_text(), re.M)
    assert numbers == list(data['rules'])
    for n, rule in data['rules'].items():
        assert f'{n}. {rule}' in snapshot.read_text()
        assert f'{n}. ' in snapshot.with_suffix('.txt').read_text()
for line in Path('tests/published.sha256').read_text().splitlines():
    digest, filename = line.split()
    assert hashlib.sha256(Path(filename).read_bytes()).hexdigest() == digest, filename
print(f'{len(documents)} pages, links, snapshots and static assets checked')
