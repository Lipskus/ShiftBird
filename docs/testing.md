# Test guide

Build the XPI using the commands in the [README](../README.md). Run tests from the project root. Use disposable profiles in an isolated test environment.

## Browser checks

Install Python Playwright and its Chromium browser, or set CHROMIUM to a compatible executable. These checks use simulated accounts and APIs.

```sh
python tests/check.py
python tests/studio.py
python tests/languages.py
python tests/responsive.py
```

Set SHOTS to an existing directory to regenerate screenshots during responsive checks. The matrix covers 17 interface states, three viewport sizes per state, two themes and 12 languages. It checks overflow and selected controls, not translation quality or screen reader output.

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
