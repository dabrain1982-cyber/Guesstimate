# Traders: Verteidigungsaufstellung speichern und laden

Stand: 05.11.2026, in der bestehenden Offline-Version 1.3 eingebunden und aktiviert.

## Bedienung

- Während deines Verteidigungsaufbaus speichert **F5** deine aktuelle Aufstellung. Eine vorherige eigene Vorlage wird ersetzt.
- **F9** lädt deine gespeicherte Aufstellung und ersetzt deinen bisherigen Aufbau. Alternativ gibt es auf der Bildschirmtastatur die Tasten „F5 aufbau ↓“ und „F9 aufbau ↑“.
- Die Vorlage gehört zum angemeldeten Konto. Andere Spieler besitzen ihren eigenen Speicherplatz. Sie bleibt nach Schließen der Partie oder Ausschalten des PCs erhalten. Bei einem anderen Farbplatz wird sie passend zum eigenen Viertel gespiegelt.
- Beim Laden werden bereits eingesetzte eigene Anlagen zurückgerechnet und die Anlagen der Vorlage aus dem eigenen Vorrat bezahlt. Fehlendes Material oder ein inzwischen blockiertes Vorlagenfeld verhindert die gesamte Übernahme; die vorhandene Aufstellung bleibt dann erhalten. Eine leere Vorlage entfernt den eigenen Aufbau und gibt dessen Material zurück.
- Außerhalb des eigenen Verteidigungsaufbaus, nach QUIT, bei Pause und während der Menübedienung ist die Funktion gesperrt. Im geöffneten Originalmenü behalten dessen F-Tasten ihre bisherige Bedeutung.

Der Host-Spielstand mit „sichern/laden“ bleibt eine getrennte Funktion für die ganze Partie. F5/F9 betreffen die persönliche Aufbauvorlage.

## Umsetzung und Erhalt

Ein geprüfter Adapter ergänzt den vorhandenen Emulator im Arbeitsspeicher. Ein kleiner nativer Helfer arbeitet an der originalen Bildwechselstelle des Aufbaus. Er nimmt eine stabile Momentaufnahme und übernimmt eine Vorlage erst, nachdem Raster und Vorräte erneut vollständig verglichen wurden. Es werden nur das eigene 12×12-Viertel, die eigenen drei Vorräte und originale Zeichenbefehle bearbeitet. Der eigene Materialbestand bleibt damit erhalten, auch bei wiederholtem Laden.

Originale EXE-Dateien und das integrierte Spielpaket bleiben bytegleich. Vorhandene native und Emulator-Spielstände bleiben erhalten. Persönliche Vorlagen liegen unter `runtime/traders/defense-templates/user-<Kennung>.json`, atomar geschrieben. Der Browser übermittelt ausschließlich die Aktion; der Dienst bestimmt Konto und Platz aus seinem signierten Verbindungsticket. Er übernimmt keine mitgesendete Konto- oder Platzwahl.

Geänderte Einbindung: `traders-service/worker.mjs`, `server.mjs`, `static/traders-room.js`, `templates/traders_room.html`; vorhandene Tastaturdarstellung in `static/pc-games.css` auf vier Funktionsreihen konsolidiert und Cachekennung in `templates/base.html` aktualisiert. Neue Hilfsmodule/Assemblerquellen/Binärdateien unter `traders-service/defense-*`. Keine zusätzliche Guesstimate-Version, Webinstanz, Datenbank oder Veröffentlichung.

## Nachgewiesene Prüfungen

- 56 isolierte CPU-Fälle des nativen Helfers über beide EXE-Fassungen und alle vier Plätze: Momentaufnahme, Übernahme, veraltetes Raster/Vorräte, beendeter Aufbau, Computerplatz, ungültige Zeichenanzahl. Eigene Regionen, Fremdbereiche, Vorräte und Bestätigung geprüft.
- 13 JavaScript-Tests: Materialerhalt, wiederholtes Laden ohne Vorratsdrift, Ausrichtung aller vier Viertel, Hindernisse, Wald, fehlerhafte Vorlagen, getrennte persönliche Dateien, atomarer Ersatz, Pfadmissbrauch sowie bestehende Eingabe-/Ticketprüfung. Alle bestanden.
- 32 bestehende Python-Tests für PC-Spiele und Traders-Lobby-/Spielstandabläufe bestanden. Ausschließlich deren vorhandene wegwerfbare Testdaten; keine Umschaltung des Offline-Dienstes auf Testdaten.
- Echter vorhandener DOSBox-X mit integrierter T.EXE: vier menschlich gesteuerte Plätze im isolierten nativen Prüfzustand, getrenntes Laden/Sichern/Wiederladen und unveränderte jeweils andere Spieler; vollständige Emulator-Rücksicherung einschließlich Helfer erfolgreich (357456 Bytes im abschließenden Fixturestand).
- Geladene Laser-, Sperren- und sechslagige Mauerbilder pixelgenau mit Aufbau über die Originaltasten verglichen. Kein eigener Ersatzrenderer.
- Sichtbar im tatsächlichen Chrome: F5 speichert, zusätzliche Sperre reduziert Vorrat von49 auf48, F9 entfernt sie und stellt49 wieder her. Bestätigung und Tasten sichtbar. Gastplatz ohne Hostrechte kann speichern; Originalmenü behält F5, bei Pause sind beide Funktionen gesperrt. Keine beobachteten Warnungen/Fehler in der abschließend abgefragten Gastansicht.
- Echter Dienst mit signiertem Gastticket: fremde Kennung/Platz in Nutzlast ignoriert; eigener Platz3 geladen, Platz1 unverändert; Originalmenü und Pause serverseitig abgewiesen. Für die Browser-/Dienstprüfung wurde ausschließlich die vorhandene lokale Identität genutzt, kein zweites Konto angelegt. Separate Kontospeicher durch Dateispeichertests geprüft. Daraus folgt keine menschliche Vier-Spieler-Abnahme.
- 36 geschützte Original-/Bundle-/bereits vorhandene Spielstanddateien gegen die Ausgangsaufnahme hashgleich. Die vier ausdrücklich bearbeiteten Einbindungsquellen sind aus diesem Schutzvergleich ausgenommen. Vorherige Quellen zusätzlich im Arbeitsbestand gesichert.

Prüfzustände, kurzfristige Prüftickets und erzeugte Testvorlagen wurden archiviert; die private Emulator-Prüfinstanz wurde geschlossen. Vorherige persönliche Vorlagen werden wiederhergestellt, falls vorhanden. Keine gespeicherte Anwendungslobby und kein Konto für die Prüfung angelegt. Gemeinsamer Offline-Dienst kontrolliert über den vorhandenen Universalstarter mit denselben Daten/Cookies neu geladen; zuletzt Offline1.3 bereit und Helfer gesund, ohne offene Prüfinstanz. Vorhandene Browserseiten bleiben erhalten.

Menschliche Mehrspieler-Abnahme in einer normalen Partie steht weiterhin aus.

## Belege und Fortsetzung

Arbeitsbestand: `runtime/traders-defense-20261104/`. Maschinenberichte unter `checks/`, unter anderem `emulator-verification.json`, `service-verification.json`, `final-verification.json`; sichtbarer Beleg unter `screenshots/browser-f9-loaded.png`. Wiederholbare Helfer-/Emulatorprüfungen und offizielle NASM-Werkzeugherkunft liegen im selben Bestand. Der gestrige Pausenbericht ist historisch überholt; dieser Stand ist maßgeblich.
