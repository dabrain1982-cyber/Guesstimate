# Conquest – gemeinsamer Gestaltungsabgleich, Offline 1.3

Fortsetzung der festen Referenzansicht am 04.11.2026. Aktueller Assetstand
**47**, gemeinsame Porträt-CSS **6**. Die gestalterische Freigabe durch den
Nutzer ist weiterhin offen. Kamera, Würfelphysik und Figuren bleiben nachgeordnet.

## Sichtbarer gemeinsamer Aufbau

- Die Tischgruppe erhält ihre Höhe aus der verfügbaren Breite **und** Höhe.
  Die Brettöffnung bleibt bei einem Verhältnis von 1,1; ein hohes Fenster
  streckt sie nicht mehr nach oben und unten mit zusätzlichem Meer.
  Die Gruppe wird als Ganzes zentriert. Der feste Kamerawinkel bleibt 78 Grad.
- Zusätzliche innere Schattenkante für den Blick durch den tiefen Holzrahmen.
  Unverändertes Rahmenoriginal und unveränderte Original-Weltgrafik samt
  Länderankern. Kein Holzuntergrund in der Weltöffnung, kein Kaminraum.
- Gemeinsame größere Köpfe innerhalb derselben kanonischen Army-Plakette.
  Die aktive **ganze** Komponente bleibt 20 Prozent größer. Keine gesonderte
  Innenkomposition für einzelne Ansichten und keine Änderung an Avatarbildern.
  Sechs Plätze in zwei Reihen; sieben einschließlich Neutral bei ausreichender
  Breite in vier Spalten. Die vollständigen Komponenten skalieren proportional.
- Neue Holz-/Bronzefassung für den Aktionsbereich und beide Ergebnisfächer,
  goldene Beschriftungsschilder und dunkler roter/blauer Stoff. Alle drei
  Vertiefungen verwenden dasselbe neungeteilte Rahmenasset. Vorhandene
  Schnellwürfel, Augenlage und gemeinsamer Buttonrenderer unverändert.
- Der aktuelle Spieler ist auch bei Verstärken/Festigen sichtbar benannt.
  Die kompakte Bedienung und Mengenwahl bleiben in derselben Konsole.

## Fantasieentwurf im selben Tisch

