# Conquest – Hintergrundmusik und leise Pegel

Stand: 02.12.2026, Kriegs-Musik V2 von Jan mit „Perfekt!“ abgenommen.

Zwei eigenständige Kompositionen ergänzen das vorhandene Tonsystem:

| Auswahl | Titel | Dauer | Klang |
|---|---|---:|---|
| Regulär | Zwischen den Fronten | 137,14 s | Ernster Feldmarsch: Trommelwirbel, Pfeifen und Militärbläser |
| Fantasy | Heerzug der Schatten | 160 s | Dunkles Orchester: tiefe Streicher, Hörner, Posaunen und Pauken |

Regulär: 64 Takte bei 112 BPM, D-Moll mit hellerem Bläser-Mittelteil, nach Jans Referenz Nord-/Südstaatenkonflikt. Fantasy: 56 Takte bei 84 BPM, ernstes dunkles Orchester mit breitem Hornthema, nach Jans Referenz Herr der Ringe. Eigenständige Melodien; keine historischen Lieder oder Filmmusik transkribiert. Die zweite gerenderte Wiederholung enthält den Hall des vorherigen Schlusses; kurze weiche Dateiränder verhindern einen harten Sprung. Der Browser blendet den Beginn über 1,25 s ein und wiederholt den vollständigen AudioBuffer ohne die bisherige Achtsekunden-Grenze der Würfel.

Die erste friedlichere Fassung wurde von Jan für Conquest verworfen, soll aber für andere Anwendungen erhalten bleiben. Beide ursprünglichen OGGs sind byteidentisch unter `static/audio/musik/` abgelegt, mit Katalog und README. Originalpartituren und gemeinsames Instrumentmaterial liegen unter `docs/audio/musik-quellen/`; ihr reproduzierbarer Bau bleibt in `deploy/build_guesstimate_melodies.py` erhalten. Keine automatische Zuordnung zu einem anderen Spiel.

## Bedienung

In der Lobby steht „Ton & Musik“ direkt in den Spieleinstellungen. Dort werden Regulär, Fantasy oder Aus gewählt. Im Spiel gibt es diese Titelauswahl nicht; die Lobby-Voreinstellung wird übernommen. Genau zwei Lautstärkeregler bleiben: Geräusche und Musik. Geräusche regelt auch die kurze Tavernenszene; deren akzeptiertes Mischverhältnis bleibt als fester Faktor0,36 vor dem gemeinsamen Effektregler erhalten. Musik und Lautstärke bleiben persönliche Browser-Einstellungen, unabhängig vom pro Partie festgelegten Geräuschset.

Beim frischen Betreten der Lobby bleibt die Hintergrundmusik still, auch bei gespeicherter Auswahl. Erst ein ausdrücklicher Klick auf Regulär/Fantasy (auch auf den bereits voreingestellten Titel) oder eine Änderung des Musikreglers startet die Musik dort. Änderungen an Geräuschen, Farbe oder sonstigen Spieleinstellungen starten keine Musik. Beim Neuladen derselben Lobby wird eine zuvor ausdrücklich gestartete Musik wieder aufgenommen; eine unangetastete Lobby bleibt auch nach Neuladen still. Bei neuem Betreten wird diese Vorschauabsicht zurückgesetzt. Im Spiel wird die voreingestellte Musik angefordert, gegebenenfalls nach dem browserseitig erforderlichen ersten Klick. „Aus“, Null und Stummschaltung werden beachtet.

Beide Lautstärkeregler haben Einer-Schritte und eine Prozentanzeige. Die Verstärkung ist das Quadrat der Reglerposition:10Prozent ergeben0,01,20Prozent0,04. Standardpositionen:Geräusche40,Musik32Prozent. Die bestehende einmalige Absenkung alter linearer Effektpegel bleibt erhalten; Kennung curveVersion=2 verhindert Wiederholungen. Der ehemalige zusätzliche Raumstimmen-Regler und seine getrennte Einstellung entfallen ausdrücklich nach Jans Korrektur. Akzeptierte Geräuschdateien wurden nicht neu gemastert.

