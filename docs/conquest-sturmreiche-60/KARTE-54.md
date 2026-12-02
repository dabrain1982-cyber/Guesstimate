# Sturmreiche: neue Aufteilung mit 54 Ländern

Stand: 01.12.2026. Jans jüngste Vorgabe ersetzt die frühere Beibehaltung aller 60 Länder: tatsächlich Länder entfernen und die regelmäßigen Reihen aufbrechen.

Die neue Welt `sturmreiche-54` verwendet die breite Landschaft mit gezielt überarbeiteten Biomefarben, dieselbe Tischkomponente, dieselben Angriffspfeile und dieselben sieben Landschaftsregionen. Keine zweite Spielimplementierung. Die alten 60er-Dateien und gespeicherten Partien behalten ihre eigene Weltkennung.

Entfallen sind Firnpass, Eichenhain, Keulenhain, Torfhain, Kornmark und Funkenpass. Die übrigen Festlandgebiete sind innerhalb der bestehenden Landschaftsgrenzen neu aufgeteilt. Die versetzten Standorte erzeugen unterschiedlich große, schräge, längliche und keilförmige Länder. Die verbundenen nördlichen Inseln und die übrigen ungleich großen Inseln bleiben erhalten.

| Region | Länder |
|---|---:|
| Frostlande | 9 |
| Ogerbruch | 10 |
| Nebelmoore | 7 |
| Kronhöhen | 9 |
| Wolfsteppe | 6 |
| Aschenlande | 7 |
| Sturminseln | 6 |

92 Verbindungen: 84 Landwege einschließlich der zehn benannten Übergänge, acht Seewege. 36 vollständig gesperrte Grenzpaare. Jede Region und die ganze Welt sind zusammenhängend; das Entfernen eines einzelnen Landes trennt den Weltgraphen nicht. Beide gemalten Flussbrücken und alle zehn benannten Verbindungen bleiben erhalten. Die Moor-Seeroute ist an das neue Küstenland Nebelmoor angepasst.

54 Gebietskarten mit 18 Symbolen je Typ plus zwei Joker. Starttruppen, Missionen, Regionsboni und alle sonstigen Regeln bleiben wie in der bisherigen 60er-Fassung. Diese Änderung ist eine Kartenüberarbeitung, keine neue Balanceabnahme.

Erzeugung: `python deploy/build_conquest_sturmreiche_54.py`. Dieser Generator verwendet die vorhandenen Geometriefunktionen, die alten Regionsflächen sowie `build_world`, `artwork_projector` und `apply_artwork_layout` des vorhandenen Compilers. Er schreibt ausschließlich `static/conquest/worlds/sturmreiche-54.json`; das überarbeitete Hintergrundbild liegt separat unter `static/conquest/maps/sturmreiche-54-biomes.png`.

Prüfungen: sämtliche 92 Routen geometrisch geprüft; keine Landroute außerhalb ihrer beiden Länder, keine Seeroute durch fremdes Land. Alle offenen/gesperrten Verbindungen in beiden Richtungen mit echter Angriffs- und Verschiebelogik geprüft. Aufstellung für zwei bis sechs Spieler und getrenntes Laden der 54er-/60er-Welt geprüft. Vorhandener JavaScript-Gesamtlauf 122/122 sowie neue Prüfung für 54 Marker, Routenrichtung und durchgehende Pfeile erfolgreich. Regionsschilder nach Sichtprüfung entzerrt.

Die bisherige Partie 13 wurde weder umgewandelt noch beendet. Für die neue Länderzahl wird regulär eine neue Partie über die vorhandene Lobby angelegt.

Sichtprüfung im laufenden Dienst: neue Partie14 über normale Lobby mit zwei Offlinebots gestartet. Alle54 Marker und neue Grenzen sichtbar, Computer Blau setzt regulär Starttruppen; Stormseed ist in der Startaufstellung am Zug. Keine Browserfehler. Nutzerfenster zeigt http://127.0.0.1:8784/karten/welteroberung/14.

## Nachbesserung: Seewege, gemalte Grenzen und Biomefarben

Krummriff landet in Nebelmoor, Windfeste jetzt in Dornwald statt Küstenhain. Sturmklippe/Frostgrat bleibt verbunden; Frostgrats Südgrenze verläuft waagrechter und erreicht die Westküste weiter südlich. Der Seeweg landet auf diesem Küstenabschnitt.

