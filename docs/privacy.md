# Permissions and local data

[English guide](../README.md) · [Polska instrukcja](../README.pl.md)

ClassicBird runs inside Thunderbird. The [manifest](../src/manifest.json) declares an Experiment API that can access Thunderbird internals. This gives the extension full application access beyond the individual permissions below.

| Permission | Purpose |
| --- | --- |
| `accountsRead` | List accounts and folders for search and template selection. |
| `messagesRead` | Search messages and display previews. |
| `compose` | Prepare replies and insert templates in the composer. |
| `addressBooks` | Read and change contacts and mailing lists, including during import. |
| `storage` | Remember preferences, notes, templates and import history. |

Private notes stay in the local profile and are separate from the outgoing message. Anyone with access to the profile or its backups may be able to read them. Treat exported templates, contact files and import reports as private data too.

ClassicBird has no analytics service. Thunderbird still connects to your configured mail and address book providers. The optional support link opens BuyCoffee in your browser.

## Uprawnienia i dane lokalne

ClassicBird korzysta z Experiment API i ma pełny dostęp do Thunderbirda. Dodatek odczytuje konta, foldery i wiadomości, wstawia treść w edytorze oraz może zmieniać kontakty i listy adresowe.

Ustawienia, notatki, szablony i historia importu są przechowywane lokalnie. Notatka nie trafia do wysyłanej wiadomości. Osoba z dostępem do profilu lub kopii zapasowej może ją odczytać. Chroń również wyeksportowane szablony, kontakty i raporty.

ClassicBird nie prowadzi własnej analityki. Thunderbird nadal łączy się ze skonfigurowanymi usługami poczty i książek adresowych. Dobrowolny link do wsparcia otwiera BuyCoffee w przeglądarce.
