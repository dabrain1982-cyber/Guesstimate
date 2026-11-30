# Conquest: feste Referenzansicht – Offline 1.3

> Fortsetzung: [Gestaltungsabgleich, Stand 47](CONQUEST_GESTALTUNGSABGLEICH_2026-11-04.md).
> Die hier dokumentierte feste Perspektive bleibt erhalten. Der neue Stand
> ergänzt passende Brettproportionen, größere gemeinsame Porträts, Materialfächer
> und eine eingabelose Fantasie-Gestaltungsprobe. Nutzerabnahme weiter offen.

## Maßgebliche Nutzerentscheidung

Der Nutzer hat die weitere Kamerafahrt ausdrücklich zurückgestellt: Welt in
einer leicht schrägen Perspektive wie im verbindlichen Entwurf festlegen,
Winkelsteuerung entfernen und zuerst Originalkarte, Fantasiekartenentwurf und
übrige Spielansicht gestalterisch zusammenbringen. Erst wenn diese passen,
wieder über eine verstellbare Kamera sprechen. Das ersetzt die früheren
Aufträge zur aktiven Winkelfahrt; keine zweite aktive Kameravariante anbieten.

Die vorherige Präzisierung bleibt für die Gestaltung maßgeblich: Der tiefe
Rahmen ist ein Fenster in die Welt. Holz gehört zur Fassung, nicht unter die
Welt im Fensterausschnitt. Der Kaminraum bleibt auf Nutzerwunsch entfernt.

## Eingebaut und sichtbar geprüft

- Original-Weltkarte und vorhandene runde Truppenmarken in derselben festen
  Tischkomposition wie die Referenz. Leicht schräge Perspektive, intern 78°,
  Größenanpassung nur bei Fensteränderung. Kein Winkelregler, Sitz-/Überblick-
  Schalter oder Verstellen der Kartenkamera durch das Mausrad.
- Der Brettbereich wächst passend zur verfügbaren Höhe; die ganze Tischgruppe
  bleibt zentriert. Ein breiter Monitor zieht die quadratische Karte nicht
  beliebig auseinander. Alle 42 Marken, nördliche Küste und komplette Legende
  einschließlich Australien bleiben sichtbar. Äußerer mitgezeichneter Kartenrand
  wird ausgeblendet, eine schmale Ozeanfortsetzung füllt die Öffnung. Originale
  Bilddatei, Länderanker und Spielplandaten unverändert.
- Tiefe dunkle Holzfassung, innere Schattenkante und kräftige gealterte
  Goldbeschläge aus dem erneut gelieferten Detailausschnitt. Ein gemeinsamer
  skalierbarer Rahmen für Brett und Konsole, keine Seitenkopien.
- Zusammenhängende rechte Konsole mit echten Guesstimate-Köpfen in
  Goldmedaillons und vollständigen farbigen Spielerplaketten. Bis sechs Spieler
  in zwei Reihen, zusätzlich Neutral geprüft. Aktive Plakette weiterhin als
  Ganzes 20 Prozent größer; keine Änderung an Original-Avatarbildern.
- Übereinanderliegende rot/blaue Ergebnisfächer, darin die bereits lesbaren
  Schnellwürfel mit dem tatsächlichen Wert oben. Zahlen 1/2/3 wählen die
  Angriffswürfelanzahl. Gemeinsamer grüner Angriffsbutton und brauner/goldener
  Weiter-Button aus demselben vorhandenen Renderer. Weiter zum Festigen bleibt
  bei einem gültigen Angriffspaar erreichbar; laufender Kampf und notwendiges
  Nachrücken bleiben gesperrt. Dazu ein neuer Regressionstest.
- Kleine Fenster verwenden dieselben Komponenten untereinander. Die Bedienung
  ist vertikal erreichbar, ohne horizontalen Überlauf. Keine Zusage einer
  vollständig scrollfreien Oberfläche bei beliebig niedrigen Fenstern.

Aktiver Assetstand: **46**, gemeinsame Porträt-CSS: **5**.

Gezieltes lokales Quellenpaket: `release-assets/conquest-fixed-reference-20261104.json`
mit 57 gegen die Quellen geprüften ZIP-Dateien. `release.json` bindet diesen
Stand; älteres Schnellwürfelpaket als historisch überholt markiert. Keine
öffentliche Übertragung oder Aktivierung. Lokale 1.2-Vergleichshashes ersetzen
keinen aktuellen Livevergleich.

