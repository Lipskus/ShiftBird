# ShiftBird quality plan

The first milestone is repeatable regression testing of the current code. There is no store login, release upload or compatibility change in this plan. Keep automated tests on synthetic data and separate profiles. Use a disposable copy for experiments above the supported maximum.

## Scope and evidence

The original 260 functional and 150 cross-cutting scenarios are estimates. Deduplicate them by user outcome before assigning case IDs. Count one scenario once even when run on four channels, at five scale factors or in twelve languages. A green run describes the selected checks on that platform only. Record skipped, manual and blocked checks separately.

Each case needs a stable ID, risk, prerequisites, fixture, steps, expected outcome, runner, execution tier and evidence. Tie each reproducible defect to a regression case. For data-loss or privacy risks require a negative case as well as a positive one.

## Delivery order

| Phase | Deliverable and priority | Exit evidence |
|---|---|---|
| 1. Baseline | P0. Wire existing Thunderbird and browser checks into CI. Separate old assertions, infrastructure failures and product regressions. | Per-suite result, timing, logs and images where available. Establish which scripts pass on the current UI. |
| 2. Data and recovery | P0. Compare clean install, upgrade from each supported predecessor, restart, disable, uninstall and reinstall. Upgrade Thunderbird on the same disposable profile. Preserve custom toolbars, identities, notes, templates, searches and AI settings. Interrupt writes, simulate read-only storage and restore backups. | Compare semantic snapshots before and after each transition. Verify decryption, no duplicate records, reversible UI changes and explicit recovery errors. |
| 3. Mail and privacy | P0. Test multiple accounts and identities, local IMAP/POP/SMTP fixtures, offline transitions and concurrent windows. Check reply targets, Bcc, remote content, optional headers, MIME and attachments. Use synthetic signed, expired and invalid S/MIME and OpenPGP samples. | Verify recipients and attachment hashes at the local sink. Zero unexpected remote requests. Separate badge geometry from signature validity. |
| 4. Search and AI | P0. Test account scope, same local part across domains, negative operators, AND/OR, missing values, Unicode, pagination, cancellation and three-rule persistence. Use a local fake provider for consent, preview, masking, disabled mode, errors, timeouts and malformed output. | Compare exact result IDs and mock request bodies. Scan profiles, exports, logs and artifacts for synthetic markers before upload. |
| 5. UI and authoring | P1. Three reading layouts, table/cards, threads, compose, signatures, templates, notes, contacts/import, themes, wizard, integration modes, peer add-ons, focus and keyboard navigation. Include long names, RTL content, emoji, DST boundaries and 12 UI languages. | Assert visibility, focus order, clipping, alignment and duplicate controls. Review reference images per OS with stable fonts, locale, time and masked dynamic regions. Never auto-accept changed baselines. |
| 6. Performance and endurance | P1. Compare clean and enabled profiles on the same machine. Measure startup, folder switches, search, first result, memory and UI stalls at 1k, 10k, 50k, 100k and 250k messages. Add seeded random actions, parallel windows and extended idle/reopen cycles. | Save dataset hash, seed, machine, medians and p95. Investigate repeatable slowdowns over 20% after warm-up and multiple runs. Establish baseline before enforcing limits. |
| 7. Desktop and release | P0 before claiming platform support. Add Windows first, then macOS. Cover real drag gestures, display scaling, high contrast, keyboard and screen-reader review. Verify XPI contents, ID, permissions, source reproducibility, checksums and upgrade from the store package. | Publish a readiness report for the exact unmodified XPI, separate from probes. Require human sign-off on unautomated items. |

## Execution policy

- On source changes, run package, logic, browser and critical native scenarios. Keep fast failures visible independently of slow runners.
- Daily, detect changed Mozilla builds and repeat the channel checks. On Monday or manual dispatch, run the extended regression suite. Exercise ESR and release first when onboarding expensive suites.
- Monthly, run endurance, fault injection and large datasets on a budgeted isolated runner. Measure costs before enabling scheduled heavy loads.
- Before a release, rerun supported platforms with the actual candidate, check migrations and manually verify OS-specific gestures. A preview failure creates an investigation, not an automatic change in support.
- Block release on reproducible data loss, privacy leaks, incorrect recipients, corrupt attachments, broken installation or failed mandatory supported-channel checks. An infrastructure failure means unverified. Record owner, linked issue and retest date for any waived minor defect.

## Implementation and evidence

[Acceptance register](qa-acceptance.md) · [Test instructions](testing.md)

Desktop automation uses a verified Polish stable client on Windows and macOS, with synthetic inputs. Inspect each platform result individually. Firefox-style expansion of the manifest maximum only occurs on a disposable test copy. Historical 1.0.3, 1.1.4, 1.2.0, 1.2.1 and 1.3.0 packages use test drivers. The 1.2 series is archived under qa/fixtures for regression tests only. Hashes are pinned in tests/upgrade.py. Different-ID versions require a separate profile migration decision.

The UI baseline is the source revision named in visual.yml. Review the before/after/difference images before changing the pinned SHA. Review paired measurements on the same runner. Startup to Marionette measures a clean host before temporary installation, not persisted extension startup. First-result timing is sampled in the test driver. The measured RSS covers the parent process. Use physical sign-off for system gestures, screen readers and store upgrades.

## Starting inventory

The original CI runs date_ui, search_profiles, perf, drag and ai_restart plus package and Node checks. Existing standalone scripts for other scenarios need fresh execution against current sources. The browser suite uses mocked APIs; its layout matrix is distinct from native Thunderbird. A synthetic drag event is not a physical mouse gesture. The 3,000-message fixture verifies correctness and records timings without a performance threshold.