Die Festlandflächen, Grenzlinien, Marker und Landrouten erhalten dieselbe stetige Verformung. Breite und örtliche Biegungen um Baumkronen, die Frosthalle, Wasserfall und Siedlungen ersetzen starre Geraden. Küsten und gemalte Flussbrücken bleiben fest. Pässe am Aschenrand folgen der unten beschriebenen Geländekorrektur. Zusammenhängende Grenzpfade vermeiden neu beginnende Wellen an alten Dreiecksunterteilungen.

Die bestehende Kartenkomponente zeichnet Sperrgrenzen kräftig dunkel/rostfarben mit hellen Querstrichen. Auch gesperrte Abschnitte einer Grenze mit Pass oder Brücke sind markiert; nur am tatsächlichen Übergang bleibt eine Öffnung. Gewöhnliche Grenzen bleiben deutlich feiner. Ogerbruch ist im Bild dunkelgrün, die Nebelmoore blaugrau; Kronhöhen bleibt hellgrün. Die Regionsfarbwerte sind entsprechend angepasst. Keine Änderung der Länderzahl oder gespeicherter Armeen.

Prüfungen nach dieser Nachbesserung: 18 Python-Karten-/Botprüfungen, 123 JavaScript-Prüfungen und alle 92 geometrischen Routenprüfungen erfolgreich. Neue Seeziele und unveränderte alte 60er-Karte ausdrücklich geprüft. In der laufenden Partie14 nach Neuladen alle54 Marker, drei getrennte Biomefarben, geänderte Seewege und kräftige Sperrgrenzen sichtbar; keine Browserfehler. Keine menschliche Platzierung oder Attacke ausgeführt. Der bestehende Dienst8784 läuft weiter, kein Neustart erforderlich.

## Geländekorrektur und gemalter Grenzstil

Jans anschließende Sichtprüfung bemängelte die abweichende Grenze oberhalb Glutgrats und am Fluss zwischen Dunstfurt und Weizenau. Beide Abschnitte folgen jetzt einer gezielt nach der Illustration erfassten Kontur: dem Flusslauf und dem Übergang von Wiese/Steppe zum Aschengestein. Die stetige lokale Abbildung wird gemeinsam auf Länderflächen, Grenzpfade, Sperren, Marker und Routen angewendet; der Nachbarschaftsgraph bleibt gleich. B1/B2/B3 liegen weiter auf den gemalten Brücken bzw. der Furt; ihre Endpositionen werden genau auf die gemeinsame Grenze abgeglichen. Dunstfurts Marker liegt mit [819.58797,754.22125] weiter südlich im eigenen Moorgebiet.

Normale Grenzen sind kräftiger und in warmem Pigment mit feiner Pinselstruktur, Schatten und heller Oberkante gemalt. Die Sperrmarkierungen nutzen dieselbe Zeichenfunktion mit stärkerer dunkler Holzkante und leicht unregelmäßigen Querstrichen. Bestehende Grundkomponente weiterverwendet.

Seeweg S9 Schiffbruch/Glutkessel nach oben verlegt, tiefster Wegpunkt y=990 statt1005.86847. Die Namensschilder Schwarzschmiede und Glutkessel stehen oberhalb ihrer Marker, damit sie den Seeweg nicht verdecken. Bilddatei, Bildposition, Kartenformat1536x1024, Tischformat2.17 und Rahmen unverändert.

Erneut18Python-Prüfungen,123JavaScript-Prüfungen und alle92geometrischen Routenprüfungen bestanden. Sichtprüfung in Partie14: Konturen am Fluss/Aschenrand, südliches Dunstfurt, plastischere Grenzen und vollständige gestrichelte Seeroute oberhalb des Rahmens sichtbar. Keine Browserfehler oder menschliche Spielzüge. Dienst und Nutzerfenster bleiben geöffnet.

## Deutliche Durchgänge und Treppe bei Donnerhort

