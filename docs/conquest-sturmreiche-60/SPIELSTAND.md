# Sturmreiche 60 – Stand der spielbaren Rohfassung

**Aktueller Kartenstand: 54 Länder.** Die nachfolgende 60er-Dokumentation beschreibt die weiterhin erhaltene alte Ausgabe. Die neue Aufteilung und Prüfungen stehen in [KARTE-54.md](KARTE-54.md). Neue Offlinepartie: http://127.0.0.1:8784/karten/welteroberung/14.

01.12.2026. **Im gemeinsamen Offline-Dienst geladen. Solo-Start mit zwei Computergegnern und deren Startaufstellung im Browser nachgewiesen.**

Die neue Weltkennung lautet `sturmreiche-60`. Sie ergänzt die Originalwelt und die alte Fantasywelt mit 42 Gebieten. Gespeicherte Partien verwenden weiterhin ihre eigene Weltkennung; alte Spielstände ohne Weltkennung bleiben auf der Originalwelt.

## Spielregeln der ersten Rohfassung

- 60 Gebiete in sieben Regionen; 96 Landverbindungen und acht Seewege. Die beiden nördlichen Inselgebiete sind über einen Landhals verbunden.
- 39 gemeinsame Grenzen bleiben vollständig gesperrt. Angriff und Verschieben benutzen denselben Verbindungsgraphen.
- Zehn benannte Pässe, Brücken, Furten und Dämme. Es gibt keinen freien Grenzübertritt durch Gebirge, Schluchten, Moor oder Lava.
- Bewegung und Angriffspfeile folgen den hinterlegten Wegpunkten. Die südliche Seefahrt verläuft um die Küste statt quer durch fremdes Land. Die nördliche Route bleibt innerhalb des sichtbaren Kartenrahmens.
- 60 Gebietskarten mit gleichmäßig verteilten Symbolen plus zwei Joker. Kartenhandel, Pflichttausch und gebundene Regionsboni bleiben die vorhandenen Regeln.
- Vorläufige Flächenmissionen: 35 Gebiete oder 26 Gebiete mit je zwei Truppen. Farbmissionen verwenden bei eigener Zielfarbe ebenfalls 35 Gebiete. Fünf Regionsmissionen sind auf die neue Welt zugeschnitten.

| Spieler | Starttruppen je Armee |
|---:|---:|
| 2 | 60; zusätzlich die vorhandene neutrale Armee |
| 3 | 50 |
| 4 | 45 |
| 5 | 40 |
| 6 | 30 |

| Region | Gebiete | Vorläufiger Bonus |
|---|---:|---:|
| Frostlande | 10 | 5 |
| Ogerbruch | 12 | 6 |
| Nebelmoore | 8 | 4 |
| Kronhöhen | 10 | 5 |
| Wolfsteppe | 6 | 3 |
| Aschenlande | 8 | 4 |
| Sturminseln | 6 | 4 |

Diese Werte sind ein Ausgangspunkt für Spieltests. Simulationszüge belegen die Regelabwicklung, keine ausgeglichene Spieldauer oder gleiche Siegchancen.

## Darstellung

Die bestehende Offlinewelt verwendet seit 01.12.2026 die illustrierte breite Landschaft `static/conquest/maps/sturmreiche-60-wide.png` (1536 × 1024). Sie entstand auf Jans Wunsch aus seinem zuerst eingebundenen Kartenmotiv: mehr Freiraum zwischen Landschaftsdetails, zwei nördliche Inseln durch einen Landhals verbunden, übrige Inseln unterschiedlich groß. Es bleiben fünf westliche Landmassen mit sechs vorhandenen Gebieten. Die erlaubte Entfernung von bis zu acht Ländern war für diese Fassung nicht nötig: alle 60 IDs, Namen, Nachbarschaften und laufenden Partien bleiben erhalten.

