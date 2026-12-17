# ShiftBird recovery and distribution plan

**Date:** 2026-12-17 · **Status:** proposed distribution strategy; authorized architecture audit completed; next engineering stage 6. No publication authorization or committed release date.

## Product principle

Keep ShiftBird as one add-on, with its existing reading layouts, table/cards, header, finder, contacts, notes/templates, privacy, protected AI settings and performance. Maintain the current add-on ID, version, permissions, storage format and supported client range during roadmap work. Do not remove functionality simply to make the package eligible for the gallery. Preserve the proven native implementation whenever parity is unproven.

## Why this plan changed

The maintainer supplied the ATN rejection of 1.3.1: custom `classicBird` is not a published Thunderbird API draft. The submission was disabled and the review was incomplete. A reduction in custom calls alone does not remove this review blocker. The public listing is historical package evidence, not proof of an approved or continuously available release. Stage 5 was explicitly advanced on 2026-12-17, and is complete. See [the audit](architecture-audit.md), [progress](architecture-progress.md) and [acceptance criteria](qa-acceptance.md).

The proposed immediate distribution route is a single independently hosted XPI, if supported by unmodified Thunderbird and authorized by Adam. The longer-term route is eligibility for ATN while retaining parity. Neither route is a release commitment. In particular, do not bypass application security mechanisms or represent an independently distributed package as ATN-approved.

## Ordered work

| Target window from this plan | Work and deliverable | Advance only when |
| --- | --- | --- |
| First week | Stage 6: legacy-only adapter boundaries, negative tests, dependency guard. Continue stability checks and review existing PR #2 separately. Investigate normal installation of the exact archived 1.3.1 and development build from file on supported clients, with isolated profiles and no security/compatibility overrides. Draft a manual installation and recovery guide. | All legacy behavior unchanged on supported ESR and stable; build identity, installation outcome, any blocklist or warning and restoration outcome recorded. |
| Second week | Stage 7: pilot public APIs for folder reads, message reveal and contacts individually. Preserve native folder identity and existing settings; confirm focus, selection, windows, keyboard behavior and failure handling. Keep reversible adapters. In parallel prepare offline documentation for independent distribution: reproducible XPI, SHA-256, source revision, supported builds, privacy, permissions, known limitations, update and rollback instructions. | Each migration has comparative evidence on both clients or is explicitly retained on native behavior. Any independent candidate passes clean normal installation and upgrade/recovery checks. |
| Third week | Stage 8: isolate native layout and search, evaluate available APIs, module failure isolation and teardown. Compare saved UI preferences, search semantics, order, cancellation and latency. Draft general-purpose upstream API requirements and proposed tests locally (no submission). | No feature loss, stale UI or preference corruption; successful restoration after disable/uninstall; missing APIs recorded rather than hidden. |
| Fourth–fifth weeks | Stage 9: same-revision full QA and package checks. Test unmodified candidate on supported ESR and stable, desktop coverage, same-ID clean install, upgrade from archived XPI, recovery on a disposable copy, protection/privacy and simulated AI. Compare clean Thunderbird, archived 1.3.1 and candidate with identical data/workload up to 250,000 messages in both table and cards, both orders, median and p95. Recheck the 10k search warning. Complete or explicitly record remaining physical OS tests. | Evidence for every required gate; confirmed regressions block release. No skipped/cancelled test counted as a pass. |
| Sixth week or later | Stage 10: consolidate dependency register, release notes, checksums, security and compatibility evidence, residual risk and publish/hold recommendation. Re-evaluate current ATN policy and upstream draft availability. | Adam approves any distribution, releases, merge, changes of manifest or communications separately. |

These windows are targets rather than deadlines. They do not restart the public-store observation clock or bypass any acceptance gate. Continue unfinished earlier stages before advancing. Preserve all prior evidence and keep monitoring public issues, policy, and compatibility.

## Distribution readiness (parallel preparation only)

- Propose GitHub Releases as the canonical source of immutable release artifacts and a ShiftBird project page under Sailman as an explanatory installation/download entry point linking to that same artifact. No second edition or fork. Confirm the page/repository arrangement with Adam before publication.
- Test installation via Thunderbird's Add-ons Manager using the original, unmodified XPI on fresh non-personal profiles. Distinguish application refusal, ATN listing disablement, compatibility rejection and an ordinary privileged-access warning. Do not modify security preferences, blocklists, signatures, manifest or identity to make installation succeed.
- Package with two independent reproducible builds, publishable SHA-256 and exact source revision; verify the archive contents, provenance, dependency and linter output. Treat the unsupported-Experiment linter finding as an ATN blocker, not as a suppressed false positive. Other findings need independent review.
- Draft plain-language documentation explaining full privileged access, the reason native code is necessary, local storage/protection, optional AI processing, limitations, and the lack of completed ATN review. Use manual update instructions by default; investigate update URL/hosting and downgrade semantics only as a future separately approved decision. No automatic update changes in this branch.
- Test actual package installation, same-ID update, restart, disable/enable/uninstall and restoration/recovery with synthetic settings and protected synthetic keys. Retain the previous verified artifact; backup/recovery procedures must be tested rather than promised. Do not publish a candidate based on fixture-injected packages alone.
- If the independent route cannot pass ordinary installation without overriding security or a confirmed product/data regression remains, recommend holding distribution and investigate. Do not attempt to circumvent a block.

## Upstream and potential ATN return

Review the standard MailExtension API docs and permitted drafts after every relevant change. The upstream draft repository currently lists calendar and NotificationBox; they do not supply the required native reader/layout/storage integration. Prioritize independently useful capabilities, starting with folder identity and message/context navigation, then UI customization and protected storage. Draft a small capability request for each remaining gap with behavior examples from synthetic fixtures, minimal scope and acceptance tests. Keep drafts local until Adam explicitly authorizes external communication. Do not copy, rename or disguise a custom API as a published one.

Do not resubmit to ATN while a custom Experiment remains disallowed. Reassess if suitable unmodified approved drafts or standard APIs exist, or if policy changes. Require the complete review, parity, privacy, performance and compatibility evidence before recommending a store submission. Upstream acceptance and timelines are outside the project's control.

## Governance

All engineering and documentation updates stay on `roadmap/shiftbird-1.4`, preserving other contributors' changes. No merge to main, publication, version bump, UUID change, permission/compatibility expansion, external messages or comments. Use disposable profiles, fictitious mail, mocked AI and no live secrets or paid services. Record material evidence in English in [architecture-progress.md](architecture-progress.md). The existing weekly automation may execute the next eligible engineering stage and report in Polish; it must not publish or schedule automatic releases. Stop that automation following the final recommendation per its existing instructions. Optional external distribution or upstream submission requires separate explicit approval.

References: [Thunderbird installation guide](https://support.mozilla.org/en-US/kb/installing-addon-thunderbird), [Experiment API drafts](https://github.com/thunderbird/webext-experiments), [review announcement](https://thunderbird.topicbox.com/groups/addons/T6ff545fb6d479da5/temporary-pause-on-new-experiment-api-add-on-reviews), [webext-linter](https://github.com/thunderbird/webext-linter).
