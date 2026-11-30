# Stormseed’s Conquest – verbindlicher Regelunterbau

Der Spielablauf wird als eigener serverseitiger Zustandsautomat umgesetzt. Die
Grafik- und Physikwerkzeuge stellen Brett, Karten, Figuren und Würfel dar; sie
entscheiden niemals selbst über einen gültigen Spielzug.

## Start

- 2–6 Personen; bei zwei Personen kommt eine neutrale Armee hinzu.
- Alle 42 Gebiete sind zu Beginn besetzt.
- Starttruppen: 2 Personen 40, 3 Personen 35, 4 Personen 30, 5 Personen 25,
  6 Personen 20.
- Bei neuen Partien werden zunächst nur die Länder automatisch zugeteilt,
  mit genau einer Einheit auf jedem Land. Die restlichen Starttruppen setzen
  die Spieler selbst reihum, jeweils eine Einheit auf ein eigenes Land.
  Kein eigener Vorrat darf überschritten und keine fremde Armee verstärkt
  werden. Wer keine Starttruppen mehr hat, wird bei der Aufstellung übersprungen.
- Während der Startaufstellung setzt ein Klick auf ein zulässiges Land
  unmittelbar eine Einheit, ohne Bestätigungsfenster. Bis zum Speichern ist
  keine weitere Platzierung möglich. Danach folgt automatisch die nächste
  Armee beziehungsweise der nächste Schritt der Zweieraufstellung.
- Die Zweier-Sonderregel der klassischen Anleitung gilt: nacheinander zwei
  einzelne eigene Einheiten setzen, danach eine neutrale Einheit auf ein
  beliebiges neutrales Land. Anschließend folgt der Gegner. Auch die neutrale
  Armee hat insgesamt 40 Starttruppen.
- Ein Würfelentscheid bestimmt die erste Person.
- Die Sitzreihenfolge entspricht den Lobbybeitritten. Nach vollständiger
  Aufstellung beginnt die ermittelte erste Person ihren regulären ersten Zug
  mit Grundverstärkung und möglichen Kontinentboni. Während der Aufstellung
  sind Angriffe, Kartentausch, Festigen und Zugwechselknöpfe gesperrt.
- Bereits laufende ältere Partien behalten ihre fertige Aufstellung und
  aktuelle Zugphase. Sie werden durch diese Änderung nicht neu aufgebaut.
- Bei „Geheime Missionen“ erhält jede Person genau eine private Mission.
- Missionen gegen eine nicht mitspielende Armeefarbe werden vor der Vergabe
  entfernt. Die im Projekt verfügbare Zweier-Missionsvariante ist eine
  Projektvariante; das klassische Hasbro-Regelheft sieht geheime Missionen
  für drei bis sechs Personen vor.

## Zugphasen und notwendige Anzeige

1. **Verstärken**: verfügbare Truppen, Gebietsgrundwert, Kontinentbonus,
   mögliche Kartensätze und auswählbare eigene Zielgebiete. Menge direkt am
   Brett wählen und bestätigen; kein separates Verstärkungsfenster. Nach der
   letzten Platzierung geht es ohne zusätzlichen Knopf zum Angriff weiter,
   sofern keine zulässige oder verpflichtende Tauschentscheidung offen ist.
2. **Angreifen**: eigenes Startgebiet, benachbartes feindliches Ziel,
   1–3 Angriffswürfel, automatische Verteidigung mit einem Würfel bei genau
   einer Einheit und zwingend zwei Würfeln ab zwei Einheiten, Verluste und bei Eroberung die
   Anzahl der einrückenden Truppen. Angriff kann übersprungen oder wiederholt
   werden. Auch das verpflichtende Einrücken wird direkt am Brett innerhalb
   der zulässigen Grenzen gewählt und bestätigt, ohne separates Fenster.
3. **Festigen**: einmalig Truppen von einem eigenen Gebiet in ein benachbartes
   eigenes Gebiet verschieben; mindestens eine Truppe bleibt zurück. Die Phase
   darf übersprungen werden.
4. **Zugende**: genau eine Länderkarte, falls in diesem Zug mindestens ein
   Gebiet erobert wurde. Einmal „Zug beenden“ vergibt gegebenenfalls die Karte
   und wechselt direkt zur nächsten noch aktiven Person in der festen
   Reihenfolge der Lobbybeitritte. Keine zusätzliche Bestätigung oder Fenster.
   Die erhaltene Karte erscheint zwei Sekunden in der Bildschirmmitte und
   fliegt dann zum Avatar ihres Empfängers. Danach ist das Brett wieder frei;
   Aktualisierungen und Neuladen wiederholen den alten Kartenempfang nicht.
   Bei reduzierter Bewegung entfällt der Flug. Die Vergabe ist bereits vor
   dieser reinen Anzeige gespeichert und bleibt nach Neuladen erhalten.
   Die erhaltene Karte bleibt in der eigenen Kartenhand; dies ist kein Kartentausch.

Die feste maximale Verteidigungszahl ist die ausdrücklich gewünschte
Conquest-Projektregel vom 25.10.2026. Die als Quelle genannte klassische
Hasbro-Anleitung erlaubt dem Verteidiger dagegen die Wahl zwischen einem und
zwei Würfeln, sofern ausreichend Einheiten vorhanden sind. Solange keine
manuellen Würfel implementiert sind, berechnet der Server beide Seiten mit
einem einzigen Angriff. Es gibt weder ein Verteidigungsfenster noch einen
Verteidigungs- oder Würfelknopf. Das Ergebnis erscheint direkt am Brett.

