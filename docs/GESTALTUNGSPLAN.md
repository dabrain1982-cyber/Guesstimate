# Offene Gestaltung und Reihenfolge

Stand: 25.10.2026. Grundlage sind die ausdrücklichen Nutzerwünsche zur
Comicgestaltung und die lokale Buttonreferenz „Screenshot 2026-10-24 175332.png“.
Dieses Dokument beauftragt keine Veröffentlichung oder zusätzliche Grafikerzeugung.

## Was als fertig gelten darf

Ein vorhandener oder funktionierender Baustein ist keine abgeschlossene
Comicgestaltung. Die bisherigen Buttons, Phasen-/Zuganweisungen und viele Dialoge
sind funktionaler Bestand mit offener gestalterischer Überarbeitung. Ihre alten
Formen dürfen nicht als fertiger Standard in weitere Spieloberflächen übernommen
werden. Gemeinsame Spielregeln, Schriftgrundlagen, Aktionsfarben und vorhandene
Profilausrüstung bleiben maßgeblich; die neue Formgestaltung wird zentral erarbeitet.

Die kompakte Conquest-Spieleranzeige kann unabhängig davon mit dem vorhandenen
Avatarbestand umgesetzt werden. Sie benötigt weder neue Gewinnerbilder noch eine
Übernahme der älteren Party-Ergebnisdarstellung.

## Nächste Reihenfolge

1. **Kompakte Conquest-Spieleranzeige:** vorhandenes Avatarbild, Name, Armeefarbe,
   Truppen, Länder und Kartenanzahl bei jeder Armee; ein gemeinsamer
   Porträtbaustein. Neue Nutzerpräzisierung: Spielaktionen als kleine Leiste
   unten ohne Kasten und zusätzlichen Avatar, keine große kombinierte Spieler-/Aktionskonsole. Lokal im normalen
   Conquest-Tisch verbunden; Test mit vier Personen sichtbar geprüft.
2. **Gemeinsame Comic-Bedienelemente als eigener Entwurf:** zuerst Buttons und
   spielbegleitende Anzeigen zusammen erproben. Ausgeprägte dunkle Unterkante,
   sichtbare räumliche Tiefe, beim Drücken kleinere Unterkante und abgesenkte
   Oberfläche. Die Form soll lebendiger und comicartiger als ein sauberer
   moderner Standardknopf wirken. Dazu passend detailliertere Spielanweisungen,
   Phasenanzeigen und Dialoge. Normal, gedrückt, Fokus und deaktiviert gemeinsam
   prüfen; kleine Bildschirmgrößen und Lesbarkeit berücksichtigen. Keine
   unkontrollierten Einzelvarianten je Spiel. Ein separater lokaler Entwurf ist
   jetzt unter [Comic-Vorschau 01](../offline-preview/comic-ui-v1/README.md)
   vorhanden: Drucktiefe, Maus-/Tastaturzustände, Conquest-Zugleiste, Inventar,
   Würfelstand und Zeitanzeige mit Beispielwerten. Im Browser geprüft, noch
   nicht als Gestaltung abgenommen oder in die normalen Spiele eingebaut.
   Die Tafel wird auf ausdrücklichen Nutzerwunsch dauerhaft in der
   [Entwurfssammlung](../offline-preview/SAMMLUNG.md) aufbewahrt. Druckweg
   „dezent“ ist die bevorzugte Bewegung und Voreinstellung. Form und Oberfläche
   bleiben offen. Die ergänzende [Button-Werkstatt UI-002](../offline-preview/button-workshop-v1/README.md)
   ist jetzt lokal umgesetzt: Form, Material, Schriftwirkung, Bewegung und
   optionale Klänge kombinieren, A/B vergleichen und benannte Stände mit Notizen
   sowie Einzelbewertungen dauerhaft auf diesem PC speichern. Ausgangswert
   bleibt „dezent“, 300 ms, ohne Ton. Die Werkstatt ist keine gestalterische
   Gesamtfreigabe und ändert keine normalen Spiele.
   Auf Nutzerpräzisierung ist Comic nur die aktuell gewünschte Stilrichtung:
   Der Generator bietet zusätzlich Natürlich und Grafisch, unabhängig von Form
   und Material. Freie Randpunkte/Rundungen und gespeicherte eigene Konturen
   sind ergänzt. Die zunächst abgelehnten Materialmuster wurden durch neue
   lokale Oberflächentexturen ersetzt; deren Wirkung bleibt zu bewerten.
   Als nächster zusammenhängender Versuch ist die
   [Conquest-Zugtafel UI-003](../offline-preview/conquest-console-v1/README.md)
   lokal vorhanden: gespeicherte Holz-/Zehn-Punkte-Form mit Spielerwerten,
   Verstärken, Angriff, Festigen, Bestätigungen, Zugzusammenfassung und
   Wartestatus. Die Tafel verwendet dieselben Button- und Porträtbausteine,
   ausschließlich mit Beispielwerten. Sichtbar geprüft, weiterhin vor der
   gestalterischen Bewertung und vor einem Einbau in normale Partien.
   Der Nutzer kann mit dieser großen Konsole aktuell wenig anfangen. UI-003
   bleibt als Arbeitsstand erhalten, ist jedoch keine Vorlage für den Spieleinbau.
   Stattdessen wird jetzt der gespeicherte Eintrag „Stormseed´s conquest“ direkt
   in Conquest bei der unteren Hauptaktion und „Truppen verteilen“ erprobt.
   Dieselbe Buttonkomponente und derselbe Materialrenderer wie in der Werkstatt;
   fester Einstellungsstand, keine automatische Livebindung an spätere Entwürfe.
   Truppen/Länder/Kartenanzahl kommen kompakt zum jeweiligen Avatar. Der
   Generator und die übrigen älteren Spielbuttons bleiben gestalterisch offen.
   Weitere lokale Präzisierung: gewöhnliche Länderauswahl ohne Infobox und
   Angriffsvorbereitung ohne Dialog. Die eigene Quelle zeigt Comic-Pfeile nur
   zu angreifbaren Feindländern; eigene Nachbarn bleiben im Angriff unmarkiert.
   Quelle/Ziel und Würfelwahl stehen direkt über der einzelnen Hauptaktion.
   Würfel starten bei jeder neuen Wahl am Maximum, Mausrad zurück reduziert;
   Klick und Tastatur ergänzen die Bedienung. Der Nutzer hat ausdrücklich den
   bisherigen Ablauf bestätigt: Angriff beenden führt zuerst zum Festigen,
   danach folgt das Zugende. Der verfügbare Truppenvorrat bleibt sichtbar.
