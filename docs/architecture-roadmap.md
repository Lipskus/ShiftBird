# ShiftBird roadmap for reducing Experiment API use

**Status** · Proposed 1.4 workstream · [1.3.1 development baseline](https://github.com/Lipskus/ShiftBird/tree/9e8bce6ce0ad45eb658dfc84c248621c69c633f2) · No release date committed

Keep one add-on and preserve the existing user experience. Use built-in Thunderbird APIs wherever they deliver the same behavior on supported clients. Keep the smallest necessary privileged implementation for everything else. A migration that drops a feature, weakens protection or slows down common use stays out of the release.

## Delivery sequence

Weeks originally started at confirmed store availability of the baseline release. These remain planning targets. Each phase depends on evidence from the previous one.

**2026-12-17 maintainer decision:** following the ATN rejection and disabling of 1.3.1, Adam authorized the stage-5 API audit immediately. The public observation gate is waived for this audit. Preserve the week 1 stabilization evidence and continue outstanding compatibility/QA work. The listing date alone does not establish an accepted store baseline. [Completed audit and capability results](architecture-audit.md) document the current blockers. Next work is stage 6 (legacy-only adapter boundaries and tests), with all later behavior and release gates preserved. A custom Experiment remains a store eligibility blocker under the current policy; a passing candidate assessment must also address that policy.

**Recovery and distribution readiness:** See the [2026-12-17 recovery plan](architecture-recovery-plan.md) for the proposed six-week, gate-driven sequence following ATN rejection. It adds preparation for an independent single-XPI distribution route and upstream API proposals, while retaining every engineering and QA gate below. Neither publication nor external communication is authorized by this plan.

**2026-12-18 alternative architecture research:** [Experiment-free custom workspace feasibility](architecture-workspace-feasibility.md) examines all 240 upstream schema/permission files across supported ESR and Release, MV2 and MV3. An extension-owned space is promising for ShiftBird's appearance without native chrome ownership. Secure storage migration, protected-message rendering, mailbox write permissions, native integration and large-folder performance remain gates. The proposal does not authorize removal of legacy code or permissions changes; stage 6 remains the next eligible engineering stage. Independent distribution is subject to Thunderbird security policies too.

**2026-12-18 standard-API workspace roadmap:** [Detailed 14-work-week plan](architecture-workspace-roadmap.md). W1–W6 are reversible feasibility and test-only work, paired with the existing stages 6–8; the first eligible task is original stage 6 plus W1's fixture and boundary preparation. W7 onward requires Adam's explicit architecture decision after safety, data, feature and 250k-message feasibility gates. The calendar is a conditional target independent of confirmed store availability. No new permissions, product migration, merge, distribution or release are authorized. Keep the existing roadmap QA/release gates and weekly reporting; if the alternative is blocked, retain the legacy path and report the gap.

| Weeks | Work | Condition for advancing |
|---|---|---|
| 1–4 | Stabilize 1.3.x. Collect voluntary reports, reproduce defects on synthetic mail, fix critical bugs and keep compatibility checks running. Freeze new features. | Record the actual store package hash separately from the development build. Save baseline screenshots, supported versions, performance results and known failures. If feedback is sparse, record the gap. |
| 5 | Audit every dependency below, including calls inside native code. Document supported versions, privilege required, candidate API and missing behavior. | Each operation has a test, a fallback decision and an accountable maintainer. Record the results of capability checks on ESR and stable. |
| 6 | Put calls behind small modules for mail, layout, contacts, search, protected storage and UI events. Preserve the existing schema, add-on ID and data format. | No direct calls from feature pages outside the adapter. Existing behavior passes with the legacy implementation. CI flags new unregistered dependencies. |
| 7 | Pilot one read-only operation. Start with current folder identification, then try revealing a message and opening contacts separately. | Verify identical folder identity, focus, selection and navigation in all window types. Keep native behavior for unsupported cases. Revert each pilot independently. |
| 8 | Evaluate layout changes and query paths. Split native UI setup and teardown by feature. Move only operations that pass comparison. | A failing module leaves other modules usable. Prove that the original UI and user settings return after disabling the add-on. |
| 9 | Run full regression, upgrade, rollback, privacy and scale checks on one candidate revision. | Complete the automated and physical checks below. Keep blocked migrations on the previous path. |
| 10 | Review the evidence. Update the dependency register, documentation, release notes and reviewer notes. | Decide whether to release. Publish separately only after approval. Keep the previous package available for recovery. |

## Baseline dependency register

The [schema](../src/schema.json) contains 11 methods and one event in `classicBird`. The bridge also bundles native code through [build.py](../build.py). Count internal services, preference writes, event handlers and DOM selectors during the audit. Combining several calls into one method does not reduce privilege.

| Entry | Proposed treatment | Required evidence or reason to keep it |
|---|---|---|
| `configure` | Split setup by window and feature. Keep native DOM integration isolated. | Reapply settings repeatedly, then disable and re-enable. No duplicate bars, stale listeners or lost custom buttons. |
| `layout` | Evaluate each of the 14 operations separately below. | Match the current pane, persisted choice and per-folder behavior. |
| `show` | Trial mail tab selection with built-in APIs. | Reveal the exact message in the right folder, including cross-account results, filters and missing messages. |
| `open` | Trial built-in message display for simple opens. | Preserve reuse of existing windows, keyboard focus, result order and previous/next navigation. Keep native result-set handling where necessary. |
| `nativeContacts` | Trial opening or focusing the address book through standard tab or space APIs. | Reuse an existing address book and preserve the user's active mail tab. |
| `nativeImport` | Keep the native wizard until an equivalent entry point exists. | Test cancellation, duplicate handling, Unicode and address book choice. Creating contacts alone does not reproduce the wizard. |
| `searchPage` | Compare the existing standard query path with the native scanner by query type. | Identical result IDs, ordering, negative conditions, cancellation, offline behavior and latency. Preserve native acceleration for gaps. |
| `finishReply` | Keep standard compose calls in the background. Isolate draft insertion and attachment picker behavior. | Test reply, reply all, signatures, HTML and plain text, failed opening, duplicate clicks and draft recovery. |
| `finishNote` | Keep storage logic outside the native UI. Narrow the acknowledgement channel. | Confirm save or delete only after successful storage. A failed operation preserves the previous note and edited text. |
| `aiResult` | Keep provider logic in extension code. Use standard messaging for extension-owned views. | Match request IDs to the correct panel and message. Drop late responses after cancellation or navigation. |
| `protect` | Retain the profile encryption service until an equivalent, reversible migration is proven. | Read existing encrypted values. A locked profile must never trigger plaintext writes, empty overwrites or loss of keys. |
| `onAction` | Validate event kinds and field types. Keep only events crossing the privileged boundary. | Reject unknown actions, stale requests and malformed data. Exercise all branches of [background.js](../src/background.js) and remove listeners on shutdown. |

### Layout operation decisions

| Operations | First experiment | Acceptance check |
|---|---|---|
| `folder`, `current` | Compare standard mail tab reads with the existing result. | Preserve account, folder identity and last visible pane when settings have focus. Never substitute a display name for a URI. |
| `bottom`, `right`, `window` | Evaluate mail tab layout and visibility updates. | Test pane widths, restart, locked settings and separate-window navigation. Hiding a pane alone is insufficient. |
| `date`, `flat`, `thread` | Verify grouping and sorting independently. | Keep selection, thread expansion and folder-specific choices. |
| `view`, `density` | Check whether built-in APIs expose both values reliably. | Distinguish cards from table and compact from standard without overwriting user preferences. |
| `columns`, `saveColumns` | Keep the column adapter pending full per-folder support. | Preserve order, width, visibility and the private note column. Cancel writes if the active folder changes. |
| `diagnose`, `customHeader` | Isolate native inspection. | Detect customizations without changing them. Restore the original UI on failure. |

## How to migrate one operation

1. Capture the old behavior in a failing-case fixture and a success fixture. Record the version, platform and expected outcome.
2. Check both availability and behavior of the built-in API. Run read-only comparisons on synthetic data. Never replay a send, write, import, provider request or other action with side effects.
3. Select one implementation before execution. If the result of a write is uncertain, reconcile state before any retry. Keep an independent switch to return to the proven path.
4. Force a missing API, exception, stale response and window close. Clean up the affected feature and preserve pending edits. Never silently downgrade encryption or change recipients.
5. Remove the old implementation only after every supported client passes. Otherwise record exactly which case still needs it. Keep the identifier and storage keys stable across upgrades.

## Release evidence

- **Behavior and appearance.** Compare ShiftBird, hybrid and native modes, bottom and side previews, standalone windows, composer, cards and table. Cover narrow widths, scaling, themes, keyboard focus, sent and received mail, S/MIME, mailing lists, Reply-To, Cc, Bcc, date details, quick reply and attachment drag between windows. Complete the [acceptance register](qa-acceptance.md), including manual checks.
- **Data and privacy.** Upgrade from the actual store build on a disposable profile. Verify notes, templates, three-rule searches, AI model and key, toolbar placements and draft recovery after restart. Verify rollback on a copy. Scan logs and extension storage for synthetic secrets. Never use real mail or provider credentials.
- **Performance.** Compare clean Thunderbird, original 1.3.1 and the candidate on the same runner. Run 1k, 10k, 50k, 100k and 250k messages in both orders. Review cards and table separately, median and p95, and first versus repeated passes. Investigate warnings using the [selection diagnostics](testing.md#investigating-large-folder-variance). Repeat ambiguous results. A confirmed user-visible regression blocks the affected migration.
- **Compatibility.** Require the [test suite](testing.md) on the same commit, including ESR and stable. Use beta and daily as early warnings. Record skipped and pending jobs. An altered test manifest cannot establish store compatibility.
- **Decision record.** For each operation record status (retained, partial, replaced), reason, supported versions, evidence link and rollback procedure. Compare baseline and final privileged operations, service imports, preference writes and native UI hooks. Review the register after every major Thunderbird release.

### Scope and references

A remaining Experiment API still requires unrestricted access. This roadmap does not promise a reduced installation permission prompt. Keep one package. No automatic publication, permission expansion or user telemetry is part of this plan.

[Thunderbird Experiments](https://developer.thunderbird.net/add-ons/mailextensions/experiments) · [Supported UI elements](https://developer.thunderbird.net/add-ons/mailextensions/supported-ui-elements) · [Mail tabs](https://webextension-api.thunderbird.net/en/esr-mv2/mailTabs.html) · [Quality roadmap](qa-roadmap.md)