Zu Beginn des eigenen Zugs steht „Du bist dran“ drei Sekunden fett im Bild.
Während der Aufstellung und Verstärkung werden die verfügbaren Armeen gezeigt.
Die aktive Spielerplakette ist als Ganzes 20 Prozent größer; alle zugehörigen
Spielsteine sind für jeden Mitspieler hervorgehoben. Bei Tauschpflicht bleibt der
Hinweis mit „Zu den Karten“ stehen, bis diese erfüllt ist. Er ist kein
blockierender Dialog und verändert keine Truppenzahl.

Die Angriffsauswahl teilt Ausgangsland, alle zulässigen Angriffspfeile und das
gewählte Ziel mit den übrigen Mitspielern. Diese Ansicht gibt ihnen keine
Angriffsrechte. Ein ungeeignetes Ausgangsland erklärt sichtbar die Alternative:
ein anderes eigenes Land mit mindestens zwei Truppen und einem feindlichen
Nachbarn wählen oder weiter zum Festigen gehen. „Max“ stellt bei Verteilen,
Nachrücken und Festigen die größte erlaubte Menge ein; erst Bestätigen führt
die Aktion aus. Beim Nachrücken und Festigen bleibt eine Einheit zurück.

„Aufgeben“ erfordert eine ausdrückliche Bestätigung und betrifft ausschließlich
die eigene Armee, auch wenn eine andere Person am Zug ist. Die vorhandenen
Einheiten werden neutral, behalten ihre Anzahl und verteidigen automatisch.
Sie erhalten keine Verstärkungen oder eigenen Züge. Handkarten kommen ohne
Tauschbonus auf den Ablagestapel. Eine offene Pflichtbesetzung der aufgebenden
Armee wird mit der Mindestmenge aus ihren vorhandenen Truppen abgeschlossen.
Während der Startaufstellung verfallen ihre ungesetzten Einheiten. Die übrigen
aktiven Armeen spielen weiter; die letzte aktive Person gewinnt sofort, auch
wenn noch neutrale Restarmeen vorhanden sind (Nutzerentscheidung 03.11.2026).
Aufgeben kann in dieser Partie nicht zurückgenommen werden. Zusehen bleibt
möglich. Gewöhnliches Lobbyverlassen bewahrt weiterhin Armee und Rückkehrrecht.

Die Brettkamera reserviert je Fenstergröße einen festen Platz für Spieler und
Aktionen. Auswahl, Mengeneingabe, Kampfergebnis und Phasenwechsel verschieben
das Brett nicht. Nur Fenstergröße oder die bewusste Kamerabedienung ändern
die Projektion.

## Tisch, Länderkarten und Missionen

- Die lokale Vorschau verwendet die vom Nutzer freigegebene farbige Fassung
  `welt-conquest-farbkarte-v2.png` mit ihrem eingebauten Titel und ihrer
  Kontinentlegende. Die Truppenmarken sind an dieser Grafik ausgerichtet;
  die bestehende interne Gebiets-ID `russland` für Ukraine bleibt erhalten.
- Die Karte liegt als unveränderte flache Oberfläche in der Kupfereinfassung
  eines räumlichen Tischs. Die vom Nutzer beauftragte 2,5D-Ansicht ersetzt die
  ältere Verformung der vollständigen Fotokulisse. Es gibt kein zweites
  aufgelegtes Brett und keine frei ziehbaren Karten- oder Würfelstapel.
- Das Mausrad verändert ausschließlich den Blickwinkel stufenlos zwischen
  Sitzposition und Überblick (32 bis 82 Grad). Die Kamera bewegt sich um den
  unveränderten Tisch; Karte und Marken verwenden dieselbe Kamera. Die Karte
  bleibt automatisch eingepasst. Die nähere Sitzposition nutzt nahezu die
  gesamte Breite und richtet die vordere Kartenkante am unteren Bedienrand
  aus. Der Überblick verteilt übrigen Freiraum gleichmäßig oben und unten.
  Äußerer Holzrand darf dabei aus dem Bild laufen; die vollständige Karte
  bleibt sichtbar. Freies Verschieben und manueller Zoom
  entfallen. Die Raumkulisse bleibt vollständig eingeblendet.
- Der Titel lautet `stormseed´s conquest`. Die Kontinentboni sind Nordamerika
  +5, Südamerika +2, Europa +5, Afrika +3, Asien +7 und Australien +2.
- Die Startverteilung der Gebiete erzeugt keine bleibenden Länderkarten in der
  Kartenhand. Karten zur Startverteilung werden nach dem Platzieren wieder
  eingesammelt; die digitale automatische Verteilung benötigt sie nicht.
- Pro abgeschlossenem Eroberungszug gibt es genau eine Länderkarte, auch nach
  mehreren Eroberungen. Die Karte muss nicht das gerade eroberte Land zeigen.
- Eigene Länderkarten und gegebenenfalls die eigene geheime Mission erscheinen
  ausschließlich als freie Kartenhand am Avatar ihres Besitzers. Ein Klick auf die kleinen
  Karten vergrößert die Hand; ein Klick auf eine große Karte wählt sie aus
  (höchstens drei). Es gibt kein separates Inventarfenster. Die gezogene
  Mission wird zu Spielbeginn als Auftragskarte vorgestellt; der Satz bleibt
  im Hinweis des kleinen Sterns am Avatar; die Karte ist dort erneut aufrufbar.
  Unter den Karten gibt es keine Regeltexte oder Inventarfläche. Nur ein
  gültiger Satz blendet die kleine Tauschaktion ein. Der Tisch bietet keine freie
  Karten-Ziehfunktion. Im Modus Welteroberung gibt es keine Missionskarte.
