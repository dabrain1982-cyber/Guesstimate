# Conquest: Oger-Miniatur und Armee-Stückelung

Stand: 02.12.2026. Aktive Offline-1.5, bestehender Dienst auf Port 8784.

Jan hat die 54-Länder-Karte einschließlich der zehn Durchgangszeichen abgenommen. Der nächste beauftragte Meilenstein ist ein echter 3D-Oger auf diesem Brett. Jan hat den ersten Entwurf als zu niedlich, zu klein und zu wenig wie eine echte Brettfigur abgelehnt. Die unten beschriebene Überarbeitung ist noch nicht vom Nutzer abgenommen.

## Verbindliche Stückelung

- Oger = 1 Truppe.
- Wolfsreiter = 5 Truppen.
- Katapult = 10 Truppen (vom Nutzer ausdrücklich bestätigt).
- 7 Truppen = 1 Wolfsreiter + 2 Oger; 17 = 1 Katapult + 1 Wolfsreiter + 2 Oger.

Für die aktuelle 54er-Welt ersetzen kombinierte Figuren die bisherige Einzelfigur nach Größenstufe. Vorhandene Kartenzeichen, Kampfergebnisse und Regeln ändern sich dadurch nicht. Die älteren Welten bleiben bei ihrer bisherigen Darstellung.

## Eingebaut

Der Oger ist ein räumliches Modell aus gemeinsamer, wiederverwendeter Geometrie: ockergrüne Haut, Hauer, Haarknoten, Holzkeule, Lederweste, Stiefel und bronzene Schulterplatten nach der vorhandenen ogre.png. Zwei zusammengefasste farbige Meshes pro Modell; keine neue Three.js-Kopie. Armeen nutzen Sockel in Spielerfarbe und eine zusätzliche Gesamtzahl. Verstärkung, Verluste und Besitzerwechsel aktualisieren die Stückelung. Klickflächen umfassen die ganze Figurengruppe. Bei null Truppen keine Phantomfigur.

Wolfsreiter und Katapult verwenden bis zu ihrem eigenen Modellschritt weiterhin die vorhandenen transparenten Bilder auf den gleichen Sockeln. Sie sind noch keine vollmodellierten 3D-Figuren. Bestehende Bewegungsereignisse bewegen die gesamte passende Figurengruppe; ausgearbeitete Lauf-/Kampfanimationen sind weiterhin offen.

Die feste Brettprojektion ist um sichtbare Modellhöhe erweitert. Die Bodenpunkte, Bilddatei und Bildposition im Rahmen bleiben identisch. Nordwacht, Schwarzschmiede und Glutkessel erhalten zusätzliche Figurenstandpunkte innerhalb ihrer Länder, damit Köpfe und Keulen nicht hinter Rahmen oder Schildern verschwinden. Vorhandene Routen erhalten nur den kurzen Weg vom alten zum neuen Standpunkt; Nachbarschaften und Übergänge bleiben gleich. Nordwachts Schild und die drei Regionsschilder Frostlande/Ogerbruch/Kronhöhen sind für freie Sicht versetzt.

## Sichtprüfung und Nachweise

- Laufende Partie 14: 54 Figuren-Klickflächen, Oger und Vierergruppen sichtbar; Dunstfurt zeigt bei 7 Truppen einen Wolfsreiter und zwei Oger.
- Nord- und Südküste, Regionsnamen sowie die Wegezeichen nach den Positionskorrekturen sichtbar geprüft. Keine Browserfehler. Keine menschliche Spielaktion durch den Agenten.
- Drehbare Detailansicht: http://127.0.0.1:8784/static/conquest/figuren.html. Derselbe Figurenbaustein; Vorder-/Rückseite, Stärke 7/17 und Farbwechsel geprüft. Diese Ansicht verändert keine Partie.
- 18 Python-Karten-/Botprüfungen erfolgreich. JavaScript-Gesamtlauf 130/130 erfolgreich; abschließende zusätzliche Prüfung für die drei Figurenstandpunkte und ihre Pfeilenden separat ausgeführt.
- Regressionen decken Wert-Erhaltung für 0–1000 Truppen, Umtausch in beiden Richtungen, Nullstand, Besitzerfarben, geteilte 3D-Geometrie, begrenzte Formation und identische Bodenprojektion an allen 54 Ländern ab.
- Bild-SHA256 unverändert: 03c792d20dfcc7d1b40a5e262d0ee53c8592a9d1a60fca718bf321ee3c0c0a4d.

## Quellen und nächster Schritt

Gemeinsame Modelle/Armeen: static/conquest/miniatures/{ogre-model,army-composition,army-miniatures}.js. Detailansicht: static/conquest/figuren.html und miniatures/figure-review.js. Einbindung in bestehende territories.js, piece-motion.js, territory-model.js, window-projection.js, scene.js und style.css. Generator build_conquest_sturmreiche_54.py enthält die Darstellungseinstellung und Standpunkte.

