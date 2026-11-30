# Conquest – gemütliche Tischfläche ohne Raum

04.11.2026, ausschließlich Offline 1.3, Assetstand 43.

Der Nutzer lehnt die vorige Darstellung als scheinbar hochgekippte Platte ab und entscheidet anschließend ausdrücklich, den Raum hinter dem Tisch zugunsten eines gemütlichen Tisches aufzugeben. Diese Entscheidung ersetzt die bisherige Vorgabe, das Kamin-/Sessel-/Teppichzimmer in der aktiven Spielansicht zu erhalten. Ein eigener Bestätigungsstopp ist dafür nicht erforderlich.

Die durchgehende Walnussfläche füllt jetzt das Fenster, mit warmem Licht und ruhigem Schatten am Rand. Die doppelte äußere Goldfassung und die separate Holzplatte hinter der Konsole sind entfernt; vorhandene Goldfassungen an Brett, echten Avatarköpfen und jadegrünen Buttons bleiben. Aktionen haben keinen großen dunklen Rechteckkasten mehr. Der Blickwinkel der Weltkarte bleibt unabhängig verstellbar, mit unveränderter Kamera-/Länderlogik und konstantem Abstand während der Fahrt. Tischfläche, Avatare und Bedienung stehen fest.

Der aktive Renderer ist transparent über dem Holztisch. Er lädt/zeichnet weder Raumwand noch Möbel oder Teppich. Die Originalbilder und die kanonische Raumfabrik für die bestehende Werkstatt bleiben erhalten. Deren zuvor bereits abweichende Funktionssignatur ist auf die originale dreiparametrige Adaptergrenze zurückgeführt. Die räumlichen Würfel zeichnen transparent direkt auf das Holz; bestehende Kampfwerte und Abrechnung bleiben unverändert.

## Geprüft

- Normale angemeldete Partie 7 nach Neuladen tatsächlich sichtbar, schräge Ansicht und Draufsicht. Keine Agent-Spielbefehle; 42 Marken und vollständige Kontinentlegende sichtbar. Raumhintergrund tatsächlich entfallen. Screenshot: `../runtime/conquest-cozy-table-20261104/actual-table-overview.png`.
- Schreibgeschützte Komponentenansicht mit sechs Spielern und fünf Würfeln bei 1366 × 768: alle 42 Marken innerhalb des Brettbereichs, Spielerbereich 239/239 px, Aktionsbereich 341/341 px; kein interner Überlauf. Tatsächliche Würfelwerte 5/3/1 gegen 6/2. Diese reine Ansicht ist keine menschliche Mehrspieler-Abnahme.
- 390 × 844 mit sechs Spielern und Nachrücken: Dokumentbreite 390 px, beide Würfelansichten vorhanden, Mengenwahl aktiv, Bedienung vertikal erreichbar. Messung in `mobile-layout.json` im Belegordner.
- 96 JavaScript-Tests bestanden. Gezielter Test der originalen Brettfabrik bestanden; originale Raumfabrik extrahiert und als JavaScript syntaktisch geprüft. 95 geschützte Original-Avatar-/Karten-/Raum-/Regeldateien unverändert.
- Zusätzlicher breiter Werkstatt-Raumtest erreicht seine eigentliche Prüfung nicht: bereits vor dieser Tischänderung veraltete Aufnahmen dreier dynamischer Fensterquellen blockieren den Testaufbau. Beleg `preexisting-workshop-capture-drift.json`; diese fremden Aufnahmen wurden nicht neu gebunden. Kein pauschaler Werkstatt-Gesamterfolg behauptet. Die 97 Conquest-Pythonfälle waren beim vorherigen unveränderten Regelstand erfolgreich; in dieser reinen Darstellungsänderung nicht erneut vollständig ausgeführt.

Temporäre Prüfansichten anschließend aus static in den Belegordner archiviert, Prüftab geschlossen. Persönliche Partie und gemeinsamer Offline-Dienst bleiben erhalten. Öffentlicher Server, Archive und Traders unverändert. Vorhandene Bilder wiederverwendet, keine neue Bildgenerierung in diesem Schritt.

Der Nutzer entscheidet anhand der normalen Spielansicht über die weitere Gestaltung. Ausstattungs-/Ereignisunterbau, neue Lobbyauswahl, Fantasiekarte, 3D-Figuren und maßgebliche Würfelphysik bleiben die späteren Schritte des Ausbauplans. Aktuelles lokales Paket: `release-assets/conquest-cozy-table-20261104.json`; noch keine öffentliche Aktivierung und keine menschliche Mehrspieler-Abnahme.
