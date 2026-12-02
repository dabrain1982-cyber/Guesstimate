# Conquest - Geräusche

Stand: 02.12.2026, gemeinsamer Lobbyklang überarbeitet; drei unabhängige Tonsets. Aktive Offline-1.5, bestehender Dienst auf Port 8784.

## Verbindliche Richtung

Jan: Warcraft-artig – tiefe, raue Oger; kurze, wuchtige Kämpfe; erdige Geräusche. Die dritte Fassung gefällt besser. Aktueller Auftrag: quietschende Tavernentür ersetzen, Lobbyeintritt entsprechend anpassen; mehrere teilweise deutlich kürzere Schlachten; helles Kiesreiben beim Nachrücken gröber und dumpfer.

## Aktueller Ablauf

| Anlass | Klang und Zeitpunkt |
|---|---|
| Lobby betreten | Weiche hängende Glocke und leises Türholz (2 s); echte gedämpfte Kneipenstimmen beginnen 0,4 s später und dauern 2 s. Gesamte Folge einmalig 2,4 s, bei allen Tonsets gleich |
| Taverne | Zwei Sekunden realer Kneipenstimmen, Ausschnitt 13,5–15,5 s; Originaltempo/-tonhöhe, Raumrumpeln mit Hochpass bei 180 Hz reduziert, weicher Beginn/Schluss. Keine Schleife |
| Ogerruf | Zwei kurze gutturale Kreaturenrufe, 1,30 / 1,26 s |
| Wolfsrudel | Pfoten und mehrere versetzte raue Knurrlaute, 2,30 s |
| Kampf | Sechs wechselnde Szenen: 2,65 / 0,70 / 1,05 / 2,65 / 1,45 / 1,90 s. Unterschiedliche Waffen-/Schildkontakte, kurze Kreaturenrufe und Schritte. Erst nach dice-settled |
| Spielstart | Räder, Rudel, kurzer Ogerruf; 4,35 s |
| Oger-Nachrücken | Vier getrennte Links-/Rechts-Schritte mit kurzen stillen Pausen, deutlich leiser; 2,25 s |
| Wolfsreiter-Nachrücken ab 5 | Rudel mit dumpferen Begleitschritten; 2,65 s |
| Katapult-Nachrücken ab 10 | Holzräder im Schlamm mit dumpferen Begleitschritten; 2,65 s |
| Holzräder, Würfel, Karten, Aufstellen und Holzschalter | Bestehende Dateien/Spielereignisse beibehalten |

Hörprobe: http://127.0.0.1:8784/static/conquest/audio/hoerprobe.html. Jeder Klick auf „Kurze Schlacht“ wechselt die Variante; Anzeige mit Nummer und Länge. Alle Hörproben verwenden denselben Baustein wie Lobby/Spiel; keine Spielstandsänderung.

## Bearbeitung der vierten Fassung

Das abgelehnte quietschende Scharnier von Ixwolf wurde vollständig ersetzt. Neues Material: Rudmer_Rotteveel, Wood Creak Single V3, Freesound 502511, CC0. Holzbiegen als Foley für die alte Tür, Geschwindigkeit 0,74, Tiefpass vierter Ordnung bei 850 Hz. Die vorhandene mitbewegte Glocke bleibt erhalten. Der Lobbyeintritt bezieht denselben Tür-Cue automatisch.

Vier neue eigenständige Kampfmischungen mit zwei bis fünf unterschiedlich gesetzten Waffenkontakten, Holz-/Metallschild, kurzem Anstrengungsruf und Schritten. Vollständige Ausblendungen; keine unvermittelten Ausschnitte der langen Szene. Die beiden bisherigen Kämpfe bleiben unverändert und werden mit den kurzen Varianten abgewechselt.

