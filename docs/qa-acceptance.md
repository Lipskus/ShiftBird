# Candidate review

Keep a separate copy of the test profile for each platform and use only fictitious accounts. Do not select personal mail or a live provider. Record OS, Thunderbird build, add-on ID, XPI SHA-256 and display settings for every run. Do not upload a profile, API key or private mail.

## Automated checks

| ID | Risk | Fixture and operation | Required result | Evidence |
|---|---|---|---|---|
| DATA-01 | P0 | Exercise each stored data class through save, migration, re-read and delete. Inject read, write, vault and cleanup faults. | No partial replacement. Reject swapped records and recover from the last snapshot. | Data and delivery, Node test names |
| DATA-02 | P0 | Start with historical Thunderbird add-on packages and synthetic preferences, then replace the temporary extension. | One toolbar, saved actions and no duplicate settings tab. | History and integration logs |
| DATA-03 | P0 | Save synthetic settings and notes, reopen the same profile after a normal exit, a forced stop after acknowledged writes, or an ESR to release change. | Settings, notes, templates, saved filters and undo data survive. A key is available only to its own provider and can be forgotten. | ai_restart logs |
| MAIL-01 | P0 | Read loopback IMAP and POP samples using Python and seed two separate Thunderbird stores. Search all accounts and individual accounts offline and after reconnect. | Correct subject, folder and attachment bytes for each domain and negative filter. | search_profiles --accounts |
| MAIL-02 | P0 | Simulate drag from reader to composer and submit to a loopback SMTP sink. | Envelope has three intended addresses. Delivered headers exclude Bcc. Attachment digest is unchanged. | drag --smtp |
| MAIL-03 | P0 | Open 18 synthetic MIME messages, including malformed MIME, an empty body, a newsletter, a meeting and duplicate filenames, in both panes. | Each selected message opens, the date is visible and the toolbar stays in bounds. No remote image fetch in the separate HTML privacy test. | recipients --corpus and html_privacy |
| MAIL-04 | P0 | Generate ephemeral CMS and OpenPGP keys. Verify at signing time, after expiry and after tampering. Render signed S/MIME in Thunderbird. | Offline cryptographic checks distinguish all three states. Thunderbird badge placement is tested separately. | signatures.py and smime |
| FIND-01 | P0 | Search across accounts, reload saved rules, cancel and retry, switch profiles during delayed results, use negative operators and accents. | Expected rows, no duplicates, restored rules and no stale preview. | search-match, search_profiles, check, perf |
| FIND-02 | P0 | Save OR and AND explicitly, switch profiles, restore an unsaved change, toggle rapidly, close and reopen the finder and restart the same Thunderbird profile. | Active profile and last join choice restored; explicit profile remains unchanged until Save changes; AND returns two expected rows and OR eight, including after a real restart. | search-join and search_profiles --restart |
| UX-04 | P1 | Left-click a single To (also with Bcc expanded) and right-click custom To and sender labels in bottom, side and standalone readers, then consecutive recipients in a conversation. Test keyboard menu opening and Escape. Seed a dummy clipboard value before every copy. | Exactly two copy commands, visible menu in bounds, exact email or full name+email in clipboard, no stale address or duplicate popup; opening alone does not copy. Native sender widget is not modified. | address-menu and recipients |
| AI-01 | P0 | Simulate disabled or revoked provider, preview, approval, concurrent requests, malformed responses, HTTP errors, streaming, limits and cancellation. | No request when prohibited. Approved body matches preview. No raw error body is surfaced. | ai.cjs and provider.cjs |
| UX-01 | P1 | Read all 12 locales in light/dark mode at three sizes per state. Rerender English and Polish against the pinned source revision. | 1,368 checks and 76 comparisons. Review images changing more than 24 pixels with a channel delta above 16. | Visual regression and Extended regression |
| UX-02 | P1 | Use Tab in four pages, force high contrast and apply 2,000 seeded settings navigation events. | Focus advances to visible controls. No page errors or excess document width across five resolutions. | accessibility.py |
| UX-03 | P1 | Test bottom, side and standalone readers, cards, table, thread actions, signing, compose themes and other extensions at five scale factors. | Visible actions and date details, native preferences restored on removal. | Compatibility and Extended regression |
| PERF-01 | P1 | Compare clean and enabled profiles on each runner in both orders. | Equal input hashes, result sets and unique identifiers. Investigate both rounds exceeding 20% for the same metric. | Benchmark summary and JSON |
| PERF-02 | P1 | Run the two-hour 50k active workload on the monthly schedule or via the soak input. | No loss of selection or rows. Review parent RSS trends, worst latency, first and last samples. | soak.json |
| PKG-01 | P0 | Build twice including in an empty directory, validate manifest, page policy and archive entries. | Matching bytes, expected ID and permissions. | release.json |
| PKG-02 | P0 | Scan diagnostics for canaries, credentials, private keys, extensions and symbolic links. | Reject flagged files before artifact upload. The scanner is not an OCR or general-purpose data-loss prevention service. | guard_test.py and screen steps |