- Die Kampfauflösung benötigt weiterhin die regelgemäßen Zufallsergebnisse;
  aus dem Wegfall des sichtbaren Würfelbereichs folgt keine neue Kampfregel.

## Kartentausch

- Verbindliche Grundlage ist das offizielle klassische Regelheft für zwei bis
  sechs Personen, Seiten 7–10. Die steigenden Tauschwerte stimmen mit der
  deutschen Hasbro-Fassung B7404, Seiten 10–11, überein.
- Der Stapel enthält 42 Gebietskarten mit dauerhaft zugeordnetem Infanterie-,
  Reiter- oder Geschützsymbol sowie zwei unterschiedliche Joker. Die
  Zuordnung steht ausdrücklich in `static/conquest/world.json` unter
  `cardSymbols`; bestehende Karten behalten ihr bisheriges Symbol.
- Ein Satz umfasst drei gleiche oder drei unterschiedliche Symbole; Joker
  ersetzen beliebige Symbole. Nur drei unterschiedliche eigene Karten dürfen
  abgegeben werden. Die Bank nimmt sie auf den Ablagestapel.
- Der Tauschwert steigt gemeinsam für alle Spieler: 4, 6, 8, 10, 12, 15,
  danach jeweils fünf mehr (20, 25 usw.). Die Symbolart verändert den Wert
  nicht. Die Einheiten ergänzen den noch zu platzierenden Vorrat.
- Normal getauscht wird am Anfang des eigenen Zugs vor dem ersten Platzieren.
  Bei mindestens fünf Karten ist ein Satz verpflichtend, bevor Truppen
  platziert oder die Phase gewechselt werden dürfen. Ein weiterer gültiger
  Satz darf vor dem Platzieren freiwillig abgegeben werden.
- Ein Tausch wird nur angeboten, wenn die Hand tatsächlich einen gültigen
  Satz enthält. Nach dem ersten Platzieren ist das normale Tauschfenster
  geschlossen, auch wenn noch ein Satz in der Hand liegt. Der automatische
  Phasenwechsel nach dem letzten Setzen öffnet keine zusätzliche Tauschzeit.
- Jede Karte zeigt den aktuellen Gebietsbesitzer. Eigene Gebiete sind mit
  „Dein Gebiet“ und dem möglichen +2-Gebietsbonus gekennzeichnet; Joker haben
  keinen eigenen Gebietsbonus. Die Markierung wird aus dem aktuellen Brett
  und dem tatsächlich betrachtenden Spieler abgeleitet, auch nach Eroberungen.
- Projektregel auf ausdrücklichen Nutzerwunsch vom 26.10.2026: Jedes eigene
  besetzte Gebiet, das auf einer der drei eingetauschten Karten steht, erhält
  automatisch zwei Einheiten direkt auf dem Brett. Zwei passende eigene Karten
  ergeben +2 auf beide Länder, drei passende +2 auf alle drei Länder. Keine
  Gebietsauswahl und keine einmalige Begrenzung pro Zug; weitere gültige Sätze
  erhalten den Bonus ebenso. Fremde Länder und Joker erhalten keinen Bonus.
  Die regulären Tauscheinheiten kommen zusätzlich unverändert in den Vorrat.
  Dies ersetzt die frühere Regel mit insgesamt +2 auf nur einem gewählten Land.
- Nach der Pflichtbesetzung des letzten Gebiets eines Gegners gehen dessen
  Handkarten an den Angreifer. Entstehen dadurch mindestens sechs Karten,
  wird der Angriff unterbrochen: Sätze tauschen, bis höchstens vier Karten
  übrig sind, die zusätzlichen Einheiten platzieren, dann weiter angreifen.
  Bei weniger als sechs Karten muss der Tausch bis zum nächsten eigenen Zug
  warten. Der gemeinsame Tauschzähler und die automatischen +2 je eigenem Gebiet gelten
  auch in diesem Sonderfall unverändert.
- Ist der Zugstapel leer, werden die abgegebenen Karten neu gemischt und
  wieder als Zugstapel verwendet. Hände und private Missionskarten bleiben
  ausschließlich für ihre Besitzer sichtbar.

## Sieg und geheime Missionen

- Grundlage: klassisches Hasbro-Regelheft, Seiten 10, 12 und 13–14, sowie
  deutsche Fassung B7404, Seiten 10–13. Keine Wartepflicht bis zum nächsten
  eigenen Zug: Auch wenn ein anderer Spieler die letzte Einheit einer
  gesuchten Farbe entfernt, erfüllt dies die entsprechende Mission sofort.
- Welteroberung mit drei bis sechs Personen endet mit der Besetzung aller
  42 Länder. Im Zweierspiel genügt das Besiegen des Gegners; neutrale Gebiete
  müssen nicht vollständig erobert werden.
- Die vorhandenen Missionskarten und bereits ausgelosten Aufgaben bleiben
  unverändert. Kontinentaufgaben verlangen jedes Gebiet der genannten
  Kontinente, die 24-Länder-Aufgabe mindestens 24 eigene Gebiete. Bei der
  18-Länder-Aufgabe müssen mindestens 18 eigene Gebiete gleichzeitig jeweils
  mindestens zwei Einheiten besitzen; weitere eigene Gebiete dürfen einfacher
  besetzt bleiben.
