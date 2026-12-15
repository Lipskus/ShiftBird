# ShiftBird

**[Download ShiftBird 1.0.3 for Thunderbird](https://github.com/Lipskus/ShiftBird/raw/main/downloads/ShiftBird-1.0.3.xpi)** · [SHA-256](downloads/SHA256SUMS) · [Polski](README.pl.md) · [Contributing](CONTRIBUTING.md) · [Buy me a coffee](https://buycoffee.to/lipskus)

ShiftBird is a Thunderbird add-on for people who work through long message lists. Choose a table or cards, keep replies near the message and open a conversation without losing your place in the folder.

**1.0.3 · MPL 2.0**  
The manifest accepts Thunderbird 153 through 162. Linux checks cover 153.9.0esr and 162.0. Windows testing is still pending.

![Table view with the reading pane below the message list](docs/images/promo-bottom.png)

[User guide](docs/guide.md) · [Data and permissions](PRIVACY.md) · [Security review](SECURITY.md) · [Changes](CHANGELOG.md)

## Install or update

1. Back up your Thunderbird profile before installing ShiftBird. Obtain the XPI from a source you trust or build it locally.
2. Open **Add-ons and Themes**, use the gear menu and choose **Install Add-on From File**. Select the XPI and review the permission prompt.
3. On first run, choose **Cards**, **Table view** or **Keep Thunderbird layout**. You can reopen setup from ShiftBird settings.

**New extension ID in 1.0.3** — Thunderbird treats `{565b5f33-1ed0-4c2e-95d2-6235940dd277}` as a separate installation. Back up your profile and disable older builds before installing. Settings, templates and notes from the previous ID do not transfer automatically. Keep the old extension disabled until you have copied any data you need. ShiftBird uses a privileged Thunderbird Experiment. Read [Security](SECURITY.md) before installing.

## Choose a workflow

| Task | Where to start |
| --- | --- |
| Scan many messages | Choose Table view and configure Table columns. |
| Follow a long thread | Open Conversations and enable the thread preview. |
| Avoid duplicate actions | Select Smart under Toolbar → Action layout. |
| Find messages across folders | Press F7 and combine conditions with AND or OR. |
| Reuse a reply | Open Templates and save a text or HTML template. |
| Import contacts | Review field mapping and duplicates before writing to the destination address book. |

![Cards with the reading pane on the right](docs/images/promo-side.png)

![A conversation with the latest message expanded](docs/images/promo-thread.png)

![First run with the three mail layout choices](docs/images/setup.png)

The mailbox screenshots show Thunderbird with fictional mail. Some native labels were translated into English for the demo. Settings screenshots use simulated Thunderbird APIs. The previews inside Settings are part of the extension UI.

## Build from source

Use Python 3.11+ and Node.js 20+ on PATH. The build runs offline from the project root.

```sh
python build.py
python tests/policy.py
node tests/action-plan.cjs
python tests/cache.py
```

The package is written to `dist/ShiftBird-1.0.3.xpi`. See [Testing](docs/testing.md) for Thunderbird and browser checks. The [license](LICENSE) is Mozilla Public License 2.0.

Support · contact@sailman.eu