Begleitschritte aller drei Nachrücktypen: Geschwindigkeit 0,84 statt 0,93, Tiefpass vierter Ordnung bei 1.400 Hz, mehr Körper bei 85–380 Hz. Zielpegel der neuen Nachrückszenen 0,115 RMS vor dem Limiter. Gemessene Abnahme des Hochtonanteils oberhalb 2,5 kHz gegenüber den Vorgängern: Oger 28,34 dB, Wolfsreiter 14,89 dB, Katapult 6,01 dB. Gesamter RMS bei Oger praktisch gleich (+0,19 dB), Wolfsreiter −1,62 dB, Katapult −1,70 dB. Dies beschreibt Messwerte, keine subjektive Hörabnahme.

## Oger-Nachrücken V5 – 02.12.2026

Jans Nachkorrektur: Einzelschritte waren zu undeutlich und insgesamt zu laut. Die Ogerfolge enthält jetzt vier getrennte Tritte bei 0,06 / 0,64 / 1,22 / 1,80 s. Kurze Ausschnitte der bestehenden CC0-Aufnahmen step_l2/step_r2, Geschwindigkeit 0,88, Bandbegrenzung 65–2600 Hz und schnell abklingende Nachgeräusche. Keine überlagerten Läufer. Die dumpfen Begleitschritte von Wolfsreitern und Katapulten bleiben unverändert.

Fertige OGG-Datei: 2,25 s, RMS 0,03616 statt 0,11134, damit 9,77 dB weniger als V4; Peak 0,55378. Drei geprüfte Zwischenpausen sind still, alle Samples endlich. Die Browserwiedergabe erhält diesen niedrigeren Masterpegel. 15 andere Szenendateien byteidentisch erhalten. Die unreferenzierte alte Ogerdatei V4 entfernt; Ausgangsaufnahmen bleiben vorhanden. Der Generator prüft vorhandene Fassungen anhand ihrer Prüfsummen und erhält sie unverändert.

11 Tonprüfungen erfolgreich. Neuer Ton, gemeinsame Cue-Zuordnung und Hörprobe vom bestehenden Dienst 8784 mit HTTP 200 und identischen SHA256 abgerufen. Akustische Abnahme durch Jan steht aus; keine eigene Hörprüfung behauptet.

## Technische Einbindung

cues.js: lokale Dateien, Pegel und sechs BATTLE_VARIANTS mit Dauer. Vollständig gemasterte Szenen bleiben im Browser in ihrer Abmischung erhalten. sound.js: gemeinsames Tonsystem, getrennte Regler Effekte/Taverne; keine Tavernenschleife oder Hintergrundtimer. Variantenwechsel wird an die Hörprobe gemeldet.

scene-sound.js: einmalige lobby-entry-Folge beim tatsächlichen Eintritt; kein erneuter Eintrittsklang bei Reload. Weitere Entsperrungen, Tabwechsel oder Regleränderungen starten keine Taverne. Verdeckte/verlassene Seiten stoppen die Quellen. Kein Nachholen alter Ereignisse. Spielstart einmalig je Partie-ID/started_at.

Schnelle Folgeangriffe/-bewegungen ersetzen ihre vorige Szene mit kurzer Ausblendung, ohne Würfel/Karten abzubrechen. Keine neue Kampf- oder Regellogik.

## Quellen und Dateien

sources.json enthält alle Datei-Prüfsummen, Zeiten, Bearbeitungen und ursprünglichen Quellen pro Szene; CREDITS.md die lesbare Übersicht. Ausgangsaufnahmen unter docs/conquest-sturmreiche-60/audio-sources/. deploy/build_conquest_audio.py erzeugt die Szenen. Nur der Audiobau benötigt numpy/scipy/soundfile/imageio-ffmpeg aus D:\Guesstimate\.deps\audio-v2; keine neuen Server-Abhängigkeiten.

Acht neue V4-Szenen: Tür, drei Nachrücktypen, vier kurze Kämpfe. Vier vollständig ersetzte Szenendateien entfernt. Acht nicht betroffene Szenen bleiben byteidentisch: zwei Ogerrufe, Taverne, Rudel, Spielstart, Räder und zwei bisherige Kämpfe. Rohaufnahmen bleiben für den reproduzierbaren Audiobau vorhanden.

