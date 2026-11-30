# Fugger II in Offline-Guesstimate 1.3

Stand: 06.11.2026. Lokal eingebaut; keine Übertragung oder Aktivierung auf dem öffentlichen Server.

Die Fugger-Kachel verwendet das überarbeitete gemalte Kaufmannsmotiv `static/fugger-ii-tile-v2.png`. Die Einbindung in die gemeinsame Kachel wurde im angemeldeten Offline-Browser sichtbar geprüft. Das gemeinsame Aufspielpaket enthält außerdem alle zum vorhandenen F5/F9-Aufbauhelfer von Traders gehörenden Module, Binärdateien und Menübilder; die relativen Laufzeitverweise beider Emulator-Dienste werden beim Paketbau auf Vollständigkeit geprüft. Neun gezielte Traders-Aufbau-/Ticketprüfungen erneut bestanden. Persönliche Traders-Vorlagen bleiben außerhalb des Pakets.

## Spielen

Den bisherigen festen Guesstimate-Starter verwenden. Dann **Games Collection → PC-Spiele → Die Fugger II** öffnen. Direkter lokaler Einstieg: http://127.0.0.1:8784/karten/pc-spiele/fugger-ii . Der gewünschte Alias `/GamesCollection/Pc-Spiele/FuggerII` führt dorthin und berücksichtigt den vorhandenen Guesstimate-Präfix.

Alle verwenden ihre bestehenden Guesstimate-Konten. Vor dem Spielstart derselben Lobby beitreten. Neue Partien öffnen das Originalmenü. Dort die gewünschte Anzahl menschlicher Spieler, Namen und Optionen ausdrücklich einstellen; die Web-Lobby verändert diese Originaleinstellungen nicht automatisch.

Alle sehen dieselbe DOSBox. Der aktive Spieler oder der Host übergibt Maus und Tastatur durch Anklicken des nächsten verbundenen Avatars. Die Avatare verwenden die gemeinsame Guesstimate-Profilkomponente. Der Zugwechsel im Originalspiel bleibt manuell. Die Kachel unterstützt bis zu sechs Browserplätze; dies ist keine automatische Zuordnung zu den Namen des Originalspiels.

Der Host kann pausieren, fortsetzen, die Sitzung sichern, eine Sicherung laden, die Partie neu beginnen oder die Lobby beenden. Sichern pausiert die Partie. Ein Neubeginn archiviert die bisherige Sicherung privat im Raumordner. Verlassene Plätze bleiben nach dem Start für denselben Benutzer reserviert. Neue Mitspieler kommen vor dem Start hinzu. Ein Konto kann einen Spieltab gleichzeitig verwenden.

Der zuletzt gesicherte Prototyp-Spielstand wurde unverändert in Stormseeds neue Fugger-Lobby 1 übernommen. Die Sicherung des Imports bleibt zusätzlich erhalten. Das vorhandene Einspielerspiel wurde nicht in eine neue Mehrspielerpartie umgestellt.

## Laufzeit und Daten

- Einziger Offline-Webdienst: Version 1.3, Port 8784, vorhandene Datenbank und Sitzungsschlüssel. Der feste Starter verwaltet Traders (8792) und Fugger (8797) gemeinsam.
- Fugger-Hilfsdienst bindet ausschließlich an Loopback. Browserzugang erfordert ein kurz gültiges, spiel-, raum-, konto- und platzgebundenes HMAC-Ticket. Kein anonymer Beitritt oder lokaler Host-Bypass aus dem Prototyp übernommen.
- Eigene Tabellen `fugger_rooms`/`fugger_members`; eigene Laufzeit `runtime/fugger/rooms/<id>`. Keine iKühe-Einsätze und keine Änderung der Traders-/Conquest-Regeln.
- Bis zu vier offene Lobbys, davon höchstens zwei laufende Emulatoren. Damit bleibt die lokale Speicherlast begrenzt.
- Privates Spielpaket `runtime/fugger/fugger2.jsdos`; außerhalb der statisch ausgelieferten Dateien. CD-Daten werden intern entpackt eingebunden. Das Originalverzeichnis bleibt erhalten.
- Die Vorlage enthält keine alten `CONFIG/GAME*.DAT`-Speicherdateien. Die fünf gespeicherten Spielbeschreibungen wurden durch den leeren CD-Katalog ersetzt; die funktionierenden Installations-, Grafik- und Medieneinstellungen bleiben erhalten. Die unveränderte CD-Gesamtkonfiguration passt nicht zu dieser installierten DOS-Kopie. `deploy/clean_fugger_bundle.py` prüft das bekannte Format und erzeugt die bereinigte Ableitung, ohne die Vorlage zu überschreiben.
- Nach einem geregelten gemeinsamen Neustart werden gesicherte Partien pausiert geladen. Ohne Sicherung kehrt die Lobby in die Vorbereitung zurück. Bei einem harten Absturz gilt die zuletzt geschriebene Sicherung; vor einer längeren Pause ausdrücklich sichern.
- Bild: verlustfreie RGBA-Änderungen mit WebSocket-Kompression; ursprüngliche Farbkorrektur und absolute Maussteuerung übernommen. Echte Internet-Latenz ist noch nicht abgenommen.
- Der separate Prototyp auf 8796 wurde nach der Übernahme beendet. Die bekannten Fugger-Starter öffnen jetzt den gemeinsamen Offline-Stand.

