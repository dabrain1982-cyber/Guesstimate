# Conquest – Sturmreiche und Fantasyfiguren

Stand 49, ergänzt durch Stand 50, ausschließlich gemeinsames Offline 1.3 / Port 8784. Der Nutzer hat
nach positiver Rückmeldung zur Tischgestaltung Bedienprüfung und Fortsetzung
beauftragt. Neue Karte/Figuren sind noch nicht optisch abgenommen.

## Spielwelt und Speicherstände

Die vorhandene Fantasielandschaft bleibt Grundlage. Das eingebaute Bildwerkzeug
entfernte alte dekorative politische Linien. Die neue Geländeplatte bleibt
unverändert; native Kartenzeichnung ergänzt genau Grenzen, Seewege, Namen und
Boni aus dem tatsächlich verwendeten Regeldatensatz.

42 eindeutige Gebiete, 91 Landnachbarschaften und sechs Seewege, ganzer Graph
verbunden. Geteilte Landkanten begründen dieselben Nachbarn, die der Regelkern
verwendet. Dornwald und Eisenpass sind tatsächlich benachbart. Alle Figurenanker
liegen im eigenen Gebiet. Keine unabhängige dekorative Bildgeografie.

| Reich | Gebiete | Bonus |
| --- | ---: | ---: |
| Frostlande | 9 | 5 |
| Westinseln | 4 | 2 |
| Waldmark | 7 | 5 |
| Nebellande | 6 | 3 |
| Hochlande | 12 | 7 |
| Feuerlande | 4 | 2 |

Hostwahl in wartenden Lobbys: Originalwelt oder Fantasiewelt „Sturmreiche“.
Weltkennung wird beim Start im Spielstand eingefroren. Alte Speicherstände
ohne Kennung bleiben Originalwelt, auch bei abweichender späterer Lobbywahl.
Regionenmissionen enthalten echte Reichskennungen. Farben-/18-/24-Länder-Ziele,
Karten, Boni und beide Würfelmodi verwenden denselben Regelkern. Originalwelt
und deren IDs unverändert.

## Figuren und Materialien

Oger/Katapult nutzen die vorhandenen ausgearbeiteten transparenten Kartenbilder.
Wolfsreiter über eingebautes Bildwerkzeug als neue transparente Figur im selben
Charakter-/Kostümstil erzeugt. Originalbilder nicht überschrieben. Im RGB-Kanal
vorhandenes Hintergrundlicht ist außerhalb der Figur Alpha-transparent.

Ein gemeinsames 2,5D-Bauteil enthält Figur, native armeefarbige Fahne, Sockel
und Truppenzahl. Ganze Komponente proportional skaliert, auch auf kleinen Inseln.
Seit der ausdrücklichen Korrektur in Stand 50 folgen Bildtypen der Stärke:
1–4 Oger, 5–9 Wolfsreiter, ab 10 Katapult. Die frühere Zuordnung zum
Länderkartensymbol ist ersetzt. Dies ändert keine Kampfregeleigenschaft.
Die Zahl bleibt maßgeblich, Farbe stammt aus dem tatsächlichen Besitzer.
Keine Behauptung neuer vollmodellierter oder gegliederter 3D-Modelle.

Vorhandene Kampf-/Verstärkungs-/Bewegungsereignisse bewegen das ganze Bauteil.
Beim Nachrücken/Festigen zieht die Figur mit Fahne und tatsächlicher Menge;
anschließend verschwindet nur das vorübergehende Bewegungsobjekt. Neuladen
wiederholt alte Ereignisse nicht. Reduzierte Bewegung gilt weiter. Eine
kanonische Tisch-/Konsolenkomposition, keine Kameraänderung.

## Prüfung und Grenzen

- 108 Conquest-Python-Tests und 108 JavaScript-Tests bestanden.
- Neue Geometrieprüfung: alle 42 verbunden; jeder Nachbar hat gezeichnete Kante
  oder ausgewiesenen Seeweg; 456 konvexe Teile ohne Flächenüberschneidung;
  Figurenanker im eigenen Land. Regeltests: Boni, Missionen, manuelle Verteidigung,
  Eroberung und Nachrücken auf neuen IDs.