Die vorhandene Tischkomponente nutzt für diese Karte mehr Breite. Im geprüften Browser wuchs der Brettbereich von 1390 auf 1831 Pixel; die Höhe änderte sich von 1202 auf 1173 Pixel. Die übrigen Karten verwenden ihre bisherigen Maße. Bild und Kartenbeschriftung nutzen dasselbe Seitenverhältnis. Ländergrenzen, Markierungen gesperrter Grenzen und Routen liegen in der bestehenden Kartenebene. Die Bildpunkte werden über `artwork-layout.json` im vorhandenen Kartengenerator zugeordnet; der ursprüngliche taktische Plan bleibt als Quelle des Verbindungsgraphen erhalten.

Die vorhandenen pulsierenden Leuchtpfeile laufen durchgehend über die Wegpunkte und haben genau eine Spitze am Ziel. Der bisherige Seeweg S1 zwischen Sturmklippe und Inselkrone ist nun der Landweg über den gemalten Hals; dieselbe Nachbarschaft bleibt erhalten. Die beiden Flussbrücken und die Küstenrouten sind an das Bild angepasst. Die Küstenfahrt zum Moor umgeht die vergrößerten Inseln.

Browserprüfung in der bestehenden Partie13: vollständiges Bild, 60 Marker, breiterer Rahmen, verbundene Nordinsel und Angriffsauswahl Sonnenfels → Steinwacht mit vorhandenem Leuchtpfeil sichtbar. Kein Angriff/Wurf durch den Agenten ausgeführt; keine Browserfehler. Alle104 Routen geometrisch geprüft; keine Landroute außerhalb ihrer beiden Gebiete und keine Seeroute durch fremdes Land. 122 JavaScript-Prüfungen zur Einbindung, danach erneut fünf gezielte Karten-/Pfeilprüfungen und sieben Python-Kartentests erfolgreich. Originalwelt und alte42er-Welt unverändert.

Echte 3D-Oger, Wolfsreiter, klassische Figuren und ihre Lauf-/Kampfanimationen bleiben ein eigener offener Baustein. Für die breite Karte ist weiterhin keine menschliche Mehrpersonen- oder Balanceabnahme behauptet.

## Nachgewiesene Prüfungen

- Geometrie, Regionszahlen, Zusammenhang, erlaubte Landwege, Seewege ohne fremde Landquerung und fehlende einzelne Trenngebiete geprüft.
- Jede der 39 Sperrgrenzen in beiden Richtungen für Angriff und Verschieben abgewiesen; ungültiger HTTP-Angriff verändert weder Spielstand noch Revision.
- Jede der 104 Verbindungen in beiden Richtungen für Angriff und Verschieben ausgeführt. Hirschbrücke auch über die gespeicherte HTTP-Partie geprüft.
- Startaufstellung mit zwei bis sechs Spielern abgeschlossen; Truppensummen, Regionsboni, Missionen und 62 Karten geprüft.
- Beide Teilnehmer laden dieselbe gespeicherte 60er-Welt wieder. Die Welt einer laufenden Partie lässt sich nicht durch Lobby-Einstellungen austauschen. Alte Original-/42er-Spielstände bleiben durch bestehende Regressionstests abgedeckt.
- JavaScript-Gesamtlauf: 119/119 bestanden. Python-Conquest-Gesamtlauf: 119/119; anschließend 7/7 gezielte Kartentests einschließlich eines ergänzten HTTP-Rollbacktests bestanden.
- Zehn vollständige Simulationen: zwei bis sechs Spieler, jeweils Welteroberung und Missionen. Alle regulär beendet; zusammen 12.342 Angriffe, 375 Verschiebungen und 200 Kartentausche. Speicher-/Laderunden erhalten Karten und Weltdaten.
- Die Testgegner berücksichtigen nun die tatsächliche Startmenge pro Klick und die Platzierungsgrenzen der Regionsboni. Veraltete JavaScript-Testannahmen zum bereits freigegebenen Würfeltempo und zur Animationssperre wurden an den vorhandenen Spielstand angepasst; Timer werden in den Testattrappen korrekt gelöscht.
- Neues Rohterrain im bestehenden Browserdienst erfolgreich geladen und sichtbar geprüft. Die vollständige Spieloberfläche wurde mit der neuen Welt noch nicht sichtbar geprüft.