3. **Weitere Spielanzeigen anschließen:** nach der gemeinsamen Gestaltungsbasis
   die passenden Werte/Status bei Würfelspielen, Perfect und kompakten Listen
   anbinden. Funktionale Arbeiten können getrennt geprüft werden, dürfen aber
   keine alten Oberflächen als endgültiges Design festschreiben.
4. **Party-Endergebnis eigenständig gestalten:** ein modernes, spannenderes
   Siegertreppchen entwerfen und vor dem Umbau ansehen. Die bisherige
   `podium`-Darstellung bleibt bis dahin Altbestand; keine bloße Zwischenmigration
   als vermeintlich fertiger gemeinsamer Ergebnisbaustein. Gewinneransichten und
   eventuell Verliereransichten je vorhandenem Avatar sind eine zu prüfende Idee.
   Umfang, Posen und tatsächliche Grafikerzeugung sind noch nicht entschieden.

Weiterhin gelten: keine zusätzlichen Avatare während der Quizfragen; am
Kartentisch erst eine gesonderte Platzprüfung mit zwei, vier und sechs Personen;
Perfect behält Zettel und Buzzer. Die Bildreferenz dient als Gestaltungshinweis,
nicht als zu kopierendes fremdes Spielasset.


## Conquest: nächste Einzelschritte ab 26.10.2026

Auf Nutzerwunsch einzeln umsetzen und jeweils lokal ansehen, nicht das ganze
Paket zusammen einbauen. Aktueller Auftakt: Nach bestätigtem Kartentausch
klappt die eigene Hand automatisch ein. Solange die Abgabe läuft oder bei
Ablehnung bleibt sie mitsamt Auswahl geöffnet; kein Verlust bei Speicherfehler.

1. **Oberen Streifen entfernen – lokal umgesetzt (26.10.2026):** Der Name steht bereits auf dem Brett.
   Kamerabedienung klein unten rechts, Rückweg zur Lobby weiter erreichbar.
   Den frei werdenden oberen Platz wirklich für das Brett nutzen; die
   bisherige Kameraeinpassung darf keine obere Werkzeugleiste mehr reservieren.
   Noch keine Änderung der eigentlichen Kamerabewegung in diesem Schritt.
2. **Kartenempfang und Hinweiszeiten – lokal umgesetzt (26.10.2026):** Neue Länderkarte einmal in der
   Bildschirmmitte anzeigen, nach zwei Sekunden zum eigenen Avatar bewegen
   und dort verschwinden lassen. Dieselbe Kartenkomponente verwenden.
   Aktualisierungen dürfen die Bewegung nicht ständig wiederholen.
   „Dein Zug!“ ebenfalls zwei Sekunden; Pflichttausch bleibt bis zur Erfüllung.
3. **Nahblick der Kamera:** Vorrollen soll weiter zum Brett führen und nicht
   erst vergrößern, dann in einer höheren Ansicht wieder verkleinern.
   Separat erproben. Nutzer hat ausdrücklich bestätigt, dass äußere Länder
   beim starken Nahblick aus dem Ausschnitt geraten dürfen. Das ersetzt für
   diesen Nahblick die bisherige Vorgabe „immer alle Länder vollständig“;
   der Überblick bleibt als Rückkehrpunkt erhalten.
4. **Gemeinsame Klangauswahl:** Passende Kartenklänge für Erhalten, Aufklappen
   und Einklappen hörbar vergleichen. Dieselben Klänge sollen in der lokalen
   Button-Werkstatt auswählbar sein, kein zweiter separater Soundbestand.
   Danach Angriffsklänge mit mehreren Varianten; Säbelkampf als gewünschter
   Standardkandidat. Aufnahmeherkunft und Nutzbarkeit prüfen, bevor neue
   Klänge fest eingebaut werden. Vorhandene Synthese-Platzhalter nicht als
   fertige Materialien oder Kartengeräusche behandeln.
5. **Werkstatt später auf Elemente erweitern:** Über Buttons hinaus etwa
   Karten, Spielanzeigen und Tafeln gestalten. Bisherige gespeicherte Formen,
   Buttonentwürfe und Sammlung erhalten; gemeinsame Form-, Material-, Schrift-,
   Bewegungs- und Klangbausteine weiterverwenden. Noch kein allgemeiner
   Editorumbau im aktuellen ersten Schritt.

Der bisherige Kameracode erklärt den gemeldeten Größensprung: bei jedem
Blickwinkel wird die Entfernung neu so gewählt, dass die vollständige Karte
ins Bild passt. Ein echter Nahblick braucht deshalb eine bewusst andere
Einpassung, nicht nur einen weiter reichenden Winkelregler.


## 03.11.2026 – Verbindliche Conquest-Bildreferenz und recherchierter Ausbauplan

Status: Nutzer hat das erzeugte Szenariobild als verbindliche Gestaltungsreferenz
angenommen. Dieser Eintrag dokumentiert Vorgaben, Recherche und vorgeschlagene
Reihenfolge. Er beauftragt keine Spielimplementierung oder Veröffentlichung.
Die neue Referenz ist das künftige Conquest-Ziel für Rahmen, Materialien und
Bedienflächen; frühere offene Conquest-Button-/Tafelentwürfe sind hierfür keine
gleichrangigen Zielbilder. Andere Spiele und deren gespeicherte Entwürfe sind
von dieser Festlegung nicht betroffen.

### Verbindlich und noch offen

Unverändertes Original: [Szenariobild](referenzen/conquest-szenario-2026-11-03.png).
Herkunft, Prüfsumme und Freigabeumfang:
[Referenzmanifest](referenzen/conquest-szenario-2026-11-03.json).

Verbindlich aus der Nutzerentscheidung:

- Holzrahmen, dunkles Holz, Metallfassungen, Farbstimmung, Würfelgestaltung als
  Referenzstandard, besonders die grünen Edelsteinbuttons mit Goldfassung sowie
  Hintergrund-/Tischmotiv und Beleuchtung des Bildes.
- Eine eigene Fantasiegeografie mit farblich erkennbaren Großregionen und
  genau 42 spielbaren Gebieten ersetzt die illustrative Beispielkarte.
- Zwei bis sechs echte Spieler müssen Platz finden; die drei Bildavatare
  stellen keine Teilnehmergrenze dar. Ausrüstung und Identität echter Konten
  werden nicht durch die Beispielnamen oder Beispielavatare ersetzt.
- Oger ist die kleinste, Wolfsreiter die mittlere und Kriegskatapult die größte
  Figurenklasse; die Darstellung soll die Armeestärke verständlich machen.
