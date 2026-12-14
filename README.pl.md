![ClassicBird dla Thunderbirda](docs/images/classicbird.svg)

<p align="center">
  <a href="README.md">English</a> · <strong>Polski</strong> &nbsp; | &nbsp;
  <a href="#instalacja">Instalacja</a> · <a href="docs/privacy.md">Prywatność</a> · <a href="CONTRIBUTING.md">Kod i testy</a> · <a href="https://buycoffee.to/lipskus">Postaw mi kawę</a>
</p>

ClassicBird przywraca w Thunderbirdzie klasyczny układ poczty z gęstą listą wiadomości. Dopisz prywatną notatkę do maila, wstaw gotową odpowiedź i porównaj duplikaty kontaktów przed zapisaniem ich w książce adresowej.

**[Pobierz ClassicBird 1.0rc8.6 · XPI](https://github.com/Lipskus/ClassicBird/raw/main/downloads/ClassicBird-1.0rc8.6.xpi)** &nbsp; · &nbsp; Wersja przedpremierowa &nbsp; · &nbsp; Thunderbird Desktop 153–162 &nbsp; · &nbsp; [SHA-256](downloads/SHA256SUMS)

[![Notatka w kolumnie listy i nad treścią wiadomości](docs/images/inbox.png)](docs/images/inbox.png)

## Praca ze skrzynką

| Co chcesz zrobić? | Jak to zrobić? |
| --- | --- |
| Wrócić do korespondencji | Naciśnij **F7**, wybierz zakres, połącz warunki i zapisz kryteria na później. |
| Zmienić układ | W menu **Układ** ustaw podgląd na dole, z prawej strony lub otwieraj wiadomości w osobnych oknach. |
| Zapisać przypomnienie | Kliknij **Notatka**. Pierwszą linię zobaczysz w kolumnie, a całość nad wiadomością. Treść notatki pozostaje poza odpowiedzią. |
| Wstawić gotowy tekst | W oknie tworzenia wiadomości kliknij **Szablony**. Wybierz wpis i sprawdź uzupełnione pola przed wysłaniem. |

## Szablony wiadomości

[![Biblioteka szablonów i edytor HTML](docs/images/templates.png)](docs/images/templates.png)

Wybierz **Szablony → Zarządzaj szablonami**. Przypnij najczęstsze odpowiedzi gwiazdką, przypisz kategorię i wybierz konto. W trybie HTML możesz przełączać się między edytorem wizualnym, kodem i podglądem. Szybka odpowiedź wstawia zwykły tekst.

W pełnym edytorze pola `{imie}`, `{nazwisko}`, `{firma}` i `{email}` dotyczą pierwszej osoby w polu **Do**. Pole `{data}` wstawia bieżącą datę. Bibliotekę wyeksportujesz do JSON.

## Kontakty i import

| [Książka adresowa](docs/images/contacts.png) | [Porównanie duplikatów](docs/images/import.png) |
| --- | --- |
| [![Kontakty w jasnym motywie](docs/images/contacts.png)](docs/images/contacts.png) | [![Porównanie pól przed importem](docs/images/import.png)](docs/images/import.png) |
| Wybierz kolumny, posortuj listę i wyeksportuj zaznaczone kontakty. | Pomiń duplikat, uzupełnij puste pola lub zastąp dane. |

1. Zrób kopię książki adresowej. Na pierwszą próbę utwórz nową książkę lokalną.
2. Wybierz **Kontakty → Importuj**. Możesz użyć CSV, TSV, prostego arkusza XLSX lub podstawowych pól vCard i LDIF. Limit wynosi 10 MB i 10 000 kontaktów.
3. Sprawdź przypisanie kolumn i zera na początku numerów telefonu. Kreator porównuje główny adres e-mail. Kontakty bez adresu mogą się powtórzyć.
4. Przejrzyj duplikaty i zatwierdź import. Pozostaw okno otwarte do zakończenia operacji.

**Cofnij ostatni import** pomija kontakty zmienione po imporcie. Kolejny import zastępuje historię poprzedniego.

## Reguły i pojemność skrzynki

Wybierz **Filtry → Nowy**, określ moment uruchomienia reguły i dodaj warunki oraz działania. Przed zapisem sprawdź, czy reguła ma obejmować wszystkie wiadomości.

[![Edytor reguły z dwoma warunkami](docs/images/rule-editor.png)](docs/images/rule-editor.png)

Najedź na [wskaźnik pojemności IMAP](docs/images/imap.png), aby zobaczyć zajęte miejsce i limit. Jeśli serwer podaje limit pamięci, ClassicBird potrafi go wyświetlić również poniżej standardowego progu Thunderbirda.

## Język dodatku

W **Ustawieniach ClassicBird → Język dodatku** zostaw tryb automatyczny lub wybierz język i kliknij **Zapisz ustawienia**. Otwórz ponownie wcześniej otwarte okna dodatku. Własne menu i pola Thunderbirda zachowują język programu.

Polski · English · Deutsch · Français · Español · Italiano · Português · Русский · Українська · Svenska · Dansk · Norsk bokmål

## Instalacja

1. Sprawdź wersję programu w menu **Pomoc → O programie Thunderbird**. Zapisz szkice i wykonaj kopię profilu.
2. [Pobierz plik XPI](https://github.com/Lipskus/ClassicBird/raw/main/downloads/ClassicBird-1.0rc8.6.xpi) i pozostaw go bez rozpakowywania.
3. Otwórz **Dodatki i motywy → Rozszerzenia → ⚙ → Zainstaluj dodatek z pliku…** i wskaż pobrany plik.
4. Przejrzyj [uprawnienia](docs/privacy.md) i potwierdź instalację. W ustawieniach ClassicBird wybierz układ i przyciski paska narzędzi.

> [!IMPORTANT]
> ClassicBird korzysta z mechanizmu Experiment API, który zapewnia pełny dostęp do Thunderbirda i pozwala zmieniać jego okna. Wersję przedpremierową warto najpierw sprawdzić na osobnym profilu.

---

Niezależny dodatek do Thunderbirda · [Licencja MPL 2.0](LICENSE) · [Zgłoś błąd](https://github.com/Lipskus/ClassicBird/issues/new/choose) · [Postaw mi kawę](https://buycoffee.to/lipskus)
