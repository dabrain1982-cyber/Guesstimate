# Optionale Klickmessung beim Daily Quiz

Beauftragt am 11.11.2026. Ausschliesslich Klickgeometrie bei Antwortauswahl und
Absenden, keine Mausspuren, keine zusaetzlichen Netzwerkaufrufe. Keine automatische
Betrugsentscheidung und keine Aenderung der Punkte, Konten oder Fragenhistorie.

## Ein- und Ausschalten

`config/quiz-click-audit.json` ist der zentrale Schalter:

```json
{"enabled": false}
```

`true` schaltet ein. Die Datei wird beim Rendern einer Frage und beim Speichern
erneut gelesen; kein Neustart zum Umschalten. Fehlende/ungueltige Datei bedeutet
ausgeschaltet. Schon offene Seiten koennen nach dem Ausschalten noch ihr kleines
Formularfeld mitsenden; der Server verwirft es. Neu geladene Fragen laden kein
Messskript. Bereits gespeicherte Messdaten bleiben beim blossen Ausschalten erhalten.

## Daten und Grenzen

`static/quiz-click-audit.js` haengt maximal 16 Klicks als `_quiz_click_audit` an den
bestehenden Antwort-POST. Erfasst werden Zielart/-index, Eingabeart, relative
Clientzeit sowie bei Maus/Touch/Stift Klickkoordinaten und sichtbares Zielrechteck
in CSS-Pixeln. Antworttexte, Tastatureingaben, Mauswege, IP-Adressen und Cookies
werden von diesem Zusatz nicht erfasst.

`quiz_click_audit.py` prueft Groessen/Zahlen und berechnet Mittelpunktabstand sowie
relative Position selbst. Tastatur und nicht zuordenbare Aktivierungen erhalten
keine erfundenen Koordinaten. Die Browserdaten sind veraenderbare Clientangaben,
kein sicherer Beweis menschlicher oder automatisierter Bedienung. Bestehende
serverseitige Antwortzeiten bleiben davon unabhaengig in `answers.response_seconds`.

Nur tatsaechlich neu angenommene Antworten werden erfasst; erneutes Absenden
ueberschreibt die erste Messung nicht. Fehlende oder ungueltige Messungen sowie
Fehler der optionalen Speicherung hindern das Quiz nicht am normalen Fortfahren.

Die Zusatzdaten liegen **getrennt von der Spieldatenbank**, standardmaessig in
`quiz-click-audit.sqlite3` neben der konfigurierten normalen Spieldatenbank:

- Offline: `runtime/pc-local/quiz-click-audit.sqlite3`
- Bei regulaerer Serverkonfiguration: `runtime/quiz-click-audit.sqlite3`

Die Datei entsteht erst bei der ersten gueltigen Messung. Tabelle
`quiz_click_audit`: `answer_id`, `attempt_id`, `user_id`, `question_id`,
`recorded_at` (UTC), `payload_json`. Die IDs erlauben eine spaetere lesende
Zuordnung zu den normalen Antworten und Spielern. Keine neue Auswertungsseite.
Maximal 8 KiB Eingabefeld, maximal 16 Ereignisse; SQLite-Wartezeit hoechstens
20 ms bei belegter Datei. Keine allgemeine Leistungsgarantie daraus ableiten.

## Vollstaendig entfernen

1. Zentralen Schalter auf `false` setzen.
2. In `app.py` die beiden vollstaendig markierten Abschnitte
   `BEGIN OPTIONAL QUIZ CLICK AUDIT` bis `END OPTIONAL QUIZ CLICK AUDIT` entfernen.
3. In `templates/question.html` den gleichnamig markierten Jinja-Abschnitt entfernen.
4. Diese ausschliesslich zum Zusatz gehoerenden Dateien entfernen:
   `quiz_click_audit.py`, `static/quiz-click-audit.js`,
   `config/quiz-click-audit.json`, `tests/test_quiz_click_audit.py`,
   `tests/test_quiz_click_audit.mjs` und dieses Dokument.
5. Anwendung kontrolliert mit denselben Daten/Sitzungen neu laden. Offline nur
   den vorhandenen `D:\Guesstimate\Guesstimate-starten.cmd` verwenden.
6. Die separate Messdatenbank am oben dokumentierten Ort entfernen; gegebenenfalls
   ihre gleichnamigen SQLite-Nebendateien `-journal`, `-wal`, `-shm` ebenfalls.
   **Nicht die normale `quiz.sqlite3` loeschen oder durch eine Sicherung ersetzen.**
7. Falls gewuenscht die erzeugten `__pycache__/quiz_click_audit.*.pyc` und
   `tests/__pycache__/test_quiz_click_audit.*.pyc` entfernen. Einen nur fuer diesen
   Zusatz angelegten leeren `config`-Ordner kann man danach ebenfalls entfernen.

Damit bleiben keine Zusatzfelder oder Tabellen in der normalen Spieldatenbank
zurueck. Der Projektlogeintrag dokumentiert den spaeteren Rueckbau; vorhandene
historische Sicherungen/Protokolle sind kein aktiver Bestandteil der Messung.
Nicht ganze alte Anwendungsdateien zurueckkopieren: zwischenzeitliche andere
Aenderungen bleiben erhalten.

## Pruefung und Veroeffentlichung

Gezielte Tests: `python -m unittest discover -s tests -p test_quiz_click_audit.py`.
Vorher Import-Datenbank und Sitzungsschluessel auf eine isolierte Testablage setzen;
keine Tests gegen persoenliche oder Live-Daten ausfuehren.
Die Vorlage prueft, ob der Zusatz registriert ist: ein noch nicht neu geladener
alter Prozess kann die geaenderte Vorlage deshalb ohne Fehler anzeigen.

Aktueller Einbau und tatsaechliche Pruefbelege stehen im neuesten zugehoerigen
Eintrag in `PROJEKTLOG.md`. Eine spaetere Live-Uebernahme muss den Zusatz gesondert
pruefen; aus dem lokalen Einbau folgt keine bereits aktive Servermessung.
