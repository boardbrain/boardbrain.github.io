# Änderungsprotokoll

Alle nennenswerten Änderungen an BoardBrain stehen in dieser Datei. Der Aufbau folgt [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), die Versionsnummern folgen [Semantic Versioning](https://semver.org/lang/de/).

Je Version gibt es nach Bedarf die Abschnitte *Neu*, *Geändert*, *Behoben*, *Entfernt* und *Sicherheit*.

## [Unveröffentlicht]

### Neu

- Neuer Bereich „Daten“ in der Kartenhand. Unter „Export“ ein Backup aller Daten als Datei, zum Speichern auf dem Gerät oder zum Teilen, mit Zeitpunkt des letzten Backups und den Änderungen seitdem.
- Teilexport für Freunde: die zuletzt eingetragenen Partien eines Tisches mit einem Tipp, einzelne Partien eines Tisches mit Filter nach Spiel, ganze Tische oder Spiele. Die Datei nennt Datum, Uhrzeit und Umfang.
- Viele Partien, Tische oder Spiele auf einmal markieren: eine Zeile gedrückt halten und über weitere ziehen.
- Die Diagnose nennt das Exportformat, die Sicherungspunkte und die letzte Vollsicherung.
- Sicherungspunkte: Die App sichert alle Daten von selbst, etwa vor dem Löschen oder Ändern eines Ergebnisses und einmal am Tag. Unter „Daten“, „Sicherung“ lässt sich ein früherer Stand wiederherstellen; vorher zeigt die App, was verloren geht, zurückkommt oder zurückgesetzt wird, danach lässt es sich rückgängig machen. Mit „Sicherungspunkt anlegen“ auch von Hand.
- Die App bittet den Browser, ihre Daten nicht von selbst zu löschen, und warnt unter „Sicherung“, wenn er das nicht zusagt, mit Abhilfen.
- Ein Hinweis auf dem Start („Warum ein Backup?“) erklärt einmal, wann Daten verloren gehen können, was auf diesem Gerät hilft und dass nur ein Backup schützt.
- Updates nur nach Bestätigung: Liegt eine neue Version bereit, steht oben auf dem Start „Neue Version“. Ein Tipp darauf zeigt die Versionen und das letzte Backup und bietet „Mit Backup aktualisieren“ oder „Ohne Backup aktualisieren“. Vorher legt die App den Sicherungspunkt „Vor Update“ an; danach meldet sie kurz die neue Version. Während einer Partie oder eines Notizblocks sagt der Hinweis, dass sie zuerst beendet werden muss.
- Startet eine neue Version nicht, führt „Vorige Version starten“ zurück; die Daten bleiben unverändert. Wurden die Daten schon von einer neueren Version geändert, führt „Neueste Version starten“ zu ihr.
- Die Diagnose nennt die Builds (aktiv, neuester, Rückweg) und einen laufenden Notizblock.
- Hinweise auf dem Start liegen über dem Logo und verschieben nichts. Mehrere bilden einen Stapel; seitliches Wischen oder ein Tipp auf „1/2“ zeigt den nächsten.

### Geändert

- Die Statistik zeigt Ø Platz und Ø Punkte mit zwei Nachkommastellen, etwa „1,96“ statt „2,0“.
- Die Karte nach dem Speichern eines Ergebnisses erscheint ganz oben über dem Logo und lässt sich nach oben oder zur Seite wegwischen.
- Eine laufende Partie zeigt der Start nicht mehr oben als „… spielt gerade“, sondern am Stapel „Partie“ mit Spiel und Tisch, wie beim Notizblock.

### Behoben

- Die Rangliste der Statistik ordnet nach dem Wert, den sie anzeigt. Zeigen zwei Personen denselben Wert, entscheiden die Siege; vorher konnte eine Person mit weniger Siegen vorn stehen, obwohl beide gleich dastanden. Ebenso beim Paradespiel mit gleicher Siegquote.
- Lange Namen in der Zeile „Notizblock“ auf dem Start enden mit „…“, statt mitten im Wort abgeschnitten zu werden.
- In der installierten App unter Android (Brave) bleibt die Kartenhand nach dem Neuladen, etwa über „Zum Start“ nach einem Fehler, sichtbar und sitzt am unteren Rand.

## [0.3.1] – 2026-12-02

Kleine Verbesserungen zu 0.3.0. Gespeicherte Daten bleiben erhalten. Eine neue Version wird aktiv, sobald die App ganz geschlossen und wieder geöffnet wird.

### Geändert

- Die Erklärung „So rechnet die Statistik“ beginnt mit Podest und Rangliste, folgt danach dem Aufbau der Seite und ist kürzer gefasst.

### Behoben

- Ein Tipp auf die Meldung nach dem Speichern eines Ergebnisses öffnet immer die Ergebnisse des Tisches, auch kurz bevor die Meldung verschwindet.
- Ein Tipp auf einen Knopf, dessen Beschriftung gerade wechselt (etwa von „Losen“ zu „Weiter“ in der Partie), geht nicht mehr verloren.

## [0.3.0] – 2026-11-30

Zweite Testversion: Ergebnisse eintragen und auswerten, für Catan und eigene Spiele. Jeder Tisch hat jetzt seine Ergebnisse und seine Statistik. Eine neue Version wird aktiv, sobald die App ganz geschlossen und wieder geöffnet wird. Weil es eine Testversion ist, gibt es für gespeicherte Daten noch keine Zusage.

**Wichtig vor dem Update:** Eine laufende Partie vor dem Update beenden. Eine mit 0.2.0 begonnene Partie lässt sich danach nur noch beenden.

### Neu

- Ergebnis eintragen: Unter „Partie“ stehen alle Spiele zur Auswahl, sortiert nach „zuletzt gespielt“ oder A–Z und durchsuchbar. Nach dem Tisch folgen Sieger, Punkte oder Rangfolge, Datum und Uhrzeit, Notizen; bei Catan dazu Spielversion, Spieldauer und Farben.
- Das Ergebnis einer laufenden Partie Catan lässt sich direkt aus der Partie eintragen. Eine Uhr misst die Spieldauer, auch mit Pause.
- Eigene Spiele können Punkte zählen: Es gewinnen die meisten oder die wenigsten Punkte. Ohne Punkte lässt sich eine Rangfolge von Hand eintragen.
- Notizblock für eigene Spiele mit Punkten: schreibt die Punkte Runde für Runde mit, zeigt Stand und Plätze, erinnert an ein Ziel und füllt am Ende das Ergebnis aus.
- Tischseite mit den Reitern „Am Tisch“, „Ergebnisse“ und „Statistik“. Ergebnisse lassen sich ansehen, bearbeiten und löschen. Ein gelöschtes Ergebnis ist endgültig weg.
- Statistik je Tisch: Podest, Rangliste mit Form und Kennzahlen, aktuelle Serie, Rekorde, Plätze, Partien je Spiel und der Verlauf der Siege als Diagramm. Filter nach Spiel, Spielversion und Zeitraum. Alle Tische stehen unter der neuen Karte „Statistik“ in der Kartenhand.
- Personenseite mit den Reitern „Tische“ (Rang und Siege je Tisch) und „Ergebnisse“ (alle Partien der Person).
- „Letzte Partien“ in der Verwaltung: alle Partien aller Tische, mit Suche.
- Die Diagnose zählt auch die Ergebnisse.

### Geändert

- Neue Personenfarben mit einfachen Namen; Personen erscheinen als Spielkarten.
- Startansicht mit zwei Karten als Logo; die Kartenhand gleitet ruhiger.
- Ein neuer Tisch bekommt keinen Namensvorschlag mehr.
- Die Eingabetaste der Bildschirmtastatur speichert in den Editoren nicht mehr, sie schließt nur die Tastatur.
- Auf dem iPad bleibt der obere Rand der installierten App scharf.

### Behoben

- Wird ein Stein angetippt, während er noch aufblinkt, bleibt die Inszenierung für den Rest der Partie erhalten.
- Beim Anlegen eines Tisches mit vielen oder langen Namen lässt sich die Seite auf schmalen Bildschirmen nicht mehr seitlich verschieben.
- Das Teilen-Menü in Safari auf dem iPad zeigt keine Fehlerseite mehr.

## [0.2.0] – 2026-11-13

Erste Testversion zum Ausprobieren am Spieleabend: Personen und Tische anlegen und eine Partie Catan fair auslosen lassen. Ergebnisse und Statistik kommen mit den nächsten Versionen. Weil es eine Testversion ist, können gespeicherte Daten bei einem späteren Update verloren gehen. Eine neue Version wird aktiv, sobald die App ganz geschlossen und wieder geöffnet wird.

### Neu

- Personen, Tische und eigene Spiele anlegen und bearbeiten; jede Person bekommt am Tisch ihre Farbe.
- Neue Partie Catan vorbereiten: Tisch, Personen, Basisspiel oder Städte & Ritter und Startrohstoffe wählen.
- Faire Auslosung Schritt für Schritt: Reihenfolge, Startplätze von Gebäuden und Straßen auf dem Brett und Startrohstoffe. Jedes Ergebnis ist gespeichert, bevor es gezeigt wird.
- Inszenierung: Karten werden gemischt und gezogen, Gebäude und Straßen blinken auf, bevor sie gesetzt werden. Im Spannungsmodus scheiden Plätze nach und nach aus, bis zum Duell. Mit „Animation überspringen“ geht es sofort weiter.
- Einzelne Schritte wiederholen, auch durch Antippen eines Steins auf dem Brett; mit „Rückblick“ und „Blättern“ frühere Schritte ansehen.
- Eine laufende Partie bleibt gespeichert und geht nach einem Neustart weiter.
- Die App lässt sich auf dem Startbildschirm installieren und funktioniert ohne Internet.
- Startansicht mit den Bereichen als Kartenhand.
- Diagnose mit Zusammenfassung, Bericht zum Teilen und Würfeltest.

### Geändert

- Eigener Fehlerbildschirm, jetzt auch bei Fehlern in einer einzelnen Ansicht.

## [0.1.0] – 2026-10-07

Erste Veröffentlichung: ein technischer Platzhalter, der zeigt, dass Aufbau, Prüfungen und Veröffentlichung funktionieren. Die eigentlichen Funktionen für den Spieleabend folgen in den nächsten Versionen.

### Neu

- Diagnoseansicht: zeigt die Version der App und prüft, ob das Gerät alle Voraussetzungen erfüllt (sichere Verbindung, Erzeugen von Kennungen, Service Worker, Speicher). Ob der Speicher geschützt und die App installiert ist, erscheint als Information.
- Fehlerbildschirm: Stürzt die App unerwartet ab, erscheint ein Hinweis mit der Schaltfläche „Neu laden“ statt einer leeren Seite.

### Sicherheit

- Die App lädt Inhalte nur von ihrer eigenen Adresse (Content Security Policy).

[Unveröffentlicht]: https://github.com/boardbrain/boardbrain.github.io/compare/v0.3.1...HEAD
[0.3.1]: https://github.com/boardbrain/boardbrain.github.io/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/boardbrain/boardbrain.github.io/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/boardbrain/boardbrain.github.io/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/boardbrain/boardbrain.github.io/releases/tag/v0.1.0