## Prüfstand

42 Python-Prüfungen für Fugger, Traders und gemeinsame Lobby-Seiten bestanden; nach der abschließenden Fugger-Statuskorrektur die sieben Fugger-Prüfungen nochmals bestanden. Sechs Node-Prüfungen für Bildpakete, Eingabefreigaben und Tickets sowie ein echter Originalspiel-Test bestanden: zwei getrennte DOSBox-Räume, drei Verbindungen, identische Bilder im selben Raum, Konten-/Raumsperren, Übergabe, veraltete Eingaben, isoliertes Pausieren, Platzrückkehr, Archivierung und Wiederherstellung nach vollständigem Dienstneustart.

Direkt in der bestehenden Offline-Oberfläche geprüft: Kachel, Anmeldung mit vorhandenem Konto, echte Profilkomponente, persönliche Sicherungsübernahme, Fortsetzen/Sichern sowie gemeinsamer Neustart. Automatische Verbindungen sind keine menschliche Mehrspieler-Abnahme. Offen bleiben ein kompletter Hotseat-Zugwechsel mit zwei echten Konten, ein Test von getrennten Rechnern über Internet und die Linux-/HTTPS-Abnahme vor einer gesondert freizugebenden Veröffentlichung.

Zusätzlich 28 Prüfungen für den festen Offline-Starter und die Traders-Lobbyverwaltung bestanden; darin sind bereits zuvor geprüfte Traders-Fälle erneut enthalten. Die Abhängigkeiten wurden über ein frisches `npm ci --ignore-scripts` installiert und sämtliche Paketdateien mit der laufenden Installation verglichen.

Die aktuellen 108 Conquest-Paketdateien stimmen weiterhin mit `release-assets/conquest-motion-20261105.json` überein. Die geschützten Traders-/Conquest-Quelldateien wurden bei diesem Einbau nicht verändert. Traders-Avatar-Bestätigungen sind weiterhin nur vorgemerkt. Die jüngsten Conquest-Bewegungen warten weiterhin auf Nutzerabnahme.

## Später gemeinsam aufspielen

Das gemeinsame Archiv wird aus den aktuellen Dateien der Fugger-Integration, dem Conquest-Paket und den bereits integrierten Traders-Korrekturen gebildet. Doppelte Pfade erscheinen einmal mit dem aktuellen Inhalt. Historische Einzelarchive nicht danach darüberkopieren. Der Manifestindex nennt Dateien und Hashes. Das private Spielpaket ist erforderlich; Datenbanken, Konten, Sitzungsschlüssel, Gateway-Schlüssel und persönliche Spielstände gehören nicht in das Übertragungspaket.

Vor einer späteren Veröffentlichung den tatsächlichen Serverstand vergleichen und sichern. Versionswechsel separat abstimmen. Unter Linux die gepinnten Abhängigkeiten mit `npm ci --ignore-scripts` im Fugger-Dienst installieren, `deploy/prepare_fugger.py` als Anwendungskonto ausführen, den vorbereiteten Dienst `guesstimate-fugger.service` sowie den WebSocket-Abschnitt aus `fugger-nginx-location.conf` nach Prüfung einrichten. Die bestehende Web-Anwendung legt die beiden neuen Tabellen an. Das Skript `recover_fugger.py` stellt nur Fugger-Partien wieder her. Öffentliche URL und erlaubte Herkunft auf den tatsächlichen Host abstimmen. Diese Server-Bausteine wurden vorbereitet, nicht auf Linux aktiviert oder öffentlich geprüft.

Das Paket ist ein lokaler Übergabestand. Es enthält keine Freigabe zum Veröffentlichen und keine neue Traders-Rekonstruktionsengine.

Gemeinsames Archiv: `runtime/fugger-handoff-20261106/offline-1.3-fugger-traders-conquest.zip`. Dateiliste und Hash: `release-assets/offline-1.3-fugger-traders-conquest-20261106.json`. Fugger-spezifischer Prüfstand: `release-assets/fugger-offline-20261106.json`. Das gemeinsame Archiv enthält das erforderliche private Originalspielpaket und gehört nicht in einen öffentlichen Downloadordner. Die reine Fugger-Quelltext-Ergänzung liegt daneben als `fugger-source-update.zip`. Der Windows-Starter wird separat lokal bereitgehalten; die Server-Einrichtung benötigt ihn nicht.