## Geprüfter Stand

147 JavaScript-Prüfungen erfolgreich (gesamter Conquest-Tisch plus gemeinsame Lobby). Neue Prüfung: sechs unterschiedliche, korrekt dokumentierte Kampfdateien, vier unter 2 s, zwei höchstens 1,05 s; Zyklus nach sechs Varianten, kein Anhäufen aktiver Kämpfe, Caching bleibt wirksam. Vorhandene Prüfungen für Taverne, Lobbyfolge, Würfel, Stummschaltung, Szenenwechsel und dice-settled bestehen.

Alle 16 fertigen Szenen vollständig decodiert: endliche Samples, keine Übersteuerung, definierte Länge und gültige SHA256. Der aktive Dienst liefert alle acht neuen Dateien mit audio/ogg und identischen SHA256 aus. Direkte Browserprüfung weiterhin durch fehlende lokale Browserverbindung blockiert. Keine behauptete Hör-/UI-Abnahme der vierten Fassung.

Keine menschlichen Spielaktionen, keine neue Webinstanz, kein Neustart, keine Liveschaltung. Dienst 8784 und bestehende Partie bleiben erhalten.


## 02.12.2026 - Vorgemerktes Konzept für Varianten und Lobby

Jan möchte nach der Fantasyfassung Originalfiguren, passende Original-Geräusche und Lobby-Auswahl testen. Klassischer Krieg: Musketen, Pferde und Kanonen. Für die vorhandenen Spielchips zusätzlich neutrale kurze Kunststoff-Klicks beim Bewegen/Aufstellen. Fantasy behält Oger/Wölfe/Katapulte.

Letzte Präzisierung ausdrücklich „zunächst mal als Gedanke“: Spielkarte, Figurensatz und Tonset unabhängig in der Lobby wählbar, damit eigene Kombinationen möglich sind. Tonwahl somit nicht fest aus Karte oder Figuren ableiten. Vorhandenes Tonsystem und vorhandene Lobby erweitern; Würfel-/Kartenanschlüsse und Regler wiederverwenden. Diese drei wählbaren Klangrichtungen und die klassische/chipbasierte Tonproduktion sind noch nicht umgesetzt. Jan testet die Varianten anschließend nacheinander.


## 02.12.2026 - Oger V5 abgenommen, unabhängige Tonsets umgesetzt

Jan hat das Oger-Nachrücken V5 mit „gut!“ abgenommen. Anschließend hat „Ok, weiter!“ die Fortsetzung mit Originalfiguren, klassischen Geräuschen, Chip-Klicks und unabhängigen Lobby-Auswahlen freigegeben. Der oben vorgemerkte Stand „nur Konzept“ ist damit überholt.

Drei Tonsets im vorhandenen Tonsystem: Fantasy unverändert; Klassischer Krieg mit echten Musketen-/Kanonenaufnahmen, Pferdegalopp, Fußtruppen und Geschützrädern; Spielchips mit neutralen Kunststoffkontakten. Die 14 neuen fertigen Szenen werden lokal ausgeliefert. Die Hörprobe hat denselben Umschalter und verwendet dieselbe Cue-Zuordnung wie das Spiel. Quellen und Zeiten stehen in CREDITS.md/sources.json. Gemeinsame Würfel-, Karten-, Tür- und Tavernengeräusche sowie Stummschaltung und Lautstärkeregler bleiben erhalten.

Karte, Figurensatz und Tonset sind unabhängig im vorhandenen Lobbyformular wählbar. Autosave, Host-Rechte, Mitspieleraktualisierung und Start verwenden die vorhandenen Abläufe. Einstellungen gelten pro Partie, nicht global im Browser. Der gewählte Satz wird beim Start im Spielstand festgehalten; ein späterer Lobbywert kann ihn nicht überschreiben. Alte Partien ohne neue Auswahl bleiben beim bisherigen Tonset. Der Wechsel in der Hörprobe beendet laufende/noch ladende Geräusche und verändert keine Partie oder Lautstärkeeinstellung.