Nächster Gestaltungsschritt nach Beurteilung des Ogers: räumlicher Wolfsreiter und Katapult anhand ihrer bestehenden Vorlagen. Danach ausgearbeitete Bewegung/Kampf und Balance-/Mehrpersonentests. Die aktuelle Kartenabnahme ist keine Balanceabnahme. Dienst und Partie bleiben geöffnet; keine Liveschaltung, keine weitere Webinstanz.

## Überarbeitung nach der Ablehnung am 02.12.2026

Oger im Spiel rund 30 Prozent höher, breiterer Oberkörper, durchgehende kräftige Arme, kantiger Kiefer, kleine tiefer liegende Augen und schwere Brauen. Keine breite Zahnreihe mehr. Eckige Bronze-Schulterplatten, spitzere Fellstücke, gedeckte Haut-/Lederfarben und feine raue Oberfläche statt glattem Kunststoff. Metall und Haut bleiben zwei gemeinsam genutzte Meshes.

Größere dunkle Stein-/Metallsockel mit schmalem farbigen Besitzerring; Formation mit mehr Abstand und hinter der Gesamtzahl. Richtungslicht und Gegenlicht zeigen das Volumen. Die Karte hat erstmals eine transparente Schattenfläche knapp über dem unveränderten Bild, sodass echte Figuren-Schlagschatten auf dem Brett sichtbar sind. Schatten werden bei veränderten Truppen, geladenen Bildfiguren und Bewegung erneuert; normale ruhende Aktualisierungen berechnen sie nicht neu. Klassische Welten behalten ihre frühere Beleuchtung.

Fünf nördliche Stellplätze innerhalb derselben Länder angepasst: Sturmklippe, Frostgrat, Nordwacht, Eiskrone und Winterfeste. Länderflächen, Bild und Spielverbindungen unverändert. Namensschilder folgen den Stellplätzen; Sturmklippe/Winterfeste stehen seitlich, damit die nächste Figurenreihe sie nicht verdeckt. Die kurzen Wege zwischen geografischem Anker und Figurenstandpunkt bleiben vollständig im jeweiligen Land.

Prüfungen: 133/133 JavaScript-Prüfungen im Gesamtlauf; nach letzter Schildverschiebung die elf Figuren-/Projektionsprüfungen nochmals erfolgreich. 23/23 Python-Prüfungen für beide Sturmreiche-Karten, Weltverwaltung und Bots mit den bestehenden Projektabhängigkeiten bestanden. Neue Regressionen prüfen die unveränderte Kartenfläche mit Schattenempfang sowie alle nördlichen Modellpunkte bei 1/4/9/17 Truppen auf Abstand zum oberen Rahmen. Bild-SHA256 weiterhin unverändert. Vorder- und Rückseite sowie die laufende Partie sichtbar geprüft. Keine Spielaktionen im Namen des Menschen ausgeführt.

Wolfsreiter und Katapult sind weiterhin die vorhandenen Bildfiguren auf gemeinsamen Sockeln. Ihr vollständiger 3D-Modellschritt bleibt offen. Dienst 8784, Partie 14 und drehbare Figurenansicht bleiben verfügbar.


## 02.12.2026 – Standpunkte und Beschriftung der gefüllten Karte

Nach Jans Lesbarkeitskritik wurden innerhalb derselben Länder neue Standpunkte für Frostgrat [490,130], Silberhang [585,170], Moosfeste [600,260] und Mammutgrund [1395,190] gesetzt. Werte, Modelle und Formationen bleiben gleich. Die kleine Küstenkorrektur, deutlichere Anlandung und das gemeinsame Beschriftungssystem sind in KARTE-54.md dokumentiert. Namen und Reisezeichen werden auf einer transparenten Ebene über den Modellen gezeichnet; die Projektion des Bretts bleibt exakt erhalten. Alle 18 betroffenen Karten-/Figurenprüfungen nach dem Abschluss erfolgreich. Direkte Browserabnahme mangels Verbindung noch offen.


## 02.12.2026 - Vorrang der Figuren vor der Kartenbeschriftung

Die vorige stets über Modellen gezeichnete Beschriftung ist nach Jans Ablehnung ersetzt. Schilder liegen auf der Kartenebene mit aktivierter Tiefenprüfung; Figuren bleiben davor sichtbar. Tatsächliche Einzelmodelle und Zähler werden für freie Anfangsplätze projiziert. Alle Kontinentschilder haben gleiche Priorität und ihre volle Kontinentfarbe. Plätze bleiben während der Partie stabil und lassen sich lokal über „Beschriftung“ verschieben/speichern/exportieren.

Aktuelle Standpunkte: Frostgrat [620,125], Silberhang [390,165], Moosfeste [570,260], Rudelhort [1288,345], Mammutgrund [1395,190]. Silberhang wurde zusätzlich als Land vergrößert; siehe KARTE-54.md. Werte, Figurenmodelle und Formationen unverändert. 153 JavaScript- und 23 Python-Prüfungen bestanden. Direkte aktuelle Browser-Sichtprüfung weiterhin offen.


