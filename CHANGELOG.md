# Changes

 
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
