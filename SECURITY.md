# Security notes for ShiftBird

Thunderbird [Experiment APIs](https://developer.thunderbird.net/add-ons/mailextensions/experiments) have privileged access to the application. Review the packaged native.js and its source modules before installation. The page policy below does not sandbox privileged code.

## Controls checked

- Extension pages restrict scripts to packaged code and images to local or data sources. UI documents block direct connections. The background allows HTTPS and loopback HTTP for optional AI. Objects, frames, base URL changes and form submissions are blocked. Thunderbird APIs and native mail operations have separate access.
- The conversation renderer rebuilds supported formatting. It asks for confirmation before opening eligible web links. Requested embedded pictures use the local MIME stream. Thunderbird controls its own original message view.
- Template HTML is rebuilt with a formatting allowlist. The editor sanitizes HTML paste and blocks direct drops. Review imported content before composing.
- The import undo log contains sensitive fields. The importer checks for changes before overwriting or reversing records.

- ShiftBird encrypts private extension records using the Thunderbird profile. See [stored information](PRIVACY.md#stored-information) for migration, metadata and backup limitations.

## Scope and limits

The review combined source inspection, manifest assertions and regression tests. In the HTML fixture, a local HTTP server observed no requests for the test image or background. This result covers the tested conversation preview. It does not establish that all Thunderbird features work offline.

Outstanding checks include Windows scaling and keyboard navigation, assistive technology, remote account synchronization and interactions with other add-ons. This release has not undergone independent security certification.

Report sensitive issues privately to the maintainer. Include the versions and a minimal synthetic example. Remove email addresses, private mail, credentials, profile paths and certificate material from any public report.

Model input may contain hostile instructions. The assistant separates instructions from untrusted message data, provides no tool interface and never sends email automatically. These constraints do not guarantee truthful or safe generated text. Check the recipient, links, financial instructions and proposed commitments. AI requires a separate opt-in and user action. This release has not undergone an independent security audit.
