# Änderungsprotokoll

Alle nennenswerten Änderungen an BoardBrain stehen in dieser Datei. Der Aufbau folgt [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), die Versionsnummern folgen [Semantic Versioning](https://semver.org/lang/de/).

Je Version gibt es nach Bedarf die Abschnitte *Neu*, *Geändert*, *Behoben*, *Entfernt* und *Sicherheit*.

## [Unveröffentlicht]

### Neu

- „Feedback“ in den Einstellungen und in „Was ist neu?“: mit wenigen Tipps eine E-Mail an den Entwickler, auch nur, um zu sagen, dass man die App nutzt. Die App selbst sendet nichts.

### Behoben

- Klappt weiter unten auf einer Seite etwas zu, springt sie nicht mehr nach oben, sondern fährt ruhig mit. Beim Import bleibt „Weiter“ nach dem Anlegen eines Tisches an seinem Platz.
- Ein Tipp geht auch dann nicht mehr verloren, wenn die Seite gerade zu etwas Aufgeklapptem gleitet: Sie hält beim Berühren an.
- „Vergleichen“ beim Import erscheint auch in kommenden Versionen von Safari, wenn ein Text gekürzt ist.
- In niedrigen, breiten Fenstern, z. B. auf dem iPad quer im Browser, rückt der Start beim Öffnen der App nicht mehr nach.

## [0.6.0] – 2026-12-28

Fünfte Testversion: Einstellungen und Feinschliff. Vier Designs mit Akzentfarben, „Ich hasse Catan!“, Bildschirm beim Notizblock an, freundliche Statistik, „Was ist neu?“ nach jedem Update; dazu eine ruhigere Bedienung. Gespeicherte Daten bleiben erhalten.

### Neu

- Einstellungen als fünfte Karte in der Kartenhand.
- Vier Designs zur Wahl: „Holz“ wie bisher, „Filz“, „Schiefer“ und „Samt“, jedes mit eigenen Akzentfarben. Die Wahl wirkt sofort und bleibt gespeichert.
- „Ich hasse Catan!“ blendet Catan überall aus, wo etwas Neues beginnt: in der Spielliste, bei den Spielen und an Tischen. Bisherige Catan-Ergebnisse bleiben in Ergebnissen und Statistik, und die Einstellung lässt sich jederzeit wieder ausschalten.
- „Bildschirm beim Notizblock an“: Auf Wunsch geht der Bildschirm nicht aus, solange ein Notizblock läuft und die App im Vordergrund ist. Kann ein Gerät das nicht, sagt es die Einstellung.
- „Freundliche Statistik“: auf Wunsch ohne Durststrecken und ohne „Letzter“.
- „Was ist neu?“ zeigt nach einem Update einmal die wichtigsten Neuerungen. In den Einstellungen lässt es sich bei der Versionsnummer jederzeit öffnen, auch für frühere Versionen.
- Ein Backup enthält jetzt auch die Einstellungen. Weichen sie beim Import von den eigenen ab, fragt die App „Meine behalten“ oder „Übernehmen“.
- Am Computer antworten Karten, Knöpfe und Zeilen auf den Mauszeiger.

### Geändert

- Beim Lesen nach unten gehört der ganze Bildschirm dem Inhalt. Beim Hochscrollen kommt der Kopf der Seite mit Zurück, Name und Knöpfen zurück, mit ihm auch der Filter, der bisher stehen blieb. Auf Tablet quer und PC stehen die Reiter dann in derselben Zeile.
- Beim Wechsel zwischen Seiten blendet die alte in die neue über.
- Die Kartenhand hat fünf Karten in einem sanften Bogen. Die gewählte Karte steht etwas höher, eine gedrückte hebt sich auch in der aufgefächerten Hand.
- Die Diagnose liegt in den Einstellungen statt in der Verwaltung und nennt auch die Einstellungen.
- Listen gehen nach dem ersten Buchstaben eines Namens: „🦊 Fuchs“ steht bei F.

### Behoben

- Der Sicherungspunkt „Täglich“ entsteht auch am Tag nach einem Import, nach dem Bearbeiten eines Ergebnisses und nach dem Umkehren der Wertung. Bisher fehlte er dann; Daten gingen dadurch nicht verloren.
- Buchstaben in den Spieler-Logos stehen auf jedem Gerät mittig. Beginnt ein Name mit einem Emoji, zeigt das Logo es ganz statt eines halben Zeichens.
- Nach dem Drehen des iPads bleibt zwischen den Kartenreihen keine Lücke mehr.
- Beim Bearbeiten eines Tisches ist der Ring um die erste Farbe am Handy nicht mehr abgeschnitten.
- Ein Tipp auf etwas, das gerade aufklappt, geht nicht mehr verloren.

## [0.5.0] – 2026-12-17

Vierte Testversion: Verwaltung und Archiv. Personen, Tische und eigene Spiele archivieren, wiederbeleben und löschen, mit Sicherungspunkt zum Zurückholen; kurze Bestätigungen nach Änderungen; eine übersichtlichere Diagnose. Gespeicherte Daten bleiben erhalten. Das Update zeigt sich auf dem Start als „Neue Version“ und legt vorher den Sicherungspunkt „Vor Update“ an.

### Neu

- Personen, Tische und eigene Spiele lassen sich archivieren, wiederbeleben und löschen, jeweils auf ihrer Seite. Archiviertes ist für Neues nicht mehr wählbar, Ergebnisse und Statistik bleiben. Danach bietet eine Meldung „Rückgängig“.
- Vor dem Löschen nennt die App, was mitgeht, etwa die Partien eines Tisches. Ein Sicherungspunkt „Vor Löschen“ hält den Stand fest; die Meldung danach bietet „Wiederherstellen“.
- Geht Löschen nicht, etwa weil eine Person noch an einem Tisch sitzt oder ein Spiel Ergebnisse hat, nennt die App den Grund und bietet „Stattdessen archivieren“ an.
- Archiviertes liegt in jeder Liste zugeklappt am Ende unter „Archiviert“; die Suche findet es mit. Ist ein Name an etwas Archiviertes vergeben, sagt die App das und führt hin.
- Nach dem Löschen oder Bearbeiten eines Ergebnisses und nach dem Ändern einer Person, eines Tisches oder eines Spiels bestätigt eine kurze Meldung, was geschehen ist. Hat die App dabei einen Sicherungspunkt angelegt, bietet die Meldung „Wiederherstellen“.

### Geändert

- „Bearbeiten“ und „Umbenennen“ stehen auf Personen-, Tisch-, Spiel- und Ergebnisseite als Text mit Symbol statt als Pille.
- Die Zahlen auf den Karten der Verwaltung zählen nur Aktive.
- Die Personenseite nennt die Stelle in der Rangliste eines Tisches „Platz“ statt „Rang“, wie das Podest und die Ergebnisse.
- Die Personenliste erklärt wie Tische und Spiele die Zahl in der Ecke der Karten.
- Die Rückfrage vor dem Löschen eines Ergebnisses sagt „Zurückholbar über Sicherungspunkt „Vor Löschen““ statt „Lässt sich nicht rückgängig machen“.
- Die Diagnose ist neu geordnet: Die letzten Fehler stehen direkt unter der Zusammenfassung, die übrigen Werte in Gruppen zum Aufklappen mit Kurzwert im Kopf, der Würfeltest am Ende. Speicher und Backup haben eine eigene Gruppe, der belegte Speicher steht in ihrem Kopf. Der Bericht folgt derselben Reihenfolge.
- Der Hinweis zum Datenverlust endet nur noch mit „Verstanden“. „Zum Backup“ daneben sah aus wie „Später erinnern“; ans Backup erinnert weiter „Backup fällig“.

### Behoben

- Im Verlauf der Siege hebt ein Tipp auf die Schräge zwischen zwei Partien die Linie jetzt hervor; bisher trafen nur Tipps nahe an den Punkten der Partien.

## [0.4.0] – 2026-12-10

Dritte Testversion: Daten sichern, mitnehmen und zusammenführen. Backups als Datei, Sicherungspunkte zum Zurückgehen, Import von Backups und Dateien von Freunden, Updates erst nach Bestätigung. Gespeicherte Daten bleiben erhalten.

**Wichtig vor dem Update:** 0.4.0 wird noch nach der alten Art aktiv, sobald alle Fenster der App geschlossen waren, und legt dabei keinen Sicherungspunkt „Vor Update“ an. Eine laufende Partie deshalb vorher beenden. Ab 0.4.0 fragt jedes weitere Update vorher.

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
- Import unter „Daten“, „Import“: ein Backup oder eine Datei von Freunden einlesen, alles oder nur ausgewählte Tische, Spiele und Partien. Schritt für Schritt werden Spiele, Tische mit „Wer ist wer?“, Personen und Partien zugeordnet oder neu angelegt; nichts ist vorbelegt, gleiche Namen stehen vorn. Bei Unterschieden gilt „Meine behalten“ oder „Übernehmen“, mögliche doppelte Partien fragt die App nach. „Das passiert“ zeigt vorher, was sich ändert. Ein Import löscht nie etwas und legt vorher den Sicherungspunkt „Vor Import“ an.
- „Letzte Importe“: Die letzten drei Importe zeigen, was sie übernommen haben, mit den neuen und geänderten Partien zum Öffnen. „Rückgängig“ stellt den Stand vor dem Import wieder her.
- Auf iPhone und iPad zeigt BoardBrain im Browser-Tab eine bebilderte Anleitung zum Installieren über Safari, in anderen Browsern den Rat, die Seite in Safari zu öffnen. Liegen im Tab schon Daten, bietet die Anleitung „Backup speichern“ an, damit sie in die installierte App mitkommen.
- Unter Android und am Computer erinnert ein Hinweis auf dem Start im Browser-Tab daran, die App zu installieren; „Installieren“ öffnet den Dialog des Browsers, wo er ihn anbietet. Der Hinweis lässt sich dauerhaft wegklicken.
- Export-Erinnerung: Ist das letzte Backup älter als 30 Tage oder sind seitdem 10 Ergebnisse dazugekommen, zeigt der Start „Backup fällig“ mit „Backup speichern“ oder „Später“ (eine Woche Ruhe).
- Der Filter der Statistik (Spiel, Spielversion, Zeitraum) gilt auch im Reiter „Ergebnisse“ eines Tisches und bleibt beim Wechsel der Reiter stehen.

### Geändert

- Die Statistik zeigt Ø Platz und Ø Punkte mit zwei Nachkommastellen, etwa „1,96“ statt „2,0“.
- Die Karte nach dem Speichern eines Ergebnisses erscheint ganz oben über dem Logo und lässt sich nach oben oder zur Seite wegwischen.
- Eine laufende Partie zeigt der Start nicht mehr oben als „… spielt gerade“, sondern am Stapel „Partie“ mit Spiel und Tisch, wie beim Notizblock.
- Tische, Personen und Spiele stehen überall als gleich große Karten im Format einer Spielkarte, auch mit langen Namen. Auf dem Tablet quer sind die Spielkarten nicht mehr übergroß.
- Die Filterleiste der Statistik hat keinen dunklen Streifen mehr; erst beim Scrollen bekommt sie einen durchscheinenden Hintergrund.
- „Weiter“ auf der Bildschirmtastatur springt bei den Punkten zum obersten leeren Feld. Ist keines mehr leer, schließt „Fertig“ die Tastatur.
- In der Statistik steht das Basisspiel immer vor Städte & Ritter.
- Verständlicherer Hinweis zum Würfeltest in der Diagnose.

### Behoben

- Die Rangliste der Statistik ordnet nach dem Wert, den sie anzeigt. Zeigen zwei Personen denselben Wert, entscheiden die Siege; vorher konnte eine Person mit weniger Siegen vorn stehen, obwohl beide gleich dastanden. Ebenso beim Paradespiel mit gleicher Siegquote.
- Lange Namen in der Zeile „Notizblock“ auf dem Start enden mit „…“, statt mitten im Wort abgeschnitten zu werden.
- In der installierten App unter Android (Brave) bleibt die Kartenhand nach dem Neuladen, etwa über „Zum Start“ nach einem Fehler, sichtbar und sitzt am unteren Rand.
- Wird bei einem eigenen Spiel die Wertung umgekehrt (meiste statt wenigste Punkte oder umgekehrt), folgen die Sieger der Ergebnisse den Punkten. Widersprüchliche Ergebnisse aus 0.3.x korrigiert das Update.
- Der Kopf einer Seite bleibt mit langen Namen so hoch wie mit kurzen; lange Titel stehen kleiner auf höchstens zwei Zeilen.
- Der Start springt beim Öffnen nicht mehr, wenn die Karten nachladen.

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

[0.6.0]: https://github.com/boardbrain/boardbrain.github.io/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/boardbrain/boardbrain.github.io/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/boardbrain/boardbrain.github.io/compare/v0.3.1...v0.4.0
[0.3.1]: https://github.com/boardbrain/boardbrain.github.io/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/boardbrain/boardbrain.github.io/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/boardbrain/boardbrain.github.io/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/boardbrain/boardbrain.github.io/releases/tag/v0.1.0
