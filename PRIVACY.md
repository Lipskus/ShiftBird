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

## Optional AI assistant, version 1.1.4

AI is off by default. Configuration and custom prompts are stored locally. The API key is held in background memory for the session, scoped to the configured endpoint. Do not put credentials in the URL or in prompts. Generate immediately sends data to the configured endpoint. The inline preview is optional by default, including after upgrading from 1.1.1. Re-enable mandatory preview in Privacy if needed. The preview excludes the Authorization header.

Testing requests a list of models from the specified provider. Generating sends instructions and selected text, draft, message or conversation content to that provider. A custom prompt can add sender or subject. This may include decrypted or personal information. The provider may retain it. ShiftBird has no relay. HTTPS is required except for HTTP loopback via localhost or 127.0.0.1. Thunderbird grants optional host access by scheme and host, not by port or path. The client uses the configured base URL, excludes cookies and rejects redirects. Saving an enabled configuration removes unrelated host grants. Saving with AI off clears the key and removes AI host grants.

Attachments are excluded from AI input. Address and telephone masking, signature detection and quote filtering are best effort. Check the preview even when masking is enabled. Mail bodies and responses are processed in memory. Generated content you insert may be saved or synchronized by Thunderbird. Stopping a request cannot recall data already sent. Use only a server authorised for the data.
