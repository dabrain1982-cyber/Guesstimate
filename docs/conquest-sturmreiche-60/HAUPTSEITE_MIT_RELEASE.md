# Mit dem naechsten Conquest-Update: breitere Rangliste

Jan hat am 02.12.2026 ausdruecklich die bisher gleiche Breite der linken und
rechten Startseitenspalte aufgehoben. Bei 100 Prozent Browserzoom wurden die
Spielernamen rechts stark abgekuerzt. Die rechte Spalte bekommt mehr Platz;
der Hotfix soll zusammen mit dem heute geplanten Conquest-Update erscheinen.
Dieser Auftrag enthaelt keine sofortige Liveschaltung.

## Vorbereitet in der gemeinsamen Offline-1.5

- `static/quiz-arena.css`: Die bestehende `.variant-a-stage` verwendet getrennte
  Variablen fuer Profil- und Ranglistenbreite. Profilbreite wie bisher, Rangliste
  auf Desktop 520 bis 600 CSS-Pixel. Gesamtraster maximal 1660 statt 1400 Pixel,
  damit die zusaetzliche Breite auch den freien seitlichen Platz nutzt.
  Unter 1181 Pixel Fensterbreite nutzt die Rangliste eine eigene volle Zeile,
  damit die mittlere Spieleansicht nicht zu schmal wird.
- `templates/base.html`: Cacheversion von `quiz-arena.css` auf 79 erhoeht.
- Bestehendes Ranglisten-Markup, Avatar-/Namensschildkomponente, Hoehenabgleich
  und internes Scrollen werden wiederverwendet.

## Verbindliche Aufnahme in das gemeinsame Paket

Im Projekt-Hauptordner `D:\Guesstimate` liegt die Registrierung
`releases/pending-conquest-home-ranking-20261202.json`. Sie verweist auf das
eingefrorene Zusatzpaket
`release-assets/Rangliste-breiter-fuer-Conquest-20261202.zip` und dessen Manifest.
Das Paket enthaelt ausschliesslich die beiden oben genannten Laufzeitdateien.
Es ist ein Zusatz zum neuesten Conquest-Stand, kein eigenstaendiger Installer.
Die beiden Dateien muessen im selben neuen Conquest-Release enthalten sein.

Die Ausgangshashes stammen aus dem importierten Livecommit
`03b670f57d4d143e3f0d65d536069622672c0907`. Vor Aktivierung gegen die dann
tatsaechlichen Serverdateien pruefen. Werden diese gemeinsamen Dateien bis
dahin weiter bearbeitet, die aktuelle Fassung zusammenfuehren und die
Paketbindung aktualisieren; keine andere Arbeit mit der eingefrorenen Kopie
ueberschreiben. Keine alten Hotel-/Conquest-Pakete vom November verwenden.

## Noch vor Veroeffentlichung zu pruefen

Die sichtbare Browserabnahme bei 100 Prozent Zoom steht noch aus, weil die
Browseranbindung dieser Sitzung nicht verfuegbar ist. Eine isolierte
Vorlagenpruefung ersetzt diese Sichtpruefung nicht. Im angemeldeten Spiel
insbesondere Tages-/Wochenliste und iKuehe mit laengeren Namen kontrollieren,
inklusive Wochenstrichen, Punkten, Profil-Links und internem Scrollen.

Beim gemeinsamen Live-Update gelten die ueblichen Fragen-/Releasepruefungen
und anschliessend die tatsaechliche Live-Sichtpruefung. Der vorhandene
Offline-Dienst auf Port 8784 und alle persoenlichen Daten bleiben erhalten.
