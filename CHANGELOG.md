# Changes

## 1.3.6

- In the side reading pane, expanded Reply-To, Cc and Bcc addresses now stay together above the action buttons in both cards and table view.
- Restored the Note button’s border and background in light and dark themes, including when the pointer is away.

## 1.3.5

- Choose a modern or compact message header with round avatars and right-aligned dates.
- Show the first recipient, set a combined To and Cc limit from 1 to 50, or show everyone. Bcc stays collapsed until you open it.
- Choose how addresses appear and highlight your own address. Sender and recipient highlights now match in both themes.

## 1.3.4

- Automatic updates are now tested on Thunderbird ESR and Stable with each release. The tests verify that settings and private notes are still available after Thunderbird restarts.

## 1.3.3

- Thunderbird can now update ShiftBird directly from GitHub Releases. It checks compatibility and the package checksum before installation.

## 1.3.2

- Advanced search remembers your AND/OR choice when you reopen it. Saved profiles stay unchanged until you save your edits.
- Right-click an address in a message or conversation to copy the email address alone or with the name. Left-click and right-click both work when the To field has a single recipient.

## 1.3.1

- Evaluate advanced search conditions together in the local folder database and return matching rows in batches. Use Thunderbird search for unavailable bodies and attachment filters.
- Drag attachment tiles from a separate message window or reading pane into a compose window. Dragging a checked item includes the other checked items in its group.

## 1.3.0

- Open Settings directly. Run setup from the sidebar after installation.
- Embed AI preferences in the same settings page. Replace the credential removal toggle with a confirmation button.

- Add header comparisons, negative body and full-text filters and separate To, Cc and Bcc fields.
- Restore AI model choices and allow encrypted credential storage. Validate custom prompts and group integration controls.
- Migrate private extension data to Thunderbird profile encryption. Back up your closed profile before upgrading.

- Provide a dedicated search profile toolbar with new, update, save as, restore and delete actions. Keep empty conditions in saved templates and remember the selected profile.
- Preserve the active form when pressing F7 again. Stop pending searches and clear stale results when switching profiles.
- Validate folder selection, date ranges and duplicate names. Submit profile names with Enter. Collapse criteria to expand the results area.

## 1.2.1

- Start new installations in the recommended ShiftBird mode, even when setup is skipped. Keep existing preferences, including 1.2.0 installations that skipped setup.
- Add a manual, local toolbar check in Appearance and behavior. No extension inventory, extra permissions or background monitoring.

## 1.2.0

- Choose Hybrid, ShiftBird or Native during setup and under Appearance and behavior. Upgrades keep the 1.1 toolbar layout until a preset or integration setting is changed.
- Configure duplicate buttons, extension controls, main and reader bars, compose layout and message header independently. Hybrid honors an existing Thunderbird header customization.
- Restore native toolbars and header without resetting stored toolbar order. Same extension ID and permissions as 1.1.4.

## 1.1.4

- Remove the spreadsheet date and copy button from message and conversation date details. Keep sent time, received time and elapsed time. Escape returns focus to the timestamp.

## 1.1.3

- Render pending tasks as a concise list. Omit unsupported owners and deadlines and handle empty results separately.
- Label optional instructions in message and conversation analysis. Refine prompts for replies, summaries and notes.
- Preserve common numeric dates next to times while masking phone numbers.
- Keep the S/MIME indicator next to the subject in the bottom pane.

## 1.1.2

- Keep instructions, settings and editable results in one assistant panel for composing and reading.
- Generate immediately by default. Show data for AI previews the exact JSON inline. Changes discard the prepared request.
- To require a preview after upgrading, enable Preview request before sending in AI privacy settings.

## 1.1.1

- Restore clickable message dates in both panes, reader windows and conversation cards. Keep seconds in details only. Include compact date copying and explicit missing values.
- Match the settings preview to the selected date placement, time zone and action bar. Disable unavailable prompt actions.
- Exercise timestamp activation and AI settings layouts in regression tests.

## 1.1.0

- Add an optional AI panel for reading, conversations and composition with a user-selected OpenAI-compatible provider.
- Preview outbound data, stream and cancel requests, prepare replies and notes, or edit selected text.
- Save and exchange custom prompts. Use session-only API credentials. Review the additional optional host permissions in PRIVACY.md.

## 1.0.8

- Place the message star on the sender avatar. Keep it accessible when avatars are hidden.
- Align actions with the subject and the inline date with the sender in the wide bottom pane.

## 1.0.7

- Align the timestamp with the recipients in standalone windows, including windows narrower than 1120 CSS pixels. Keep the explicit below setting.
- Remove seconds and the seconds preference, including for upgraded profiles.

## 1.0.6

- Show a plain timestamp across reading panes, reader windows and conversation headers. Remove the date popup and copy control. Seconds are optional.

## 1.0.5

- Preview matches across the current folder, current mailbox or all mailboxes as you type or switch scopes.
- Show the result count for multi-folder searches. Keep one search button, Enter for full search and F7 for criteria.


## 1.0.4

- Filter the current folder while typing. Press Enter or click the right-hand magnifier for a search across the selected scope.
- Match names and address fragments across domains, including recipient headers.
- Move the star to the right, give the subject more room and show a compact date button with copyable DDMMYYYY details.
- Keep the extension ID from 1.0.3.

## 1.0.3

- Switched to a permanent random UUID. Disable earlier builds before installation. Local extension data stays with the previous installation.

## 1.0.2

- Changed the extension ID to `contact@sailman.eu`. This is a separate installation with independent extension storage. Back up your profile and disable older builds first.

## 1.0.1

- Removed direct innerHTML assignments from settings, contacts, import, dialogs and templates. The UI now rebuilds permitted elements and attributes. Rich text uses a separate allowlist.
- Added a build check and a regression test for unwanted markup. Permissions and the extension ID remain unchanged.

## 1.0

First release build. The code matches RC17 with updated package and settings version labels.

## 1.0rc17

- Align keyboard navigation with the visible settings menu and keep focus on moved table columns.
- Improve primary button contrast, editor focus and contact pagination. Label contact selection and favorites.
- Remove an obsolete embedded logo. Preserve the existing add-on ID, internal API and stored preference keys.
- Include English column settings in the guide.

## 1.0rc16

This candidate combines the planned RC15 and RC16 changes.

- Replace the four filter labels with accessible icons in narrow list panes. Keep the localized quick filter name available to assistive technology.
- Avoid redundant updates to thread markers and previews during list refresh.
- Add a companion extension fixture, 200% scaling checks and a 50,000-message mailbox option.

## 1.0rc14

- Restrict resource loading on extension pages and check the packaged manifest against the reviewed baseline.
- Name template formatting controls, expose pin and editor mode state, and keep keyboard focus after removing a search condition.
- Add an English guide, screenshots, permissions inventory and testing instructions.

## 1.0rc13

- Release reader loading listeners and timers together. Restore focus after dismissing message details.

## 1.0rc12

- Place optional headers above actions in the right pane and allow unusually long metadata to scroll.

## 1.0rc11

- Share action placement logic and separate the header styles by layout.
