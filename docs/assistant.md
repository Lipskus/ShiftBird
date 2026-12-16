# ShiftBird AI · 1.1.4

## Konfiguracja

1. Zainstaluj XPI jako aktualizację ShiftBirda. Otwórz ustawienia dodatku i wybierz **ShiftBird AI**. Ustawienia AI otworzą się w osobnej karcie.
2. Wybierz serwer i wpisz bazowy adres API. Dla vLLM na tym samym komputerze domyślną propozycją jest `http://127.0.0.1:8000/v1`. Dla serwera w sieci użyj adresu HTTPS z zaufanym certyfikatem. Nie wpisuj ścieżki /chat/completions ani klucza w URL.
3. Jeżeli serwer wymaga klucza, wprowadź go w polu klucza. Pozostaje w pamięci na czas sesji. Zmiana adresu czyści pole. Po restarcie podaj klucz i zapisz ponownie.
4. Kliknij **Testuj połączenie i pobierz modele** i zatwierdź dostęp do wybranego hosta. Test wysyła żądanie GET /models. Nie sprawdza działania generacji. Jeśli serwer nie obsługuje listy, wpisz dokładny identyfikator modelu ręcznie.
5. W zakładce **Prywatność** sprawdź ustawienia. Włącz asystenta i zapisz zmiany. Przed wysłaniem poufnej wiadomości przetestuj na fikcyjnym przykładzie.

## Korzystanie

- W nagłówku kliknij **AI** i wybierz działanie. Dla całej rozmowy zaznacz **Cały wątek**. W pojedynczej wiadomości używany jest wątek bieżącego folderu, a w widoku rozmowy karty otwartej rozmowy. Limit to 100 wiadomości.
- Przy analizie wiadomości i wątku dodatkowe polecenie jest opcjonalne. **Wyodrębnij zadania** zwraca listę po zakończeniu generowania. Osoba i termin są wyświetlane tylko wtedy, gdy podane wartości występują w analizowanym tekście. Sprawdź, czy model poprawnie zrozumiał, kto ma wykonać zadanie. Brak zadań i niepoprawna odpowiedź modelu mają osobne komunikaty.
- W razie potrzeby wpisz dodatkowe wskazówki. Możesz zmienić ton, długość i język. **Generuj** od razu przekazuje dane do skonfigurowanego modelu. Wynik pojawia się pod formularzem. **Pokaż dane dla AI** rozwija lokalny podgląd JSON bez nagłówka autoryzacji. **Ukryj dane** zamyka podgląd. Edycja polecenia lub parametrów usuwa poprzedni podgląd. **Wyślij do modelu** przekazuje widoczne dane skonfigurowanemu serwerowi.
- Po aktualizacji z 1.1.1 wymuszanie podglądu jest wyłączone. Aby przywrócić potwierdzanie każdej operacji, włącz **Prywatność → Przed wysłaniem pokaż treść żądania** i zapisz zmiany.
- Po zakończeniu możesz edytować wynik. **Notatka** otwiera edytor, w którym sam zapiszesz zmiany. **Do szkicu** otwiera odpowiedź do nadawcy. Zweryfikuj adresata, tekst i podpis. Dodatek nie wysyła wiadomości.
- W edytorze zaznacz fragment przed uruchomieniem AI, aby zastąpić tylko ten tekst. Bez zaznaczenia wynik jest wstawiany przy kursorze. Wklejany jest zwykły tekst. Zmiana treści podczas generowania może wymagać ponownego otwarcia AI.
- W **Moje polecenia** dodaj nazwę, dostępność i instrukcję. Zmienne odwołują się do pól w danych przekazanych modelowi. Dostępne są {{message}}, {{thread}}, {{selection}}, {{subject}}, {{sender}} i {{language}}. Zakres wątku lub zaznaczenie muszą zostać wybrane. JSON obejmuje wyłącznie polecenia. Przejrzyj importowane instrukcje przed użyciem.
- Wyłącz asystenta i zapisz ustawienia, aby ukryć akcje AI. W razie problemów sprawdź dostęp, adres, klucz i model. Dla serwera bez SSE wyłącz wyświetlanie odpowiedzi w trakcie generowania.

## English setup

Choose **ShiftBird AI** in the add-on preferences. Select an OpenAI-compatible Chat Completions endpoint. Enter a session key if required. Test the connection or type the model ID, review **Privacy**, enable the assistant and save. Use HTTPS except for localhost or 127.0.0.1. The input estimate uses three UTF-8 bytes per token. Actual model limits differ. The app rejects oversized input rather than silently truncating it.

Instructions are optional when reading a message or thread. Extract tasks displays a list after generation. Owners and deadlines must appear in the source text. Check the assignments before acting on them.

Use AI in a message, conversation or composer. Generate sends the request immediately. Show data for AI opens an optional inline JSON preview. Enable Preview request before sending under Privacy to require a preview for every request, including after upgrading from 1.1.1. A generated reply opens a draft for manual review. Select text in the editor before running proofread to replace only that range. Model output is treated as plain text. Review provider terms and processing costs separately. See [privacy](../PRIVACY.md).

![AI panel in a disposable profile with synthetic mail](images/ai-start.png)
![AI connection settings using a test endpoint](images/ai-config.png)
