# Vorgemerkte Änderungen für Traders1

## Fehlende Bestätigungen links neben dem Spielbild

Auftrag vom05.11.2026. Status: **am06.11.2026 in Offline1.3 eingebaut und im Original-Emulator/Browser geprüft; Live aktiviert, öffentlicher Klicktest in der pausierten Partie offen**. Dieser Wunsch betrifft die Bedienung von Traders1 in Offline1.3; die Originaldateien und vorhandenen Spielstände bleiben erhalten.

Sobald das Spiel auf einen Klick beziehungsweise eine Bestätigung von Spielern wartet, erscheinen links neben dem Spielmonitor die zugehörigen Spielerfiguren/Avatare. Alle vier Spielerplätze werden unterstützt. Sichtbar sind jeweils die Spieler, deren Bestätigung noch fehlt.

Ein Klick auf einen dort angezeigten Avatar löst dieselbe reguläre Bestätigung aus wie der bisherige Avatar-Klick. Sobald diese Bestätigung angenommen wurde, verschwindet der betreffende Avatar aus der linken Anzeige. Die übrigen ausstehenden Avatare bleiben stehen. Sind alle Bestätigungen erledigt, ist die Anzeige leer und das Spiel setzt seinen normalen Ablauf fort. Bei der nächsten erforderlichen Bestätigung erscheinen die betreffenden Avatare erneut.

Vor der Umsetzung müssen alle entsprechenden Wartezustände des Originals und ihre vorhandenen Klickwege identifiziert werden. Die Anzeige muss den tatsächlichen Bestätigungszustand verwenden; sie darf keinen Fortschritt durch bloßes Ausblenden oder automatisches Bestätigen vorspiegeln.

Abnahme am laufenden Spiel: einzeln ausstehender Spieler, mehrere ausstehende Spieler und alle vier Plätze; Klick entfernt jeweils nur die bestätigte Figur; keine fehlende Bestätigung lässt das Spiel unbemerkt warten; Wiedererscheinen bei einer späteren Bestätigungsphase. Vorhandene Spielerzuordnung und Eingaberechte beachten. Umsetzung ausschließlich im bestehenden Offline1.3-Stand.

Nachweise und genaue Abdeckung: [TRADERS_BESTAETIGUNGEN_2026-11-06.md](TRADERS_BESTAETIGUNGEN_2026-11-06.md). Die zentrale Weiter-Bestätigung ist umgesetzt.
