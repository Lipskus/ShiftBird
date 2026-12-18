# ShiftBird 1.4 architecture progress

## 2026-12-18 · Standard-API workspace roadmap planning

Adam requested a roadmap following the feasibility research. [New gated roadmap](architecture-workspace-roadmap.md) defines six target weeks of test-only feasibility (W1–W6), then an explicit maintainer choice at D1 and a conditional eight-week implementation/regression path (W7–W14). The first task remains original stage 6 plus fixture preparation, not production migration. Keep the existing branch, package/permissions and acceptance gates; preserve legacy implementation until proven and approved. Safety/identity/vault, native handoffs, realistic same-revision 250k performance and independent security review are mandatory before recommending a standard-only release. No test or runtime change in this planning update; no skipped test credited, no release authorization or date. The existing Thursday schedule is unchanged; reporting uses original stage and workspace W numbering. No repeated audit or assumed store baseline.

## 2026-12-18 · Alternative workspace research (documentation evidence)

Adam requested a comprehensive search of Thunderbird API documentation to investigate an Experiment-free custom mail space, with security of users as a priority. [Feasibility report](architecture-workspace-feasibility.md) records 236 successfully parsed and hash-matched JSON schemas (four exact ESR/Release MV2/MV3 upstream refs) and the four associated permission description files, documentation, relevant guides and the feature-to-API matrix. No workspace code or manifest changes. New standard candidates include spaces.create for an extension-owned view, sorted messages.list and getHeaders from TB 153, messengerUtilities helpers, contact photos and folder quota. MV3 provides no missing native chrome or secret-storage solution. The report proposes an isolated read-only space spike before considering a product change.

The native header, toolbar and editor cannot be replaced in-place using standard APIs; the new workspace could have its own equivalent layouts/columns, while keeping native reader/compose for safety and gaps. Direct message mutation needs separately approved narrow permissions, and vault/restart/identity migration, exact signed/encrypted message rendering, native filter/fetch commands, attachments and same-revision 250k benchmark remain unsolved or untested. The official review policy also applies to independent distribution. Source-code review guidance creates an additional build-process consideration. No new runtime tests executed; prior 2/2 capability run remains evidence specific to the earlier fixture, not a pure-standard-API prototype. Reject any plaintext downgrade or publication without approval. Stage 6 remains next; no merge or external communication.

## 2026-12-17 · Recovery planning (no new engineering acceptance)

Adam requested an action plan following the rejection. A [recovery and distribution-readiness plan](architecture-recovery-plan.md) has been added and linked from the roadmap. It proposes a single independently distributed XPI (pending normal-installation proof and separate release approval), and local upstream API proposals for eventual store eligibility. The official Thunderbird installation instructions document installation from file; actual unmodified ShiftBird installation after the rejection still needs testing. Retain all previously agreed functionality, identity, security, preferences, manifest and compatibility limits. Stage 5 remains complete; stage 6 is next, alongside unfinished stabilization. Targets are conditional on preceding evidence. No new runtime or test changes, no CI success claimed for this documentation change, no publication, merge, or external contact. Existing weekly schedule is unchanged.

## 2026-12-17 · Stage 5 audit completed early

Adam authorized the immediate audit after the ATN rejection. The [complete audit](architecture-audit.md) covers 11 methods, one event (11 action kinds) and 14 layout modes, including the bundled native source fragments, 13 unique internal imports, seven XPCOM contracts, preference writes, event hooks and DOM/CSS integration. Both the store-equivalent 6ebd5c6 and the audited 0222a99 source were inventoried. The lexical inventory includes indirect/declaration limitations explained in the audit. No migration or source package change.

