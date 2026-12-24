# ShiftBird

Kod w repozytorium · 1.3.6 · [Testy zgodności](docs/testing.md#continuous-compatibility) · [Zakres testów](docs/qa-acceptance.md) · [Plan ograniczenia Experiment API](docs/architecture-roadmap.md)

<p align="center">
  <a href="README.md">English</a> · <strong>Polski</strong> &nbsp; | &nbsp;
  <a href="#instalacja">Instalacja</a> · <a href="PRIVACY.md">Prywatność</a> · <a href="CONTRIBUTING.md">Kod i testy</a> · <a href="https://buycoffee.to/lipskus">Postaw mi kawę</a>
</p>

ShiftBird przywraca w Thunderbirdzie klasyczny układ poczty z gęstą listą wiadomości. Dopisz prywatną notatkę do maila, wstaw gotową odpowiedź i porównaj duplikaty kontaktów przed zapisaniem ich w książce adresowej.

**[Najnowsze wydanie](https://github.com/Lipskus/ShiftBird/releases/latest)** · **[Pobierz XPI z sekcji Assets](https://github.com/Lipskus/ShiftBird/releases/latest)** · [SHA-256](https://github.com/Lipskus/ShiftBird/releases/latest/download/SHA256SUMS) · [Konfiguracja asystenta AI](docs/assistant.md) · Thunderbird 153–162

[![Lista wiadomości i podgląd dolny](docs/images/promo-bottom.png)](docs/images/promo-bottom.png)

**Przed aktualizacją do 1.3.0** zamknij Thunderbirda i skopiuj cały profil. ShiftBird zaszyfruje zapisane notatki, szablony, profile wyszukiwania i ustawienia AI. Starsze wersje dodatku nie odczytają tych danych po migracji.

## Profile wyszukiwania

Możesz osobno przeszukiwać pola **Do**, **DW** i **UDW**. Aby znaleźć wiadomości od klientów, pomijając korespondencję wewnętrzną, wybierz **Nadawca → nie zawiera** i wpisz własną domenę z prefiksem @.

![Wyszukiwanie z trzema warunkami](docs/images/search.png)

Naciśnij **F7**, wybierz foldery i dodaj warunki. Kliknij **Zapisz jako…**, wpisz nazwę i zatwierdź Enterem. Wybrany profil wraca przy następnym otwarciu przez F7. Ponowne F7 w trakcie pracy zachowuje także niezapisane zmiany. Zamknięcie okna zachowuje wyłącznie zapisane wartości.

Gwiazdka przy profilu oznacza niezapisane zmiany. **Zapisz zmiany** aktualizuje bieżący profil. **Przywróć** odtwarza jego zapisane kryteria. **Nowy** otwiera pusty formularz. **Wyczyść wyniki** pozostawia warunki. Puste pola można zapisać jako szablon. Wyszukiwanie je pomija. Wybór profilu zatrzymuje poprzednie zapytanie. Kliknij **Szukaj**, żeby wykonać nowe.

## Integracja z Thunderbirdem

W wersji 1.3.0 otwórz **Ustawienia → Wygląd i zachowanie → Integracja z Thunderbirdem**. Nowa instalacja uruchamia pełny tryb ShiftBird i otwiera kreator. Pominięcie kreatora zachowuje pełny tryb, a aktualizacja zachowuje dotychczasowy układ. Tryb hybrydowy pozwala zachować własne przyciski i wcześniej dostosowany nagłówek.

Wybierz **Sprawdź interfejs**, aby przetestować bieżący układ. Test na chwilę otworzy kartę poczty i wróci do ustawień. Sprawdza widoczne paski w otwartych oknach. Ukrycie przycisków innych rozszerzeń pozostawia te rozszerzenia aktywne.

Tryb **ShiftBird** przejmuje układ pasków i nagłówka. Tryb **Natywny** zachowuje układ Thunderbirda. Aby do niego wrócić, kliknij **Przywróć paski i nagłówek Thunderbirda**, a następnie **Zapisz ustawienia**. Ustawienia listy, gęstości i położenia podglądu są niezależne. W trybie natywnym ustawienia dodatku otworzysz w menedżerze dodatków, a wyszukiwanie zaawansowane klawiszem F7.

## Praca ze skrzynką

| Co chcesz zrobić? | Jak to zrobić? |
| --- | --- |
| Wrócić do korespondencji | Naciśnij **F7**, wybierz zakres, połącz warunki i zapisz kryteria na później. |
| Zmienić układ | W menu **Układ** ustaw podgląd na dole, z prawej strony lub otwieraj wiadomości w osobnych oknach. |
| Zapisać przypomnienie | Kliknij **Notatka**. Pierwszą linię zobaczysz w kolumnie, a całość nad wiadomością. Treść notatki pozostaje poza odpowiedzią. |
| Wstawić gotowy tekst | W oknie tworzenia wiadomości kliknij **Szablony**. Wybierz wpis i sprawdź uzupełnione pola przed wysłaniem. |

![Widok kart i podgląd po prawej](docs/images/promo-side.png)

![Rozwinięty wątek](docs/images/promo-thread.png)

Kliknij datę w nagłówku, aby sprawdzić czas wysłania, odbioru i różnicę między nimi. Kreska oznacza, że brakuje wiarygodnych danych. W wąskim panelu etykiety przycisków ustępują miejsca ikonom.

## Opcjonalny asystent AI

Otwórz **Ustawienia → ShiftBird AI**. Połączenie, prywatność i własne polecenia znajdziesz w tym samym panelu. Zapisz zmiany po wybraniu modelu. Klucz API domyślnie działa przez jedną sesję. Możesz włączyć jego szyfrowane przechowywanie.

![Ustawienia połączenia AI](docs/images/ai-config.png)

Streść korespondencję, wyodrębnij zadania, przygotuj odpowiedź lub popraw zaznaczony tekst. Przy analizie wiadomości możesz zostawić pole polecenia puste. Wynik pojawi się pod formularzem. Sprawdź go przed wstawieniem do szkicu.

![Podsumowanie w panelu AI](docs/images/ai-summary.png)

AI jest domyślnie wyłączone. W [ustawieniach asystenta](docs/assistant.md) podłącz lokalny lub zdalny serwer zgodny z API OpenAI. Dostawca może pobierać opłaty. **Generuj** od razu wysyła wybrane dane na skonfigurowany serwer. Aby sprawdzić treść żądania, kliknij **Pokaż dane dla AI** lub włącz obowiązkowy podgląd w ustawieniach prywatności. Dodatek pomija załączniki. Maskowanie może nie wykryć wszystkich danych wrażliwych.

## Szablony wiadomości

[![Biblioteka szablonów i edytor HTML](docs/images/templates.png)](docs/images/templates.png)

Wybierz **Szablony → Zarządzaj szablonami**. Przypnij najczęstsze odpowiedzi gwiazdką, przypisz kategorię i wybierz konto. W trybie HTML możesz przełączać się między edytorem wizualnym, kodem i podglądem. Szybka odpowiedź wstawia zwykły tekst.

W pełnym edytorze pola `{imie}`, `{nazwisko}`, `{firma}` i `{email}` dotyczą pierwszej osoby w polu **Do**. Pole `{data}` wstawia bieżącą datę. Bibliotekę wyeksportujesz do JSON.

## Kontakty i import

![Kreator importu kontaktów](docs/images/import.png)

1. Zrób kopię książki adresowej. Na pierwszą próbę utwórz nową książkę lokalną.
2. Wybierz **Kontakty → Importuj**. Możesz użyć CSV, TSV, prostego arkusza XLSX lub podstawowych pól vCard i LDIF. Limit wynosi 10 MB i 10 000 kontaktów.
3. Sprawdź przypisanie kolumn i zera na początku numerów telefonu. Kreator porównuje główny adres e-mail. Kontakty bez adresu mogą się powtórzyć.
4. Przejrzyj duplikaty i zatwierdź import. Pozostaw okno otwarte do zakończenia operacji.

**Cofnij ostatni import** pomija kontakty zmienione po imporcie. Kolejny import zastępuje historię poprzedniego.

## Reguły i pojemność skrzynki

Wybierz **Filtry → Nowy**, określ moment uruchomienia reguły i dodaj warunki oraz działania. Przed zapisem sprawdź, czy reguła ma obejmować wszystkie wiadomości.

[![Edytor reguły z dwoma warunkami](docs/images/rule-editor.png)](docs/images/rule-editor.png)

Najedź na [wskaźnik pojemności IMAP](docs/images/imap.png), aby zobaczyć zajęte miejsce i limit. Jeśli serwer podaje limit pamięci, ShiftBird potrafi go wyświetlić również poniżej standardowego progu Thunderbirda.

## Język dodatku

W **Ustawieniach ShiftBird → Język dodatku** zostaw tryb automatyczny lub wybierz język i kliknij **Zapisz ustawienia**. Otwórz ponownie wcześniej otwarte okna dodatku. Własne menu i pola Thunderbirda zachowują język programu.

Polski · English · Deutsch · Français · Español · Italiano · Português · Русский · Українська · Svenska · Dansk · Norsk bokmål

## Pliki i testy

[Kod źródłowy](https://github.com/Lipskus/ShiftBird/releases/latest) · [Zrzuty ekranu po angielsku](docs/images) · [Historia zmian](CHANGELOG.md)

Wersję 1.3.0 sprawdzono na Linuksie w Thunderbirdzie 153.9.0 ESR i 162.0. Testy na Windowsie pozostają do wykonania. Angielskie zrzuty pokazują fikcyjną korespondencję i odpowiedź symulatora API.

## Instalacja

Od wersji 1.3.3 Thunderbird sprawdza [kanał stabilnych wydań](https://github.com/Lipskus/ShiftBird/releases/latest/download/updates.json) zgodnie z ustawieniami aktualizacji dodatków. Jeśli masz 1.3.2 lub starszą wersję, zainstaluj najnowszy XPI raz, bez usuwania dodatku. Thunderbird sprawdza sumę SHA-256 i zgodność wersji. Dodatek ma pełny dostęp, więc korzystaj tylko z zaufanych wydań.

**Zmiana identyfikatora w 1.0.3** — Thunderbird traktuje `{565b5f33-1ed0-4c2e-95d2-6235940dd277}` jako osobny dodatek. Zrób kopię profilu i wyłącz wcześniejszą wersję przed instalacją. Ustawienia, szablony i notatki nie przeniosą się automatycznie. Zachowaj wyłączoną poprzednią wersję do czasu skopiowania potrzebnych danych.

1. Sprawdź wersję programu w menu **Pomoc → O programie Thunderbird**. Zapisz szkice i wykonaj kopię profilu.
2. Pobierz [najnowszy plik XPI](https://github.com/Lipskus/ShiftBird/releases/latest) i pozostaw go bez rozpakowywania.
3. Otwórz **Dodatki i motywy → Rozszerzenia → ⚙ → Zainstaluj dodatek z pliku…** i wskaż pobrany plik.
4. Przejrzyj [uprawnienia](PRIVACY.md) i potwierdź instalację. W ustawieniach ShiftBird wybierz układ i przyciski paska narzędzi.

> [!IMPORTANT]
> ShiftBird korzysta z mechanizmu Experiment API, który zapewnia pełny dostęp do Thunderbirda i pozwala zmieniać jego okna. Dodatek warto najpierw sprawdzić na osobnym profilu.

---

Niezależny dodatek do Thunderbirda · [Licencja MPL 2.0](LICENSE) · [Zgłoś błąd](https://github.com/Lipskus/ShiftBird/issues/new/choose) · [Postaw mi kawę](https://buycoffee.to/lipskus)

Pomoc · contact@sailman.eu