- Armeen sollen bei einem Wurf kurze Handlungen auf dem Brett ausführen.

Vorgeschlagen, noch nicht als Regel-/Funktionsentscheidung freigegeben:

- Oger = 1, Wolfsreiter = 5, Katapult = 10 Einheiten. Damit werden die klassischen
  Stückelungen neu gestaltet, ohne besondere Angriffsboni einzuführen.
- Sechs Spielerplaketten in zwei Reihen zu drei; dieselbe Komponente als Ganzes
  proportional einpassen. Verkleinerung nur so weit, dass Namen, Armeefarbe,
  Werte, Karten und eigener Zug noch lesbar/bedienbar sind.
- Zunächst 3D-Darstellung des maßgeblichen Serverwurfs; eine tatsächlich durch
  Physik bestimmte Augenzahl als gesonderter späterer Wurfmodus.
- Serienangriff mit frei gesetzter Abbruchgrenze als zusätzliche Option.

Das Originalbild ist eine sichtbare Abnahmevorlage, kein fertiges 3D-Projekt.
Seine Raumtiefe, verdeckten Rückseiten und beweglichen Modelle sind nicht als
separate Dateien enthalten. Rahmen, Buttonzustände, saubere Hintergrundflächen,
Würfelmaterialien, drei Figurenmodelle und deren Bewegungen müssen als wieder-
verwendbare Spielbausteine aufgebaut und am Referenzbild geprüft werden. Eine
pixelgleiche Rekonstruktion aus jedem Kamerawinkel lässt sich aus einem Bild
nicht zusichern. Die festgelegte Farb-/Materialsprache bleibt der Maßstab.

### Nachgewiesener aktueller Unterbau

- Conquest besitzt bereits einen Three.js-Tisch, serverseitige Regeln,
  gespeicherte Partien, unabhängige Mitspieler und bis zu sechs Armeefarben.
- In conquest.py existieren gespeicherte Stilfelder und erlaubte Listen für
  Brett, Figuren und Würfel. Die Lobby zeigt zurzeit trotzdem nur Weltkarte,
  Truppenpunkte und automatische Auswertung. Die Felder liefern noch keine
  funktionsfähige Auswahl mehrerer Karten oder animierter Figuren.
- WORLD_PATH, mehrere direkte Weltdatei-Ladevorgänge und worldUrl sind auf die
  eine Weltkarte festgelegt. BOARD_POSITIONS und Bildmaße 1284x1225 stehen fest
  im Client. Auch der Kartenausschnitt verwendet diese Positionen; einige
  Missionsprüfungen nennen konkrete Weltkontinente. Eine andere Textur allein
  würde diese Zuordnungen nicht ersetzen.
- Der Server berechnet derzeit Zufallsaugen und speichert last_battle mit
  Sequenznummer. Status wird ungefähr alle 1,2 Sekunden abgefragt. Für lückenlos
  nachspielbare kurze Kämpfe genügt ein einzelnes letztes Ergebnis nicht:
  Bei mehreren Aktionen zwischen zwei Abfragen könnten Zwischenereignisse
  fehlen. Daher zuerst eine geordnete Folge von Kampfereignissen ergänzen.
- Lokaler Dateivergleich: Im erhaltenen 1.2-Release fehlen Max, Aufgeben,
  gemeinsame Angriffsauswahl und feste Kameraeinpassung; in 1.3 sind sie vorhanden.
  Das ist ein lokaler Releasevergleich, kein authentifizierter Vergleich der
  aktuell ausgelieferten Conquest-Dateien. Öffentlicher Health-Endpunkt am
  03.11.2026 lesend geprüft: Release 1.2, status ok.

### Eine Oberfläche mit austauschbarer Ausstattung

Der verbindliche Tischstil ist die gemeinsame Grundoberfläche. Karte,
Figurensatz, Würfelskin und Wurf-/Angriffsablauf sind getrennte, kombinierbare
Ausstattungen dieses einen Spiels. Zwei benannte Voreinstellungen können die
Auswahl erleichtern: Klassisch und Fantasie. Es entstehen keine zwei
unabhängig gepflegten Spiele oder Webinstanzen.

| Lobbyauswahl | Mögliche Ausprägung | Bedeutung |
| --- | --- | --- |
| Karte | Welt; eigene Fantasiekarte | Geografie, Gebiete, Nachbarschaften und Großregionen |
| Figuren | Marken; klassische Figuren; Fantasiefiguren | Aussehen und Darstellung derselben Truppenwerte |
| Würfeldesign | klassisch; Rubin/Saphir aus der Referenz | Material, Farben, Augen, optionale Klänge |
| Wurfablauf | sofort; 3D-Darstellung; später Physikwurf | Wie ein einzelner Wurf entsteht und gezeigt wird |
| Angriffsablauf | einzelner Wurf; später Serie mit Abbruchgrenze | Wie viele regelgemäße Würfe eine Aktion ausführt |
| Siegziel | Welteroberung; passende geheime Missionen | Nur auf der ausgewählten Karte unterstützte Aufträge |

Nur tatsächlich eingebaute und geprüfte Ausstattungen anbieten. Host wählt vor
dem Start, alle Gäste sehen dieselbe Zusammenfassung. Karten-/Ausstattungs- und
Regelversionen werden mit Beginn in der Partie festgehalten. Wiederverbinden,
Revanche und spätere Updates dürfen eine laufende Partie nicht stillschweigend
auf neue Karten, Nachbarschaften oder Wurfverfahren umstellen. Alte Spielstände
erhalten Weltkarte und bisherigen Ablauf als ausdrückliche Standardzuordnung.
Das serverseitige Regelwerk prüft die Kombination; die Oberfläche allein darf
keine ungültige Auswahl freigeben. Normale persönliche Grafikeinstellungen wie
reduzierte Bewegung dürfen die Darstellung vereinfachen, nicht die Regeln ändern.

### Figuren: Größe, Anzahl und Bewegung

