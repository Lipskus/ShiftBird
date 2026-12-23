# Test guide

Build the XPI using the commands in the [README](../README.md). Run tests from the project root. Use disposable profiles in an isolated test environment.

## Search profiles

Run `python tests/search_profiles.py 162.0` and repeat with `153.9.0esr`. The test adds a temporary driver to a copy of the XPI in a disposable profile. It saves three criteria, switches profiles, runs a real local search, presses F7 again and reopens the finder. The browser checks in `tests/check.py` also exercise empty fields, validation, delayed results, restoration, keyboard input and narrow layouts.

### Reported search and address regressions

Run `node --test qa/search-join.cjs qa/address-menu.cjs` and `node tests/search-match.cjs`. For native checks, run the following for stable and ESR in isolated, disposable profiles:

```sh
python tests/search_profiles.py 162.0 --restart
xvfb-run -a -s "-screen 0 1920x1080x24" env SB_DESKTOP_UI=1 python tests/recipients.py 162.0
```

The restart check launches the same physical profile twice, requires the existing saved profiles on the second launch, and checks both real AND/OR result counts. It verifies explicit saves, restoring a draft, rapid toggles and the last join choice after reopening the finder and Thunderbird.

The recipient check uses an isolated X11 session (Xvfb in CI) and writes a synthetic sentinel before every clipboard operation, then verifies exact email/name+email, positioning, left-clicking single To with or without Bcc expanded, keyboard opening, Escape and separate consecutive addresses. It exercises bottom, side, standalone and conversation layouts. Never run these clipboard tests against a personal profile or desktop clipboard session. The Extended regression workflow runs the focused `reported` suite for pull requests on both stable and ESR, while normal push/schedule checks remain unchanged; the compatibility core also runs the restart scenario.

## Toolbar integration

Run `node tests/integration-prefs.cjs` to check first run and migration from earlier defaults. The temporary Thunderbird test driver skips the first-run wizard and inserts deliberately overlapping, clipped and duplicate controls to verify the diagnostic report.

Run `python tests/integration.py 162.0` and repeat with `--custom` to seed a Thunderbird header preference. Repeat with `153.9.0esr`. The test adds a click driver to a temporary copy of the options page. It switches modes with a reader and compose window open, inserts simulated toolbar buttons, restores native controls, and checks cleanup after uninstall.

Use `EXPECT_LEGACY=1 BASELINE_XPI=/path/to/ShiftBird-1.1.4.xpi python tests/upgrade.py 162.0 smart` for the same-ID upgrade check. The baseline uses a seeded toolbar selection.

## Browser checks

Install Python Playwright and its Chromium browser, or set CHROMIUM to a compatible executable. These checks use simulated accounts and APIs.

```sh
python tests/check.py
python tests/studio.py
python tests/languages.py
python tests/responsive.py
```

Set SHOTS to an existing directory to regenerate screenshots during responsive checks. The matrix covers 19 interface states, three viewport sizes per state, two themes and 12 languages. It checks overflow and selected controls, not translation quality or screen reader output.

## Thunderbird integration

Unpack Thunderbird under VERSION/thunderbird/ so the Linux executable is VERSION/thunderbird/thunderbird. Run sequentially. Replace 162.0 with 153.9.0esr for the second build. The scripts use temporary test profiles and Marionette with system access.

```sh
python tests/html_privacy.py 162.0
python tests/actions.py 162.0
python tests/actions.py 162.0 smart --probe
python tests/recipients.py 162.0 --headers
python tests/lifecycle.py 162.0
python tests/upgrade.py 162.0
```

The upgrade check builds a synthetic 1.0.3pre1 fixture with the new ID. BASELINE_XPI may point to a compatible same-ID build. This test does not simulate migration from 1.0.1 or 1.0.2. It seeds a temporary baseline with sample preferences. The probe modifies a test copy only.

For RC14, the native checks rerun on both versions covered upgrades and conversation HTML privacy. The reader probe, lifecycle and optional header tests were last run for RC13. The probe counts tracked objects rather than process memory.