- Farbmissionen beziehen sich dauerhaft auf die ursprüngliche Sitzfarbe.
  Ist die gesuchte Farbe die eigene, gilt stattdessen das auf der Karte
  angegebene Ziel von 24 Ländern. Eine nicht vertretene Farbe löst keinen
  automatischen Sieg aus. Ausgeschiedene Spieler können nicht mehr gewinnen.
- Nach jeder gültigen Aktion wird geprüft, auch nach Verstärkung,
  Kartenbonus und Festigen. Bei einer Eroberung muss zunächst die notwendige
  Besetzung abgeschlossen sein. Werden durch dieselbe Aktion mehrere
  Missionen erfüllt, wird zuerst der aktive Spieler geprüft, dann die
  weiteren Spieler in der festen Sitzreihenfolge.
- Gewinner, Sieggrund, aufgedeckte Gewinnmission und Endzeit werden zusammen
  mit der letzten Aktion gespeichert. Danach sind weitere Spielaktionen
  gesperrt. Alle Beteiligten sehen dieselbe Gewinneranzeige; andere private
  Missionen und Hände bleiben geschützt. Der Tisch und das Ergebnis lassen
  sich nach Neuladen und aus der Feldzugübersicht erneut ansehen.

## Implementierungsstand dieses Schritts

Die normale Lobby öffnet bei Spielstart die räumliche Tischoberfläche.
Automatische Länderzuteilung, manuelle Startaufstellung, Grundverstärkung (mindestens drei, sonst
Gebiete geteilt durch drei abgerundet) und vollständige Kontinentboni,
Verstärken, Angreifen, Pflichtbesetzung, einmaliges benachbartes Festigen,
Zugende, genau eine Karte bei Eroberung und Zugübergabe werden serverseitig
geprüft und gespeichert. Revisionen verhindern doppelte oder veraltete Aktionen.
Im normalen Mehrspielerspiel würfelt der Server beim Angriff sofort für beide
Seiten. Jede Armee einschließlich Neutral verteidigt mit der festgelegten
maximal zulässigen Zahl. Der Client kann diese Zahl nicht reduzieren.
Private Hände und Missionen werden ausschließlich an ihren Besitzer übertragen.
Ein noch gespeicherter offener Angriff aus der früheren Verteidigerwahl wird
beim Wiederöffnen durch den Verteidiger automatisch ohne Fenster mit der
festen maximalen Zahl aufgelöst. Entsteht danach eine Pflichtbesetzung, öffnet
sie sich auch ohne ein noch geöffnetes Angriffsfenster automatisch; ein
offenes Kampfergebnis behält weiterhin seinen Einrückknopf.

Nur der lokale Besitzer mit aktivem Entwicklermodus kann aus einer
Einpersonen-Lobby einen gekennzeichneten Entwicklertest mit zwei virtuellen
Testarmeen starten. Er steuert die Armeen abwechselnd; die Verteidigung
verwendet in diesem Test die maximal mögliche Würfelzahl. Keine zusätzlichen
Benutzerkonten oder Ranglistenpunkte entstehen. Dieser Test beginnt bewusst
mit dem Besitzer und ist kein regulärer Mehrspieler-Würfelentscheid.

Automatische Sieg-/Missionsprüfung und gespeicherte Gewinneranzeige sind
vorhanden. Die klassische Gebietswahl ist weiterhin offen. Die normale
PC-Anwendung verwendet diese Regeln; die getrennte reine Beispielvorschau
ohne Lobby bleibt ein Übungsablauf ohne geheime Missionen.

## Lobby, Rückkehr und nächste Partie

- Guesstimate → Tabletop Connection → Conquest öffnet die Feldzugübersicht.
  Offene Lobbys lassen sich betreten; eine gestartete Partie nimmt ausschließlich
  ihre ursprünglichen Teilnehmer wieder auf. Die Lobby bleibt auch während der
  Partie über „← Lobby“ erreichbar.
- Ausdrückliches Verlassen verändert weder gespeicherte Länder und Einheiten
  noch Karten, Missionen, ursprüngliche Sitzfarbe oder Zugreihenfolge. Die
  Mitgliedschaft wird als abwesend markiert. Bei Rückkehr wird dieselbe
  Mitgliedsnummer wieder aktiviert; der laufende Spielzustand bleibt erhalten.
- Fehlt der aktive Spieler, wartet das Spiel auf seine Rückkehr. Neue Angriffe
  benötigen keine Antwort des automatisch verteidigenden Spielers. Bei noch
  gespeicherten offenen Angriffen aus der früheren Verteidigerwahl bleibt die
  Wiederaufnahme durch den ursprünglichen Verteidiger möglich. Es gibt keine automatische Neutralisierung,
  Zugüberspringung oder Stellvertretung durch den Host.
- Verlässt der Host die Lobby, übernimmt der nächste noch anwesende Spieler in
  Sitzreihenfolge. Ein zurückkehrender ehemaliger Host erhält seine Armee,
  übernimmt aber nicht automatisch wieder die Hostrolle.
- Der Host kann die gesamte Lobby schließen. Auch wenn die letzte Person
  ausdrücklich verlässt, wird die Lobby geschlossen; danach ist keine
  Wiederaufnahme dieser Lobby möglich. Der letzte Zustand wird nicht gelöscht.
