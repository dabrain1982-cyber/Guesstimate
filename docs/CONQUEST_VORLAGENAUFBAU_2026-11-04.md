# Conquest – Vorlagenaufbau, gemeinsame Würfel und Figurenreaktionen

Stand 48 / Porträt-CSS 7, ausschließlich gemeinsames Offline 1.3 auf Port 8784.
Der Nutzer hat Stand 47 gestalterisch zurückgewiesen. Dieser neue Stand ist
zur optischen Abnahme vorbereitet; eine Zustimmung wird nicht vorausgesetzt.

## Präzisierungen des Nutzers

- Die vorhandene Tischgestaltung ist bereits der Entwurf. Nur die angedeuteten
  Brettfugen unter der Kerze, neben dem Brett und hinter den Avataren ergänzen.
  Würfel- und Buttonbereich bleiben optisch eingelassene Inlays.
- Dieselben neuen Würfel bleiben in beiden Modi sichtbar. Schnellmodus:
  Angreifen löst beide Seiten automatisch aus. Selberwürfeln: jeder Beteiligte
  löst seine Seite selbst aus. Damit ersetzt die neue manuelle Wahl ausdrücklich
  die frühere automatische Verteidigung nur in diesem Modus.
- Figurenreaktionen und Bewegungen ergänzen. Vorhandene Weltkarte und Steine
  sind die zugelassenen Abweichungen; Kamera bleibt fest.

## Sichtbarer Aufbau

Die Tischplatte wurde aus der gelieferten Referenz als separate Hintergrund-
Grafik abgeleitet, mit Kerze, Randdetails und zusätzlichen Brettfugen. Weitere
abgeleitete Einzelteile: tiefe Holz-/Goldfassung, Goldkranz, geformtes Namensband,
Titelschild, rotes und blaues Samtfach sowie die eingelassene Aktionsfläche.
Echte Spielernamen, Avatarbilder und Werte kommen weiterhin aus dem Spiel.
Die aktive ganze Spielerplakette bleibt um 20 Prozent vergrößert.

Die Originalwelt wird direkt auf die feste trapezförmige Öffnung projiziert.
Die erzeugte Ozeanfortsetzung und die Überblendung des Kartenrands sind aus
dem aktiven Renderer entfernt. Originalbild, Geografie, alle 42 Länderanker
und die vollständige Kontinentlegende bleiben erhalten. Keine Winkelsteuerung.

Die alte sichtbare Ersatzgestaltung der DOM-Würfel wurde entfernt. Zahlenwerte
bleiben für die zugängliche Ausgabe vorhanden, sind dauerhaft visuell verborgen.
Pro Fach existiert genau ein sichtbarer Würfel-Canvas. Die damalige konkrete
Wiederholung aus Nutzersicht wurde nicht unabhängig reproduziert; für den
neuen Stand wurden Anzahl, Darstellung und Wechsel der beiden Canvas geprüft.

Beide Modi verwenden denselben lokalen Würfeltisch-/Kniffel-Anbieter dddice
0.21.8, dessen ursprüngliches D6-Modell und dieselbe Augen-Textur. Neue gemeinsame
Materialausstattung: burgunderrote beziehungsweise dunkelblaue Körper, helle
Augeneinlagen, warme Glanzlichter. Der Adapter kapselt den vorhandenen Anbieter;
seine Dateien sind unverändert. Die Originalwelt-/Conquest-Three-Objekte werden
nicht mit der internen Three-Version des Würfelanbieters vermischt.

Die nativen Bewegungsdaten werden im Schnellmodus zeitlich verkürzt abgespielt.
Anschließend gleiten dieselben Modelle in lesbare, getrennte Endpositionen im
jeweiligen Fach. Im normalen Modus bleibt der Angriffswurf während des Wartens
auf den Verteidiger stehen. Beim Verteidigungswurf wird er nicht erneut geworfen.
Auch außerhalb eines Kampfes bleiben die Modelle sichtbar; ohne Wurf sind dies
Bereitschaftswürfel und ausdrücklich keine neu ermittelten Spielergebnisse.

## Gespeicherter Ablauf

Der Host kann in einer wartenden Lobby Schnellmodus oder Selberwürfeln wählen.
Bestehende Partien erhalten weiterhin den bisherigen schnellen Standard.
Die bestehende lokale Datenbank wurde um diese Lobbyeinstellung ergänzt;
keine neue Datenbank, keine Testkonten im verwendeten Dienst.

Im manuellen Modus speichert der Server den Angriffswurf einmalig und wartet
auf die berechtigte Verteidigeraktion. Erst dann ermittelt er deren Würfel
und wertet den Kampf aus. Neutral verteidigt automatisch. Zufall, Verluste,
Würfelgrenzen, Gleichstände und Eroberungsregeln bleiben serverseitig maßgeblich.
Die Animation berechnet keine Ergebnisse. Mehrfachanforderungen und veraltete
Revisionen können keinen zusätzlichen gültigen Wurf erzeugen.

Eine begrenzte Folge der letzten 32 Kampfereignisse ermöglicht geordnetes
Abspielen nach Statusabfragen. Bereits vorhandene Ereignisse werden beim
Öffnen/Neuladen als Ausgangsstand behandelt. Bei einer größeren Lücke wird
der aktuelle Zustand hergestellt, statt einen unvollständigen Kampfverlauf
vorzutäuschen. Die Würfeloberseite wird mit den nativen Modellnormalen und
der nativen Ergebnisrotation gegen den gespeicherten Wert geprüft.