## RC16 combined scaling and performance checks

The RC15 and RC16 work is packaged as one candidate. Run each command for both Linux versions.

```sh
python tests/scale.py 162.0 --peer
python tests/scale.py 162.0 --peer --dark
python tests/lifecycle.py 162.0 --large
```

The scale checks use the Gecko pixel ratio setting at 100%, 125%, 150%, 175% and 200% in both preview positions. Gecko can round the requested ratio. The peer is a small temporary MailExtension with a message display action. The checks cover its button visibility, the date, action label clipping and the four filters. They do not simulate every third-party extension or Windows DPI behavior.

The larger lifecycle fixture contains 50,000 local messages. It checks virtualized rows, selection after scrolling, preference restoration and DOM cleanup. It does not benchmark network latency, RAM use or real account synchronization. The row test in tests/cache.py also exercises repeated decoration and row reuse.

## Visual checks

Run the following on an isolated Linux test machine after building.

```sh
python tests/actions.py 162.0 smart --light
python tests/actions.py 162.0
python tests/signature.py 162.0
python tests/signature.py 162.0 --dialogs
python tests/signature.py 162.0 --dialogs --light
```

The two dialog runs capture the rule list and rule editor. The signature test switches the editing surface between dark and light while checking the surrounding window and HTML. The release checks also covered the default action layout, editor and upgrade on 153.9.0esr.

The browser checks use a synthetic folder for keyboard reordering. They verify focus and saved options with a stubbed column service. They do not measure screen reader behavior or replace testing in a real Windows profile.


## Historical checks

The optional scripts under `tests/legacy/` use disposable profiles. Run `PYTHONPATH=tests python tests/legacy/assistant_panel.py 162.0 smart` for the original assistant panel. For the current settings page use `tests/ai_restart.py`.

## 1.0.4 checks

Run from the root with PYTHONPATH=tests and Thunderbird unpacked as described above. Run python tests/legacy/message_headers.py 162.0 smart for the six header cases and python tests/legacy/address_filter.py 153.9.0esr smart for address filtering. Both use a disposable profile with synthetic mail and write PNG screenshots to the working directory. Run BASELINE_XPI=/path/to/ShiftBird-1.0.3.xpi python tests/upgrade.py 162.0 to check retention of sample settings.

## 1.0.5 checks

Run PYTHONPATH=tests python tests/legacy/folder_scope.py 162.0 smart and repeat with 153.9.0esr. Two disposable accounts include an extra nested folder and matches across domains. The script checks scope switching, no results, clearing, Escape and the single search button. It opens and closes the search window separately via Enter, click and F7.

## 1.0.6 checks

Run python tests/date_ui.py 162.0 smart and repeat with 153.9.0esr (Polish, Central European time). The fixture uses a current Received timestamp and historical sent dates.

## 1.0.7 checks

Set SECONDS_BASELINE to the path of the 1.0.6 XPI when running the 1.0.6 checks above. The harness injects a saved preference for seconds into the disposable baseline, verifies seconds are visible and upgrades to the unmodified current XPI. It also checks recipient and date alignment after resizing the reader through seven resize requests (the host may enforce a minimum width).

## 1.0.8 checks

Run python tests/date_ui.py 162.0 smart and repeat with 153.9.0esr. The date fixture checks native flag toggling, avatar alignment, narrow and avatar-free headers, resizing and conversation flags.

## 1.1.0 checks

Run `python build.py` and `node tests/ai.cjs` to check masking, token estimates, error handling, cancellation and response formats. See the restart checks below for the integrated settings page.

## 1.1.1 checks

Run `python tests/date_ui.py 162.0 smart` and repeat with 153.9.0esr on a Polish installation. The date popup must contain only the date title and three time rows. The fixture checks hit targets, second-free compact formatting, date details, a five-second interval, missing Received, focus after Escape, the star and the conversation cards.

Use `python tests/responsive.py` with Playwright and CHROMIUM set to the Chromium executable. The layout matrix includes all three AI settings tabs. Run `python tests/languages.py` for preview changes and empty prompt controls. Test data are synthetic.