- Nach einem Sieg kann ausschließlich der Host „Nochmal spielen“ wählen.
  Der abgeschlossene Zustand wird einmalig in `conquest_game_history`
  aufbewahrt, dieselbe Lobby mit denselben anwesenden Mitgliedern öffnet sich
  zur Vorbereitung der nächsten Partie. Der anschließende Start erzeugt eine
  neue Startaufstellung. Abwesende Spieler werden nicht automatisch angemeldet.
  „Zur Übersicht“ verlässt die Lobby für die jeweilige Person.
- Spieltische beobachten auch nach dem Sieg weiter den Lobbyzustand, damit
  alle die gemeinsame Rückkehr in die Lobby oder deren Schließen sehen.

## Technikentscheidung

`boardgame.io` ist ein MIT-lizenziertes Gerüst für Lobby, Mehrspielerzustand,
Züge und Phasen, enthält aber kein fertiges Regelwerk für dieses Spiel. Das
Projekt besitzt bereits dieselben Grundbausteine in Flask und SQLite. Deshalb
wird kein zweiter Node-/Socket-Server eingeführt; die Regeln werden hier
klein, nachvollziehbar und testbar in Python umgesetzt.

## Quellen

- Hasbro, offizielles klassisches Regelheft: https://www.hasbro.com/common/instruct/risk.pdf
- Hasbro, deutsche Anleitung B7404: https://instructions.hasbro.com/api/download/B7404_de-de_risiko.pdf
- Hasbro, neuere Regelfassung: https://www.hasbro.com/common/documents/DAD2886D1C4311DDBD0B0800200C9A66/F56A63AE8FA145D9B82A5FA3919CA3A5.pdf
- boardgame.io, offizielle Dokumentation: https://boardgame.io/


## Aktuelle lokale Lobbyausstattung (25.10.2026)

- Die Spielerzahl ergibt sich ausschließlich durch die tatsächlichen Beitritte
  (zwei bis sechs Personen). Es gibt keine einstellbare Spielerzahl und keine
  vorgewählte Zielbesetzung. Alte gespeicherte Spielergrenzen sind wirkungslos.
- Länder zufällig zuteilen, übrige Starttruppen selbst reihum setzen. Kein
  Auswahlfeld für die Länderzuteilung. Ein Brett (Welt), automatische
  Kampfauswertung und Truppenpunkte; weitere Bretter, echte Würfel und
  Armeefiguren sind noch nicht auswählbar. Frühere Stilwerte bleiben erhalten.
- Der Host wählt vor dem Start die unterschiedlichen Armeefarben. Die Farbe
  wird mit der neuen Partie gespeichert, unabhängig von der Zugreihenfolge.
  Farbmissionen beziehen sich auf diese tatsächliche Farbe. Alte Partien
  behalten ihre bisherige Farbzuordnung nach Sitzplatz.
- Der Endstand erscheint als einklappbare Siegeranzeige direkt am Brett.
  Ergebnis erneut ansehen, Übersicht verlassen und reguläre Revanche bleiben
  möglich. Keine neuen Gewinner- oder Verlierer-Avatarbilder erstellt.

## Recherche: räumliche Würfel und Figuren (03.11.2026, noch nicht umgesetzt)

**Empfehlung:** den bestehenden Three.js-Tisch um lokal geladene Figuren und
eine kleine Würfelschale in derselben Szene erweitern. Für eine tatsächlich
physikalische Ergebnisermittlung ist Rapier die passendste untersuchte Basis.
Das ist eine technische Empfehlung, keine Freigabe oder bereits eingebaute
Physik. Figurenstil, Würfelbedienung und endgültige Ergebnisvariante bleiben
vor einer Umsetzung gemeinsam festzulegen.

### Nachgewiesener Ausgangsstand

- Conquest verwendet lokal Three.js Revision 180, eine gemeinsame Kamera und
  feste Länderanker. Der Renderer zeichnet derzeit bei Änderungen; rollende
  Würfel brauchen zusätzlich eine zeitlich begrenzte Animationsschleife.
- Der Python-Regelkern erzeugt die bisherigen Würfelwerte mit
  `secrets.randbelow(6) + 1`. Die sichtbaren Ergebnisse sind Zahlenflächen.
- Andere Würfeltische besitzen bereits lokal dddice 0.21.8 und eigene
  Theme-Dateien. Ihr Adapter verwendet `rollLocal` und greift dafür kurz in
  `Math.random` ein, damit zuvor gespeicherte Werte angezeigt werden. Das ist
  keine unabhängige physikalische Ergebnisermittlung und kein geeigneter
  unverändert zu übernehmender Conquest-Baustein.

### Vergleich der untersuchten Wege

| Weg | Eignung für diesen Tisch | Grenze |
| --- | --- | --- |
| Three.js + Rapier | Eine Kamera, eigene Schale, Würfel und Figuren im selben Raum; lokal auslieferbare Physik. | Wurfablauf, Ergebniserkennung und gemeinsame Wiedergabe müssen gezielt gebaut und geprüft werden. |
| Dice-Box | Fertiger Würfelroller mit BabylonJS, AmmoJS, Workers und OffscreenCanvas; Dateien können selbst ausgeliefert werden. | Eigener Renderer neben unserem Three.js-Tisch. Gemeinsame Perspektive und Kollisionen mit eigenen Figuren wären zusätzliche Integration. |
| dddice | Bereits als lokale Anzeige im Projekt vorhanden; aktuelle SDK-Dokumentation beschreibt zusätzlich gemeinsame Würfe über die dddice-API. | Lokales Alt-SDK und aktuelle API sind getrennt zu prüfen; API-Verbindung braucht Schlüssel. Für eine einzige eigene Szene kein nachgewiesener direkter Anschluss. |

