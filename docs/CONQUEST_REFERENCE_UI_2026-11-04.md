# Conquest: klassische Karten, fester Tisch und sichtbare Würfel

Stand: 04.11.2026, ausschließlich gemeinsames Offline 1.3 auf Port 8784.

Aktuelle Nutzerkorrektur: [Tischfläche ohne Raum](CONQUEST_TISCH_2026-11-04.md), Assetstand 43. Die unten genannten Raumdarstellung und Screenshots beschreiben den früheren Stand 42; der Raum ist in der aktuellen Spielansicht ausdrücklich ersetzt.

## Ergebnis und Abgrenzung

Die Kritik an den Spielkarten bezog sich ausdrücklich auf die klassische Originalvariante. Deren vorherige Kartenkomponente war vor der Änderung in den lokalen Versionen 1.2 und 1.3 hashgleich. Jetzt zeigen die Karten Infanterist, Reiter oder Kanone auf Pergament, einen großen Ländernamen, Kontinent und Besitz-/Bonusangabe. Das kleine Kartenfenster und die dünnen Strichsymbole sind ersetzt. Auswahlhäkchen liegen unten links auf dem sichtbaren Rand des aufgefächerten Blatts. Kartennummern, Symbole, Geheimhaltung und Tauschregeln bleiben erhalten. Belohnung und Kartenhand benutzen dieselbe Kartenkomponente.

Der physische Holz-/Goldrahmen bleibt mit Avataren, Würfelfläche und Bedienung fest. Nur Weltkarte und daran gebundene Marken/Pfeile ändern innerhalb dieses Rahmens ihre Perspektive. Der Winkelregler verändert weiterhin nicht die Entfernung. Der bestehende Kamin-/Sessel-/Teppichraum und die Original-Weltgrafik mit 42 Ländern bleiben erhalten.

Auch im Schnellmodus sind rote/goldene Angriffs- und blaue/goldene Verteidigungswürfel räumlich sichtbar. Bei neu eingehendem Kampfergebnis bewegen sie sich kurz und zeigen anschließend die tatsächlich gespeicherten Serverwerte. Neuladen/Polling würfelt nicht neu. Kein physikalisch maßgeblicher Wurf, manueller Schalenmodus oder neue Zufallsabrechnung eingebaut. Siegreiche Würfel bleiben während des Nachrückens sichtbar. Verminderte Bewegung wird berücksichtigt.

Sechs vorhandene Guesstimate-Köpfe passen in die gemeinsame Konsole. Eine zusätzliche neutrale Armee wird ebenfalls berücksichtigt. Normale Porträts behalten ihre bisherigen Bildausschnitte; die Kopfansicht ist eine Anzeigeoption derselben Porträtkomponente. Keine neuen persönlichen Avatarbilder erzeugt.

## Tatsächlich geprüfte Ansichten

- Normale angemeldete Partie 7 mit klassischer Handkarte und geladenem Originalmotiv sichtbar. Keine Agent-Angriffs-, Tausch-, Aufgabe- oder Truppenbefehle. Der Nutzer hat während der Arbeit selbst weitergespielt; kein alter Datenbankstand wurde zurückgeschrieben.
- Schreibgeschützte Zustände mit denselben realen Spielkomponenten: Verstärken (2/3/6 Spieler), sechs plus Neutral, Angriff, Ergebnis, Nachrücken, Festigen, wartender Spieler, Pflichttausch, Mission und Sieg. Keine weiteren Konten oder Webdienste. Diese Ansichten sind keine menschliche Mehrspieler-Abnahme.
- Desktop 1920 × 855 und 1366 × 768: sechs Anzeigen und bis fünf Würfel; bei Nachrücken alle Bedienelemente ohne interne Aktions-Scrollleiste. 390 × 844: dieselben Komponenten untereinander, vertikal erreichbar, kein horizontaler Seitenüberlauf. Lange Besitz-/Statusangaben geprüft.
- Winkel 32/82/57 Grad bei 1366 × 768 gemessen: Brettaußenrahmen, Konsole und Spielerbereich mit identischen Rechtecken; alle 42 Marken innerhalb des Brettbereichs. Messungen: `../runtime/conquest-reference-ui-20261104/fixed-table-cards/fixed-frame-measurements.json`.
- Animation auf neu eintreffendes Kampfergebnis aus Sicht eines wartenden Spielers sichtbar geprüft. Kein persönlicher Spielzug hierfür ausgelöst.
- 97 Python-Tests und 96 JavaScript-Tests bestanden. Bestehende ResourceWarnings einzelner Test-Dateiantworten, keine Testfehler. 95 geschützte Original-Avatar-/Karten-/Raum-/Regeldateien per SHA-256 unverändert.