## Herstellung und Herkunft

`deploy/build_conquest_music.py` enthält die neuen Noten und Arrangements. MIDI-Partituren V2 liegen in `music-sources/`, die gemeinsame GeneralUser-GS-Instrumentquelle samt Lizenz in `docs/audio/musik-quellen/`. FluidSynth 2.6.3 rendert GeneralUser GS 2.0.3; Filterung und −20-LUFS-Zielpegel mit −7,2-dBTP-Grenze erfolgen mit FFmpeg. Diese Werkzeuge sind ausschließlich für den Audiobau nötig. Laufzeitlieferung: zwei OGG-Dateien, zusammen rund 4,2 MB, keine zusätzliche Server-Abhängigkeit. Leise Regler und alle Geräuschdateien bleiben erhalten.

GeneralUser GS von S. Christian Collins erlaubt gerenderte Musik auch kommerziell; eigene Lizenz, nicht CC0. Exakte Attribution in `static/conquest/audio/CREDITS.md`, exakte Dateidaten in `music-sources.json`. Geräuschquellen bleiben separat in `sources.json`.

## Prüfung

Die vorherige Tonintegration bestand 23 Tonprüfungen und 29 Python-Prüfungen für Lobby, Welten und unabhängige Einstellungen. V2 ersetzt nur Kompositionen, Titel und Quellverweise. Alle 24 aktuellen Tonprüfungen bestanden. Der zusätzliche Prüffall schützt den byteidentischen allgemeinen Altbestand und seine Trennung von der Conquest-Auswahl.

V2 nach Rendering vollständig decodiert, endliche Samples, Spitzen 0,44623/0,44428, RMS 0,07052/0,08005. Dauer 137,14/160 s. Finale Schleifengrenzsprünge nach zusätzlicher Randblende 0,00000866/0,001101. Elf Dateien am laufenden Dienst HTTP 200 und bytegleich; alle 38 Effektdateien hashgleich. Aktuelle Auslieferungs- und Prüfnachweise unter `runtime/conquest-layout-check/war-music-check.json` im Projekt-Hauptordner.

Jan hat die Kriegs-Musik V2 mit „Perfekt!“ abgenommen. Keine zusätzliche eigene subjektive Hörabnahme behauptet. Browser-Sichtprüfung war wegen fehlender nativer Browserverbindung nicht möglich. Danach beauftragte Korrekturen an Lobby-Farbkreisen, Namensschildern und Entwicklerhinweisen sind separat im Projektlog dokumentiert.


## Musik während des Kampfes (02.12.2026)

Auf Jans Freigabe senkt ein unabhängiger Gain-Knoten die Musik während einer abgespielten Kampfszene auf Faktor0,45 (etwa−7dB). Zeitkonstanten:80ms beim Absenken,450ms bei der Rückkehr. Die Musik läuft ohne Neustart weiter; gewählter Reglerwert, Speicherung und Effektpegel werden nicht verändert. Beim Wechsel/Abbruch von Szenen zählt der aktuelle Bestand laufender Kampfschichten, damit das Ende einer ersetzten Szene die Musik nicht vorzeitig anhebt. Stummschalten, Seitenwechsel und Tonsetwechsel geben die Absenkung frei.

Neue gezielte Prüfung für Musikrückkehr, fortlaufende Musikquelle, überlappende Szenen, Regleränderung während des Kampfes und Abbruch erfolgreich; alle25Tonprüfungen erfolgreich. Keine Änderung an akzeptierten Audiodateien.


## Kompakte Lobbydarstellung

Nach Jans Gestaltungskorrektur liegt die Musiksteuerung in einer einzelnen Einstellungsspalte. Die gemeinsame Audiokomponente übernimmt dort die dunkelblauen Flächen und grünen Auswahlmarkierungen der Lobby. Titelwahl und genau zwei Lautstärkeregler bleiben sofort bedienbar; das zuvor beschriebene Startverhalten bleibt unverändert. Kein großer brauner Tonblock mehr.
