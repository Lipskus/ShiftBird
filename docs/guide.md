# Using ShiftBird

[Back to the project](../README.md)

## Thunderbird integration
 
The add-on preferences open Settings directly. Select **Run setup wizard** in the sidebar for guided setup or **ShiftBird AI** for inline AI settings.

Open **Settings → Appearance and behavior → Thunderbird integration**. Select a card, expand Integration options to adjust individual controls, then choose **Save settings**.

- **Hybrid** keeps custom controls and hides recognized duplicate commands. If Thunderbird already has a saved message header layout, Hybrid keeps it. Otherwise it uses the ShiftBird header.
![Thunderbird integration settings](images/integration.png)

- **ShiftBird** is the recommended default for first installations, including when you skip the wizard. It takes over the main and separate message toolbars, uses the ShiftBird message header and rearranges the compose toolbar. Native Send and encryption controls remain available. Buttons from other extensions stay visible by default.
- **Native** keeps the Thunderbird toolbar arrangement and header. ShiftBird still provides tools such as notes and templates. Use F7 for advanced search. To reopen ShiftBird settings, use the extension options in the Add-ons Manager.

**Restore Thunderbird toolbars and header** selects Native. Save to apply, or cancel to discard. The button affects integration only. Message list, density and pane layout have independent settings. Disabling the extension removes its temporary toolbar rules. A previous 1.1 profile shows its existing settings until you choose a mode or change an integration option.

### Check interface

Save your changes and leave the windows you want to test open. Choose **Check interface** in Thunderbird integration. The check briefly switches to the mail tab, then returns to settings. It measures the current layout of visible toolbars in mail, message preview, standalone reader and compose windows. It checks for repeated control identifiers, overlapping buttons, horizontal clipping and missing expected toolbar elements. Hidden or closed views are outside the test.

Results stay on the settings page. The check does not read message bodies, identify installed extensions or send reports. To hide other extensions’ recognized controls, clear **Keep buttons from other extensions** in ShiftBird or Hybrid mode and save. This leaves those extensions running.

## Reading and replying

The star on the avatar marks the message. In the reader it moves before the subject if the avatar is hidden. In a wide bottom pane, actions align with the subject and the inline timestamp aligns with the sender.

Today's messages show the time only. Other days show the full local date and time. Incoming mail uses the indexed reception time when available. Sent mail uses the sent time. Activate the timestamp to see local sent and received times with seconds and the elapsed time. Missing or indistinguishable reception data is shown as a dash. No duration is inferred for negative intervals. This is not a delivery confirmation for outgoing messages.

Choose the bottom pane for a wide message, the right pane to keep more rows visible, or a separate reader window. Under **Reading messages**, use automatic header buttons to let labels collapse into icons as the available width shrinks.

Expand a recipient group to see the addresses available in the message. A distinct Reply-To address appears with the expanded group. Bcc is available only when the message contains it. In the right pane, extra fields such as List-ID appear above the actions. A long header scrolls to leave room for the message.

Open **View** for message details. Escape dismisses the active details panel or View menu. In quick reply, Ctrl+Enter or Command+Enter opens the editor for review. Send from the editor.

![Message timing in the bottom pane](images/timing.png)

## Assistant

Open [AI settings](assistant.md#english-setup) to configure an optional provider. Review the [privacy notes](../PRIVACY.md) before sharing any content.

## Toolbar

**Smart** keeps reply actions near the message while folder actions stay on the main toolbar. **Classic** prioritizes the main toolbar. **Extended** makes actions available in both places. The available controls also depend on selection and whether a preview is open.

Focus a move handle and press Up or Down to reorder a button. Save settings to keep your changes.

![Smart action layout and toolbar controls](images/toolbar.png)

## Conversations

Choose a conversation style, toggle avatars and thread lines, and decide whether to include sent messages. Open the original message when you need Thunderbird's full rendering or signature details.

![Thread controls and timeline preview](images/conversations.png)

## Search

Typing in the title bar filters the current folder, current mailbox or all mailboxes by sender, recipient and subject. Changing scope reruns the preview. Mailbox searches use locally available headers and skip trash, junk and virtual folders. Choose selected mailboxes to open the advanced picker. Escape clears this preview. Press Enter or click the magnifier for a full search in the selected scope.

Press F7, select folders, then choose a field and operator. Header rules support contains, does not contain, equals, does not equal, starts with, ends with, empty and non-empty. Empty and non-empty need no text. For To, Cc, Bcc and combined recipients a negative rule requires that no address match. Bcc only reflects visible headers. Body and full text support contains and does not contain. Results depend on content available to Thunderbird. Older profiles use contains by default.

Enter a term when required. Add a second condition and select **All (AND)** or **Any (OR)**. Choose **Save as…**, enter a unique name and press Enter. Empty conditions stay in the profile and are ignored during search. Click the criteria heading to collapse or expand the rules.

F7 focuses an open finder without replacing edits. Reopening with F7 loads the last selected profile. The asterisk marks unsaved edits. **Save changes** updates the selected profile, **Restore** reloads its saved values, and **New** starts a blank search. Save your changes before switching profiles or closing the window.

Selecting a profile stops the previous search and clears its results. Click **Search** to run the selected criteria. **Clear results** leaves the form intact. Enter opens a selected result. If you remove a condition, focus moves to a remaining input.

![Folder selection and search criteria](images/search.png)

## Templates

Open **Templates** and choose **New template**. Select a format, enter a name and write the body. Check **Preview** before saving with Ctrl+S or Command+S. HTML cleanup can remove external images and unsupported formatting. Export the library before making bulk changes.

![HTML editor with a sample booking confirmation](images/templates.png)

## Contacts

Open **Contacts → Import** and select the target address book. Review field assignments and duplicate handling before confirming. Test with a separate address book first. Undo applies to the most recent recorded import and may skip contacts edited afterwards.

![Contact import with destination address book and file selection](images/import.png)

## Table columns

Open **Settings → Table columns** with a mail folder selected. Toggle a column to control visibility. Use the arrows to change the order, then choose **Save settings**. After a move the keyboard focus stays on the moved row. The subject column stays visible.

![Column settings with move buttons and an example folder](images/columns.png)
