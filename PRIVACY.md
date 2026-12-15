# Data and permissions

ShiftBird uses the Thunderbird profile and the accounts configured in it. The reviewed source contains no analytics client or dedicated ShiftBird cloud backend. Thunderbird can contact configured mail and address book servers during ordinary operations. A donation link and user-approved web links can open external sites.

| Manifest permission | Use |
| --- | --- |
| accountsRead | List accounts, identities and folders for search and templates. |
| messagesRead | Query messages, display search previews and find recent correspondence. |
| storage | Save settings, notes, templates and other profile data. |
| compose | Prepare new messages and replies for review. |
| addressBooks | Read and change contacts, address books and mailing lists, including imports. |

The classicBird Experiment has broader access than this table describes. It integrates with native windows, preferences, message content and attachment handling. See [Security](SECURITY.md).

## Stored information

- Extension local storage includes preferences, layout choices, notes, saved search terms and folder identifiers, templates, usage timestamps, contact favorites, column selections and remembered field mappings.
- The latest import undo history can include contact IDs, mailing list IDs, fingerprints and previous field values. Treat the profile as sensitive. ShiftBird does not add a separate encryption layer for these records.
- Quick reply text is kept temporarily in memory for up to 50 message keys. Use Thunderbird drafts for text you need to keep.
- Files you save or export remain where you put them. Imported contacts and mail changes belong to Thunderbird and may sync through the configured account.

Delete unwanted notes, templates and saved searches in their respective views. Disabling the extension restores managed preferences where applicable. It does not undo address book edits, delete exports or erase local extension storage.