## Physical desktop sign-off

Generate the sample directory with `python3 qa/corpus.py /path/to/empty-directory`. Use a new directory. Each row remains pending until verified on the actual operating system. Record outcome, build, evidence and issue per row. Do not infer completion from a synthetic event.

| ID | Steps | Expected |
|---|---|---|
| OS-01 | Install the exact candidate from file, restart and inspect permissions. Disable it, restart and reinstall. | One toolbar. No unexpected permission. Previously customized native buttons return on disable. |
| OS-02 | On Windows and macOS open duplicates.eml in a separate window. Drag individual attachments and then multiple selections by mouse to a new message. Try an empty file and repeated names. | Compare content and count with the original MIME parts. Recipients stay unchanged. |
| OS-03 | Move the reader and compose windows between monitors at different scaling factors. Resize, maximize, minimize and reopen. | No clipped dates, missing controls, shifted signatures or unreachable commands. |
| OS-04 | Navigate settings and date popovers with NVDA on Windows or VoiceOver on macOS, with high contrast enabled. | Labels, roles, disabled state, opened state and focus return are announced correctly. |
| OS-05 | Open locally signed, expired, unknown and tampered S/MIME and OpenPGP examples in both previews and the separate window. | Security state and details match native Thunderbird for the same message. |
| OS-06 | Start from an unmodified previous store XPI with synthetic notes, contacts, three search rules and customized controls. Update through the real distribution channel in a disposable profile. | Same extension ID, one copy, settings intact. Test profile recovery before testing rollback. |
| OS-07 | Use test IMAP and POP accounts with two identities, disconnect and reconnect during folder sync. Reply to a mailing list with Reply-To and inspect draft recipients before sending to a test sink. | Correct identities and reply destination, no unintended Bcc leakage or duplicated messages. |

## Publication decision

Run all six suites against the same main commit, then dispatch **Review candidate**. A missing, skipped or failed suite blocks the automated assessment. Confirm the original XPI hash, supported builds, manual rows and long-run evidence separately. A temporary compatibility override does not validate installation of the unmodified package above its ceiling. Release approval is always manual.

## Initial execution records

These are individual regression runs, not a release certificate for a single revision.

- [Four-channel compatibility](https://github.com/Lipskus/ShiftBird/actions/runs/49845347826)
- [ESR and stable regression](https://github.com/Lipskus/ShiftBird/actions/runs/49845347802)
- [Delivery, recovery and migration](https://github.com/Lipskus/ShiftBird/actions/runs/49845347902)
- [Visual checks](https://github.com/Lipskus/ShiftBird/actions/runs/49843826387)
- [Paired workload](https://github.com/Lipskus/ShiftBird/actions/runs/49843826733)

| Synthetic messages | Subject search median | Search p95 | Selection, clean / enabled median | Change in each order |
|---:|---:|---:|---:|---:|
| 1,000 | 11.5 ms | 17 ms | 30.78 / 46.14 ms | +45.5% / +54.8% |
| 10,000 | 105 ms | 119 ms | 54.26 / 73.81 ms | +31.5% / +41.0% |
| 50,000 | 175.5 ms | 184 ms | 35.98 / 45.76 ms | +25.2% / +29.1% |
| 100,000 | 446.5 ms | 523 ms | 47.51 / 51.02 ms | +8.9% / +6.0% |
| 250,000 | 1,025 ms | 1,115 ms | 62.21 / 70.24 ms | +12.6% / +13.2% |

The first three sizes warrant profiling selection and scrolling. Each size ran on a different hosted VM. Compare the two orders within each row. These timings include automation overhead and do not predict remote IMAP or full-body search performance.