- Isolierte temporäre Lobbytests: Hostrechte, ungültige Weltkennung, Start/Status
  beider Teilnehmer und Altspeicher ohne Weltkennung. Keine weitere laufende
  Webinstanz oder persönliche Datenbank eingerichtet.
- Tatsächlicher bestehender Offline-Browser: neue Karte/42 Figuren, drei Typen,
  Namen, Grenzen, Originaltisch gemeinsam sichtbar. Nordküste/Rahmenabstände
  korrigiert, sämtliche Bilder geladen. Kleine Fenster scrollen weiter vertikal.
- Regelbasierte eingabelose Darstellungsprobe auf demselben Dienst: Angriff
  6/6/6, separate Verteidigung 4, Eroberung/Nachrücken/Festigen. Native obere
  Würfelwerte korrekt, Bewegungsereignisse ausgeführt, keine Browserfehler.
  Keine persönliche Partie verändert. Kurzlebige Bewegungsobjekte nur als
  unmittelbar erfasst ausgeben, falls der Browserbeleg dies tatsächlich zeigt.
- Originalwelt-Prüfpartie 8 erhalten: manueller Wurf und Bewegung vom Nutzer
  bestätigt, anschließend regulär Festigen/Zugende. Menschlicher Mehrpersonentest
  und tatsächlich gespielter neuer Fantasiefeldzug bleiben offen.

Belege unter `runtime/conquest-fantasy-20261105/`: Geometriebericht, Tests,
Browserbericht, geschützte Dateihashes und Spielstandvergleich. Bild
`fantasy-map-final.jpg` zeigt die eingabelose Vorschau mit Beispieltruppen.
Private Datenbank-/Spielstandsicherungen vom Quellenpaket ausgeschlossen.
Kontrolliertes Neuladen nur über Universalstarter, derselbe Port/Datenbestand.
Originalwelt, Projektion und Porträt-CSS hashgleich. Live 1.2 und parallele
Traders-Arbeit nicht verändert. Nicht veröffentlicht.

## Quellen und nächster Schritt

Regeln: `conquest_worlds.py`, `conquest.py`, `conquest_victory.py`,
`static/conquest/worlds/fantasy-v1.json`, `deploy/build_conquest_fantasy.py`.
Darstellung: `map-texture.js`, `territory-model.js`, `territories.js`,
`piece-figure.js`, `piece-motion.js`, `style.css`, gemeinsame Lobbyvorlage.
Bildherkunft und vollständige Prompts: `static/conquest/maps/fantasy-terrain-v1.json`
und `static/conquest/pieces/fantasy/source.json`. Eingebautes Bildwerkzeug,
kein API-/CLI-Fallback. Quellenpaket `release-assets/conquest-fantasy-20261105.json`.

Neue Karte/Figuren vom Nutzer ansehen lassen. Eine tatsächliche neue Runde
war zunächst vom freizugebenden Abschluss der Prüfpartie 8 abhängig. Inzwischen
hat der Nutzer ausdrücklich zugestimmt: Partie 8 vollständig gesichert und über
die normale Oberfläche geschlossen; neue Partie 9 auf Sturmreiche/manuell mit
geheimen Missionen und vorhandenen virtuellen Armeen gestartet. Browser zeigt
42 geladene Figuren und Startaufstellung, Stormseed mit 21 übrigen Starttruppen.
Auftrag angezeigt/gemerkt, keine Starteinheiten oder Angriffe durch den Agenten.
Belege: `runtime/conquest-fantasy-playtest-20261105/`. Dieser tatsächliche Start
ersetzt die frühere Grenze „nur Vorschau“; Kampf/Balance/Mehrpersonenabnahme
bleiben offen. Kamera erst nach Einigung zu beiden Welten/Figuren.
Anschließend echter Mehrpersonentest. Veröffentlichung bleibt eigener Auftrag.
Die Spielbalance der neuen Geografie und Boni muss im praktischen Feldzug
beurteilt werden; bestandene Regeltests sind dafür keine Abnahme.