## Belege und Grenzen

Belegordner: `runtime/conquest-reference-console-20261104/`.

- **101 JavaScript-Tests bestanden**, einschließlich fester Perspektive,
  geschützter Karteninhalte, gefüllter Weltöffnung und erreichbarem Phasenende.
- **8 gezielte Python-Tests bestanden**: Porträt-/Assetzugriff und unveränderte
  Werkstatt-Factory. Bestehende ResourceWarnings bei älteren Testantworten,
  keine Testfehler. Kein erneuter kompletter Regellauf nötig; Kampfregeln bleiben
  gegenüber dem zuvor geprüften Stand unverändert.
- **95 geschützte Originaldateien** sowie alle drei Quellen des bisherigen
  Würfeltisch-Anbieters per SHA-256 unverändert.
- Schreibgeschützte Ansichten mit echten Spielkomponenten und rein im Speicher
  erzeugtem Zustand: drei/sechs Spieler, Neutral, Verstärken, Angriff,
  Nachrücken, Festigen, Warten, Pflichttausch, Sieg und Auftrag. Desktop
  1366×768, 1920×855 und 1920×1080 sowie 390×844 geprüft. Alle Marken und
  ganzen Plaketten innen; Desktop-Spieler-/Aktionsbereiche ohne Überlauf.
- Max bei Verstärkung wählt 3 von 3, ohne Truppen zu setzen. Kleine Ansicht:
  komplette Fußbedienung per Scrollen erreichbar. Keine Testkonten oder
  Spielbefehle an einer gespeicherten Partie.
- Normale angemeldete Partie 7 bei 1920×911 sichtbar: 42 Marken vollständig,
  echte drei Köpfe, Ergebnis 5/2/1 gegen 6/3, Aktionsbereich 428/428 px.
  Mausradprüfung: maximale Verschiebung aller 42 Marken **0 px**. Kein Angriff,
  Einsatz, Tausch, Aufgabe- oder Phasenbefehl durch den Agenten ausgelöst.
- Aktuelle Screenshots: [normale Partie](../runtime/conquest-reference-console-20261104/actual-fixed-table.png),
  [drei Spieler](../runtime/conquest-reference-console-20261104/fixed-three-players.png),
  [sechs Spieler](../runtime/conquest-reference-console-20261104/fixed-six-players-wide.png).
  Die Dateien `three-players.png` und `six-players.png` ohne `fixed-` sind ältere
  Zwischenstände und belegen nicht die endgültige Perspektive.
- Dies ist ein sichtbarer Offline-Zwischenstand, **keine gestalterische Abnahme**
  durch den Nutzer und keine menschliche Mehrspieler-Abnahme. Fantasiekarte mit
  validierten 42 Gebieten und 3D-Figuren weiterhin offen. Die Referenzgrafik ist
  kein zweiter spielbarer Kartenbestand.

## Rahmengrafik

Modus: eingebaute Bildgenerierung, neues UI-Einzelteil mit dem Nutzer-Ausschnitt
als Stilreferenz. Transparente Mitte und Außenseite; unverändert als Rasterasset
übernommen, anschließend native Neunteilung im vorhandenen CSS-Rahmen.

- Referenz: `docs/referenzen/conquest-frame-detail-2026-11-04.png`
- Ergebnis: `static/conquest/ui/deep-window-frame-v1.png`
- Vollständiger Bildauftrag, Modus und Herkunft:
  `static/conquest/ui/deep-window-frame-v1.json`

## Nächster Chat

Zuerst den festen Gesamtstand mit dem verbindlichen Fantasiebild und dem
Nutzerfeedback abgleichen. Die Kamera bleibt fest, bis beide Kartengestaltungen
und die übrige Oberfläche passen. Keine weitere isolierte Kamerakorrektur.
Verbindliche Übergabe: [CONQUEST_WEITER_2026-11-04.md](CONQUEST_WEITER_2026-11-04.md).

Späteres Selberwürfeln muss die vorhandene Würfeltisch-/Kniffel-Animation
verwenden; es ist hier nicht angeschlossen. Bereits recherchierte technische
Grenzen und die reine Fünf-Würfel-Probe bleiben im
[Referenzabgleich](CONQUEST_REFERENZABGLEICH_2026-11-04.md) dokumentiert.
