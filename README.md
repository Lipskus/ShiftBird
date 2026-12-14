![ClassicBird for Thunderbird](docs/images/classicbird.svg)

<p align="center">
  <strong>English</strong> · <a href="README.pl.md">Polski</a> &nbsp; | &nbsp;
  <a href="#install">Install</a> · <a href="docs/privacy.md">Privacy</a> · <a href="CONTRIBUTING.md">Build &amp; contribute</a> · <a href="https://buycoffee.to/lipskus">Buy me a coffee</a>
</p>

ClassicBird brings a compact, three-pane inbox to Thunderbird. Keep a reminder beside a message, insert a saved reply while you write, and check duplicate contacts before they reach your address book.

**[Download ClassicBird 1.0rc8.6 · XPI](https://github.com/Lipskus/ClassicBird/raw/main/downloads/ClassicBird-1.0rc8.6.xpi)** &nbsp; · &nbsp; Release candidate &nbsp; · &nbsp; Thunderbird Desktop 153–162 &nbsp; · &nbsp; [SHA-256](downloads/SHA256SUMS)

[![ClassicBird inbox with a private reminder in the message list and reading pane](docs/images/inbox.png)](docs/images/inbox.png)

## Everyday mail

| To do this | In ClassicBird |
| --- | --- |
| Find a conversation | Press **F7**, choose a folder or account, combine criteria and save the search for next time. |
| Read side by side | Move the reading pane to the right, keep it below the list or open messages in separate windows. |
| Remember a follow-up | Choose **Note**. The first line appears in its own column. The full note stays above the message and out of replies. |
| Reply from a template | Open **Templates** in the composer. Insert plain text or formatted HTML, then review the recipient fields before sending. |

## Templates and contacts

[![Template library with categories, an HTML editor and a preview tab](docs/images/templates.png)](docs/images/templates.png)

Pin frequent replies, group them by category and choose which account sees each template. Switch between visual editing, HTML source and preview. Quick replies use the plain-text version.

| [Address book](docs/images/contacts.png) | [Duplicate review](docs/images/import.png) |
| --- | --- |
| [![Contacts in the light theme](docs/images/contacts.png)](docs/images/contacts.png) | [![Comparing an incoming contact with an existing card](docs/images/import.png)](docs/images/import.png) |
| Choose columns, sort contacts and export a selection. | Compare fields before skipping, filling or replacing a match. |

## Message rules and IMAP storage

Open **Filters → New** to choose when a rule runs, match conditions and add actions. The editor warns you when a rule matches every message.

[![Rule editor with two subject conditions, Polish interface](docs/images/rule-editor.png)](docs/images/rule-editor.png)

Hover over the [IMAP storage meter](docs/images/imap.png) to see usage and capacity. When the server reports a storage limit, ClassicBird can also show it below Thunderbird’s usual display threshold.

## Languages

Open **ClassicBird settings → Extension language**. Keep automatic detection or choose a language and click **Save settings**. Reopen any add-on windows that were already open. Thunderbird’s own menus and fields follow the application language.

Polski · English · Deutsch · Français · Español · Italiano · Português · Русский · Українська · Svenska · Dansk · Norsk bokmål

## Install

1. Check your Thunderbird version under **Help → About Thunderbird**. Save drafts and back up your profile before trying this release candidate.
2. [Download the XPI](https://github.com/Lipskus/ClassicBird/raw/main/downloads/ClassicBird-1.0rc8.6.xpi). Leave the file compressed.
3. Open **Add-ons and Themes → Extensions → ⚙ → Install Add-on From File…** and select the XPI.
4. Review the [permissions](docs/privacy.md) before confirming. Open ClassicBird settings to choose the layout and toolbar buttons.

> [!IMPORTANT]
> ClassicBird uses Thunderbird’s privileged Experiment API to change native windows. It has full application access. Try a separate profile first if you rely on Thunderbird for daily work.

### Before importing contacts

Start with a new local address book. The wizard accepts CSV, TSV, simple XLSX sheets and basic vCard or LDIF files, up to 10 MB and 10,000 contacts. Verify column mapping and leading zeros in phone numbers. Matching uses the primary email address.

Only the latest import can be undone. Cards edited afterwards are skipped. Keep a separate backup.

---

Independent Thunderbird add-on · [Mozilla Public License 2.0](LICENSE) · [Report a bug](https://github.com/Lipskus/ClassicBird/issues/new/choose) · [Support ClassicBird](https://buycoffee.to/lipskus)
