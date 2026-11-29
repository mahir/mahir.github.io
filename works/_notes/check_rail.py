"""Check that every work row in the three research reports is assigned to exactly one move in sculpture-rail-spec.md,
and count the 1880-1940 rows that rest only on search summaries (no P source)."""
import re
from pathlib import Path

here = Path(__file__).parent
reports = {'A': 'research-1880-1940.md', 'B': 'research-1930-1975.md', 'C': 'research-1975-2100.md'}
# Rows that repeat a work already assigned under another ID.
duplicates = {'C5': 'B33a, B33b'}
# Rows holding two works that belong to different moves.
splits = {'B33': ['B33a', 'B33b'], 'C12': ['C12a', 'C12b'], 'C24': ['C24a', 'C24b'],
          'C26': ['C26a', 'C26b'], 'C27': ['C27a', 'C27b']}


def rows(letter, text):
    if letter == 'C':
        body = text.split('## Part A')[1].split('###')[0]
    else:
        body = text.split('## Works')[1].split('\n## ')[0]
    return {letter + m.group(1): m.group(0) for m in re.finditer(r'^\| *(\d+[a-z]?) *\|.*$', body, re.M)}


ids, summary_only = set(), []
for letter, name in reports.items():
    found = rows(letter, (here / name).read_text())
    ids |= set(found)
    if letter == 'A':
        summary_only += [i for i, line in found.items() if '(P' not in line]
for parent, children in splits.items():
    ids.discard(parent)
    ids |= set(children)

spec = (here / 'sculpture-rail-spec.md').read_text()
table = spec.split('## The moves')[1].split('**Notes on single works:**')[0]
assigned = []
for row in table.splitlines():
    cells = [c.strip() for c in row.split('|')]
    if len(cells) < 7 or not cells[1].isdigit():
        continue
    for token in re.findall(r'[ABC]\d+[a-z]?(?:–[ABC]?\d+)?', cells[6]):
        if '–' in token:
            start, end = token.split('–')
            for n in range(int(start[1:]), int(end.lstrip('ABC')) + 1):
                assigned.append(start[0] + str(n))
        else:
            assigned.append(token)

count = {}
for i in assigned:
    count[i] = count.get(i, 0) + 1
print(f'{len(ids)} entries after splitting, {len(set(count))} assigned, {len(duplicates)} duplicate row(s) skipped')
print('assigned twice:', sorted(i for i, n in count.items() if n > 1) or 'none')
print('missing:', sorted(ids - set(count) - set(duplicates)) or 'none')
print('not in any report:', sorted(set(count) - ids) or 'none')
listed = ', '.join(sorted(summary_only, key=lambda s: int(re.sub(r'\D', '', s))))
print(f'1880-1940 rows with no P source: {len(summary_only)} ({listed})')
