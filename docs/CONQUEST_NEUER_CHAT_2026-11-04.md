# Conquest – aktueller Übergabestand am 05.11.2026

## Aktuell: Prüfpartie 9, Figuren-/Licht-/Würfelkorrektur Stand 50

Neue ausdrückliche Nutzervorgaben umgesetzt: **1–4 Truppen Oger, 5–9
Wolfsreiter, ab 10 Katapulte**. Dies ersetzt die bisherige Zuordnung nach
Kartensymbol. Wechsel bei jeder Stärkeänderung, auch beim Truppentransfer.
Keine separate runde Einser-Marke auf der Fantasiekarte; Zahl bleibt am Sockel.
Fließende Lichtpfeile: vor Zielwahl alle erlaubten Wege, nach Wahl nur der
gewählte Pfeil doppelt so kräftig. Dieselben geteilten Angriffsdaten verwenden.

Würfel nach Nutzerkritik überarbeitet: getrennte Startplätze, vollständige
ursprüngliche Kollisionsbahnen, keine nachträgliche Ausrichtung/Sortierbewegung.
Nutzer fand die Bewegung danach schön, aber zu langsam; zusätzlich Sprung beim
Ansetzen und Hüpfen der Ansicht gemeldet. Nun sichtbare Modelle wiederverwendet,
fließender Ansatz aus ihrer bisherigen Lage (180 ms), mittleres Zieltempo:
etwa 1,8 Sekunden normal, etwa 1,1 Sekunden schnell. Tatsächliche gemessene
Zeiten stehen in den Belegen; keine unveränderliche Bildrate behaupten.

Bildhüpfen in echter Bedienprobe reproduziert: beim Wegfall des Verteidigungs-
buttons schrumpfte der Bedienbereich, Scrollposition sprang ca. 25 px. Jetzt
Höhe während der Angriffsphase halten, feste Scrollbarbreite und kein unnötiges
Zurücksetzen von Canvas/Kamera. Neue Bedienprobe: Verschiebung Brett/Trays/
Scrollposition jeweils 0 px; stehende rote Würfel beim Verteidigen unverändert.

**Prüfpartie 9 bleibt aktiv und wurde vom Nutzer weitergespielt.** Zuletzt
sichtbar Revision 143, Testarmee Blau im Angriff. Agent führte bei dieser
Gestaltungskorrektur keine gespeicherten Spielaktionen aus. Nächster Schritt:
Nutzer das neue Ansetzen/Tempo/Bildruhe beurteilen lassen; bei Fortsetzung
aktuellen Zustand lesen. Keine Kameraarbeit oder neue Runde vorziehen.
Bericht `CONQUEST_FIGUREN_LICHT_WUERFEL_2026-11-05.md`, Belege/Quellsicherungen
unter `runtime/conquest-motion-20261105/`. Aktuelles Quellenpaket:
`release-assets/conquest-motion-20261105.json`. 110 JavaScript-Tests bestanden,
Python-Regelkern unverändert (vorherige 108 Prüfungen weiter separat belegt).

## Beginn der Fantasie-Prüfrunde (inzwischen vom Nutzer weitergespielt)

Nutzer hat ausdrücklich „Prüfpartie 8 beenden und Fantasie-Prüfrunde starten“
freigegeben. Partie 8 vor dem Schließen vollständig gesichert, anschließend
regulär über die Oberfläche beendet. Neue **Prüfpartie 9**, „Offline-Prüfung ·
Sturmreiche 05.11.“, über dieselbe Oberfläche erstellt. Welt `fantasy-v1`,
Modus `manual`, geheime Missionen, Stormseed und zwei virtuelle Testarmeen.
Keine neuen Konten, Instanzen oder persönlichen Datenbanken.

