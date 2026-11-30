# Conquest – Figurenstufen, Lichtpfeile und ruhige Würfel

Stand 50, nur gemeinsames Offline 1.3. Kein neuer Spielstand/Server und keine
Veröffentlichung. Prüfpartie 9 vom Nutzer fortgesetzt; keine gespeicherten
Spielaktionen des Agenten während dieser Gestaltungskorrektur.

## Verbindliche Figurenstufen

| Truppen | Figur |
| --- | --- |
| 1–4 | Oger |
| 5–9 | Wolfsreiter |
| ab 10 | Katapult |

Dies ersetzt ausdrücklich die vorherige Zuordnung zum Kartensymbol. Ein
gemeinsames Bauteil aktualisiert Bild, Fahne und Zahl nach jeder Stärkeänderung
und beim Bewegen einer Teilmenge. Bei vorübergehend 0 Truppen keine Phantomfigur.
Die separate alte runde Einser-Basis wird auf der Fantasiekarte nicht gezeichnet;
die tatsächliche Zahl bleibt Bestandteil des Figurensockels. Originalgrafiken,
Regeln und Originalwelt bleiben geschützt.

## Fließende Lichtpfeile

Die schwarze Comic-Kontur ist vollständig ersetzt. Ein gemeinsamer nativer
SVG-Pfeil mit warmem Lichtsaum, hellem Kern und fließenden Lichtimpulsen.
Ohne Zielwahl alle erlaubten Wege; nach Wahl nur das Ziel, Kerndicke 3 → 6 px
und größere Lichtspitze. Abwahl gibt wieder die Möglichkeiten frei. Grundlage
bleiben dieselben revisiongebundenen geteilten Angriffsdaten. Kein neuer
Angriff oder Truppenverlust durch Pfeilwahl. Reduzierte Bewegung berücksichtigt.

## Würfeln

Der ursprüngliche dddice-Anbieter, dessen D6/Materialien/Atlas und Kollisions-
simulation bleiben verwendet; Vendor-Datei unverändert. Der SDK-Standard
startete drei Würfel in einem räumlichen Raster übereinander. Die bisherige
Conquest-Anzeige übersprang zudem Bewegungsframes und verschob/drehte die
Würfel nachträglich in feste Plätze. Dies verursachte das beanstandete Häufchen
und die sichtbare Autokorrektur.

Jetzt getrennte Startplätze und vollständige berechnete Kollisionsbahnen.
Endlagen müssen direkt auf dem Boden, flach, vollständig sichtbar und mit
korrekter Oberseite liegen. Ungünstige Bahnen werden vor dem sichtbaren Beginn
verworfen. Keine nachträgliche Korrektur am Ende. Autoritative Werte werden
vor dem ersten sichtbaren Bewegungsframe auf die symmetrischen D6-Flächen
abgebildet. Spielresultate kommen weiterhin ausschließlich vom Regelkern.

Nach Nutzerfeedback zur ersten Fassung: Bewegung schön, aber zu langsam und
sprunghaft angesetzt. Nun vorhandene sichtbare Meshes wiederverwenden, in
180 ms aus ihrer bisherigen Lage in den Wurf übergehen, geringere Abwurfhöhe.
Zielbewegung 1,6 s plus Ansatz normal, 0,95 s plus Ansatz schnell; damit etwa
1,8 bzw. 1,1 s. Die gesamte gemessene Zeit enthält auch Vorbereitung und
Darstellungszeit und kann bei Hintergrund-/Bildratenbegrenzung höher sein.
Die Rohwerte in den Belegen nicht als unveränderliche Zeitgarantie darstellen.
Unnötige Canvas-/Kamera-Neuinitialisierung entfällt, stehende Würfel rotieren
nicht automatisch. Weniger aufwendige Schattenkarte bei gleicher Gestaltung.
Während einer laufenden Bewegung keine weitere Angriffs-/Verteidigungsaktion.

## Bildhüpfen

In Bedienprobe mit denselben tatsächlichen Buttons und lokal abgefangenen
Beispielantworten nachgestellt: Brett blieb fest, aber der Wegfall des blauen
Würfelbuttons verringerte die Höhe des Bedienbereichs und klemmte seine
Scrollposition um ca. 25 px zurück. Alle darüber liegenden Würfelfächer sprangen.

Korrektur an der zuständigen Komponente: während der Angriffsphase größte
benötigte Inlayhöhe erhalten, Scrollbarplatz reservieren, Scrollanker aus,
Canvas/Kamera nur bei wirklicher Größenänderung anpassen. Keine CSS-Flickblöcke
am Dateiende. Nachprüfung: Brett, Würfelfächer und Scrollposition jeweils 0 px
Verschiebung beim Angreifen und Verteidigen. Rote Endlage unverändert.

## Prüfstand und offene Abnahme

- 110 JavaScript-Tests bestanden, einschließlich Stärkeschwellen in beiden
  Richtungen, 0 Truppen, Wurfdauer und gesperrter Verteidigung während Rot rollt.
- Native Darstellungsproben für 1/2/3 Würfel, beide Modi, alle sechs Oberseiten,
  getrennte Seiten und unveränderte Endlagen. Gesonderte Bedienprobe mit
  echten gemeinsamen Buttons und ausschließlich lokalen Beispielantworten;
  dabei keine echte Partie/keine API-Spielaktion verändert.
- Spieltisch 9 nach Änderungen neu geladen: korrekte Figurenstufen für alle
  42 Länder, Lichtwege sichtbar, je ein Würfel-Canvas. Bestehende Serverwerte
  ohne Neuauslosung wiederhergestellt. Nutzer spielte die Runde während der
  Arbeit eigenständig weiter; alte Anfangszahlen sind nicht mehr aktuell.
- Ein Zeitlimitfehler aus der frühen verworfenen Darstellungsprobe bleibt im
  historischen Browserprotokoll. Nicht als neuen Fehler der finalen Partie
  oder als gelöschtes Ereignis ausgeben. Aktuelle Proben separat ausgewiesen.

Belege/Sicherungen: `runtime/conquest-motion-20261105/`, insbesondere
`natural-roll-samples.json`, `steady-ui-review.json`, `steady-ui-final.json`,
`steady-ui-latest.json`, `actual-final.json`, `pruefpartie-9-final.jpg` und
`javascript-tests.txt`. Frühere Messungen dokumentieren auch verworfene bzw.
zu langsame Zwischenfassungen. Temporäre Probequellen nach Abschluss archiviert.

Maßgebliche Quellen: `piece-figure.js`, `territories.js`, `attack.js`,
`table-dice-provider.js`, `style.css`, `table-surface.js`, `turn-controls.js`
im vorhandenen Tischordner. Aktuelles Quellenpaket:
`release-assets/conquest-motion-20261105.json`. Private Spielstände ausgeschlossen.

Erneute menschliche Beurteilung des mittleren Tempos, fließenden Beginns und
der Bildruhe noch offen. Kamera und öffentliche Veröffentlichung weiterhin
eigene spätere Schritte.
