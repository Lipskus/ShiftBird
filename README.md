# ShiftBird

Development sources · 1.3.6 · [Compatibility checks](docs/testing.md#continuous-compatibility) · [Test coverage](docs/qa-acceptance.md) · [Architecture roadmap](docs/architecture-roadmap.md)

**[Latest GitHub release](https://github.com/Lipskus/ShiftBird/releases/latest)** · **[Download the XPI from Assets](https://github.com/Lipskus/ShiftBird/releases/latest)** · [SHA-256](https://github.com/Lipskus/ShiftBird/releases/latest/download/SHA256SUMS) · [Polski](README.pl.md) · [Buy me a coffee](https://buycoffee.to/lipskus)

Read a conversation, find an earlier message and draft a reply without losing your place in Thunderbird. ShiftBird adds compact table and card views, private notes, reusable templates, cross-account search and an optional AI assistant.

**Thunderbird 153–162** · 12 interface languages · [MPL 2.0](LICENSE)

[![Compact inbox with the message below the list](docs/images/promo-bottom.png)](docs/images/promo-bottom.png)

[Installation](#install-or-update) · [User guide](docs/guide.md) · [AI setup](docs/assistant.md#english-setup) · [Privacy](PRIVACY.md) · [Changes](CHANGELOG.md) · [Contributing](CONTRIBUTING.md)

**New in 1.3.0** · [Search profiles](docs/guide.md#search) remember your criteria when you reopen the finder. F7 keeps your current edits. Use Restore to discard edits or Save as to create a copy.

## Install or update

From 1.3.3 Thunderbird checks the [stable update feed](https://github.com/Lipskus/ShiftBird/releases/latest/download/updates.json) according to your add-on settings. Install the latest XPI over 1.3.2 or earlier once. Thunderbird checks SHA-256 and compatibility. Only use trusted releases because this add-on has full access.

**Before upgrading to 1.3.0**, close Thunderbird and back up your entire profile. ShiftBird encrypts saved notes, templates, search profiles and AI settings during migration. Earlier versions cannot read these records after migration.

1. Save your drafts and back up your profile. Download the [XPI](https://github.com/Lipskus/ShiftBird/releases/latest) and leave it packaged.
2. Open **Add-ons and Themes** in Thunderbird. From the gear menu, choose **Install Add-on From File** and select the XPI.
3. Review the [permissions](PRIVACY.md). Pick a reading layout in the setup assistant or adjust it later in ShiftBird settings.

ShiftBird uses a privileged [Thunderbird Experiment](SECURITY.md) to integrate with native windows and toolbars. Versions before 1.0.3 used a different extension ID. Back up notes and templates from those versions before switching.

## Reading mail

Choose a bottom pane, a side pane or a separate message window. The header turns action labels into icons when space is tight. Click a timestamp to see sent time, received time and elapsed time where available. Open recipient details to inspect Cc, Bcc and Reply-To when present.

![Cards with the reading pane on the right](docs/images/promo-side.png)

Expand a conversation to read replies in order. Add a private note to a message and show its first line in the Notes column.

![Conversation with the latest message expanded](docs/images/promo-thread.png)

## Search, templates and contacts

Use **F7** to search To, Cc and Bcc separately. For example, choose **Sender → does not contain** and enter your own @domain to exclude internal senders. Save the profile to reuse it across folders.

![A saved search combining three conditions](docs/images/search.png)

| Task | Where to start |
| --- | --- |
| Scan many messages | Choose Table view and configure Table columns. |
| Follow a long thread | Open Conversations and enable the thread preview. |
| Avoid duplicate actions | Select Smart under Toolbar → Action layout. |
| Find messages across folders | Press F7 and combine conditions with AND or OR. |
| Reuse a reply | Open Templates and save a text or HTML template. |
| Import contacts | Review field mapping and duplicates before writing to the destination address book. |

## Optional AI assistant

Open **Settings → ShiftBird AI** to manage the connection, privacy controls and custom prompts in one place. Save after selecting a model to keep it across restarts. The API key lasts for one session by default. You can opt into encrypted key storage.

![AI connection settings in the sidebar](docs/images/ai-config.png)

Summarize a thread, extract pending tasks, draft a reply or revise selected text. Instructions, the result and an optional request preview stay in one panel. Review the text before inserting it or opening a draft.

![Thread summary in the AI panel](docs/images/ai-summary.png)

AI starts **off**. Connect a local or remote OpenAI-compatible endpoint in [ShiftBird AI settings](docs/assistant.md#english-setup). A provider may charge for use. **Generate** sends the selected content directly to that endpoint. Choose **Show data for AI** to inspect the request first or require a preview in Privacy. Attachments are excluded. Masking can miss sensitive data. See [data handling](PRIVACY.md).

## Downloads and testing

[Source archive](https://github.com/Lipskus/ShiftBird/releases/latest) · [English screenshots](docs/images) · [Checksums](https://github.com/Lipskus/ShiftBird/releases/latest/download/SHA256SUMS)

Tested on Linux with Thunderbird 153.9.0 ESR and 162.0. The screenshots use fictional mail and a simulated AI provider. Windows testing is pending.

## Build from source

Use Python 3.11+ and Node.js 20+ on PATH. The build runs offline from the project root.

```sh
python build.py
python tests/policy.py
node tests/action-plan.cjs
node tests/ai.cjs
python tests/cache.py
```

The package is written to `dist/ShiftBird-1.3.1.xpi`. See [Testing](docs/testing.md) for Thunderbird and browser checks. The [license](LICENSE) is Mozilla Public License 2.0.

Support · contact@sailman.eu
