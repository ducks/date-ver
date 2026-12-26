"""Publish the deployed main commit. The Pages workflow serializes runs."""
import os
import re
import subprocess
from datetime import datetime, timezone
from pathlib import Path


def gh(*args):
    return subprocess.check_output(['gh', *args], text=True).strip()


def next_tag(day, tags, sha):
    highest = -1
    for tag, commit in tags.items():
        match = re.fullmatch(r'([0-9]{8})(?:\.([1-9][0-9]*))?', tag)
        if not match:
            continue
        if commit == sha:
            return None
        if match[1] == day:
            highest = max(highest, int(match[2] or 0))
    return day if highest < 0 else f'{day}.{highest + 1}'


def publish(repo, sha):
    if gh('api', f'repos/{repo}/commits/main', '--jq', '.sha') != sha:
        print('Skipping a superseded main commit.')
        return
    rows = gh('api', '--paginate', f'repos/{repo}/tags?per_page=100',
              '--jq', '.[] | [.name, .commit.sha] | @tsv')
    tags = dict(row.split('\t') for row in rows.splitlines())
    tag = next_tag(datetime.now(timezone.utc).strftime('%Y%m%d'), tags, sha)
    if tag is None:
        print('This commit already has a DateVer tag. Skipping duplicate publication.')
        return
    spec = Path('DATE-VER.md').read_text().splitlines()[2]
    print(gh('release', 'create', tag, '--repo', repo, '--target', sha,
             '--title', f'DateVer toolkit {tag}', '--generate-notes',
             '--notes', f'Toolkit and website release for {spec}. https://date-ver.com/tools/'))


if __name__ == '__main__':
    publish(os.environ['GITHUB_REPOSITORY'], os.environ['GITHUB_SHA'])