## Settings and migration checks

Run python tests/ai_restart.py 162.0 and repeat with 153.9.0esr on Linux. Use disposable profiles only. The driver installs a test copy in two consecutive application processes. It checks legacy migration, settings, synthetic credentials, Unicode prompts and a saved model list. The file scan looks for a synthetic UTF-8 and UTF-16LE marker in files below 64 MB. This cannot exclude compressed records, old database pages, backups or server logs. Model discovery and permission responses in tests/check.py are simulated.

## 1.3.1 regression tests

Run `python tests/perf.py 162.0` and `python tests/drag.py 162.0` with the unpacked Thunderbird directory, then repeat for 153.9.0esr. Run tests/perf.py separately from tests/search_profiles.py because they share a port.

The benchmark uses 3,000 synthetic local messages. It times sender, combined criteria and full-text lookups, checks cancellation and verifies all IDs in a broad query are unique. Results vary with hardware, folder state and network access. The Thunderbird fallback still handles attachment criteria and unavailable message bodies.

The headless drag test opens separate message and compose windows. It uses synthetic DOM events and a simulated source node, with Thunderbird's native transfer format and compose drop handler. It also checks two distinct flavor indexes using separate DataTransfer objects. A physical mouse gesture on Windows and delivery through a live account are outside this test.

## Continuous compatibility