Vorhandene Figuren reagieren kurz auf Angriff, Treffer/Verlust und Eroberung
nach Abschluss der Würfelanzeige. Verstärkung pulsiert am Ziel; Festigen und
Nachrücken bewegen eine dekorative Kopie zwischen den Länderankern. Diese
Reaktionen schreiben keine Spielwerte. Reduzierte Bewegung ist berücksichtigt.
Neue Fantasiefiguren oder ein spielbarer Fantasieplan werden damit nicht behauptet.

## Prüfungen und Belege

- 107 JavaScript-Tests bestanden, einschließlich Ereignisplanung,
  Werteübergabe, manuellem Bedienablauf und dauerhaftem Erhalt beider Canvas.
- Vollständiger Conquest-Lauf: 103 Python-Tests bestanden. Darunter neue
  Prüfungen für Moduswahl, Host-/Verteidigerrechte, einmalige Zufallswerte,
  Neuladen, blockierte Zwischenaktionen, Neutral und begrenzte Ereignisfolge.
  Bestehende ResourceWarnings wegen ungeschlossener Test-Dateihandles bleiben.
- Browserproben mit echten Komponenten und ausschließlich künstlichen
  Speicherständen: Schnellangriff, getrennte manuelle Seiten, alle sechs
  Augenzahlen, Eroberung, Nachrücken und Festigen. Vor und nach Folgeaktionen
  bleibt genau ein Canvas je Fach erhalten. Der Angriffswurf bleibt beim
  manuellen Verteidigungswurf unverändert.
- Drei/sechs Spieler, zusätzlich Neutral, Verstärkung, Pflichtkartentausch,
  wartende Spieler und Nachrücken in kleinen/großen Ansichten geprüft.
  Beobachtete Größen stehen in `browser-verification.json`; nur die tatsächlich
  dort erfassten Größen gelten als Beleg. Mobile Bedienung scrollt vertikal.
  Keine pauschale Zusage ohne Scrollen für beliebige kleine Fenster.
- 22 geschützte Karten-/Regel-/Referenzquellen und 25 ursprüngliche Anbieter-
  Dateien hashgleich. Die acht erzeugten Grafiken wurden unverändert aus den
  Generierungsergebnissen übernommen. Nachweis: `asset-integrity.json`.
- Eine bekannte Browserwarnung über zwei getrennte Three-Versionen kann beim
  Laden des vorhandenen Anbieters erscheinen. Die Integrationsfehler aus der
  ersten Probe wurden korrigiert; abschließende Fehlermeldungen werden separat
  im Browserbeleg erfasst, nicht durch einen Ersatzwürfel verdeckt.

Prüfbelege und Sicherungen:
`runtime/conquest-reference-rebuild-20261104/`.
Die normale Partie wurde nur angezeigt und neu geladen; keine Agent-Spielzüge.
Der gemeinsame Dienst bleibt laufen. Live 1.2 und Archive bleiben unangetastet.
Menschliche Mehrspieler-Abnahme und optische Zustimmung des Nutzers bleiben offen.

## Bildaufträge und Dateien

Alle acht Bauteile wurden mit der eingebauten Bildgenerierung im Modus
Bearbeitung/Ableitung aus der Nutzerreferenz erzeugt. Jedes gleichnamige JSON
enthält vollständigen englischen Auftrag, Referenz, ursprünglichen Ausgabepfad,
Zielpfad, Maße und SHA-256; keine nachträgliche Pixelbearbeitung.

- `static/conquest/ui/tabletop-reference-v2.{png,json}`
- `static/conquest/ui/world-frame-reference-v2.{png,json}`
- `static/conquest/ui/attack-velvet-v2.{png,json}`
- `static/conquest/ui/defense-velvet-v2.{png,json}`
- `static/conquest/ui/portrait-laurel-v2.{png,json}`
- `static/conquest/ui/name-ribbon-v2.{png,json}`
- `static/conquest/ui/action-inlay-v2.{png,json}`
- `static/conquest/ui/title-plaque-v2.{png,json}`

Die ursprüngliche Nutzerreferenz bleibt unverändert unter
`docs/referenzen/conquest-zielvorlage-2026-11-04.png`.
Die eingabelose Fantasieprobe verwendet dieselben aktuellen Bauteile und
bleibt eine reine Gestaltungsprobe ohne geprüfte 42-Gebiete-Geografie.


Abschlussbeobachtung der normalen Partie: Revision 139 beim Neuladen,
Testarmee Blau verstärkt mit vier offenen Truppen. Bei 2303×1104 sind alle
42 Marken innerhalb der Öffnung, beide Fächer sichtbar und der Aktionsbereich
ohne internen Überlauf. Drei sichtbare Köpfe im Screenshot kontrolliert;
der Rohwert `avatarsLoaded` umfasst zusätzlich das noch unbestückte, versteckte
Siegerporträt und ist deshalb kein geeigneter Test für diese drei Köpfe.
Keine abschließenden Browserfehler, bekannte Three-Warnung dokumentiert.
29 temporäre Prüfdateien sind archiviert; der normale Tisch bleibt geöffnet.
Starter-Check erfolgreich. Lokales Paket:
`release-assets/conquest-reference-rebuild-20261104.json`.