## 02.12.2026 - Klassisches Set abgenommen; neuer gemeinsamer Lobbyklang

Jan hat Originalwelt + Originalfiguren + Klassischer Krieg samt Geräuschen und Animationen für die erste Live-Fassung abgenommen. Noch keine Liveschaltung beauftragt.

Gemeinsame Lobby überarbeitet: old-door-bell-v5.ogg (weiche hängende Glocke/leises Türholz,2s) und tavern-entry-v4.ogg (reale Kneipenstimmen,2s,Originaltempo/-tonhöhe). Quelle wjb_88, Freesound828867, CC0; die Animations-Stimmenquelle wird nicht mehr verwendet. Lobbyfolge weiterhin2,4s, bei jedem Tonset gleich. Tür10,15dB und Taverne4,39dB niedrigerer RMS als zuvor; weiche Ränder und Spitzen unter0,35.14 Tonprüfungen und HTTP-/Hashprüfung bestanden; alle28 anderen fertigen Szenen unverändert. Kein Neustart nötig. Nutzer-Hörabnahme dieser Lobbyfassung offen.


## 02.12.2026 - Rumpeln im gemeinsamen Lobbyton reduziert

Nach Jans Kritik ersetzen old-door-bell-v6.ogg und tavern-entry-v5.ogg die vorigen beiden Lobbyfassungen. Der Holzanschlag entfällt vollständig. Holzbewegung in Originalgeschwindigkeit, 350–1200 Hz und stark reduzierter Mischpegel; Glocke ab 350 Hz, gesamter Türklang zusätzlich Hochpass vierter Ordnung bei 250 Hz. Die echten Kneipenstimmen behalten Ausschnitt, Tempo, Tonhöhe und Länge; zusätzlicher Hochpass vierter Ordnung bei 180 Hz entfernt tiefe Raumanteile.

Gemessen nach OGG-Decodierung: Tür RMS 0,05337, Peak 0,32501, Bassleistung unter 180 Hz um 25,80 dB reduziert; Taverne RMS 0,05327, Peak 0,29893, Bassleistung unter 140 Hz um 15,86 dB reduziert. Beide Szenen exakt 2 s, gemeinsame Folge unverändert 2,4 s. Alle 38 vorhandenen Audiodateien vor dem gezielten Entfernen der zwei Altdateien hashgleich; damit alle übrigen fertigen Szenen unverändert. Neue Dateien, cues.js und Hörprobe vom bestehenden Dienst 8784 HTTP 200/hashgleich. Nutzer-Hörabnahme offen; keine subjektive akustische Abnahme durch die automatischen Messungen.


## 02.12.2026 - Nutzerabnahme des gemeinsamen Lobbyklangs

Jan bestätigt: „Ja, jetzt passt das Lobbygeräusch.“ old-door-bell-v6.ogg und tavern-entry-v5.ogg sind für den gemeinsamen Lobbyeintritt abgenommen. Diese Bestätigung erledigt die zuvor offene Hörabnahme der Rumpelkorrektur.


## 02.12.2026 - Musik und Lautstärke

Zwei vollständige Hintergrundstücke sind im vorhandenen Tonsystem ergänzt. „Ton & Musik“ bietet Regulär/Fantasy/Aus und einen eigenen Regler; der kurze Tavernenton bleibt unter „Raumstimmen“. Alle Pegel sind leiser und im unteren Bereich feiner. Ablauf, Quellen und abgeschlossene Prüfungen stehen in [MUSIK.md](MUSIK.md). Akzeptierte Effektdateien bleiben byteidentisch. Musik-/Layoutabnahme durch Jan steht aus.