## 02.12.2026 - Originalfiguren und freie Figurenwahl

Nach „Ok, weiter!“ räumliche Modelle für Musketier, Reiter und Kanone anhand der vorhandenen eigenen Kartenbilder unter ui/cards/classic ergänzt. Marineblaue Uniformen, helle Hosen/Kreuzgurte, Dreispitz/Muskete, Pferd/Reiter und Messinggeschütz mit hölzerner Lafette. Keine neue Fremdvorlage. Je zwei gemeinsam genutzte Meshes pro Modell; dieselben Sockel, Formationen, Truppenzähler, Bewegung und 1/5/10-Stückelung wie bei Fantasy. Alle drei Modelle sind auch rückseitig ausgearbeitet und werfen/empfangen Schatten. Eine Prüfung der Modellgeometrie aus zwei Blickrichtungen ersetzt keine Browserabnahme.

Die vorhandene Figurenansicht zeigt beide Figurensätze mit derselben Factory. Originalfiguren und Fantasyfiguren lassen sich unabhängig von der Karte in der Lobby wählen; „Spielchips“ verwendet die vorhandenen Chips. Die akzeptierten Kartenstandpunkte und Namensplaketten bleiben bestehen. Die Figurendarstellung wird nur für die gewählte Partie aus den vorhandenen Daten abgeleitet; keine neue Weltdatei. Ältere aktive Partien behalten ihre bisherige Darstellung, neue Partien speichern die Auswahl im Spielstand.

Fantasy-Wolfsreiter und Fantasy-Katapult bleiben die vorhandenen Bildfiguren auf Sockeln. Ihr weiterer Modellschritt gehört nicht zur jetzigen Originalfiguren-Erweiterung.


## 02.12.2026 - Nutzerabnahme der klassischen Variante

Jan hat Originalwelt + Originalfiguren + Klassischer Krieg ausdrücklich abgenommen. Geräusche, Figuren und Animationen gefallen für die erste Live-Version. Die vorstehende offene Abnahme der Originalfiguren ist damit erledigt; die aktuelle Lobbyklang-Nachbearbeitung ist separat zu beurteilen.


## 02.12.2026 - Räumlicher Wolfsreiter und Katapult fertiggestellt

Jan beauftragt die noch offenen Arbeiten zusammen mit besseren Bots. Die beiden bisherigen Bildflächen sind jetzt durch vollständige Modelle nach den vorhandenen eigenen Motiven ersetzt: grauer Wolf mit vier Beinen, Krallen, Fellbüscheln, Zähnen, Sattel, Gepäck und grünem gepanzertem Speerreiter; hölzernes Katapult mit vier Speichenrädern, beschlagenem Rahmen, Querstreben, Seilwinde, Wurfarm, Lederschale und Stein. Beide besitzen Seiten und Rückseiten und werfen/empfangen Schatten. Kartenbilder bleiben die vorhandenen Motive.

Neue gemeinsame Quelle static/conquest/miniatures/fantasy-models.js. Je zwei gebackene Meshes mit gemeinsam genutzter Geometrie und Material; jede Instanz unabhängig drehbar. Oger und alle Originalmodelle unverändert. Bestehende Factory, Sockel, Formationen, Truppenzähler, 1/5/10-Werte und Bewegungs-/Kampfanschlüsse wiederverwendet. Keine neue Drei.js- oder Spielfigurenimplementierung. Keine neuen Scharnier-/Gliedmaßenanimationen behauptet.

Wolfsreiter-Modellmaßstab 0,175, Katapult 0,200. Der erste Katapultmaßstab 0,215 hatte bei 17 Truppen zu wenig Abstand zum oberen Rahmen; nur das neue Modell wurde verkleinert. Kartenbild, Figurenstandpunkte, Namensschilder und Routen unverändert. Die rotierbare vorhandene Figurenansicht zeigt die neuen Modelle und kann direkt mit /static/conquest/figuren.html?set=fantasy geöffnet werden.

159 JavaScript-Prüfungen erfolgreich, darunter zehn Figuren-/Projektionsprüfungen: echte Tiefe, Vorder-/Rückseite, keine Bildflächen, endliche Geometrie, geteilte Ressourcen, zwei Meshes, korrekte Truppenwerte und Platz am Kartenrahmen. Modellgeometrie von vorn/hinten separat gerendert und betrachtet. Die direkte Browserprüfung ist wegen weiterhin fehlender nativer Steuerungsverbindung nicht möglich; die Geometrieprüfung ersetzt keine Nutzerabnahme. Neue Modelle/Factory/Vorschau am bestehenden Dienst8784 HTTP200/hashgleich. Gemeinsame Durchsicht und gestalterische Abnahme stehen an.
