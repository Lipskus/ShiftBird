# Working on ClassicBird

Reports and pull requests are welcome in English or Polish. Use a disposable Thunderbird profile and sample messages with addresses such as `alex@example.test`. Keep profiles, real correspondence and contact exports out of commits and public issues.

## Build the extension

Use Python 3.10+ and Node.js 20+ on your PATH. Run from the repository root.

```sh
python3 build.py
```

The build checks JavaScript syntax, parses JSON and bundles native styles, notes and attachment handling into the packaged script. Install the resulting XPI from `dist/`. Loading the source manifest directly skips that bundling step.

To verify the published download on Linux, run the following command.

```sh
(cd downloads && sha256sum -c SHA256SUMS)
```

## Run the browser checks

Use a virtual environment. Playwright downloads Chromium during initial setup.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install playwright
python -m playwright install chromium
python tests/check.py
python tests/studio.py
python tests/languages.py
```

Set `CHROMIUM` to an existing Chromium executable to skip the browser download. These tests use simulated Thunderbird APIs. Verify native changes in Thunderbird itself.

## Check a change in Thunderbird

- Open a sample message. Add a note, switch folders and return. Check the note column and confirm the reply excludes the note.
- Search with F7, cancel, then run a second search. Check that results belong to the new search.
- Insert an HTML template in a reply. Check the signature, quoted text and subject.
- Import two contacts with the same address into a temporary local book. Review duplicate handling before saving and try undo.

Include the operating system, Thunderbird version, steps tested and any remaining limitations in the pull request. Keep generated files in `dist/` unless preparing a release.