[GitHub Actions](https://github.com/Lipskus/ShiftBird/actions/workflows/compatibility.yml)
checks Mozilla's ESR, release, beta and daily Linux x86-64 builds (Polish locale) at 05:27 UTC.
A new version, SHA-512 digest or commit triggers native tests. Monday, manual runs
and relevant pushes to main always test all four. Cache eviction simply repeats tests.

The workflow verifies Mozilla archive checksums, builds the XPI, then starts
Thunderbird in a loopback-only network namespace with synthetic local mail.
A build above the manifest ceiling uses a disposable probe with only the upper
limit raised. A passing probe does not change published support. Search and AI
scenarios also inject fixture drivers into disposable copies. No live AI provider is used.

Artifacts retain build metadata, scenario results, logs and captured screenshots
for 14 days. The suite checks three reading layouts, the date popup, saved searches,
3,000-message search pagination and cancellation, simulated cross-window attachment
transfer, AI settings after restart and a synthetic secret marker on disk.
Check real OS drag gestures on Windows separately. A failure creates or updates
one issue per channel. Close it once verified. If issue creation is disabled, use the Actions logs.

## Extended regression

[Quality roadmap](qa-roadmap.md) · [Extended runs](https://github.com/Lipskus/ShiftBird/actions/workflows/regression.yml)

On relevant pushes, Mondays at 06:47 UTC and manual dispatch, six native jobs split reading, layout and integration across ESR and release. A separate Chromium job runs four mocked-page suites including 1,368 combinations (19 states × 3 sizes × 2 themes × 12 languages). Review each suite separately from the four-channel compatibility run.

Run `node tests/search-match.cjs` for header predicate edge cases. The extended integration suite also starts from the SHA-256-pinned 1.3.0 package in downloads and reopens its profile with the current build. Both copies contain a test-only driver. It checks private settings, notes and key access across a restart, distinct from a signed store update. Above 162 the historical fixture also receives a test-only ceiling override.

## Data, desktop, visual and performance jobs

Use [the acceptance register](qa-acceptance.md) to review coverage and [the roadmap](qa-roadmap.md) for exclusions. All schedules use UTC. Scheduled execution depends on GitHub runner availability.

| Workflow | Trigger | Evidence |
|---|---|---|
| [Data and delivery](https://github.com/Lipskus/ShiftBird/actions/workflows/quality.yml) | Relevant pushes, Monday 07:04, manual | Two independent builds, permission checks, provider and data fault tests, ephemeral signature fixtures, MIME, offline searches, SMTP and upgrades |
| [Desktop clients](https://github.com/Lipskus/ShiftBird/actions/workflows/desktop.yml) | Client source or runner changes, Monday 07:18, manual | Verified Windows and macOS stable builds. Search profiles, simulated drag and settings restart using synthetic profiles |
| [Visual regression](https://github.com/Lipskus/ShiftBird/actions/workflows/visual.yml) | UI or visual test changes, Monday 06:19, manual | Forced-colors and keyboard checks, navigation stress and before/after images for changed pages |
| [Native scale and endurance](https://github.com/Lipskus/ShiftBird/actions/workflows/bench.yml) | Source or benchmark changes, first day of each month 02:39, manual | Five sizes, three profiles, two orders, per-run metrics. Additional two-hour soak monthly or by manual selection |
| [Review candidate](https://github.com/Lipskus/ShiftBird/actions/workflows/review.yml) | Manual, main only | Conservative check of six workflows at one SHA. Confirm any remaining manual checks separately |

### Fast checks

Run from the root using Node 22+ and Python 3.12+. These use an in-memory provider, simulated faults, synthetic contacts and a clean copy of src.

```sh
node --test qa/*.cjs
python3 qa/guard_test.py
python3 qa/readiness_test.py
python3 qa/release.py
python3 qa/corpus.py
```

The native tests use loopback for local test infrastructure and Marionette. Do not direct them at a personal profile or pass production credentials. The SMTP sink never relays. Python fixtures check IMAP and POP wire data before writing messages into separate disposable stores. This does not exercise Thunderbird's complete server synchronization stack. The paired benchmark compares end-to-end automation latency, including Marionette overhead. It is not a direct measure of repaint time. Compare both orders and inspect the raw samples before assigning a performance defect.

Failures in compatibility checks are grouped by channel. The separate triage workflow groups failures of other suites by workflow, linking to failed jobs without ingesting untrusted output. It does not update the add-on store or deploy anything.

### Selection and scroll diagnostics

Each runner compares a clean client, the original ShiftBird 1.3.1 at `6ebd5c6` and the candidate on the same local dataset. The second pass reverses the order. The driver validates the input digest, version, seed, iteration count and XPI hashes across passes. Compare the candidate to both controls. A smaller gap to the clean client is desirable even with a faster candidate.

- `interaction_ms` retains the combined scroll, selection and automation round trip. The split warm-up runs before this series. Compare within a run.
- `scroll_viewN_ms` and `select_viewN_ms` run inside Thunderbird for both list preferences (0 and 1). Each operation waits for two animation frames, allowing a repaint before the next operation. Four warm-up samples per view are excluded. This measures a frame opportunity, not completion of MIME loading or remote images.
- Warnings require both orders to exceed the limit and an absolute difference of at least 2 ms (2 KiB for memory). Against the pinned extension the threshold is 10% for medians and 20% for p95. Against the clean client interaction medians target 10% (5% for 100k), other metrics 20%. Inspect tail latency and rerun before attributing noisy results to a change. Search uses the same six queries per enabled profile, discarding the first.

### Investigating large-folder variance

[Selection diagnostics](https://github.com/Lipskus/ShiftBird/actions/workflows/selection.yml) is a separate manual diagnostic that also runs when its driver or workflow changes. It never modifies an existing Thunderbird profile. The A build is pinned to the first optimization pass (`0fd4095`), B is the checkout. Two isolated Linux runners alternate ABBA and BAAB. Each runner repeats the experiment in a second disposable profile with the opposite global indexing preference. Both variants see the same local 250,000 messages in each profile. The preference is confined to the fixture.

Each PROFILE record contains 50 measured random jumps after ten warm-ups. View 0 is cards and view 1 is the table. The four medians in milliseconds measure the combined operation, the second Marionette round trip confirming selection, synchronous scrolling and synchronous selection. These medians are not additive. The last two exclude work scheduled after returning to the event loop. The counters contain calls and cumulative wall milliseconds per block for selected functions in instrumented test XPIs. Action checks run within window refreshes. Do not add nested counters. Byte growth of the index files is only a proxy for indexing activity. Compare variants within each view, machine and index setting. Installation, warm-up, cache history and background jobs may affect results. Use the independent uninstrumented benchmark to validate the trend.
