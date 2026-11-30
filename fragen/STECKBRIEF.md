# Verbindlicher Fragen-Steckbrief

Alle Fragen besitzen `id`, `question_type`, `prompt`, `answer`, `explanation`,
`source` und `subject_keys`. Die Quelle besitzt immer `status`, `verified_on`
und eine nicht leere Liste `references` mit `title` und einer HTTPS-`url`.

Auswahlfragen ergänzen `options`, Paarfragen `left` und `right`,
Reihenfolgefragen `items` und Schätzfragen `unit`. Diese vier Fragearten
besitzen außerdem immer `primary_category`, `subtopic` und `tags`. Die
Tags enthalten exakt `topics`, `entities`, `genres`, `regions` und `eras`.

Die vorbereitete Zwei-Gruppen-Zuordnung ergänzt `groups` mit den Bezeichnungen
`A` und `B` sowie genau sieben eindeutige `items`. `answer` ordnet jeden Begriff
`A`, `B` oder `both` zu; jede Runde verwendet alle drei Antwortarten mindestens
einmal. Auch diese Frageart besitzt die Themenfelder und den vollständigen
Quellen-Steckbrief.

Wahr-oder-falsch-Fragen enthalten bewusst keine Kategorien-, Unterthemen- oder
Tag-Felder. Das ist ihr einheitlicher Steckbrief und keine Ausnahme einzelner
Fragen.

## Ausgeschlossene Themen

Religionsfragen sind nicht Bestandteil von Guesstimate. Glaubenslehren,
heilige Schriften, religiöse Ämter, Riten, Feste und Bekenntnisse dürfen nicht
der Wissenskern einer Frage sein. Eine beiläufige Erwähnung in einer echten
Geografie-, Kunst- oder Geschichtsfrage ist nur zulässig, wenn die Auflösung
kein Religionswissen verlangt.

## Anspruch und Fairness

Maßstab sind verständliche, interessante und dennoch anspruchsvolle Fragen wie
die Kometenschweif-Frage: Eine vertraute Vorstellung wird an einem überraschenden,
erklärbaren Zusammenhang geprüft. Eine unbekannte Antwort allein macht noch
keine gute schwere Frage.

- Allgemeinwissen, Alltagserfahrung, plausible Ausschlüsse oder ein Denkweg
  müssen einen erkennbaren Ansatz bieten. Die Erklärung liefert Erkenntniswert.
- Freie Spezialzahlen, enge Tabellenwerte und bloßes Erinnern unbekannter Namen
  sind kein Ersatz für einen interessanten Zusammenhang.
- Schätzungen brauchen einen vorstellbaren Gegenstand oder konkrete Anhaltspunkte
  für die Größenordnung. Notwendige Vergleichswerte gehören in die Frage.
- Bei Paaren dürfen nicht alle Zuordnungen von unerklärten Fachbegriffen abhängen.
  Bekannte Beispiele und verständliche Beschreibungen ermöglichen Teilwissen.
- Reihenfolgen prüfen verständliche Abläufe oder deutlich unterscheidbare Größen.
  Unbekannte Veranstaltungsabläufe und kaum unterscheidbare Kennzahlen entfallen.
- Auswahlfragen verwenden plausible falsche Antworten, die verbreitete Annahmen
  oder benachbarte Erklärungen prüfen. Alberne Alternativen sind zu vermeiden.
- Redaktionelle Begründungen und Hinweise auf frühere Fragefassungen gehören
  in die Prüfdokumentation, nicht in die Erklärung im Spiel.

Diese Kriterien sind redaktionelle Anforderungen, keine gemessenen Lösungsquoten.
Die Wirkung ist nach regulären Spieltagen zu beurteilen; persönliche frühere
Punktzahlen sind Vergleichswerte und keine garantierte Punktvorgabe.

## Fassungen und Aussonderung

Alte Fragen und IDs bleiben für gespeicherte Runden und die Nutzungshistorie
erhalten. `manifest.json` benennt die separate Datei `auswahlregeln.json`:
Sie sperrt ungeeignete Fassungen für neue Auswahlen und ordnet neue IDs zu.
Eine Überarbeitung (`revision`) übernimmt den Verbrauch ihres Vorgängers über
ID oder Inhaltsfingerabdruck, auch bei einem Formatwechsel. Ein sachlich neuer
Ersatz (`replacement`) erhält einen eigenen Verbrauchsstatus. Dafür werden
keine alten Ergebnisse oder Nutzungseinträge verändert. Bereits reservierte
Runden bleiben erhalten. Beide Auswahlwege und die Vorratsanzeige beachten
dieselben Sperren.

## Sprache

- Der Fragetext muss beim ersten Vorlesen verständlich sein.
- Ein Satz prüft nur einen Gedanken.
- Geläufige Wörter sind Fachsprache und Verwaltungssprache vorzuziehen.
- Notwendige Fachbegriffe werden im Satz kurz verständlich gemacht.
- Nebensätze, Passivketten, doppelte Verneinungen und austauschbare
  Sammelformulierungen werden vermieden.
- Der Fragetext bleibt in der Regel unter 160 Zeichen. Eine längere Erklärung
  gehört in `explanation`, nicht in die Frage.

Schwerfällig: Bei einem präparierten Klavier verändern Gegenstände zwischen
oder auf den Saiten den Klang.

Klar: Bei einem „präparierten Klavier“ verändern Schrauben, Filz oder andere
Gegenstände an den Saiten den Klang.

Vor dem Speichern und vor jeder Veröffentlichung ist auszuführen:

```bash
python3 deploy/validate_question_library.py
```
