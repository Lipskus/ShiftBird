# Working on ShiftBird

Reports and pull requests are welcome in English or Polish. Use a disposable Thunderbird profile and sample messages with addresses such as `alex@example.test`. Keep profiles, real correspondence and contact exports out of commits and public issues.

## Build the extension

Use Python 3.11+ and Node.js 20+ on your PATH. Run from the repository root.

```sh
python3 build.py
```

The build checks JavaScript syntax, parses JSON and bundles native styles, notes and attachment handling into the packaged script. Install the resulting XPI from `dist/`. Loading the source manifest directly skips that bundling step.

To verify the published download on Linux, run the following command.

```sh
(cd downloads && sha256sum -c SHA256SUMS)
```

## GitHub Releases

An increase of the three-component version in `src/manifest.json` on `main` starts the **Build and publish ShiftBird versions** workflow. Update any other version labels required by `build.py` (including `src/options.html`) in the same commit. The workflow:

1. Builds the XPI twice to check reproducibility, executes the package policy and regression checks, and uploads the tested XPI as an Actions artifact.
2. Waits for all six required suites in `qa/readiness.py` (compatibility, regression, data/delivery, desktop, visual, scale/endurance) to succeed for the exact same main commit. Failed, cancelled, missing after the timeout, or otherwise non-passing tests block publication.
3. Downloads the exact tested artifact, checks its SHA-256 and add-on identity, and publishes `ShiftBird-<version>.xpi` and `SHA256SUMS` as the standard `v<version>` release (not a pre-release) if the version increased.
4. Leaves existing tags/releases untouched. Unchanged or lower manifest versions only run a dry validation when the workflow is triggered.

Automatic releases are **standard GitHub Releases** only after all required automated tests pass. This is not an ATN submission or an assertion of manual acceptance. If a required suite fails, fix or rerun it for the exact candidate commit before requesting publication; the gate waits up to four hours for incomplete suites. For a missing release or dry-run, launch the workflow manually from `main`; the `publish` input defaults to false. Do not use publication to replace an existing tag.

To publish a previously compiled XPI without rebuilding, branch from `main` as `release-<version>-pre.<number>`, and add `.release/ShiftBird-<version>.xpi`, `.release/release.json` (version, tag, source_commit, sha256) and `.release/notes.md`. The **Publish ShiftBird pre-release (explicit manual)** workflow is opt-in only via `workflow_dispatch`; it never runs automatically and is intended only for a deliberately requested test build. It validates the package and publishes from that exact source revision. The branch name and tag must match. Do not add release payloads to `main`.

Download the current releases at [GitHub Releases](https://github.com/Lipskus/ShiftBird/releases). Verify downloaded assets from the download directory with `sha256sum -c SHA256SUMS`.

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