## Offline spielen und aktueller Prüfstand

Der bestehende Dienst auf Port 8784 wurde über den festen Windows-Starter kontrolliert neu geladen. In einer allein belegten lokalen Lobby erscheint jetzt **mit 2 bots starten**. Zwei Computerarmeen gehören zum gespeicherten Spielzustand; es werden keine Konten angelegt. Sie verteilen ihre Starttruppen, verstärken, greifen höchstens zweimal pro Zug an, besetzen eroberte Gebiete, tauschen Pflichtkartensätze und verschieben eigene Truppen über die normalen Spielregeln. Menschliche Aufstellung, Züge und manuelle Verteidigung bleiben beim Spieler. Die Bots führen einfache regelkonforme Züge aus; dies ist keine ausgearbeitete strategische KI.

Die Botsteuerung ist ausschließlich im bestehenden Offline-Starter eingeschaltet. Die normale Live-Konfiguration bietet weder den Solo-Botstart noch die Botaktionsroute an. Die Computerzüge werden bei geöffneter Spielansicht abgewickelt; nach Wiederaufnahme derselben Partie laufen sie weiter. Speicherung und Revisionen verhindern doppelte Aktionen durch mehrere Ansichten oder wiederholte Requests.

Browsernachweis am 01.12.2026: Lobby 13 mit Sturmreiche 60 über den sichtbaren Startknopf gestartet. Die vollständige Karte zeigt 60 Gebiete und Stormseed, Computer Rot sowie Computer Blau. Beide Bots haben selbstständig Starttruppen gesetzt; Jan hat während der Prüfung seine eigene Aufstellung ausgeführt und das reguläre Spiel erreicht. Keine eigenen Spielzüge des Nutzers durch den Agenten ausgeführt. Die laufende Partie bleibt offen unter http://127.0.0.1:8784/karten/welteroberung/13. Die Entwurfsseite bleibt ebenfalls erhalten.

Zusätzliche HTTP-Prüfungen mit isolierten Datenbanken belegen Botstart ohne neue Konten, menschliche Zughoheit, automatisches Verteidigen nur durch Bots, Warten auf menschliche Verteidigung, vollständige Aufstellung und Rückgabe nach Computerzügen, Fortsetzen, CSRF, Mitgliedschaft sowie Ablehnung veralteter Revisionen. Jans normaler Angriff mit sichtbaren Würfeln 5/4/3 gegen 2, Verlusten 0/1 und Eroberung wurde anschließend beobachtet. Verschieben ist noch nicht sichtbar abgenommen. Mehrpersonenabnahme, Balance, fertige Landschaft und echte 3D-Figuren bleiben offen.

Keine Liveschaltung, keine zweite Webinstanz und keine Kontoänderung. Der gemeinsame Dienst läuft weiter.

Aufbau: `deploy/build_conquest_sturmreiche_60.py` erzeugt ausschließlich die neue Weltdatei und ihr Rohterrain aus `plan.json`. `deploy/audit_conquest_sturmreiche_60.py` prüft vollständige Partien ausschließlich im Arbeitsspeicher. Prüfbelege liegen im Hauptordner unter `runtime/conquest-sturmreiche60-audit/`.

Aktueller Generator: `deploy/build_conquest_sturmreiche_60.py` bindet `plan.json`, `artwork-layout.json` und die vorhandene Illustration zusammen. Aktueller Prüfbeleg: `D:/Guesstimate/runtime/conquest-map-import/verification.json`. Der gemeinsame Dienst8784 wurde für diese grafische Änderung nicht neu gestartet und läuft weiter.
