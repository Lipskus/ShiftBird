"""Wait for required ShiftBird automated checks on one exact main commit."""
import argparse
import json
import os
import re
import subprocess
import time
from pathlib import Path
from readiness import assess

# Any completed non-success status is a hard blocker. Unknown states fail closed.
WAITING = {'missing', 'queued', 'in_progress', 'requested', 'waiting', 'pending'}

def verdict(rows):
    statuses = [status for _, status, _ in rows]
    if not statuses:
        return 'blocked'
    if all(status == 'success' for status in statuses):
        return 'ready'
    if any(status != 'success' and status not in WAITING for status in statuses):
        return 'blocked'
    return 'waiting'

def fetch_runs(repo, source):
    data = json.loads(subprocess.check_output(['gh', 'api', '--paginate', '--slurp',
        f'repos/{repo}/actions/runs?head_sha={source}&per_page=100'], text=True))
    return [run for page in data for run in page['workflow_runs']]

def format_rows(rows, repo):
    return '\n'.join(f'- {name}: [{status}](https://github.com/{repo}/actions/runs/{run})' if run else f'- {name}: {status}'
                     for name, status, run in rows)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--source', required=True)
    parser.add_argument('--wait-seconds', type=int, default=0)
    args = parser.parse_args()
    if not re.fullmatch(r'[a-f0-9]{40}', args.source) or not 0 <= args.wait_seconds <= 14400:
        parser.error('Invalid source SHA or wait duration')
    repo = os.environ['GITHUB_REPOSITORY']
    deadline = time.monotonic() + args.wait_seconds
    previous = None
    while True:
        rows = assess(fetch_runs(repo, args.source), args.source, repo)
        result = verdict(rows)
        if rows != previous:
            print(format_rows(rows, repo), flush=True)
            previous = rows
        if result != 'waiting' or time.monotonic() >= deadline:
            summary = f'## Automated release gate — {args.source}\n\n{format_rows(rows, repo)}\n\nResult: **{result}**\n'
            if os.environ.get('GITHUB_STEP_SUMMARY'):
                with Path(os.environ['GITHUB_STEP_SUMMARY']).open('a', encoding='utf-8') as stream:
                    stream.write(summary)
            if result != 'ready':
                raise SystemExit('Publication blocked: required checks did not all pass for this exact commit.')
            return
        time.sleep(min(60, max(0, deadline - time.monotonic())))

if __name__ == '__main__':
    main()