Die vorgeschlagene 1/5/10-Staffel entspricht den klassischen Stückelungen für
Infanterie, Reiterei und Geschütz; siehe [Hasbro-Regelheft, S. 3–4](https://www.hasbro.com/common/instruct/risk.pdf).
Für Fantasie wäre 17 beispielsweise ein Katapult, ein Wolfsreiter und zwei Oger.
Eine klare Gesamtzahl bleibt sichtbar. Große Armeen brauchen eine begrenzte
Miniaturgruppe und gegebenenfalls Multiplikatoren; unbegrenzt größere Figuren
oder Hunderte Einzelmodelle würden Nachbargebiete und Auswahlflächen verdecken.

Drei wiederverwendbare Grundmodelle erhalten sichtbare Armeebasen für sechs
Farben und Neutral. Nur angreifende und verteidigende Gruppe führen kurz eine
Aktion aus: Oger schlägt/wehrt ab, Wolfsreiter springt vor/zurück, Katapult
spannt/schleudert. Ergebnisreaktion und Truppenanzeige folgen dem gespeicherten
Kampfergebnis. Ein Treffer in der Animation ist keine zusätzliche Schadensregel.
Das Brett, die Länderanker und die Kamera bleiben dabei an ihrem Platz.

GLB/glTF und AnimationClips passen zum bestehenden Three.js-System. Dieses
unterstützt unter anderem Skelett-, Material- und Transformationsanimation sowie
Synchronisierung; [Three.js-Animationssystem](https://threejs.org/manual/pages/animation-system.html).
Ruhende gleiche Modelle können teilweise gemeinsam gezeichnet werden, während
die wenigen gerade bewegten Gruppen eigene Animationen bekommen; normales
[InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html) ist dabei keine
automatische Lösung für beliebig viele unabhängig animierte Skelette.

KI kann bei den Modellgrundformen helfen. Meshys dokumentiertes automatisches
Rigging ist auf klar aufgebaute zweibeinige Humanoide begrenzt. Ein Wolfsreiter
mit Tier und Reiter sowie ein mechanisches Katapult benötigen deshalb einen
eigens geprüften Aufbau und geeignete Animationen; [Meshy-Rigging-Dokumentation](https://docs.meshy.ai/en/api/rigging).
Im Rechercheauftrag wurden weder ein 3D-Dienst gebucht noch Modelle erzeugt.

### Würfel: zwei nachweislich verschiedene Wege

**Empfohlener Einstieg:** Der bisherige Serverzufall bleibt maßgeblich. Ein
gespeichertes Wurfereignis zeigt in beiden Schalen genau diese Augen und löst
die kurze Armeeaktion aus. Es gibt hierfür bereits Three.js-basierte
Würfelbausteine mit ausdrücklich vorgebbaren Endwerten:
[dice-box-threejs](https://github.com/3d-dice/dice-box-threejs).
Dieser Kandidat verwendet laut [Paketdatei](https://raw.githubusercontent.com/3d-dice/dice-box-threejs/main/package.json)
Three.js 0.143, während das Spiel Revision 180 nutzt. Zudem erzeugt er einen
eigenen Renderer und eine eigene Szene; [Originalcode](https://raw.githubusercontent.com/3d-dice/dice-box-threejs/main/src/DiceBox.js).
Eine passende Übernahme oder Anpassung muss daher erst als kleiner technischer
Versuch geprüft werden. Keine weitere ungeprüfte Renderer-Kopie und keine
Eingriffe in globales Math.random als endgültiger Anschluss.

**Späterer echter Physikwurf:** Eine maßgebliche Simulation bestimmt die oberen
Augen nach dem Stillstand. Rapier dokumentiert für dieselbe JavaScript-/WASM-
Version und identische deterministische Initialisierung gleiche Ergebnisse auf
unterschiedlichen Plattformen; [Rapier-Determinismus](https://rapier.rs/docs/user_guides/javascript/determinism/).
Dazu gehören feste Zeitschritte, identische Körper und gleiche Reihenfolge.
Diese Eigenschaft allein beweist keine gleichmäßige Augenverteilung. Vor
Spielverwendung sind Häufigkeiten, Schräglagen, Stillstand, Wiederholungen,
Zeitgrenzen und Leistung tatsächlich zu prüfen. Der Spielerbrowser darf nicht
beliebige Augenzahlen zur Abrechnung einreichen.

Würfelskin und Ergebnisermittlung getrennt halten. Ein anderer Anstrich darf
keine anderen Chancen erzeugen; dieselbe geprüfte Kollisionsform, Masse,
Parameter und 1–6-Zuordnung gelten für alle Skins. Angriff und Verteidigung
bleiben durch Überschrift und klare Rollenmarkierung unterscheidbar, auch wenn
die angreifende Armee eine andere Farbe als der rote Angriffswürfel besitzt.

Eine optionale Angriffsserie führt regelgemäße Einzelwürfe bis Eroberung,
Truppengrenze oder gewähltem Abbruch aus. Sie benötigt eine eigene Bestätigung,
Abbruchregel und Auflösung einer anschließenden Pflichtbesetzung. Ihre
Wahrscheinlichkeiten werden nicht stillschweigend verändert. Serienangriffe
sind auch in der offiziellen Digitalfassung als schnelle Abwicklung beschrieben;
[RISK Global Domination](https://www.hasbrorisk.com/howtoplay).

Für den ersten Ausbau bleibt eure bisherige Verteidigungsregel bestehen:
automatisch ein Würfel bei einer Einheit, sonst zwei. Die zweite Schale macht
diese Würfe sichtbar; sie verlangt keine neue Antwort des Verteidigers. Eine
manuelle Würfelwahl der Verteidigung wäre eine zusätzliche Regelentscheidung.

### Die eigene Karte als spielbarer Datensatz

Für den ersten kompatiblen Entwurf bieten sich sechs Großregionen mit derselben
Größenverteilung 9/4/7/6/12/4 und zunächst denselben Boni wie die Weltkarte an.
Dies ist ein Vorschlag, keine Vorgabe für die kreative Geografie. Andere
Verbindungen verändern die strategische Balance auch bei unverändert 42 Gebieten.

Benötigt werden neben der Illustration: 42 unverwechselbare Gebietskennungen
und Namen, Großregionzuordnung, gegenseitige Nachbarschaften, erlaubte
Wasserverbindungen, Boni, Figurenanker und gut auswählbare Gebietsflächen.
Außerdem brauchen die 42 Gebietskarten passende Ausschnitte/Symbole und die
geheimen Missionen gültige neue Regionenamen und Ziele. Die Gebietsfarben
kennzeichnen Großregionen; Armeefarben und farbige Figurenbasen kennzeichnen
Besitz. Diese beiden Bedeutungen müssen auch auf kleinen Ansichten lesbar bleiben.

Reihenfolge der Kartenproduktion: eigene grobe Geografie → 42-Gebiete-Entwurf →
Nachbarschaften/Engstellen/Boni prüfen → mit einfachen Flächen spielen →
endgültige Illustration im Referenzstil. Eine schön ausgemalte Karte vor dieser
Prüfung könnte später neu aufgeteilt werden müssen. Zunächst Welteroberung,
danach kartenspezifische Missionen freischalten, sobald diese geprüft sind.

### Vorgeschlagene Umsetzung mit sichtbaren Zwischenabnahmen

| Schritt | Ergebnis | Abnahme vor dem nächsten Ausbau |
| --- | --- | --- |
| 1. Klassischen Stand festigen | Vorhandene 1.3-Bedienverbesserungen für ein gezieltes Conquest-Update vorbereiten. | Menschliche Mehrspielerprüfung, Aufgeben/Rückkehr, Max, Pfeile und alter Spielstand; öffentliche Aktivierung erst nach ausdrücklichem Auftrag und tatsächlicher Live-Prüfung. |
| 2. Referenzoberfläche | Weltkarte links, feste rechte Fläche, Rahmen/Buttons/Hintergrund aus der Referenz, 2–6 Spieler. | Zwei, drei und sechs echte Profilanzeigen, Namen/Werte, Kartenhand und Missionszugriff, Kamera und Mengenwahl; tatsächliches Spiel bleibt stabil. |
| 3. Gemeinsame Ausstattung und Ereignisse | Auswahlkennungen, Kartendaten, Partieversionsbindung und geordnete Kampfereignisse. | Weltkarte/alte Partien unverändert spielbar, Gäste sehen Host-Auswahl, Neuladen wiederholt keinen Wurf, mehrere Ereignisse gehen nicht verloren. |
| 4. Schalen und 3D-Würfel | Referenzskins, bis zu drei Angriffs- und zwei Verteidigungswürfel, zuerst Darstellung des bisherigen Serverwurfs. | Sichtbare Augen entsprechen überall dem Ergebnis; kein doppelter Angriff, Wiederverbinden und reduzierte Bewegung funktionieren. |
| 5. Figuren und kurze Handlung | Drei Größen-/Wertklassen, sechs Basenfarben und Neutral; kurze, gespeicherte Würfe begleitende Bewegungen. | Stärke erkennbar, keine verdeckten Nachbarländer, Referenztreue und Leistung; geänderte Stückelungen erzeugen keine zusätzlichen Truppen. |
| 6. Eigene Fantasiekarte | Geprüfte 42-Gebiete-Karte, Kartenbilder und später passende Missionen. | Vollständiger verbundener Spielplan, korrekte Übergänge/Boni, zwei bis sechs Spieler, fairer Praxistest. Die grobe Geografie kann bereits während der frühen Planung entstehen. |
| 7. Weitere Angriffsverfahren | Optional Serienangriff; separat auf Wunsch maßgebliche Physiksimulation. | Explizite Regeln, faire Ergebnisverteilung, Abbruch/Pflichtbesetzung, unveränderte alte Partien und Mehrspieler-/Leistungsprüfung. |

Nach jedem Schritt den funktionierenden Stand im bestehenden Offline1.3 ansehen.
Keine neue Versionskopie oder weitere persönliche Webinstanz. Veröffentlichungen
erfolgen als gesonderte geprüfte Schritte mit Erhalt aktueller Serverdaten und
Rückweg; ein Rückweg darf neue Spielstände nicht als alte Weltpartien fehlinterpretieren.

Für die klassische Weltpartie bringen die neue räumliche Aufteilung, wertgestufte
Figuren, sichtbare Würfe und gemeinsame kurze Kampfreaktionen bereits denselben
Darstellungsgewinn. Sie muss dafür nicht auf eine fertige Fantasiekarte warten.
Die Hauptarbeit liegt in sauberer Bausteinproduktion, Kartenanbindung und
verlässlicher gemeinsamer Wiedergabe; sie besteht nicht nur im Austausch des
Hintergrundbilds.


## 04.11.2026 – Schritt 1: technische Prüfung, Kamerakorrektur und Updatevorbereitung

- Alle 96 Conquest-Regel-/API-Prüfungen bestanden; 94 abschließende
  JavaScriptprüfungen einschließlich vier neuer Kameraabläufe bestanden.
  Versionsbindung, Fragenvalidator und JavaScript-Syntax erfolgreich.
- Nutzer meldete die bisherige Kamerakorrektur als gestalterischen Fehler:
  automatische Einpassung zog die Karte beim Vorrollen weg und die feste
  hohe Aktionsreserve machte sie zu klein. Ein erster Nahblick schnitt
  nördliche Marken ab; anschließend war die Kontinent-Legende unten beschnitten.
  Diese Zwischenstände gelten nicht als abgenommen.
- Endgültige aktuelle Korrektur: fest gewählter Abstand während der gesamten
  Winkelfahrt; sanfte Bildverschiebung schützt alle Marken, nördliche Küste
  und die ganze Legende. Auswahlen und Spielfortschritt passen die Kamera
  nicht erneut ein. Sitz und Überblick bleiben bewusste Rückkehrpunkte.
- Nutzer verlangt bei der Linksanordnung des Brettes ausdrücklich eine
  konsequente rechte Bedienseite einschließlich Avataren. Daher diesen
  räumlichen Teil von Schritt 2 vorgezogen: rechts zwei Reihen mit je drei
  unveränderten, proportional skalierten Porträtkomponenten über den Aktionen.
  Noch keine Umsetzung des Holz-/Button-/Würfel-Referenzdesigns.
- Tatsächlicher normaler Offline-Tisch bei 1920x855 und höchstem Winkel:
  42 Marken innerhalb des Bildes, keine durch Spieler-/Aktionsanzeigen
  verdeckt; ganze Kontinent-Legende sichtbar, keine Aktions-Scrollleiste.
  Sechs Anzeigeplätze mit derselben echten Komponente zusätzlich als reine
  Darstellungsprüfung bei 1920x855, 800x700 und 390x844 vollständig sichtbar,
  ohne Überlauf oder Überdeckung. Keine sechs neuen Benutzerkonten angelegt.
- Gezieltes lokales Updatepaket mit 15 Laufzeitdateien und fünf
  Regressionstestdateien vorbereitet. Manifest unter
  release-assets/conquest-clarity-20261104.json; Paket/Belege unter
  runtime/conquest-step1-20261104/. Keine Datenbank, Zugangsdaten oder
  Traders-Dateien im Paket. Tatsächlichen Live-Dateistand vor einer späteren
  Aktivierung erneut vergleichen; Basishashes stammen aus der erhaltenen lokalen 1.2.
- Persönliche Mehrspieler-Abnahme bleibt offen. Nutzer probiert während der
  Arbeit den bestehenden Entwicklertisch weiter aus. Kein Zurücksetzen
  dieses Fortschritts. Keine Veröffentlichung beauftragt oder ausgeführt;
  derselbe Offline-Dienst bleibt eingeschaltet.


## 04.11.2026 – Gemeinsames Erscheinungsbild: Schnellspiel, Schalen, Welt und Fantasie

### Anlass und geprüfte Abweichung

Nutzer möchte jetzt vom Gesamtbild aus weiterarbeiten. Die funktionalen
Hotfixes und das bloße Verschieben nach rechts sind keine gestalterische
Abnahme. Verbindliche Bildreferenz vom03.11. bleibt Maßstab für Holz, Messing,
Avatarfassungen, Edelsteinbuttons und warme Beleuchtung. Der gewählte
Kamin-/Ledersessel-/Teppichraum soll nach Möglichkeit erhalten bleiben.
Zuerst eine schlüssige schnelle Variante mit Originalkarte ohne Würfelschalen.

Referenzbild und aktuelles Spielbild tatsächlich verglichen. Die Referenz
hat einen zusammengehörigen Tisch mit gefasstem Brett und eigener Holzkonsole.
Der aktuelle Stand zeigt frei über dem Teppich liegende Anzeigen und eine
noch offene große rechte Fläche. Der aktuelle neongrüne Polygonbutton und
die grünblauen kompakten Spielerfelder entsprechen nicht der Bildgestaltung.

Im normalen Offline-Tisch rein lesend nachgemessen: bei1920x855 besitzt der
Spielerbereich130px Höhe, aber134px Scrollinhalt. Die aktive Testarmee-Rot-
Plakette mit „Testarmee · du · am Zug“ ist125,25px hoch, ihr Sitz111,796875px.
Plakette und Kartenabzeichen liegen teilweise außerhalb. Das erklärt die
gemeldete kleine Scrollbar. Die vorige Sechs-Platzhalter-Prüfung mit kurzen
Statuszeilen deckte diesen realen Zustand nicht ab. Nicht durch Verbergen der
Scrollbar als gelöst ausgeben: im kommenden Baustein vollständige vergrößerte
Plakette, Statusumbruch, Außenrahmen, Fokus und Abzeichen gemeinsam einpassen.

### Empfohlener gemeinsamer Aufbau

1. **Raum:** das vorhandene ganze Kaminzimmer als ruhige äußere Bühne behalten.
   Aktuell bewegen sich Raum und Brett in derselben Szene/Kamera. Von oben
   schaut diese Kamera zwangsläufig mehr auf den Boden; der Kamin verschwindet
   aus dem Blick. Empfehlung: dieselbe kanonische Raumfabrik und ihre
   zusammengehörigen Originalmaterialien wiederverwenden, aber die
   Raumansicht unabhängig von der Brettkamera festlegen. Keine zweite
   unverbundene Raumgestaltung und kein ungefragter Kulissenaustausch.
2. **Tisch/Brett:** ein gemeinsamer Holz-/Messingrahmen, mit getrenntem
   tatsächlichem Zeichenbereich für die Karte. Blickwinkel und Markierungen
   beziehen sich nur auf diesen Bereich. Keine Einpassung über feste
   Bildschirmabstände für zufällig hohe Anzeigen. Die zugesagten
   Kameraregeln bleiben: beim Vorrollen nicht herauszoomen; Länder, Marken
   und vollständige Legende geschützt; Spielaktionen ändern keine Kamera.
3. **Spielerkonsole:** gemeinsame Gestaltung aller zwei bis sechs vorhandenen
   Profile, angepasste Proportionen nach verfügbarem Raum. Bei sechs
   zunächst zwei Reihen zu drei. Größter aktiver Zustand bestimmt den
   Sitzplatz, nicht die unmarkierte Grundform. Ganze kanonische Komponente
   skalieren; vorhandene Kontobilder behalten. Neutral im Zweierspiel und
   nach Aufgabe ausdrücklich mitprüfen. Kein Porträtscrollen am normalen Desktop.
4. **Phaseninhalt:** Verstärken zeigt Land/Menge/Max, Angriff zeigt Quelle/Ziel
   und Ergebnis, Nachrücken/Festigen dieselbe Mengenwahl. Jede Phase benutzt
   denselben gefassten Arbeitsbereich. Der rechte Inhalt darf wechseln,
   ohne Brett oder Raum neu einzupassen. Karten/Mission und Rückweg erhalten.
5. **Wurfpräsentation:** Schnellmodus bekommt eine absichtlich kompakte
   Konsole mit letzten Augen/Verlusten und „Angreifen“. Er braucht keine
   Schalen und keine reservierten leeren Schalenflächen. Der Server würfelt
   weiterhin im Hintergrund. Die spätere Schalenvariante erweitert den
   Mittelteil derselben Konsole um Angriff/Verteidigung und „Würfeln“.
   Karte und Figuren bleiben davon unabhängig kombinierbar.

Welt/Schnell, Welt/Schalen, Fantasie/Schnell und Fantasie/Schalen sind
Ausstattungen derselben Oberfläche. Eine neue Kartentextur verändert deren
Geografie/Logik nur über den späteren gültigen Kartendatensatz; beim ersten
Umbau bleibt die echte Weltkarte einschließlich Nachbarn/Legende unverändert.
Weniger Spieler oder fehlende Schalen erzeugen keine großen funktional
leeren Fächer. Inhalte wachsen natürlich zusammen; sinnvoller Holzfreiraum
ist Teil des Tisches. Keine erfundenen Zahlenkästen als Platzfüller.

### Recherchierte Machbarkeit und Grenzen

- [Three.js: mehrere Szenen über einen Renderer](https://threejs.org/manual/pages/multiple-scenes.html)
  dokumentiert eigene Kameras/Zeichenrechtecke per Viewport/Scissor und
  gemeinsam genutzte WebGL-Ressourcen. Daraus abgeleitete Empfehlung:
  vorhandenen Renderer behalten und Raum-/Brett-/gegebenenfalls
  Würfelansichten passend trennen. Kein neuer Spielserver oder zweiter
  ungeprüfter Renderer nötig. Beleuchtung, Tiefenreihenfolge und Schatten
  an den Übergängen zuerst in einem kleinen räumlichen Versuch prüfen.
- [Three.js: responsive Darstellung](https://threejs.org/manual/pages/responsive.html)
  erklärt die Anpassung von Kameraaspekt und Zeichenpuffer an den wirklichen
  Anzeigebereich. Das unterstützt einen eigenständigen Kartenbereich statt
  der bisherigen ganzseitigen Projektion mit reservierten Pixelstreifen.
- [MDN: border-image-slice](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/border-image-slice)
  beschreibt die Aufteilung von Rahmenbildern in skalierbare Bereiche.
  Saubere Holz-/Gold-Einzelgrafiken können dadurch unterschiedliche
  Konsolengrößen tragen, ohne die Ecken zu verziehen. Buttontexte, Werte
  und Eingaben bleiben echte Bedienelemente; kein komplettes
  Konzeptbild als unbewegliche Spieloberfläche einsetzen.
- [W3C: Reflow](https://www.w3.org/WAI/WCAG21/Understanding/reflow)
  unterscheidet zweidimensional notwendige Spiel-/Kartenflächen von der
  übrigen anpassbaren Bedienung. Gestaltungsfolgerung: auf kleinen
  Bildschirmen dieselben Bausteine umordnen und phasenbezogen öffnen,
  statt die vollständige Desktopkonsole unlesbar zu verkleinern.
- Eine physikalisch gemeinsame Kamera kann nicht gleichzeitig senkrecht
  aufs Brett schauen und denselben entfernten Kamin frontal zeigen.
  Eine unabhängig komponierte Raumansicht ist hierfür die empfohlene
  bewusste Präsentationsentscheidung, keine bloße Zoomkorrektur.
- Ein einzelnes Referenzbild liefert nicht die sauberen Einzelteile,
  Rückseiten oder Buttonzustände. Diese müssen produziert und als
  gemeinsame Bausteine eingebaut werden. Der Entwurf ist kein
  Nachweis einer bereits spielbaren neuen Oberfläche.

### Konkreter neuer Entwurf und nächste Reihenfolge

Neuer Bildvorschlag: [Schnellspiel mit Weltkarte](referenzen/conquest-schnellspiel-2026-11-04.png).
Mit eingebauter Bildgenerierung aus Originalreferenz, tatsächlicher
Weltkarten-Grafik und dem vorhandenen Raum-ohne-Tisch-Bild erzeugt.
[Herkunft und Grenzen](referenzen/conquest-schnellspiel-2026-11-04.json),
[verwendeter Bildauftrag](referenzen/conquest-schnellspiel-2026-11-04-prompt.txt).
Status: Vorschlag, nicht als weitere Nutzerfreigabe oder Spielimplementierung
behandeln. Namen, Avatarbilder und Spielwerte sind illustrative Platzhalter.
Die generierte Kartenzeichnung ersetzt keine geprüfte Weltkarte.

Empfohlene Fortsetzung auf ausdrücklichen Nutzerwunsch nach Gesamtgestaltung:

1. Gemeinsame Material-/Button-/Porträtbausteine und maßstäbliche
   Schnellansicht mit echter Weltkarte festlegen; Schalenansicht daneben
   mit denselben äußeren Bausteinen planen.
2. Raum und Brettdarstellung passend trennen und die komplette schnelle
   Weltpartie an diese eine Oberfläche anschließen. Alle Phasen einschließlich
   Kartentausch, Pflichtbesetzung, Mengenwahl und wartendem Spieler ansehen.
3. Zwei, drei und sechs Teilnehmer, langer Name/Status, aktive20-Prozent-
   Vergrößerung, sieben Armeen einschließlich Neutral, kleinere Fenster und
   fehlende Verbindung prüfen. Rahmen/Abzeichen/Fokus dürfen nicht
   abgeschnitten sein. Keine bloße Platzhalterprüfung als vollständige
   Mehrspieler- oder Gestaltungsabnahme ausgeben.
4. Erst danach den bereits geplanten Ausstattungs-/Ereignisunterbau
   für wiederholbar gleiche Würfe ergänzen und Schalen samt Animation
   in dieselbe Konsole einsetzen. Kein leeres Schalenfach im Schnellmodus.
5. Fantasiekarte/Figuren an dieselbe Gestaltung anschließen; echte
   Physikergebnisse bleiben ein eigener späterer, geprüfter Wurfmodus.

Dieser Auftrag hat Recherche, Vergleich, neue Konzeptgrafik und Dokumentation
geliefert. Alle20 im vorbereiteten Update gebundenen Laufzeit-/Testdateien
aktuell per SHA-256 unverändert geprüft. Keine weitere CSS-/Kameraänderung,
kein Dienstneustart, keine Spiel-/Kontenänderung oder Veröffentlichung.


### 04.11.2026 – Umsetzung begonnen und ausdrücklich pausiert

Der Nutzer hat die Fortsetzung mit den echten vorhandenen Avatarköpfen im Goldkreis freigegeben. Gemeinsame Material-/Porträt-/Buttonbausteine und getrennte Raum-/Brettdarstellung sind im bestehenden Offline1.3 eingebaut. Die schnelle Weltansicht ist im normalen Tisch sichtbar; Abschlussprüfung und neues gezieltes Updatepaket stehen aus. Auf ausdrücklichen Wunsch morgen fortsetzen, jetzt keine weiteren Prüfungen oder Anpassungen. Maßgeblicher Wiedereinstieg: CONQUEST_WEITER_2026-11-04.md. Die frühere Aussage „nur Recherche, keine Umsetzung“ beschreibt ausschließlich den vorherigen Auftrag.


### 04.11.2026 – Fortgesetzt: fester Tisch, klassische Karten und Schnellwürfel

Die Pause wurde ausdrücklich aufgehoben. Neu präzisiert: Tisch aus Avatarbereich, Würfelfläche, Buttonfläche und Spielrahmen bleibt fest; nur Weltkarte und Länderanker ändern die Perspektive innerhalb des Rahmens. Alternative echte Beugebewegung ist keine parallel eingebaute zweite Gestaltung. Die aktuelle Umsetzung verwendet den festen Rahmen und unabhängig komponierten Raum.

Auch ohne manuelles Würfeln sollen schöne räumliche Würfel sichtbar sein. Im bestehenden Schnellablauf nun rote/goldene Angriffs- und blaue/goldene Verteidigungswürfel mit kurzer Animation und tatsächlich gespeichertem Endwert. Dies zieht die reine Würfeldarstellung aus dem späteren Schritt vor; Physik, manuelle Schalen und geordnete Ereigniswiedergabe bleiben später.

Die Kartenkritik betrifft ausdrücklich die klassische Originalvariante: Infanterist, Reiter und Kanone ersetzen Strichsymbole und kleines Landfenster; gut sichtbares Auswahlhäkchen am freiliegenden Kartenrand. Vorbereitete Oger-/Wolfsreiter-/Katapultillustrationen bleiben getrennte spätere Ausstattung. Keine klassische Karte stillschweigend zur Fantasiekarte umwidmen.

Echte Guesstimate-Köpfe im Goldkreis, gemeinsame Materialien und jadegrüne Goldbuttons werden durch dieselben kanonischen Komponenten eingebaut. Sechs Plätze und zusätzliche Neutralarmee sichtbar geprüft. 97 Python-/96 JavaScript-Tests bestanden; menschliche Mehrspieler-Abnahme bleibt offen. Details und nächste Meilensteine in CONQUEST_REFERENCE_UI_2026-11-04.md; der vorherige Pauseneintrag ist historisch.


### 04.11.2026 – Nutzerkorrektur: Raum weicht der durchgehenden Tischfläche

Der Nutzer beschreibt die bisherige Kombination von frontalem Holzrahmen und perspektivischem Raum als umgekippte Tischplatte und entscheidet anschließend: Der Raum darf für den gemütlichen Tisch weichen; die Karte soll weiter verstellbar bleiben. Diese aktuelle ausdrückliche Entscheidung ersetzt den bisherigen Erhalt des Kamin-/Sessel-/Teppichraums in der aktiven Tischansicht. Keine parallele zweite aktive Raumvariante anbieten.

Umgesetzt: durchgehender warm beleuchteter Walnusshintergrund, vereinfachte äußere Rahmung und transparente Bedien-/Würfelbereiche auf demselben Tisch. Echte Köpfe, Jadebuttons, klassische Karten und frei verstellbarer Kartenblick bleiben. Original-Raumbilder und Werkstattfabrik erhalten, im aktiven Spiel nicht geladen. Details und Prüfumfang: CONQUEST_TISCH_2026-11-04.md. Die Gestaltung wartet weiter auf Nutzerabnahme.


### 04.11.2026 – Erneuter Referenzvergleich und getrennte Würfelverfahren

Nutzer legt die verbindliche Referenz erneut neben den aktuellen Spielstand. Original-Weltkarte und runde Spielsteine dürfen vorerst bleiben. Trotz passender Materialansätze fehlen noch die kräftige Brettfassung, die zusammenhängende kompakte Konsole, vollständige farbige Spielerplätze und getrennte rot/blaue Würfelfächer. Technische Tests sind keine gestalterische Abnahme; Referenzgestaltung bleibt offen.

Verbindliche Präzisierung: Selberwürfeln soll die vorhandene Animation von Würfeltisch/Kniffel verwenden, nicht die neue kurze Conquest-Drehbewegung. Die Schnellansicht behält die liegenden Ergebniswürfel mit klar lesbaren oberen Augen; tatsächlich gezählter Wert muss oben liegen. Die kleinen bisherigen Würfel darüber waren die Anzahlwahl und sind jetzt zur Vermeidung der Verwechslung durch beschriftete 1/2/3 ersetzt.

Recherche samt tatsächlicher Fünf-Würfel-Probe mit unveränderten Original-Würfeltischfunktionen, Grenzen der lokalen SDK-Version und konkrete Reihenfolge: CONQUEST_REFERENZABGLEICH_2026-11-04.md. Ein gemeinsamer Würfelbaustein ist der empfohlene nächste technische Unterbau, kein schon angeschlossener manueller Conquest-Modus. Vorhandener ruhiger Holztisch ohne Raum bleibt maßgeblich. Fantasiekarte/Figuren bleiben später.

### 04.11.2026 – Aktuelle Entscheidung: zuerst feste Gesamtgestaltung

Der Nutzer hält die optische Abweichung vom verbindlichen Entwurf weiterhin
für zu groß und liefert den tiefen Holz-/Goldrahmen als Detailreferenz erneut.
Die Fassung ist ein Fenster in die Welt; im Ausschnitt gehört keine weitere
Holzunterlage unter die Karte. Danach ausdrücklich neu festgelegt: Perspektive
wie im Entwurf festhalten, Winkelsteuerung entfernen, Originalkarte in denselben
Entwurf einsetzen. Erst wenn beide Karten und übrige Spielansicht passen,
wieder über eine verstellbare Kamera sprechen. Diese Entscheidung ersetzt die
bisherige aktive Winkelfahrt und verschiebt auch den nächsten technischen
Würfelanschluss hinter die offene Gestaltungsprüfung.

Offline-Stand46 setzt eine feste leicht schräge Perspektive und die vertiefte
gemeinsame Fassung um. Konsole, ganze farbige Spielerplaketten und getrennte
rot/blaue Ergebnisfächer näher an der Referenz. Weltkarte/Original-Steine dürfen
bleiben; kein zweiter spielbarer Fantasieplan behauptet. Kein Raum wieder
eingeführt. Bericht: CONQUEST_FESTE_REFERENZ_2026-11-04.md. Übergabe für den
gewünschten neuen Chat: CONQUEST_NEUER_CHAT_2026-11-04.md. Technischer
Übergabepunkt ist keine gestalterische Abnahme durch den Nutzer.


### 04.11.2026 – Beide Kartengestaltungen in denselben Komponenten zur Sichtprüfung

Stand47/Porträt-CSS6: proportionierte feste Brettöffnung, gemeinsame größere
Porträts und vertiefte Holz-/Bronzefächer. Die Originalwelt bleibt in der
normalen Partie. Neue eingabelose Fantasie-Gestaltungsprobe auf demselben
Dienst mit denselben Komponenten; noch keine validierte spielbare Geografie.
Sichtbar im laufenden Offline1.3 geprüft, optische Nutzerabnahme offen.
Bericht und Bildaufträge: [CONQUEST_GESTALTUNGSABGLEICH_2026-11-04.md](CONQUEST_GESTALTUNGSABGLEICH_2026-11-04.md).
Kamera und Würfelphysik bleiben bis zur gestalterischen Einigung zurückgestellt.


### 04.11.2026 – Zurückgewiesenen Stand 47 durch Stand 48 zur Abnahme ersetzt

Nach ausdrücklicher Umsetzungserlaubnis: vorhandenen Tischentwurf mit ergänzten
Brettfugen übernommen, Samtfächer und übrige Referenzbauteile abgeleitet,
Originalkarte ohne erzeugten Wasserrand eingepasst. Gemeinsame neue Würfel in
Schnellmodus und Selberwürfeln; bestehender lokaler Anbieter gekapselt.
Figurenreaktionen ergänzt. Keine optische Zustimmung vorausgesetzt.
Aktuell: [Vorlagenaufbau und Prüfgrenzen](CONQUEST_VORLAGENAUFBAU_2026-11-04.md)
und [15-Punkte-Liste](CONQUEST_TODO_REFERENZTREUE_2026-11-04.md).