Aktuelle Belege liegen unter `runtime/conquest-reference-ui-20261104/fixed-table-cards/`: `classic-cards-and-fixed-table.png` (schreibgeschützte Sechsspieleransicht), `personal-game-classic-card.png` (normale Partie), `fixed-table-six-players.png`, Testprotokolle und Messungen. Frühere Dateien in anderen Belegunterordnern enthalten auch inzwischen korrigierte Zwischenstände.

## Bilddateien und Herkunft

Modus: eingebaute Bildgenerierung (`image_gen`), keine lokale Bildgenerierungs-CLI, keine nachträgliche Pixelbearbeitung. Darstellung/Skalierung übernimmt die gemeinsame Oberfläche.

| Verwendung | Dateien | Bildaufträge und Herkunft |
| --- | --- | --- |
| Aktive klassische Karten | `static/conquest/ui/cards/classic/infantry.png`, `cavalry.png`, `artillery.png` | [Prompts](../static/conquest/ui/cards/classic/prompts.json), [Prüfsummen/Herkunft](../static/conquest/ui/cards/classic/provenance.json) |
| Vorbereitete spätere Fantasievariante | `static/conquest/ui/cards/fantasy/ogre.png`, `wolf-rider.png`, `war-catapult.png` | [Prompts](../static/conquest/ui/cards/fantasy/prompts.json), [Prüfsummen/Herkunft](../static/conquest/ui/cards/fantasy/provenance.json) |
| Gemeinsame Gold-/Holz-/Jadeelemente | `static/conquest/ui/portrait-ring.png`, `jade-action.png`, `walnut.png`, `gilt-frame.png` | [Prompts](../static/conquest/ui/prompts.json), `runtime/conquest-reference-ui-20261104/generated-assets.json` |

Fantasieillustrationen sind vorbereitet und standardmäßig nicht aktiv. Sie sind keine 3D-Armeemodelle und keine neue spielbare Fantasiekarte.

## Technische Grundlage und nächster Ausbau

Ein vorhandener WebGL-Renderer zeichnet getrennte Raum-, Brett- und Würfelansichten. Die Würfelbilder werden in die fest angeordneten Konsolenflächen übernommen. Grundlage: [Three.js: mehrere Szenen](https://threejs.org/manual/pages/multiple-scenes.html) und [MDN: drawImage](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/drawImage). Rahmen und Bedienelemente bleiben echte anpassbare Komponenten.

Als Nächstes die Gestaltung gemeinsam im normalen Offline-Spiel prüfen. Danach Ausstattung/Kartendaten und geordnete Kampfereignisse für Wiederverbindung/mehrere schnelle Würfe ausbauen; erst dann Lobbyauswahl für Karten, Figurensätze und Würfel-/Angriffsverfahren, Schalen, wertgestufte 3D-Figuren und eigene validierte 42-Gebiete-Karte anschließen. Maßgebliche Würfelphysik bleibt ein späterer eigenständig zu prüfender Modus. Diese Schritte sind noch nicht erledigt.

Das aktuelle gezielte lokale Paket ist über `release-assets/conquest-cozy-table-20261104.json` gebunden; das vorherige reference-ui-Paket bleibt historisch erhalten. Vergleichsbasis ist ausschließlich die erhaltene lokale 1.2; vor einer späteren Veröffentlichung müssen tatsächliche Live-Dateien separat abgeglichen und die Aktivierung beauftragt werden. Menschliche Mehrspieler-Abnahme bleibt offen.