[Gestaltungsprobe im bestehenden Dienst](http://127.0.0.1:8784/static/conquest/fantasy-design.html)

Die neue Landschaft ist eine Illustration für die gemeinsame Sichtprüfung:
Schneeland im Norden, Wälder und Flüsse, Moor und vulkanischer Südosten.
Sie verwendet **dieselben** Tisch-, Rahmen-, Porträt-, Würfel-, Button- und
Kamerakomponenten wie die echte Weltpartie. Nur die Landschaft wird auf der
expliziten Entwurfsseite ausgetauscht; gespeicherte Partien laden weiterhin
die Originalkarte.

Die Entwurfsseite ist mit `inert` vollständig ohne Eingaben. Ihr Beispielzustand
liegt als statische Datei vor, besitzt keine gespeicherte Lobby und keinen
Spielaktions-Endpunkt. Beschriftung nennt ausdrücklich Gestaltungsprobe,
Beispielwerte und die offene Gebietseinteilung/Spielbarkeit. Die Weltmarken
und ihre 3D-Unterteile sind dort ausgeblendet, damit keine falsche Zuordnung
zur Fantasiegeografie entsteht. Eine eigene Wasserprobe verhindert, dass der
Weltkarten-Ozeanrand versehentlich Lava oder Berge wiederholt.

**Noch kein spielbarer Fantasieplan:** 42 Gebiete, ihre Namen, Grenzen,
Nachbarschaften und Kontinentboni müssen vor einer Spielanbindung gesondert
festgelegt und geprüft werden. Auch 3D-Figuren, Lobbyauswahl und manueller
Würfelmodus sind nicht umgesetzt.

## Bilddateien und vollständige Bildaufträge

Beide neuen Bilder entstanden mit der eingebauten Bildgenerierung, mit den
gesicherten Nutzerreferenzen als Stilvorlage. Generierte Originaldateien
unverändert kopiert; kein vorhandenes Bild überschrieben. Modus, Herkunft,
vollständige Prompts und Prüfsummen stehen bei den Assets:

- [Gemeinsame Vertiefungsfassung](../static/conquest/ui/recess-frame-v1.png)
  und [Bildauftrag/Herkunft](../static/conquest/ui/recess-frame-v1.json).
- [Fantasielandschaft als Entwurf](../static/conquest/ui/fantasy-landscape-draft-v1.png)
  und [Bildauftrag/Herkunft](../static/conquest/ui/fantasy-landscape-draft-v1.json).

## Prüfungen und praktische Grenzen

- **101 JavaScript-Tests** und **8 gezielte Python-Tests** bestanden.
  Python verwendet die vorhandenen Projektabhängigkeiten und einen temporären
  Testordner im Workspace. Frühere Startversuche mit fehlendem Flask bzw.
  unzugänglichem System-Temp waren Umgebungsfehler; der abschließende Lauf
  bestand. Bestehende ResourceWarnings sind im Testprotokoll enthalten.
- Echte Komponenten mit ausschließlich im Speicher erzeugtem Zustand:
  drei/sechs Spieler, sieben einschließlich Neutral, Verstärken, Angriff,
  Pflichtnachrücken und Pflichttausch. Keine gespeicherten Testpartien oder
  Testkonten erstellt.
- 1366×768: alle 42 Marken innen. Angriff mit sechs Spielern und
  Pflichtnachrücken jeweils **357/357 px** im Aktionsbereich ohne internen
  Überlauf. Neutral zusätzlich mit vollständigen sieben Plaketten geprüft.
- 1920×1080: sechs Spieler, Angriff, Aktionsbereich **496/496 px**,
  vollständige Plaketten und Würfelfächer.
- 390×844: alle 42 Marken im Brett, kein horizontaler Dokumentüberlauf.
  Mengenwahl und Fußbedienung durch vertikales Scrollen sichtbar erreicht.
  Keine Zusage einer vollständig scrollfreien Ansicht bei beliebiger Höhe.
  Lange Namen werden innerhalb der ganzen Plakette abgekürzt.
- Normale angemeldete Partie **7** bei **1550×1104** erneut sichtbar geprüft:
  Revision **138**, Runde 2, Testarmee Rot, Festigen abgeschlossen. Alle
  42 Marken innen, echte Köpfe geladen, „Zug beenden“ verfügbar. Revision
  138 entsprach auch der vorherigen Leseprüfung. Kein Spielbefehl ausgeführt.
- Normaler Tisch und Fantasieprobe ohne beobachtete Browserwarnungen/-fehler.
  Temporäre Größenänderung vollständig zurückgesetzt. Der normale Tisch
  bleibt geöffnet; die Fantasieprobe bleibt als zweiter Tab zur Ansicht offen.
- Universalstarter abschließend nur lesend geprüft: **Offline 1.3 bereit**.
  Der eingeschränkte Prüfprozess durfte zunächst keine lokale Verbindung
  aufbauen (WinError 10013); dieselbe Prüfung mit freigegebenem lokalem Zugriff
  war erfolgreich. Kein Dienstneustart nötig. Der bestehende Dienst läuft weiter.
- Belege und Vorherdateien: `runtime/conquest-design-align-20261104/`.
  Keine Veröffentlichung, keine Änderungen an Live 1.2, Archiven, Traders,
  Spielregeln, Spielergebnissen, Konten oder der verwendeten Datenbank.

## Zur Beurteilung

- [Normale Partie nach Überarbeitung](../runtime/conquest-design-align-20261104/actual-game-final.jpg)
- [Fantasieentwurf in denselben Komponenten](../runtime/conquest-design-align-20261104/fantasy-design.jpg)
- [Sechs Spieler, kleiner Desktop](../runtime/conquest-design-align-20261104/battle-six-1366x768.jpg)
- [Sechs Spieler, großer Desktop](../runtime/conquest-design-align-20261104/battle-six-1920x1080.jpg)
- [Mobile Mengenwahl und Fußbedienung](../runtime/conquest-design-align-20261104/mobile-occupation-controls.jpg)

Nächster Schritt ist die optische Rückmeldung zu beiden Karten und der
gemeinsamen Oberfläche. Erst nach gestalterischer Einigung die zurückgestellten
Kamera-/Würfelthemen wieder aufnehmen. Menschliche Mehrspieler-Abnahme offen.