Tatsächlich gestarteter gespeicherter Spieltisch im Browser geprüft: 42 geladene
Fantasyfiguren, je ein Canvas pro Würfelfach, keine Browserfehler. Auftrag
„Frostlande und Feuerlande“ angezeigt und gemerkt. **Startaufstellung**, Stormseed
beginnt; zunächst 21 übrige Starttruppen pro Armee, je 14 Länder/Truppen verteilt.
Agent hat keine zusätzliche Starteinheit und keinen Angriff ausgelöst. Ein Klick
auf eine eigene Figur setzt eine Starteinheit, danach wechselt die Armee reihum.

Nächster Schritt: gemeinsame Startaufstellung und praktische Fantasieprüfung;
noch keine vollständige Kampf-/Balance-/Mehrpersonenabnahme dieser neuen Runde.
Partie 9 erhalten und nicht ohne Auftrag schließen. Nutzer darf im geöffneten
Tisch weiterspielen; bei Fortsetzung aktuellen Zustand lesen, keine alten
Anfangszahlen als unverändert voraussetzen. Belege und Privatarchiv unter
`runtime/conquest-fantasy-playtest-20261105/`.

Der Nutzer bestätigt Angriff nur Rot, Verteidigung nur Blau bei stehenbleibendem
Rot 6/2/1 sowie sichtbare Bewegung beim Nachrücken mit unveränderten Würfeln.
Agent danach regulär festigen (eine Truppe zurück nach Alberta), Zug beenden.
Prüfpartie 8 war vor dem freigegebenen Abschluss auf der Originalwelt aktiv:
Testarmee Rot in Verstärkung, Alberta 23 / Weststaaten 2. Dies war eine gemeinsame
Bedienprüfung mit einem Menschen und virtuellen Armeen, keine Mehrpersonenabnahme.

Danach wie beauftragt neue Fantasiegeografie und Figuren eingebaut. Bericht:
[Sturmreiche und Figuren](CONQUEST_STURMREICHE_2026-11-05.md). Neue Weltwahl
für wartende Lobbys; 42 neue echte Gebiete mit Nachbarn/Boni/Missionen.
Bestehende Spiele behalten ihre Geografie, fehlende Weltkennung bedeutet
Originalwelt. Gemeinsamer Tisch und feste Kamera erhalten. 2,5D-Figurenbilder
mit farbiger Fahne/Sockel und maßgeblicher Truppenzahl, keine neuen Kampfeinheiten.

Eingabelose Vorschau im selben Dienst: `/static/conquest/fantasy-map.html`.
Beispieltruppen, keine gespeicherte Partie. Neue Karte/Figuren noch vom Nutzer
beurteilen lassen. Tatsächliche neue Fantasie-Prüfrunde 9 nun nach ausdrücklicher
Freigabe begonnen, siehe oben. Kamera erst nach Einigung zu beiden Welten/Figuren.
Menschliche Mehrpersonenabnahme und Veröffentlichung bleiben offen.

108 Conquest-Python-Tests und 108 JavaScript-Tests bestanden. Neuer aktueller
Quellenbeleg: `release-assets/conquest-fantasy-playtest-20261105.json`. Private
Spiel-/DB-Sicherungen ausschließlich unter runtime, nie im Quellenpaket.

## Verlauf des gemeinsamen Spieltests am 05.11.2026 (durch obigen Stand ergänzt)

- Nutzer sah zunächst die Würfel und bestätigte später ausdrücklich auch Bewegung.
- Nutzer hat ausdrücklich „Prüfpartie 7 beenden und manuell neu starten“ gewählt.
  Partie 7 ist geschlossen (Revision 225); vollständige geprüfte lokale Sicherung
  unter `runtime/conquest-playtest-20261105/archiv-pruefpartie-7.json`.
  Kein Sieger oder Ergebnis erfunden. Geschlossene Partie nicht wieder aktivieren.
- Neue bestehende **Prüfpartie 8**, „Offline-Prüfung · Selberwürfeln 05.11.“,
  im selben Dienst und derselben Datenbank. Modus `manual`, virtueller
  Entwicklertest mit Stormseed/Rot/Blau, keine neuen Konten.