Alle zehn erlaubten Durchgänge tragen ein größeres dunkles, hell umrandetes Zeichen mit einem Doppelpfeil in Reiserichtung. Die Öffnungen sind auf Radius28 vergrößert. Die vorhandene Grundlinie wurde zuvor auch innerhalb eines geöffneten Sperrabschnitts durchgezogen; jetzt schneidet dieselbe Funktion beide Grenzschichten exakt aus. Geschlossene Länderpaare bekommen keine Öffnung.

D1 Donnerhort/Nebelmoor liegt jetzt an der gemalten Treppe bei Bildpunkt414/681. Die angrenzenden Flächen und die Grenze sind gemeinsam angepasst, sodass die bestehende Verbindung zu Nebelmoor erhalten bleibt und Schilfbruch dort keine neue Verbindung bekommt. Die vorige Öffnung weiter links ist geschlossen. Der Reiseweg folgt den Treppenpunkten407/672,414/681,427/698. Die Wege B1/B2 und ihre Zeichen folgen den waagrechten Brückendecks. Alle zehn Übergangspunkte werden abschließend mit ihrer tatsächlichen Grenzlinie abgeglichen, einschließlich einer zuvor etwa1Pixel abweichenden Furt B3. Fährtenfurts Namensschild steht etwas weiter rechts, frei vom Durchgangszeichen.

Prüfungen:18Python-Karten-/Botprüfungen,125JavaScript-Prüfungen und92geometrische Routenprüfungen erfolgreich. Neue Regressionen prüfen das Ausschneiden der gesamten Grenzlinie, unveränderte geschlossene Abschnitte, alle zehn tatsächlichen Grenzpunkte und den Treppenverlauf. Im bestehenden Spiel14 nördliche Pässe, beide Flussbrücken, Treppe und südliche Übergänge sichtbar geprüft; keine Browserfehler. Keine menschliche Platzierung/Attacke durch den Agenten; Dienst und Partie bleiben geöffnet.


## Kartenabnahme und nächster Meilenstein (02.12.2026)

Jan hat die Karte mit den zehn Durchgangszeichen abgenommen. Der anschließende 3D-Oger und die ausdrücklich korrigierte Stückelung 1/5/10 sind in [FIGUREN-3D.md](FIGUREN-3D.md) dokumentiert. Die dort beschriebenen zusätzlichen Figurenstandpunkte und Schildpositionen ändern keine Grenze oder erlaubte Verbindung.


## 02.12.2026 – Lesbarkeit der besetzten Karte

Jans erneute Rückmeldung betrifft die gefüllte Karte: Sturmklippe/Frostgrat sieht wie ein Überflug über Silberhang aus; Ländernamen verdecken Grenzen, besonders Mammutgrund; Kontinentnamen sind zu ähnlich. Diese Änderung ersetzt die bisherige pauschale Schildplatzierung für die 54er-Welt.

Frostgrats westlicher Küstenabschnitt durch eine lokale gemeinsame Verformung der Flächen, Grenzen und Routen erweitert. Küstenpunkte folgen dabei der bestehenden Küstenkontur. Die Frostfahrt verläuft weiter nördlich über [215,54], [285,48], [350,65], [410,72] und erhält ein Hafenzeichen an der tatsächlichen Anlandung. Sie verbindet weiterhin ausschließlich Sturmklippe und Frostgrat. Silberhang und Moosfeste bekommen klar getrennte Figurenstandpunkte; Mammutgrund steht etwas nördlicher, sein Schild frei von der südlichen Sperrgrenze. Kurze Ansätze vom geografischen Anker zum Figurenstandpunkt bleiben vollständig innerhalb des eigenen Landes.

Die bestehende map-texture.js setzt kompakte helle Ländernamen und eigenständige dunkle Kontinentbanner mit Versalien, anderer Schrift und kontrastreichem Bonuszeichen. Der einmalige Layoutschritt verwendet die tatsächlichen Canvas-Schriftbreiten und berücksichtigt sämtliche Grenzen, Schilder, Übergänge, Seewege und den Platz der Figuren. Länder behalten ihre vollständigen Namen, einschließlich Schwarzschmiede. Bei normalen Landverbindungen markieren kleine kontrastreiche Doppelpfeile die Öffnung an der tatsächlichen gemeinsamen Grenze; zehn große Pass-/Brücken-/Dammzeichen bleiben erhalten. Alle acht Seewege tragen je zwei Hafenzeichen. Geschlossene Grenzen bekommen keine Öffnung.