Die Renderer-/Physikangaben und die Möglichkeit eigener Dice-Box-Assets sind
im [Originalprojekt Dice-Box](https://github.com/3d-dice/dice-box) dokumentiert.
Die [dddice-Klassenreferenz](https://docs.dddice.com/sdk/js/latest/classes/ThreeDDice.html)
unterscheidet lokale Initialisierung von API-Verbindung und API-Würfen. Für
diese Recherche wurde kein externer Dienst eingerichtet.

### Zwei unterschiedliche Arten von „richtig würfeln“

1. **Sicheres Ergebnis zuerst, körperlich wirkende Darstellung danach:** Der
   bestehende Regelserver legt die Augen fest. Alle sehen einen passenden
   Wurf. Das wäre eine Darstellung des Ergebnisses; die Bewegung ermittelt
   dabei nicht selbst die Augen.
2. **Physik bestimmt die Augen:** Eine maßgebliche Simulation erhält einmal
   zufällige Startlagen und Impulse. Nach dem Stillstand wird die obere Seite
   gelesen. Ergebnis und Wurfablauf werden mit eindeutiger Wurfkennung für alle
   gespeichert und wiedergegeben. Ein Browser darf keine eigenen Endwerte
   einreichen oder durch Neuladen neu würfeln.

Für Variante 2 wären feste Zeitschritte, gleiche Physikversion und identische
Startdaten nötig. Rapier dokumentiert für JavaScript/WASM plattformübergreifend
gleiche Simulationen unter diesen Voraussetzungen; auch die Initialisierung
muss deterministisch sein. Das unterstützt gemeinsame Wiedergabe, garantiert
aber für sich allein weder faire Augenhäufigkeiten noch sichere
Spielerberechtigungen. Siehe [Rapier: Determinismus](https://rapier.rs/docs/user_guides/javascript/determinism/)
und [lokale Einbindung](https://rapier.rs/docs/user_guides/javascript/getting_started_js/).

Vor Verwendung der Physikergebnisse wären Verteilung und Laufzeiten vieler
Würfe, schräg liegen gebliebene Würfel, Ausreißer, Neuladen und zwei gleichzeitig
verbundene Browser tatsächlich zu prüfen. Für die Darstellung reicht zunächst
eine klar begrenzte Schale: bis zu drei Angriffswürfel und automatisch ein oder
zwei Verteidigungswürfel. Die bisherige Verteidigungsregel bleibt dabei erhalten.

### Verbindung mit den späteren Figuren

Figuren lassen sich als GLB/glTF laden. Dafür gibt es einen
[passenden Loader für unsere Revision 180](https://raw.githubusercontent.com/mrdoob/three.js/r180/examples/jsm/loaders/GLTFLoader.js).
Wiederholte gleiche Geometrien können mit
[InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html) gemeinsam
gezeichnet werden; das verringert Zeichenaufrufe. Die aktuelle
[Loader-Dokumentation](https://threejs.org/docs/pages/GLTFLoader.html) beschreibt
Format, Material- und Animationsunterstützung.

Vorgeschlagener erster Maßstab: eine Figur je Land, gut lesbare Truppenzahl und
breite farbige Basis. So wird der Stein tatsächlich ersetzt, ohne für jede
einzelne Einheit das Land mit weiteren Modellen zu füllen. Aktive Armee und
neutrale Restarmeen behalten dieselben klaren Kennzeichnungen. Eigene Formen
und lokal gespeicherte Texturen sichern den Offline-Betrieb.

Die Figuren bleiben an den festen Länderankern. Eine Würfelschale im selben
Raum erlaubt physikalische Kollisionen, ohne Armeen vom Brett zu stoßen oder
die Kamera zu bewegen. Hohe Modelle, Auswahlfläche und Zahlen müssen bei 32
bis 82 Grad sowie kleinen Fenstern sichtbar geprüft werden. Keine Figur,
Physikbibliothek oder neue Testinstanz wurde aus dieser Recherche angelegt.


## Gestaltungsfestlegung und weitere Planung (03.11.2026)

Der Nutzer hat inzwischen das erzeugte Fantasie-Szenariobild als verbindliche
Referenz für Holz-/Metallrahmen, Farben, Würfelstandard, besonders die grünen
Edelsteinbuttons mit Goldfassung und Hintergrund angenommen. Anpassungen:
zwei bis sechs Spieler, eigene Fantasiekarte mit farbigen Großregionen und
42 Gebieten, Oger klein/Wolfsreiter mittel/Katapult groß als erkennbare
Armeestärken. Das Original ist unverändert unter
[docs/referenzen/conquest-szenario-2026-11-03.png](docs/referenzen/conquest-szenario-2026-11-03.png)
gesichert; Herkunft/Prüfsumme im gleichnamigen JSON-Manifest.

Der ausführliche [Ausbauplan im Gestaltungsplan](docs/GESTALTUNGSPLAN.md)
trennt diese Entscheidungen von vorgeschlagenen Regeln und technischen Optionen.
Die Stückelung 1/5/10, sechs Plaketten in zwei Reihen und neue Angriffsabläufe
sind Vorschläge. Die bisherigen Regeln und laufenden Partien werden durch
diesen Rechercheauftrag nicht geändert. Insbesondere bleibt die Verteidigung
im bestehenden Ablauf automatisch; die zweite Schale ist zunächst Darstellung.

Die frühere Rapier-Empfehlung bezieht sich auf tatsächlich durch Physik
bestimmte Augen. Die weiterführende Recherche zeigt für den ersten sichtbaren
Ausbau zusätzlich Three.js-Würfel mit vorgebbaren Endwerten. Zuerst den
bisherigen Serverzufall räumlich darzustellen, erhält die bisherige Abrechnung;
maßgebliche Physik bleibt eine eigene spätere Entscheidung. Kein solcher
Würfelbaustein wurde installiert oder bereits als funktionsfähig angeschlossen
ausgegeben. Die alte Weltkarte erhält künftig denselben Tisch und wählbare
Ausstattungen; mehrere Karten brauchen eigene Spielplandaten und passende
Karten/Missionen, nicht nur andere Hintergrundbilder.


## Offline 1.3: Kamera und Spielanzeigen (04.11.2026)

- Große schräge Sitzansicht als Einstieg. Mausrad und Winkelregler verändern den
  Blickwinkel bei gleichbleibendem Abstand; kein erneutes automatisches
  Herauszoomen während der Fahrt. Die Ausgangsentfernung wird einmal pro
  Fenstergröße und bewusst gewählter Kameraposition festgelegt.
- Beim Vorrollen wird der Ausschnitt größer. Eine sanfte, nur vom Blickwinkel
  abhängige Bildverschiebung schützt alle 42 Truppenmarken, Grönlands nördliche
  Küste und die vollständige Kontinent-Legende einschließlich Australien.
  Kartenrand und umgebendes Meer dürfen aus dem Bild gehen.
- „Überblick“ passt die ganze Karte ausdrücklich neu ein; „Sitz“ stellt die
  schräge Ausgangsansicht wieder her. Spielzüge, Auswahlen, Ergebnisse und
  wechselnde Hinweis-/Bedienhöhen lösen keine neue Kameraeinpassung aus.
- Oberhalb von 560 Pixeln Breite bilden Spieleranzeigen und Aktionen eine
  gemeinsame rechte Spalte. Bis sechs Spieler stehen in zwei Reihen zu drei;
  die vorhandene Porträtkomponente wird nur proportional skaliert. Darunter
  bleibt Platz für spätere Schalen. Auf schmalen Ansichten stehen dieselben
  sechs Anzeigen oben in zwei Reihen zu drei, die Aktionen unten.
- Diese ausdrücklich vom Nutzer verlangte räumliche Ordnung zieht einen Teil
  des geplanten zweiten Schritts vor. Das Referenzdesign, Würfelschalen und
  Figuren sind dadurch noch nicht eingebaut oder als abgenommen erklärt.


## Offline 1.3: feste Tischkomposition und klassische Spielkarten (04.11.2026)

Der äußere Holz-/Goldrahmen, Avatare und Bedien-/Würfelbereich bleiben während der Winkelfahrt fest; nur Weltkarte und daran gebundene Marken/Pfeile ändern innerhalb des Brettbereichs die Perspektive. Der bisherige Kamin-/Teppichraum und die 42-Gebiete-Weltgrafik bleiben erhalten.

Auch im schnellen automatischen Ablauf zeigen räumliche Angriffs-/Verteidigungswürfel die vom Server gespeicherten Werte. Eine kurze neue Ergebnisanimation verändert weder Zufall noch Kampfregeln und läuft bei bloßer Statuswiederholung/Neuladen nicht neu. Nachrücken zeigt den siegreichen Wurf weiter an. Keine maßgebliche Physik oder manuelle Schale eingeführt.

Die klassischen Spielkarten zeigen Infanterist/Reiter/Geschütz statt Strichsymbolen und Landfenster. Land-/Kontinentname, Besitz und bestehender eigener Länderbonus bleiben lesbar. Auswahlsymbole liegen am freiliegenden unteren linken Kartenrand. IDs, Symbolzuordnung, Privatsphäre und Tauschregeln bleiben unverändert. Fantasiekarten nur als spätere Illustrationsausstattung vorbereitet. Sichtbare technische Prüfung mit sechs Teilnehmern ist keine menschliche Mehrspieler-Abnahme. Einzelheiten: docs/CONQUEST_REFERENCE_UI_2026-11-04.md.


## Offline 1.3: Tischfläche ersetzt Raum (04.11.2026)

Auf ausdrückliche Nutzerkorrektur entfällt der Raum hinter dem Tisch in der aktiven Ansicht. Eine durchgehende, warm beleuchtete Walnussfläche trägt Brett, echte Avatarköpfe, Würfel und Bedienung. Die Weltkarte bleibt innerhalb ihres festen Bereichs perspektivisch verstellbar; Regeln und Kameraabstand während der Winkelfahrt ändern sich dadurch nicht. Vorherige Beschreibungen des erhaltenen Kaminzimmers sind ab diesem Stand historisch. Originalgrafiken bleiben für die Werkstatt erhalten. Nachweis und Grenzen: docs/CONQUEST_TISCH_2026-11-04.md.


## Offline 1.3: lesbare Schnellwürfel und gewünschter manueller Anbieter (04.11.2026)

Die sichtbare Oberseite der Schnellwürfel zeigt den tatsächlich gespeicherten Wert. Würfelkamera stärker von oben; die separate kleine Würfelreihe ist durch die beschriftete Auswahl der Angriffswürfelanzahl 1/2/3 ersetzt. Anzahlgrenzen und Eingabeverhalten bleiben unverändert.

Für späteres Selberwürfeln ist nach ausdrücklicher Nutzerpräzisierung die vorhandene Animation von Würfeltisch/Kniffel maßgeblich. Dies ist noch kein integrierter Conquest-Modus und führt keine neue Ergebnisberechnung durch Physik ein. Eine reine Probe mit fünf bekannten Werten hat das vorhandene Verfahren sichtbar gezeigt. Gemeinsamer Anbieter, Kampfereignisse und Referenzfächer sind vor der Einbindung zu vervollständigen. Weltkarte/Steine dürfen vorerst bleiben. Ausführlicher Vergleich und Quellen: docs/CONQUEST_REFERENZABGLEICH_2026-11-04.md.

## Offline 1.3: aktuelle feste Referenzperspektive (04.11.2026)

Auf ausdrücklichen neuen Nutzerauftrag bleibt die Welt jetzt in einer leicht
schrägen Perspektive fest. Winkelregler, Sitz/Überblick und Kamera-Mausrad sind
entfernt. Frühere Beschreibungen der aktiven Winkelfahrt sind historisch.
Zuerst Originalkarte, Fantasieentwurf und übrige Spielansicht gestalterisch
zusammenbringen; erst wenn diese passen, wieder Kamera diskutieren.

Tiefe Holz-/Goldfassung als festes Weltfenster, gemeinsame rechte Konsole mit
ganzen farbigen Spielerplaketten und übereinanderliegenden rot/blauen
Ergebnisfächern. Bestehende Originalkarte,42Gebiete, Truppenwerte, Zufall und
Kampfregeln unverändert. Alle Marken, nördliche Küste und vollständige Legende
geschützt. Weiter zum Festigen bleibt bei einem gültigen Angriffspaar
erreichbar; laufender Kampf und Pflichtnachrücken sperren den Übergang.
Kein manueller Würfelmodus oder spielbarer Fantasieplan durch diese Darstellung
eingeführt. Aktueller Beleg und offene Abnahme:
docs/CONQUEST_FESTE_REFERENZ_2026-11-04.md.


## Offline 1.3: gemeinsame Referenzwürfel und zwei Auslösungsmodi (04.11.2026)

Die anschließende ausdrückliche Nutzerpräzisierung beauftragt dieselben neuen
Würfel in beiden Modi und Figurenanimationen. Die früher nur geplante manuelle
Variante ist damit jetzt eingebaut. Der Host wählt in einer wartenden Lobby
Schnellmodus oder Selberwürfeln; bestehende Partien behalten Schnellmodus.

Schnellmodus: Angreifen würfelt beide Seiten automatisch. Selberwürfeln:
Der Angriffswurf wird einmalig serverseitig gespeichert, dann löst nur die
berechtigte Verteidigung ihren Wurf aus. Neutral verteidigt automatisch.
Würfelgrenzen, Gleichstände, Verluste und Eroberung bleiben unverändert.
Die Animation zeigt ausschließlich gespeicherte Werte und berechnet keine
Kampfergebnisse. Beide Fächer und Modelle bleiben sichtbar; Bereitschaftswürfel
ohne Ergebnis sind kein zusätzlicher Spielwurf. Eine Ereignisfolge verhindert
Wiederholungen beim Neuladen und ordnet Würfel-/Figurenreaktionen.

Die vorhandenen Figuren reagieren auf Verstärkung, Angriff, Treffer, Verlust
und Eroberung; Nachrücken/Festigen erhalten eine kurze Bewegung. Dies ändert
keine Truppenwerte. Kamera bleibt fest. Keine neue Fantasiegeografie oder
Fantasiefiguren eingeführt. Umsetzung, Testbelege und offene Nutzerabnahme:
`docs/CONQUEST_VORLAGENAUFBAU_2026-11-04.md`.


## Änderung 09.11.2026: Aufstellung, Auftrag und Kampfansicht

Die Lobby bietet 1, 2 oder 3 Starttruppen pro Klick. Ein Klick setzt diese Menge
auf ein Land, danach folgt bei 3–6 Personen der nächste Spieler. Ein letzter
kleinerer Rest wird vollständig gesetzt. Die Zweieraufstellung behält zweimal
eigene und anschließend einmal neutrale Platzierung bei, jeweils in der
gewählten Menge. Gesamttruppen und Gebietsbesitz bleiben unverändert. Die
Lobbywahl gilt nur für neu gestartete Partien; alte Aufstellungen bleiben bei
einer Einheit, solange im gespeicherten Setup keine andere Menge steht.

„Auftrag ansehen“ öffnet jederzeit dieselbe eigene private Auftragskarte.
Ohne einen Angriff in diesem Zug fragt „Weiter zum Festigen“ erst
„Sicher nicht angreifen?“. Abbrechen und Escape behalten die Angriffsphase.
Die Angriffspfeile pulsieren; bei reduzierter Bewegung bleiben sie ruhig.

Die größeren Würfelfächer zeigen ausschließlich echte gespeicherte Würfe.
Während der manuellen Verteidigungswartezeit bleiben bereits liegende
Verteidigerwürfel in genau ihrer Lage, ohne Rücksetzen auf Einsen. Vor dem
ersten echten Wurf ist das Fach leer. Beim Neuladen wird der letzte vorhandene
Wurf wiederhergestellt und nicht erneut gewürfelt. Serverzufall und
Kampfvergleich sind unverändert.