- Startaufstellung: Nutzer setzte zunächst drei Einheiten, Agent anschließend
  60 über die normale Oberfläche. Vier Verstärkungen nach Alberta gesetzt.
  Nutzerhinweis „Truppenklick beendet Runde“ geprüft: Es war `setup`, der
  regelgemäße Spielerwechsel nach einer Starteinheit. Keine Zugregel geändert.
- Angriff **Alberta → Weststaaten**: Nutzer bestätigt, dass nur Rot würfelt.
  Gespeicherter Angriff **6/2/1**, spätere Verteidigung **4**. Nach Neuladen dieselben
  Werte und derselbe offene Angriff, keine Neuauslosung. DOM-/Serverbelege vorhanden.
- Nutzer hat separate Verteidigung und anschließendes Nachrücken mit Blick auf
  die Kartenbewegung bestätigt. Test abgeschlossen, siehe aktuellen Stand oben.
- Lobbyanzeige bereinigt: Im Hostformular die redundant veraltende Modus-Kurzinfo
  entfernt. Die Radioauswahl bleibt maßgeblich; Gäste behalten die gespeicherte
  Zusammenfassung. Zwei relevante Lobby-/Modus-Python-Tests bestanden.
- Belege: `runtime/conquest-playtest-20261105/`. Dienst und Spieltab offen.
  Kein echter Mehrpersonen-Test abgeschlossen; neue Karten-/Figurenarbeit siehe oben.

## Gestaltungsstand

Maßgeblich ist **Stand 50 / Porträt-CSS 7** auf Grundlage von Stand 48/49. Der Nutzer hat Stand 47
zurückgewiesen und anschließend die präzisierte Liste einschließlich beider
Würfelmodi und Figurenanimationen zur Umsetzung beauftragt. Frühere Aussagen
„manuelle Würfel erst später“ sind dadurch überholt. Der Nutzer hat die gezeigte
Tischgestaltung positiv beurteilt („Sieht schön aus“). Die neue Fantasiekarte
und Figuren brauchen eine eigene Rückmeldung; Tests ersetzen diese nicht.

## Zuerst lesen

1. Aktuelle Projektanweisungen und `PROJEKTLOG.md`, besonders letzter Eintrag.
2. `docs/CONQUEST_TODO_REFERENZTREUE_2026-11-04.md` – 15 Punkte und Abnahmegrenze.
3. `docs/CONQUEST_VORLAGENAUFBAU_2026-11-04.md` – Umsetzung, Regeln und Prüfgrenzen.
4. `docs/referenzen/conquest-zielvorlage-2026-11-04.png` – unveränderte Nutzerreferenz.
5. `runtime/conquest-reference-rebuild-20261104/actual-game-final.jpg` und
   `browser-verification.json` – tatsächlich zuletzt beobachteter Zustand.

## Verbindliche Gestaltung

Der Entwurf ist vorhanden: dessen alte Tischplatte mit Kerze und Randdetails
übernehmen, nur Brettfugen ergänzen. Würfel- und Buttonbereich bleiben Inlays.
Originalwelt und aktuelle Figuren dürfen vorerst abweichen. Die Kamera bleibt
fest; Sitz, Überblick und Winkelsteuerung erst nach gestalterischer Einigung.

Stand 48 enthält abgeleitete Tisch-/Rahmen-/Kranz-/Band-/Samt-/Titel-/Inlaygrafiken.
Originalkarte ohne erzeugte Ozeanumrandung in die feste Öffnung eingepasst.
Echte Köpfe und Werte, ganze aktive Plakette weiterhin 20 Prozent größer.
Eine kanonische Tischkomposition und dieselben Würfel in beiden Kartenfassungen.
Die neue Fantasieprobe bleibt eingabelos, verwendet aber nun dieselbe geprüfte
Geografie wie die auswählbare neue Spielwelt. Die alte Gestaltungsprobe ist historisch.

## Würfel und Figuren