Namen und Reisezeichen liegen auf einer transparenten, exakt gleich projizierten Zeichnungsebene über den 3D-Figuren. Dadurch können große Armeen diese Hinweise nicht mehr verdecken. Gelände, Figuren, Schatten und Kartenprojektion verwenden weiter dieselben Bausteine. Keine zusätzliche Spiel-/Kartenimplementierung; der Hilfscode liegt im bereits vom bestehenden Dienst ausgelieferten Kartenmodul, kein neuer Serverpfad und kein Neustart erforderlich.

Prüfungen: 151 JavaScript-Prüfungen und 23 Python-Regel-/Welt-/Botprüfungen erfolgreich. Nach abschließender Zeichenstil- und Modulzusammenführung nochmals alle 18 betroffenen Karten-/Figuren-/Projektionsprüfungen bestanden. 61 Beschriftungen mit gemessenen Georgia-/Segoe-UI-Breiten sowie 2 Prozent breiteren Schriften geprüft: keine Überlappung mit Grenzen, Durchgängen, Seewegen oder anderen Schildern. Alle 84 erlaubten Landverbindungen haben ein Zeichen auf ihrer gemeinsamen Grenze; sämtliche geschlossenen Paare bleiben geschlossen. 16 Hafenzeichen, darunter die klare Frostgrat-Anlandung. Große Passzeichen bleiben von Truppenzählern frei.

Alle 92 Routen im Abstand von höchstens drei Kartenpixeln geometrisch abgetastet: keine Landroute außerhalb ihrer beiden Länder, keine Seeroute durch ein drittes Land. Vollständiger Nachbarschaftsgraph, Regeln, Gebietskarten und Seeziele identisch zum vorherigen Stand. Hintergrund-SHA256 unverändert: 03c792d20dfcc7d1b40a5e262d0ee53c8592a9d1a60fca718bf321ee3c0c0a4d. Der aktive Dienst8784 liefert die neue Weltdatei mit identischer Prüfsumme. Geschützte Tischmodule verwenden weiterhin den unveränderten vorhandenen Auslieferungsweg.

Direkte Sichtprüfung der gefüllten Browseransicht weiterhin durch fehlende lokale Browserverbindung blockiert. Der zweidimensionale Beschriftungs-/Grenzplan wurde zusätzlich grafisch geprüft; dies ersetzt keine Browser- oder Nutzerabnahme. Keine menschliche Spielaktion, keine neue Partie, keine neue Instanz, kein Neustart und keine Liveschaltung. Bestehende Partie14 weiter unter http://127.0.0.1:8784/karten/welteroberung/14.


## 02.12.2026 - Korrektur: Schrift auf dem Brett und verschiebbare Schilder

Dieser Stand ersetzt die unmittelbar vorige Lösung mit über Figuren gezeichneten Namen. Alle sieben Kontinentschilder besitzen nun vollflächig ihre Kontinentfarbe, gleich große Schrift und gleiche Gewichtung. Aschenlande wird nicht bevorzugt. Namen werden aus den tatsächlichen projizierten Figurenflächen in freien Kartenraum gesetzt; Figuren zeichnen vor der auf dem Brett liegenden Schrift. Die Anfangsplätze bleiben bei Truppenänderungen stabil.

Silberhang und Frostgrat sind wirklich neu unterteilt, ohne die vorige Küstenverformung. Silberhang umfasst 18.301 Bildpixel². Frostfahrt verläuft nördlich an Silberhang vorbei; der unveränderte Spielgraph verbindet Sturmklippe weiterhin mit Frostgrat. Aktuelle Standpunkte und technische Einzelheiten stehen im Projektlog.

„Beschriftung“ öffnet im lokalen Tisch den Editor für alle 54 Länder- und sieben Kontinentschilder: Ziehen, Pfeiltasten (2 Pixel), Umschalt+Pfeiltasten (10 Pixel), Rückgängig, Standard, Exportieren, Fertig. Speicherung pro Karte in diesem Browser; Export als Conquest-Beschriftung.json für spätere Übernahme. Während des Verschiebens sind Spielaktionen über die betreffenden Bedienelemente gesperrt. Enge Länder können weiterhin teilweise von einer Figur verdeckt werden; dafür lassen sich die Plätze gezielt nachstellen. Alle Kontinentschilder sind in der gefüllten Prüfanordnung frei.

