"""Exercise the workflow without credentials or network access."""
import runpy
from unittest.mock import Mock, patch

script = runpy.run_path('.github/publish.py')
next_tag = script['next_tag']
publish = script['publish']
day = '20261223'
assert next_tag(day, {}, 'new') == day
assert next_tag(day, {day: 'old'}, 'new') == day + '.1'
assert next_tag(day, {day + '.10': 'a', day + '.9': 'b', 'other': 'new'}, 'new') == day + '.11'
assert next_tag(day, {'20261222.2': 'old'}, 'new') == day
assert next_tag(day, {'20261222.2': 'new'}, 'new') is None

for replies in [['other'], ['new', '20261222\tnew'], ['new', '', 'Created test release']]:
    cli = Mock(side_effect=replies)
    with patch.dict(publish.__globals__, gh=cli):
        publish('owner/project', 'new')
    assert cli.call_count == len(replies)
    if len(replies) == 3:
        args = cli.call_args.args
        assert args[:2] == ('release', 'create')
        assert args[args.index('--target') + 1] == 'new'
        assert '--generate-notes' in args
print('Publication checks passed')