Beide Modi verwenden den vorhandenen lokalen dddice-Anbieter 0.21.8 mit denselben
D6-Modellen und neuen rot/blauen Materialien. Eigene gekapselte Anzeige, genau
zwei Canvas, dauerhaft sichtbare Fächer. Ursprüngliche Anbieterdateien unverändert.
Fast: Angreifen löst beide Seiten automatisch aus, Bewegungsfolge verkürzt.
Manual: Angriff einmal speichern, berechtigten Verteidiger separat würfeln lassen;
Neutral automatisch. Auswahl in wartender Lobby, bestehende Spiele standardmäßig fast.
Serverwerte bleiben maßgeblich; native sichtbare Oberseiten dagegen geprüft.
Begrenzte geordnete Kampfereignisse, Neuladen ohne Wiederholung bereits vorhandener
Züge. Figurenreaktionen nach Würfelabschluss; Bewegung für Nachrücken/Festigen,
Verstärkungspuls. Neue Fantasybilder nur auf der neuen Welt; keine Ergebnisberechnung aus Animation.

## Umgebung und Schutz

Ausschließlich `D:/Guesstimate/offline-versions/1.3`, derselbe Dienst auf Port 8784.
Fester Einstieg `D:/Guesstimate/Guesstimate-starten.cmd`. Keine neue Version,
Instanz, Verknüpfung oder Datenbank. Dienst am Ende weiterlaufen lassen.
Partie 7 wurde inzwischen ausdrücklich freigegeben geschlossen und lokal gesichert.
Die beauftragten Testaktionen betreffen jetzt Prüfpartie 9; andere Partien und
Konten bleiben geschützt. Keine alte Datenbank zurückschreiben. Aktueller
Spielzustand ist maßgeblich; alte Revisionen nicht als aktuellen Stand fortschreiben.
Live 1.2, Archive und parallele Traders-Arbeiten erhalten. Kein Upload/Veröffentlichen.

## Prüfstand

110 JavaScript-Tests und zuvor vollständige 108 Conquest-Python-Tests bestanden.
Zusätzlich Browserproben mit künstlichen Speicherständen für beide Modi,
sechs Augenzahlen, getrennte Seiten, Eroberung und Truppenbewegung; mehrere
Spielerzahlen/Phasen/Fenstergrößen. Keine gespeicherte Testpartie angelegt.
Kleine Ansicht scrollt vertikal. Keine pauschale Zusage ohne Scrollen.
Eine bekannte Warnung zu getrennten Three-Versionen des vorhandenen Anbieters
kann erscheinen. Aktuelle Fehler/Ansicht im Browserbeleg prüfen.
Menschliche Mehrspieler-Abnahme und optische Zustimmung bleiben offen.

Aktuelles lokales Quellenpaket:
`release-assets/conquest-motion-20261105.json` (ersetzt den älteren Prüfbeleg).
Keine Live-Aktivierung. Bildaufträge mit vollständigen Prompts, Herkunft und
Prüfsummen in den gleichnamigen JSON unter `static/conquest/ui/*-v2.json`.

## Zuständige Quellen und nächster Schritt

- `style.css`, `table-surface.js`, `static/player-portrait.css`: gemeinsame Bauteile.
- `scene.js`, `world-window.js`, `window-projection.js`: aktive feste Kartenöffnung.
- `table-dice-provider.js`, `dice-view.js`: gekapselter vorhandener Würfelanbieter.
- `attack.js`, `remote-turn.js`, `turn-controls.js`, `piece-motion.js`: Bedienung/Ereignisse.
- `conquest.py`, `conquest_turns.py`, `templates/conquest_lobby.html`: Modus und Rechte.

Aktuelle echte Prüfpartie 9 weiterprüfen, zunächst Startaufstellung. Neue
Karte/Figuren beurteilen lassen. Keine Kamerafahrt oder Veröffentlichung
vorziehen. Zuständige neue Quellen im Sturmreiche-Bericht.
