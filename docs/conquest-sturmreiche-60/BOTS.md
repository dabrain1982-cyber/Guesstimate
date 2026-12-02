# Conquest – taktische Computergegner

Stand 02.12.2026. Vorhandener lokaler Botmodus; dieselben Spielrouten, Würfelregeln, Wartezeiten und gespeicherten Computerplätze. Keine zusätzliche Lobbyoption.

## Verhalten

- Starttruppen bevorzugen brauchbare Grenzländer und werden auf mehrere Positionen verteilt.
- Verstärkung geht bevorzugt an bedrohte Grenzen oder aussichtsreiche Ausgangsländer. Kontinentbonus-Truppen bleiben auf ihren jeweiligen Kontinent beschränkt.
- Angriffszielwahl berücksichtigt das Kräfteverhältnis, zusammenhängenden Kontinentbesitz, die Unterbrechung gegnerischer Kontinentboni und die eigene Mission. Ein aussichtsloser Angriff wird nicht begonnen; die Lage wird nach jedem Wurf neu bewertet.
- Die starre Grenze von zwei Angriffswürfen entfällt. Ein technischer Höchstwert von 24 Angriffswürfen pro Zug begrenzt die Wartezeit. Schwellen: mindestens 62 Prozent geschätzte Eroberungschance vor der ersten Eroberung, anschließend 72 Prozent; die Stellung muss zusätzlich einen positiven Nutzen versprechen.
- Eroberungen erhalten mehr als die Mindestbesatzung, wenn dort die neue Front liegt. Am Ausgangsland bleibt eine legale Besatzung und soweit möglich eine Reserve zurück.
- Beim einmaligen Festigen wandern überschüssige Truppen über eine tatsächlich erlaubte Nachbarkante Richtung Front. Keine zusätzliche Verschiebung und kein Überspringen fremder Länder.
- Gültige Kartensätze werden auch freiwillig zu Beginn des Zugs eingesetzt. Eigene Länderkarten mit Zusatztruppen werden bevorzugt; Joker bleiben bei gleichwertigen Sätzen möglichst erhalten.
- Eigene Kontinent-, Farb- und Doppelbesatzungsmissionen beeinflussen Entscheidungen. Gegnerische Missions- oder Handkarten werden nicht gelesen. Der Bot entscheidet nur anhand seiner normalen öffentlichen Spielansicht.

## Umsetzung und Grenzen

Gemeinsame Entscheidungsfunktion: offline-preview/conquest-opponents/policy.py, bestehender Aufrufer conquest_bots.py. Für kleine/mittlere Armeen werden die Würfelwahrscheinlichkeiten aus allen legalen Würfelkombinationen exakt bestimmt und zwischengespeichert. Über 80 Truppen kommt eine begrenzte Näherung zum Einsatz. Diese Bewertung ist keine mehrzügige Suche und keine lernende KI.

Menschliche Startaufstellung, Angriffe und manuelle Verteidigung bleiben beim Menschen. CSRF, Mitgliedschaft, Revisionen, Abbruch beim Sieg und reservierte abwesende Spieler werden weiterhin durch die vorhandenen Regeln geschützt. Mit dem freigegebenen Release 1.5 werden die Computerplätze auch im normalen Livebetrieb aktiviert; Entwicklerfunktionen bleiben ausgeschaltet.

## Nachweise

- 142 Python-Conquest-Prüfungen bestanden, darunter bestehende HTTP-Tests für Computerplätze und neue taktische Situationen: keine aussichtslosen Angriffe, Kontinentabschluss, Frontverstärkung, legale Nachbarschritte, Mindest-/Höchstbesatzung und Doppelbesatzungsmission.
- Zwölf deterministische Vergleichspartien auf Originalwelt/Sturmreiche54, ein neuer Bot gegen zwei frühere Zufallsbots, wechselnde Bot- und Startplätze: zwölf Siege des neuen Bots. Dies belegt Fortschritt gegenüber dem bisherigen Stand, keine allgemeine Spielstärke oder Balance gegen Menschen.
- Zwölf vollständig beendete Partien nur mit neuen Bots: beide fertigen Karten, jeweils 2/3/6 Teilnehmer, jeweils Welteroberung/Missionen. Jeder einzelne Zug durch die unveränderten Spielregeln ausgeführt; keine Spielerdatenbank beteiligt.
- Vergleich und Nachweise: runtime/conquest-layout-check/{bot-comparison,tactical-simulations}.json im Projekt-Hauptordner.

Gemeinsame Nutzerprüfung steht an. Die Aktivierung im laufenden Python-Dienst wurde am 02.12.2026 bereits durch die bestehende Starterprüfung „Offline1.5: bereit“ mit aktueller Quellsignatur bestätigt; dafür ist kein weiterer Neustart offen.


## Einzelne Lobbyplätze und Würfelabfolge (02.12.2026)

„Bot hinzufügen“ besetzt jeweils einen freien Platz, bis6Teilnehmer am Tisch sitzen. Ein Mensch kann mit1bis5Bots spielen; gemischte Runden sind möglich. „Bot entfernen“ steht dem Host vor Spielstart zur Verfügung. Nach Jans anschließender Korrektur werden Botfarben automatisch vergeben. Jeder menschliche Teilnehmer hat genau einen persönlichen Farbstreifen; eine gewählte Botfarbe verschiebt den Bot automatisch auf die frei gewordene Farbe. Andere Menschen können ihre Farben nicht gegenseitig überschreiben. Start ab2Teilnehmern mit dem normalen Startknopf. Die separate Tabelle conquest_bot_seats erzeugt keine Benutzerkonten; Plätze bleiben über Rematches erhalten. Alte feste Zweibot-Partien bleiben kompatibel.

Der Hostbrowser wartet vor dem nächsten Botzug auf die konkrete Würfelsequenz und deren Darstellungsstufe. Erst die abgearbeiteten Darstellungsschlangen quittieren Angriffs- beziehungsweise Verteidigungswurf. Das schließt die zuvor mögliche Lücke zwischen gespeicherter Aktion und laufender Würfelanimation. Menschliche manuelle Verteidigung bleibt ausdrücklich beim Menschen. Beim Hostwechsel übernimmt der neue Host aus dem aktuellen Status.

146Conquest-Python- und177JavaScript-Prüfungen erfolgreich; Botplatzfälle zusätzlich mit gemeinsamer Lobby/Übersicht geprüft. Der bestehende Offline-Dienst benötigt für diese neue Backendänderung einen erneuten Starteraufruf. Der automatische Neustart scheiterte am Windows-Prozesszugriff; Jan ist informiert. Gemeinsamer Spieltest und visuelle Beurteilung bleiben offen. Nachweis runtime/conquest-layout-check/bot-lobby-check.json im Hauptprojekt.