[Capability checks](https://github.com/Lipskus/ShiftBird/actions/runs/50063947096) passed 2/2 on isolated Linux ESR 153.9.0esr and stable 162.0 with the exact development package before test driver injection; same manifest and no version ceiling override. Actual read behavior verified for public folder identity, eight unique messages, one synthetic attachment's exact bytes, inline body text, and address-book listing. The legacy folder URI differs from the public folder ID on both channels. The API methods for selection/display, layout/grouping, compose and address-book UI were exposed but not invoked in this read-only comparison. No profile SDR replacement, arbitrary native chrome, list-column or density API was established. There is no parity or store approval from this run.

Reproducible development hash and policy pass unchanged. 110 QA Node tests, 4 artifact guards and 5 readiness tests passed on audited source. Previously queued [macOS arm64 job](https://github.com/Lipskus/ShiftBird/actions/runs/50012329906/job/154164796986) now passed stable 162.0 search_profiles, drag and ai_restart on the same development XPI, no compatibility override. Intel runner and physical desktop checks remain pending.

**Next:** stage 6 adapters and boundary validation with the legacy path exclusively. Prioritize mail folder identity, exact message reveal, native contacts, then layout/search comparisons. Keep native chrome and protected storage and preserve all current permissions, ID, version, and supported builds. The store remains blocked while unsupported custom Experiment remains present; do not resubmit. Existing scheduled roadmap should follow this updated decision and verified stage, continuing unfinished stabilization in parallel. No external messages, publication or merge.

## 2026-12-17 · Store eligibility blocker (supersedes the observation gate above)

The maintainer reports that ATN rejected 1.3.1 because the custom `classicBird` Experiment is not an eligible published API draft and disabled the submitted version. The review was incomplete. The earlier public listing and downloaded XPI remain evidence of package availability at intake, but do not establish an approved, continuously available baseline. Retain the package hashes, test results and screenshots. Do not advance to the migration audit solely because four calendar weeks have elapsed from the listing date.

The current [upstream Experiments repository](https://github.com/thunderbird/webext-experiments) lists calendar and NotificationBox drafts. Neither is a general replacement for ShiftBird's native UI integration. The [Thunderbird linter](https://github.com/thunderbird/webext-linter) identifies unsupported Experiments as a review blocker. Removing individual API calls while retaining a custom Experiment does not resolve that acceptance criterion. Passing local tests also does not establish ATN approval.

Continue safe stabilization and preserve the existing functionality. A change to the roadmap's observation gate or a decision to prioritize store compatibility over current feature parity requires the maintainer's direction. The proposed next decision is whether to start the API feasibility audit early, pursue upstream API support, or retain full functionality through a separate distribution channel. No production code, add-on identity, manifest permissions, or compatibility changes are made by this record. No resubmission or external communication.

## 2026-12-17 · Week 1 of 4 · Stabilization in progress

The [public version history](https://addons.thunderbird.net/en-US/thunderbird/addon/shiftbird/versions/) dates 1.3.1 to **2026-12-16**. Observation runs through 2027-01-12 inclusive. The first possible audit date is **2027-01-13**, subject to evidence review. No audit, migration or release decision yet. The [listing](https://addons.thunderbird.net/en-US/thunderbird/addon/shiftbird/) showed two users and [zero reviews](https://addons.thunderbird.net/en-US/thunderbird/addon/shiftbird/reviews/) at intake. This is too little feedback to establish stability.

### Package identity

| Package | SHA-256 |
| --- | --- |
| [ATN file 1057426](https://addons.thunderbird.net/thunderbird/downloads/file/1057426/shiftbird-1.3.1-tb.xpi), 276.2 KiB, Thunderbird 153.0–162.* | `1b27e60b8df7b5ecacbbe31be7bcbb65ea4e53255c4d748e310c37621ef60c3d` |
| [Development 0222a99](https://github.com/Lipskus/ShiftBird/commit/0222a99e4d7abed339e24b1dd93f51f7238a732d), 1.3.1, 153.0–162.* | `005fde55185d28a6caee35c42797cae451521dd7392b615df3baa4aa12b40a6c` |
| [Open PR #2](https://github.com/Lipskus/ShiftBird/pull/2), b748b8a, test only | `b21feb173c165093b0ea30cf6a68cad0f019ffbb91e171e6a55e1d0693179d0d` |

Both Linux jobs verified the download against the store link digest. The store and development manifests match, including ID `{565b5f33-1ed0-4c2e-95d2-6235940dd277}`. Only bundled `native.js` differed among archive members. An independent offline build of [6ebd5c6](https://github.com/Lipskus/ShiftBird/commit/6ebd5c6b232c0128801d40d31eb6c43c52c8a5f0) matched the store SHA-256. Use that control for historical performance. The source date does not determine the observation window.

### Two reported regressions

[Baseline evidence](https://github.com/Lipskus/ShiftBird/actions/runs/50012329906) reproduced both on Polish Linux x86-64 ESR 153.9.0esr (20261207181813) and stable 162.0 (20261203224436). Disposable profiles, synthetic local mail, loopback only, no ceiling overrides. Screened PNGs of cards, table and recipient, build metadata and checksums are in the [ESR](https://github.com/Lipskus/ShiftBird/actions/runs/50012329906/artifacts/17096213269) and [stable](https://github.com/Lipskus/ShiftBird/actions/runs/50012329906/artifacts/17096885577) artifacts through 2027-03-17. Headless screen 1920×1080, requested window 1780×960. These are capture records, pending visual sign-off.

- Save an AND profile, select OR without updating the saved profile, close and reopen via F7. The store driver copy returned to AND. The saved AND remained intact. The observation test explicitly expects this defect.
- Dispatch a context menu event on the visible custom single recipient in the unchanged store XPI. The event was unhandled and no ShiftBird menu appeared. [Earlier diagnostic](https://github.com/Lipskus/ShiftBird/actions/runs/50004449486) recorded native sender popups on a separate branch.
- [Five targeted jobs passed](https://github.com/Lipskus/ShiftBird/actions/runs/50011915642). Both original store reader suites passed their existing checks. On both clients the pinned PR passed reader and conversation menu assertions and finder reopen tests (two AND results, eight OR results, saved AND preserved). Chromium checks passed with simulated APIs. Search uses instrumented copies. Physical mouse and OS clipboard behavior remain unverified. Keep the existing PR separate. No runtime change on this branch.

### Other checks and open risks

- Local Linux, Python 3.12.16 and Node 24.24.0, development source 0222a99. Two identical builds and package policy passed, 110 Node QA tests passed with no skips, 4 artifact guard and 5 readiness tests passed, 18 MIME specimens generated and parsed. Local Chromium was missing, so the PR browser result above comes from CI.
- No full suite at 0222a99. On 9e8bce6 the [four channels](https://github.com/Lipskus/ShiftBird/actions/runs/49864466882), [extended regression](https://github.com/Lipskus/ShiftBird/actions/runs/49864466858), [data](https://github.com/Lipskus/ShiftBird/actions/runs/49864466932), [visual](https://github.com/Lipskus/ShiftBird/actions/runs/49864466916) and [benchmark](https://github.com/Lipskus/ShiftBird/actions/runs/49864466886) workflows succeeded. Pre-release probes do not extend support.
- [Issue #1](https://github.com/Lipskus/ShiftBird/issues/1) remains open. [Desktop clients](https://github.com/Lipskus/ShiftBird/actions/runs/49864466909) passed Windows, macos-15-intel was cancelled with no runner or steps recorded. No product failure established. The [independent macos-15 job](https://github.com/Lipskus/ShiftBird/actions/runs/50012329906/job/154164796986) was queued at the evidence cutoff. Check its result next time. It cannot certify the Intel job.
- Physical OS-01 through OS-07, real distribution upgrades and recovery, long soak and same-revision candidate checks remain pending.

### Historical paired baseline · stable 162.0

From the [2026-12-16 run](https://github.com/Lipskus/ShiftBird/actions/runs/49864466886). Each size used a different runner. Values in ms, original = rebuilt 6ebd5c6, development = 9e8bce6. Interaction includes automation. Search is reported per profile.

| Messages | Original cards median / p95 | Original table median / p95 | Original search median | Development search median |
| ---: | ---: | ---: | ---: | ---: |
| 1000 | 53.14 / 71.52 | 79.28 / 110.53 | 37.50 | 30.00 |
| 10000 | 37.91 / 48.09 | 56.49 / 76.70 | 48.50 | 59.50 |
| 50000 | 62.55 / 92.26 | 82.99 / 111.95 | 365.00 | 359.50 |
| 100000 | 48.15 / 61.89 | 67.06 / 88.44 | 415.00 | 402.50 |
| 250000 | 65.38 / 95.16 | 87.65 / 125.54 | 1104.00 | 933.50 |

At 10k the development search median was slower in both orders (+25.5%, +20.0%). Clean-client interaction and selection warnings also remain at smaller sizes. An [earlier run](https://github.com/Lipskus/ShiftBird/actions/runs/49863927313/job/153655869306) measured 87.50 ms for the original and 61.00 ms for 6fbbd98, with different code and workload. Recheck the 10k case with one fixed harness before attributing a regression. Continue feedback collection and desktop follow-up during weeks 2–4. Preserve critical-fix-only scope.