153 JavaScript- und 23 Python-Prüfungen bestanden; 92 Routen an 4.469 Punkten ohne fremde Länder. Editor-Dateien und Karte über Dienst8784 hashgleich erreichbar. Direkte Sichtprüfung der aktuellen Partie mangels Browserverbindung offen; kein Neustart und keine Spielaktion. Bitte bestehenden Tisch neu laden: http://127.0.0.1:8784/karten/welteroberung/14.


## 02.12.2026 - Silberfahrt und verbindliche Einzelpositionen

Jans neue Vorgabe ersetzt Sturmklippe/Frostgrat: S6 verbindet jetzt Sturmklippe und Silberhang. Die alte Kante entfällt vollständig aus der54er-Karte, einschließlich Angriff/Nachrücken. Andere Karteneditionen behalten ihre bisherige Verbindung. Seelinie, Hafenzeichen und Spiellogik stimmen überein; kein fremdes Land wird überflogen.

Die konkret beanstandeten Namen haben jetzt feste labelPosition-Werte im Generator: Frostgrat unten/links; Nordwacht und Eiskrone oben/links; Eiswacht rechts; Mammutgrund und Hügelland unter den Einheiten; Silberpfad unten/rechts; Drachenfurt unter Kronhöhen; Bernsteinwacht30 und Knochenmulde5 tiefer. Winterfeste bleibt auf ihrer bisherigen sichtbaren Position. Automatische Suche verschiebt diese Vorgaben nicht zurück; der Editor kann sie weiterhin gezielt ändern. Alte lokale Bearbeitungen der korrigierten Namen werden einmalig durch deren neue Standardrevision ersetzt, andere Positionen bleiben erhalten.

154 JavaScript- und23 Python-Prüfungen sowie nach letzter Feineinstellung17 betroffene Prüfungen erfolgreich.92 Routen/4420 Punkte geometrisch fehlerfrei, Weltdatei hashgleich auf Dienst8784. Direkte Sichtprüfung und Nutzerabnahme der neuen Positionen offen. Bestehende Partie14 neu laden.


## 02.12.2026 - Letzte Ausschnitte: nur nach unten im eigenen Land

Schneehain701.48426/184.78419 und Heulgras1191.97518/300.01315 stehen jeweils10 Kartenpixel unter ihrer vorherigen Position, ohne seitliche Verschiebung. Jans Stopp verwirft ausdrücklich die zwischenzeitliche Platzsuche für Heulgras in einem anderen Land. Beide Schilder bleiben vollständig im jeweiligen Gebiet; Regression mit25 Flächenpunkten und zwei Prozent breiteren Schriftmaßen. Standardrevision2 berücksichtigt die Korrektur im Editor.

Kontinentboni jetzt fette20px-Schrift, weiß auf dunklem Bonusfeld mit heller Kante. Gleiche äußere Schildmaße, Plätze, Werte und Gewichtung aller sieben Kontinente. Acht betroffene Prüfungen erfolgreich, Welt auf8784 hashgleich. Nutzer-Sichtprüfung der endgültigen Plätze noch offen.


## 02.12.2026 - Hochfrost und Heulgras abgenommen

Hochfrost auf [922.20303,195.95868], Heulgras auf [1191.97518,316.01315], jeweils ausschließlich nach unten und vollständig im eigenen Land. Standardrevision 3. Acht betroffene Karten-/Editorprüfungen erfolgreich. Jan hat beide Positionen ausdrücklich abgenommen; keine weiteren Verschiebungen beauftragt.


## 02.12.2026 - Fertige Karten in der Lobby

Auf Jans Wunsch werden ausschließlich Originalwelt und Sturmreiche mit 54 Gebieten zur Auswahl angeboten. Die experimentellen 42er-/60er-Ausgaben sind aus der vorhandenen Lobby-Auswahl entfernt; historische Spielstände bleiben ladbar. Keine Geometrie, Verbindung oder Beschriftung geändert. 16 betroffene Welt-/Lobby-/Darstellungsprüfungen erfolgreich.
