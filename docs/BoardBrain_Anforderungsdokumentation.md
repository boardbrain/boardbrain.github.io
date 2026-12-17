# BoardBrain – Anforderungsdokumentation

| Feld | Inhalt |
|---|---|
| Projekt | BoardBrain |
| Dokumenttyp | Anforderungsdokumentation (Ergebnis der Anforderungserhebung) |
| Version | 0.47 |
| Status | Final – freigegeben für die Durchführung des Setups und die Umsetzung (zusammen mit Spezifikation v0.5 und Architektur v0.2) |
| Stand | 17.12.2026 |
| Sprache | Deutsch |
| Ablage | Ab Abschluss des Setups ausschließlich im Repository unter `docs/` (EP-09) |

## Änderungshistorie

| Version | Datum | Änderung |
|---|---|---|
| 0.1 | 04.10.2026 | Erstfassung auf Basis der Anforderungserhebung |
| 0.2 | 05.10.2026 | Farben und Siegpunkte als spielspezifische Merkmale (nur Catan); Startrohstoffe in Menge und Ziehverfahren konfigurierbar |
| 0.3 | 05.10.2026 | Ablage und Pflege der Projektdokumentation festgelegt (EP-07 bis EP-09) |
| 0.4 | 05.10.2026 | Klärung OP-03 bis OP-08 und OP-10 in der Spezifikationsphase: Fehler in Regel 6.2.4 korrigiert (Sackgassen bei 4 Personen) und Behandlung festgelegt; Reihenfolge der Losschritte, Schrittdefinition und Wiederholung präzisiert; Farbmodell mit Gruppen- und Catan-Farbe; Verwaltung (neu 5.13); Ergebnis-, Statistik-, Import-, Sicherungs- und Erinnerungsregeln präzisiert; Lebenszyklus der laufenden Partie; Releaseumfang V1 festgelegt; neue IDs FA-PG-07 bis -10, FA-VW-01 bis -05, FA-AB-07/-08, FA-LS-06, FA-PL-09, FA-SR-04, FA-IN-05/-06, FA-ER-06 bis -09, FA-EI-06 bis -08, FA-DS-04 bis -06, NFA-DH-05, NFA-EW-08, E-09 bis E-13, OP-11, PP-14 bis PP-18 |
| 0.5 | 05.10.2026 | Abnahme der Spezifikation: Personennamen innerhalb einer Gruppe eindeutig (FA-PG-09, FA-VW-01); freie Auswahl einzelner Partien beim Export, auch gruppenübergreifend (FA-EI-02); Zuordnungen beim Import werden vorgeschlagen und jedes Mal bestätigt (FA-EI-06, E-11) |
| 0.6 | 05.10.2026 | Zuordnungen beim Import stets manuell, ohne Vorbelegung und ohne Speicherung (FA-EI-06, E-11); Auswahl einzelner Partien beim Export auf eine Gruppe beschränkt (FA-EI-02), gruppenübergreifende Auswahl geparkt (PP-19) |
| 0.7 | 06.10.2026 | Ergebnisse der Architekturphase: Vollsicherung einschließlich Einstellungen (FA-EI-02, -05, -09, -10); Austausch über Teilen-Menü bzw. Download, kein QR-Code (FA-EI-12); Konfliktregeln beim Import präzisiert (FA-EI-03, -11); Sperren während einer laufenden Partie (FA-AB-09); erneutes Abspielen einer unterbrochenen Animation (FA-AB-07); Sicherungspunkte vor Updates, Tagesregel und Umfang (FA-DS-04, -07); Sicherungsdialog vor jedem Update und Update nur nach ausdrücklicher Bestätigung (FA-UP-02, -03); Installation und Speicherschutz (neu 5.14, FA-IS-01 bis -03); Ton respektiert die Stummschaltung (FA-IN-07); Brettumriss einheitlich „spitz“ (FA-PL-07); Zufall und Abnahmeplattformen präzisiert (NFA-ZF-01, -02, NFA-PL-01); lokales Testen über HTTPS (EP-06); OP-01, OP-02, OP-09 geklärt; neue Entscheidungen E-14 bis E-20; neuer offener Punkt OP-12 |
| 0.8 | 06.10.2026 | Ergebnisse der Setup-Planung: OP-12 geklärt (E-21, Adresse `https://boardbrain.github.io/`); Arbeitsweise mit Story-Bündeln, Haltepunkten und Abnahme durch den Product Owner (neu EP-10 bis EP-12, E-22); `main` vor Release 1.0 nur mit Platzhalter (EP-02 präzisiert, E-25); Arbeitsbranches und Pull Requests präzisiert (EP-03, EP-04); Lizenz MIT (E-23); Barrierefreiheit ausdrücklich kein Ziel von Version 1 (E-24); Modelleinsatz für Setup und kritische Teile ergänzt (9.3); neuer offener Punkt OP-13 (Vorabversionen) |
| 0.9 | 06.10.2026 | Lizenz von MIT auf PolyForm Strict License 1.0.0 geändert (E-23) (PR #1) |
| 0.10 | 07.10.2026 | OP-13 ergänzt: Abnahme auf dem iPhone nur über Geräte von Freunden (PR #2) |
| 0.11 | 07.10.2026 | Nächste Schritte nach Abschluss des Setups: Umsetzung beginnt vor dem Design; OP-11 parallel zu I1, OP-06 vor I5; Verweis auf `docs/Umsetzungsplan.md` (13) |
| 0.12 | 07.10.2026 | Übersicht über Personen und Gruppen mit Detailansichten (neu FA-VW-06) (PR #13) |
| 0.13 | 07.10.2026 | Design D-1: OP-11 geklärt (E-26); wählbare Designs mit Standard „Holz“ und Standard-Akzent je Design statt einer einzelnen Akzentfarbe mit Standard Lila (NFA-GB-03) |
| 0.14 | 08.10.2026 | Abnahme von I1-C: globale Gruppen können Catan ausschließen (FA-PG-04, E-27); überarbeitete Gruppenfarben-Palette und Kontrastregel für Spielfarben (E-28, E-26 angepasst) |
| 0.15 | 08.10.2026 | Design D-3: Smartphones nur im Hochformat, Tablets und PC in beiden Ausrichtungen (NFA-PL-04 präzisiert, E-29) |
| 0.16 | 09.10.2026 | Einstellung „Ich hasse Catan!“ blendet die Catan-Funktionen app-weit aus (FA-SP-06, E-30) |
| 0.17 | 26.10.2026 | Abnahme von I1-F: Personen- und Gruppennamen app-weit eindeutig, auch gegenüber archivierten (FA-PG-09, FA-VW-01, FA-VW-02, E-31) |
| 0.18 | 29.10.2026 | Zuschnitt von I2: Umsetzung in fachlichen Blöcken einschließlich ihrer Should- und Could-Anteile (E-32); Design der Inszenierung (OP-06) innerhalb von I2 (13) |
| 0.19 | 02.11.2026 | Design I2-C (Entscheidungen des Product Owners): Platzierungsreihenfolge abschaltbar, dann selbst festlegen oder ohne Platzierung spielen (5.4, FA-AB-02, neu FA-LS-07, FA-PL-09, FA-SR-04, E-33); Vorwärts-Knopf nennt, was er tut, und Rückblick auf frühere Schritte (FA-AB-03, neu FA-AB-10, E-34) |
| 0.20 | 09.11.2026 | Design I2-D (Entscheidungen des Product Owners): Schritt zuerst ohne Ergebnis, wenn die Ansicht wechselt, Knopf „Weiter“ (FA-AB-03, E-35); Personen werden mit Karten gelost statt mit einem Glücksrad (Begriff „Schritt“, FA-AB-03, FA-LS-02, FA-IN-02, E-36, OP-06); Startrohstoffe liegen verdeckt und werden von Hand aufgedeckt (neu FA-SR-05, E-37); nach einem Neustart läuft nur eine unterbrochene Animation erneut ab (FA-AB-07) |
| 0.21 | 11.11.2026 | Design D-2 (Entscheidungen des Product Owners): Klänge nach Version 1 verschoben (FA-IN-03, FA-IN-05, FA-IN-07, E-38, PP-20); Aufblinken verrät bis zur Festlegung nichts über das Ergebnis (FA-IN-01, E-39); neuer Spannungsmodus der Platzierung (neu FA-IN-08, FA-IN-06, E-39); OP-06 geklärt (13) |
| 0.22 | 12.11.2026 | OP-13 geklärt: Vorabversionen 0.x der echten App unter der echten Adresse nach abgeschlossenen Inkrementen, Daten ohne Versprechen, Update durch Schließen und Neuöffnen bis I4, kein Hinweis „Testversion“ (E-40, EP-02, 13) |
| 0.23 | 15.11.2026 | Klärung I3-0 Daten und Statistik (Entscheidungen des Product Owners): feste Tische, an denen stets alle Mitglieder spielen (E-41); bei Catan genau ein Sieger und Plätze aus den Siegpunkten (FA-ER-07, neu FA-ER-11, E-42); Spieldauer bei Catan mit Timer in der laufenden Partie (neu FA-AB-11, FA-ER-10, E-43, PP-08 erledigt); Uhrzeit aus dem Beginn der Partie (FA-ER-02); Kennzahlen um Durststrecke, Ø Platz und Ø Dauer ergänzt, Rangliste ohne Unentschieden als Kriterium, Rekorde (FA-ST-02, FA-ST-03, neu FA-ST-08, E-44); Punkte bei eigenen Spielen offen (neu OP-14); neu PP-21 bis PP-23 (3, 5.3, 5.8, 5.9, 10, 11, 12) |
| 0.24 | 15.11.2026 | Vorabversionen 0.x erscheinen auf GitHub als normales Release und damit als „Latest“ statt als Pre-release; der Platzhalter 0.1.0 bleibt Pre-release (E-40, Entscheidung des Product Owners) |
| 0.25 | 16.11.2026 | OP-14 geklärt (Entscheidungen des Product Owners vor I3-B): Eigene Spiele können Punkte zählen, wahlweise gewinnen die meisten oder die wenigsten (neu FA-SP-07, FA-SP-05); Punkte bei eigenen Spielen auch negativ, Siegervorschlag aus der besten Punktzahl (FA-ER-03, FA-ER-06); Plätze aus Punkten je nach Richtung (FA-ER-11); Rangfolge von Hand bei eigenen Spielen ohne erfasste Punkte, Platz 1 ist Sieger (neu FA-ER-12, E-45); Ø Platz für alle Spiele mit Plätzen, Ø Punkte je Spiel (FA-ST-02, FA-ST-03); Bestwert je Spiel als Rekord (FA-ST-08); neu Platzverteilung, Rote Laterne, Paradespiel, Partien je Spiel und Ø Abstand zum Sieger (FA-ST-09); Ø Abstand zum Sieger bleibt offen (neu OP-15) (3, 5.1, 5.8, 5.9, 10, 11) |
| 0.26 | 18.11.2026 | Design I3-B (Entscheidungen des Product Owners): unterstützte und eigene Spiele in einer gemeinsamen Liste, unterscheidbar am Aussehen (FA-SP-03, E-46); bei Punkten ergibt sich der Sieger aus der besten Punktzahl, gewählt wird nur bei Gleichstand an der Spitze, die Warnung bei einem Sieger ohne beste Punktzahl entfällt (FA-ER-06, E-47); Spielbindung eines Tischs frei änderbar, nur die Mitgliederzahl wird geprüft (FA-VW-02, E-48); Spieldauer in der laufenden Partie korrigierbar, mit einzeln erfassten Pausen (FA-AB-11); Rangfolge von Hand auch bei Catan, mit genau einer Person auf Platz 1 (FA-ER-12, E-49) (5.1, 5.3, 5.8, 5.13, 10) |
| 0.27 | 22.11.2026 | Personenfarben überarbeitet (Entscheidung des Product Owners in der Farbvorschau): neues Lila, Pink und Rosa, einfache Farbnamen; ersetzt die Palette aus E-28 (neu E-50) |
| 0.28 | 24.11.2026 | Klärung und Design I3-C2 (Entscheidungen des Product Owners): Notizblock für eigene Spiele mit Punkten, der die Punkte Runde für Runde mitschreibt und am Ende das Ergebnis vorbelegt (neu 5.15, FA-NB-01 bis FA-NB-09); ein laufender Notizblock zählt als laufende Partie (FA-AB-07, FA-AB-09); Ziel und Rechenweise je Notizblock, kein automatisches Ende; Runden und Ziel werden mit dem Ergebnis gespeichert (FA-ER-03); Glossar „Notizblock“; neu E-51 bis E-55 und PP-24 (3, 5.3, 5.8, 5.15, 10, 12) |
| 0.29 | 25.11.2026 | Empfehlungen zum Einsatz der Claude-Modelle entfernt (bisher 9.3) |
| 0.30 | 25.11.2026 | Design I3-D Statistik (Entscheidungen des Product Owners in vier Designrunden): aktuelle Siegesserie kein Kriterium der Rangliste mehr, sondern ein eigener Hinweis ab zwei Siegen in Folge; Form der letzten fünf Partien; „Letzter“ statt „Rote Laterne“, wer Letzter war, zählt nicht zusätzlich bei seiner Platzzahl; Filter nach Zeitraum (neu FA-ST-10); längste Durststrecke als Rekord; Paradespiel ab fünf Partien; Ø Abstand zum Sieger gestrichen, OP-15 geklärt (FA-ST-02, FA-ST-03, FA-ST-06 bis FA-ST-10, E-56 bis E-59) |
| 0.31 | 29.11.2026 | Aufgabe K-23 (Wunsch des Product Owners): „Letzte Partien“ in der Verwaltung, alle Partien aller Tische in einer Liste mit Suche (neu FA-VW-07) |
| 0.32 | 30.11.2026 | Design I3-E Diagramme (Entscheidung des Product Owners): nur noch der Verlauf der kumulierten Siege, die Verteilung der Siege entfällt (FA-ST-04, E-60) |
| 0.33 | 30.11.2026 | Bündel I3-E2 (Entscheidung des Product Owners): Personenseite mit den Reitern „Tische“ und „Ergebnisse“, Rang nach Siegen je Tisch, alle Partien einer Person an allen Tischen mit ihrem Ergebnis (neu FA-VW-08); bewusst keine Statistik über mehrere Tische (E-61, PP-07 ergänzt) |
| 0.34 | 30.11.2026 | K-21 (Entscheidung des Product Owners): Platzbalken mit der Zahl in jedem Abschnitt und möglichst wenig Platz dafür, die Plätze ab 4 als ein gemeinsamer grauer Abschnitt (E-62) |
| 0.35 | 30.11.2026 | Release 0.3.0 (Entscheidung des Product Owners): Ab 0.3.0 verliert kein Update gespeicherte Personen, Tische, Spiele oder Ergebnisse, als Arbeitsregel; verbindlich zugesagt erst ab 1.0 (E-40) |
| 0.36 | 02.12.2026 | Zuschnitt von I4 (Entscheidung des Product Owners): Unter iOS und iPadOS bietet die Installationsanleitung im Browser-Tab „Daten sichern“ an, wenn dort schon Daten liegen (FA-IS-01, E-63) |
| 0.37 | 03.12.2026 | Designrunde von I4-B (Entscheidungen des Product Owners): Die Oberfläche nennt die Vollsicherung „Backup“ (Glossar, E-64); Exportdateien lassen sich auf Geräten mit Teilen-Menü wahlweise teilen oder speichern, am PC nur speichern, in der installierten App auf iPhone und iPad ein Knopf über das Teilen-Menü (FA-EI-12, E-65); Exportdateien enden auf `.json.txt`, der Import nimmt auch `.json` (FA-EI-12, E-66) |
| 0.38 | 04.12.2026 | K-36 (Meldung und Entscheidung des Product Owners): Die Statistik vergleicht, was sie anzeigt; Ø Platz und Ø Punkte mit zwei Nachkommastellen, Siegquote in ganzen Prozent, Rangliste, Folgekriterien und Paradespiel vergleichen den angezeigten Wert (FA-ST-02, FA-ST-03, FA-ST-09, E-67) |
| 0.39 | 04.12.2026 | Planung von I4-C (Entscheidungen des Product Owners): Sicherungspunkte nach Zeitstaffel statt höchstens 15 (FA-DS-05, E-68); vor dem Wiederherstellen die Folgen zeigen, danach „Rückgängig“ (FA-DS-08 neu, E-69); Hinweis zum Datenverlust einmalig, sobald Daten da sind (FA-DS-03, E-70); Sicherungspunkt „Vor Bearbeiten“ vor dem Speichern eines geänderten Ergebnisses (FA-DS-04, E-71, Abnahme I4-C) |
| 0.40 | 05.12.2026 | Planung und Gestaltung von I4-D (Entscheidungen des Product Owners): Nur eine laufende Partie oder ein Notizblock hält ein Update auf, der Hinweis sagt dann, was zuerst zu beenden ist, jeder andere Fehler lässt einen Weg weiter oder zurück (FA-UP-02, E-72); eine neue Version wird nach der Datenbankversion angeboten, nie nach Versionsnummer oder Datum (E-73); vor dem Update „Mit Backup aktualisieren“ oder „Ohne Backup aktualisieren“, ein nicht erstelltes Backup stoppt das Update (FA-UP-03, E-74) |
| 0.41 | 06.12.2026 | K-37 (Entscheidung des Product Owners): Hinweise auf dem Start liegen als Stapel über dem Logo und verschieben nichts, die laufende Partie steht am Stapel „Partie“, ein Tipp auf den ganzen Hinweis öffnet ihn (E-75) |
| 0.42 | 06.12.2026 | Planung von I4-E (Entscheidungen des Product Owners): beim Import alles oder Ausgewähltes wie beim Teilexport (neu FA-EI-13, E-76); Personen und Tische zuordnen mit einer Zuordnung je Person, Tisch nur nach Mitgliederzahl, neue Kennung für neue Tische mit zugeordneten Personen (FA-EI-11, E-77); Zeitpunkte importierter Datensätze und „Zuletzt eingetragen“ (E-78); letzte Vollsicherung nach dem Einspielen in leere Daten, Hinweise nie übernommen (FA-EI-10, E-79); ein Import ohne Änderung schreibt nichts (E-80) |
| 0.43 | 06.12.2026 | Nach der Planung von I4-E (Entscheidungen des Product Owners): Beim Umkehren der Wertung eines eigenen Spiels folgen die Sieger den Punkten, Sieger unter den Besten bleiben (FA-SP-07, E-81, K-38); beim Import wird ein geändertes eigenes Spiel je Einstellung entschieden, mit den Regeln von „Spiel bearbeiten“, importierte Partien werden nicht mehr weggelassen (FA-EI-11, E-82); die letzten drei Importe zeigen, was sie übernommen haben (FA-EI-04, E-83) |
| 0.44 | 08.12.2026 | Planung und Umsetzung von I4-F (Entscheidungen des Product Owners): Ein unbekanntes Spiel lässt sich einem eigenen ohne Punkte zuordnen, das dann Punkte zählt, nach einer Rückfrage (FA-EI-11, E-84); gleiche Namen sind in der Auswahl markiert und stehen vorn, vorbelegt wird nichts (FA-EI-06, E-85); die letzten Importe zeigen genau, welche noch wirken, ihr Verlauf liegt in einem eigenen Eintrag auf dem Gerät (FA-EI-04, E-86); eine mögliche Dublette wird einer meiner Partien zugeordnet, jede meiner Partien höchstens einmal (FA-EI-03, E-87); ein geändertes eigenes Spiel kann ein anderes Spiel sein und wird dann zugeordnet oder neu angelegt (FA-EI-03, E-88); Farben am Tisch zählen beim Import nicht, meine bleiben (FA-EI-03, E-89); eine mögliche Dublette auch über Mitternacht, kein Vorschlag bei Gleichstand (FA-EI-03, E-90); die Seite eines Imports nennt Personen, Tische und Spiele einzeln mit dem, was sich geändert hat (FA-EI-04, E-91) |
| 0.45 | 09.12.2026 | K-39 (Wunsch des Product Owners): Der Filter der Statistik nach Spiel, Spielversion und Zeitraum gilt auch für die Liste der Ergebnisse einer Gruppe; beide teilen ihn (neu FA-ER-13, E-92) |
| 0.46 | 14.12.2026 | Zuschnitt von I5 (Entscheidungen des Product Owners): Ein eigenes Spiel lässt sich nicht löschen, solange ein Tisch daran gebunden ist, auch ein archivierter; Archivieren bleibt möglich und nennt die gebundenen Tische (FA-VW-04, E-93); Archivieren und Löschen des Spiels eines laufenden Notizblocks sind gesperrt (FA-AB-09, E-94) |
| 0.47 | 17.12.2026 | K-14 (Zustimmung des Product Owners 17.12.2026): Fairness der Platzierung nach der exakten Rechnung der Prüfung von Zufall und Fairness (16.11.2026) berichtigt; Regel 6.2.3 gilt innerhalb eines Durchlaufs, die sechs Kreuzungen aus 6.2.4 sind die einzige Sackgassen-Stellung (Quote genau 1/4096), 6.2.6 nennt die Verschiebung der gezeigten Ziehungen bei 4 Personen; neu E-95 (Verschiebung und seltener unmöglicher Leuchtplatz werden hingenommen) |

## Inhaltsverzeichnis

1. Einleitung
2. Produktvision und Ziele
3. Glossar
4. Stakeholder und Nutzer
5. Funktionale Anforderungen
6. Regelwerk Catan, Modus „Standard“
7. Nicht-funktionale Anforderungen
8. Rahmenbedingungen
9. Entwicklungsprozess
10. Getroffene Entscheidungen
11. Offene Punkte
12. Parkplatz (spätere Erweiterungen)
13. Nächste Schritte

---

## 1. Einleitung

### 1.1 Zweck des Dokuments

Dieses Dokument hält alle Anforderungen, Rahmenbedingungen und Entscheidungen fest, die während der Anforderungserhebung zu BoardBrain erarbeitet wurden. Es ist die verbindliche Grundlage für die anschließende Spezifikation, die Architektur und die Umsetzung. Änderungen an Anforderungen werden hier nachgeführt und in der Änderungshistorie dokumentiert. Die prüfbaren Abnahmekriterien zu diesen Anforderungen enthält die Spezifikation (BoardBrain_Spezifikation.md), die technische Umsetzung beschreibt die Architektur (BoardBrain_Architektur.md).

### 1.2 Ausgangslage

Die Initiatoren spielen eine abgewandelte Variante von Catan, bei der die Startgebäude nicht von den Spielern gewählt, sondern zufällig platziert werden. Bisher werden dafür die Kreuzungen des Spielbretts manuell nummeriert und ein externer Zufallsgenerator verwendet. Landschaftsfelder, Häfen und Zahlenchips werden weiterhin physisch gemischt und gelegt. Ziel ist es, diesen Ablauf grafisch, nachvollziehbar und mit kryptografisch sicherem Zufall in einer App abzubilden und gleichzeitig Spielergebnisse langfristig auszuwerten.

### 1.3 Geltungsbereich

Version 1 umfasst die Zufallsgenerierung für Catan (Modus „Standard“) sowie die Verwaltung von Personen, Gruppen, Spielen, Partien, Ergebnissen und Statistiken. Weitere Spiele mit Generator, weitere Modi und Synchronisation sind ausdrücklich nicht Teil von Version 1, müssen aber architektonisch ermöglicht werden (siehe Kapitel 7.6 und 12). Version 1 wird erst veröffentlicht, wenn alle in diesem Dokument enthaltenen Anforderungen umgesetzt sind (E-10).

---

## 2. Produktvision und Ziele

### 2.1 Produktvision

BoardBrain ist eine plattformunabhängige, vollständig offline nutzbare App, die Brettspielabende unterstützt. Sie übernimmt alle Zufallsentscheidungen beim Spielaufbau, inszeniert diese spannend und fair, und baut über alle Partien einer Gruppe hinweg eine aussagekräftige Langzeitstatistik auf. Die App beginnt mit Catan und ist so angelegt, dass weitere Spiele, Modi und Funktionen ergänzt werden können.

### 2.2 Ziele

| ID | Ziel |
|---|---|
| Z-01 | Die manuelle Nummerierung von Kreuzungen und der externe Zufallsgenerator werden vollständig durch die App ersetzt. |
| Z-02 | Alle Zufallsentscheidungen sind fair, unvorhersehbar und gleichverteilt. |
| Z-03 | Der Aufbau einer Partie wird als spannendes, schrittweises Erlebnis gestaltet. |
| Z-04 | Spielergebnisse werden pro Gruppe dauerhaft erfasst und ausgewertet. |
| Z-05 | Die App verursacht keine Kosten und erfordert keinen eigenen Serverbetrieb. |
| Z-06 | Die App ist ohne grundlegenden Umbau um weitere Spiele, Modi und Regeln erweiterbar. |

---

## 3. Glossar

| Begriff | Definition |
|---|---|
| Spiel | Ein Brettspiel als Typ, z. B. Catan oder Uno. |
| Unterstütztes Spiel | Ein Spiel, für das die App eine Generierung anbietet. In Version 1 nur Catan. |
| Eigenes Spiel | Ein vom Nutzer angelegtes Spiel ohne Generierung, das ausschließlich der Ergebniserfassung dient. Es kann Punkte zählen (FA-SP-07). *(ergänzt in 0.25)* |
| Spielversion | Variante eines Spiels. Bei Catan: Basisspiel oder Erweiterung Städte & Ritter. |
| Modus | Regelwerk, nach dem die Generierung abläuft, z. B. „Standard“. Ein Spiel kann mehrere Modi haben. |
| Person | Ein Mensch, der an Partien teilnimmt. Eine Person kann mehreren Gruppen angehören. |
| Gruppe | Feste Zusammensetzung von 2 bis 12 Personen. Bei jeder Partie einer Gruppe sind alle ihre Mitglieder beteiligt. Die Mitglieder sind nach dem Anlegen unveränderlich. |
| Globale Gruppe | Gruppe, deren Partien zu beliebigen Spielen gehören können. |
| Spielgebundene Gruppe | Gruppe, deren Partien ausschließlich zu einem bestimmten Spiel gehören. |
| Gruppenfarbe | Spielunabhängige Farbe einer Person innerhalb einer Gruppe, verwendet in Ergebnislisten, Rangliste und Diagrammen. |
| Spielfarbe | Spielspezifische Farbe einer Person innerhalb einer Gruppe, die den Spielfiguren entspricht. In Version 1 nur bei Catan (Catan-Farbe). |
| Archivieren | Ausblenden einer Person, einer Gruppe oder eines eigenen Spiels aus allen Auswahllisten, ohne Daten oder Statistiken zu verändern. Rückgängig machbar. |
| Partie | Eine einzelne gespielte Runde eines Spiels durch eine Gruppe an einem bestimmten Datum. Eine Partie hat keinen eigenen Namen. Gespeichert wird eine Partie nur mit ihrem Ergebnis. |
| Laufende Partie | Eine Partie, deren Vorbereitung oder Generierung begonnen hat und die noch nicht beendet ist. Es gibt höchstens eine. Auch ein laufender Notizblock ist eine laufende Partie. *(ergänzt in 0.28)* |
| Notizblock | Tabelle, in der die App während eines eigenen Spiels mit Punkten die Punkte jeder Person Runde für Runde mitschreibt, mit Stand und Plätzen nach jeder Runde; am Ende belegt sie das Ergebnis vor (5.15). *(neu in 0.28)* |
| Ergebnis | Die zu einer Partie erfassten Daten: Datum, optional Uhrzeit, Sieger bzw. Unentschieden und Notizen; bei Catan zusätzlich Spielversion, Modus, Catan-Farben, optional Siegpunkte aller Beteiligten und die Spieldauer; bei eigenen Spielen optional die Punkte (wenn das Spiel Punkte zählt) oder eine Rangfolge. *(ergänzt in 0.23 und 0.25)* |
| Generierung | Der von der App gesteuerte, schrittweise Ablauf aller Zufallsentscheidungen beim Aufbau einer Partie. |
| Losschritt | Ein einzelner Zufallsentscheid innerhalb der Generierung, z. B. „Wer legt die Häfen?“. |
| Schritt | Kleinste Einheit der Generierung, die einzeln dargestellt, bestätigt und wiederholt wird: das Losen einer Person (Losschritt oder ein Platz der Reihenfolge), ein Gebäude, eine Straße oder die Startrohstoffe einer Person. |
| Kreuzung | Eckpunkt zwischen Feldern, an dem Siedlungen und Städte stehen. |
| Kante | Verbindung zwischen zwei Kreuzungen, auf der Straßen liegen. |
| Inlandkreuzung | Kreuzung, die an drei Landfelder grenzt, also nicht an Wasser. |
| Sackgasse | Stand der Platzierung, in dem für ein weiteres Gebäude keine gültige Kreuzung mehr existiert. |
| Schlangenreihenfolge | Platzierungsreihenfolge, die einmal vorwärts und anschließend rückwärts durchlaufen wird (z. B. P1, P2, P3, P3, P2, P1). |
| Startrohstoffe | Rohstoffe, die jede Person zu Spielbeginn erhält. |
| Sicherungspunkt | Von der App intern angelegter Stand aller Nutzerdaten (ohne Einstellungen), der wiederhergestellt werden kann. |
| Vollsicherung | Export aller Nutzerdaten einschließlich Einstellungen und Hinweisstand in eine Datei, z. B. zum Schutz vor Datenverlust oder für einen Gerätewechsel. Ersetzt den früheren Exportumfang „Alle Daten“. In der Oberfläche heißt sie „Backup“ (E-64). *(ergänzt in 0.37)* |
| Installierte App | Die auf dem Home-Bildschirm bzw. als App im Betriebssystem installierte PWA, im Unterschied zur Nutzung in einem Browser-Tab. |
| Persistenter Speicher | Vom Browser gewährter Schutz, der die Daten der App bei Speicherknappheit von der automatischen Löschung ausnimmt. |
| Kennung | Zufällig erzeugte, weltweit eindeutige ID eines Datensatzes. |
| Zuordnung | Beim Import getroffene Festlegung, dass ein importierter Datensatz einem vorhandenen Datensatz mit anderer Kennung entspricht. Sie wird bei jedem Import manuell getroffen und nicht gespeichert. |

---

## 4. Stakeholder und Nutzer

| Rolle | Beschreibung | Interessen |
|---|---|---|
| Initiator / Product Owner | Auftraggeber und Hauptnutzer, entwickelt die App gemeinsam mit Claude. | Funktionsumfang, Erweiterbarkeit, Wartbarkeit des Codes, keine Kosten |
| Spielende (Freundeskreis) | Teilnehmende an Partien, ggf. in mehreren Gruppen. | Fairness, Spannung, nachvollziehbare Statistik |
| Bedienende Person am Tisch | Die Person, die während der Generierung das zentrale Gerät bedient. | Einfache, schnelle Bedienung, gute Ablesbarkeit |

**Nutzungskontext:** Die App wird während eines Spieleabends auf einem zentralen Gerät (Smartphone oder Tablet) genutzt, das in derselben Ausrichtung wie das physische Spielbrett neben dieses gelegt wird. Es gibt keine Benutzerkonten und keine Anmeldung.

---

## 5. Funktionale Anforderungen

Die Anforderungen sind mit eindeutigen IDs versehen. Die Priorisierung nach MoSCoW und die Abnahmekriterien enthält die Spezifikation.

### 5.1 Spiele

| ID | Anforderung |
|---|---|
| FA-SP-01 | Beim Start einer Generierung muss zunächst das Spiel ausgewählt werden. In Version 1 steht Catan zur Verfügung. |
| FA-SP-02 | Nutzer können eigene Spiele anlegen (z. B. Uno), die nur der Ergebniserfassung dienen. |
| FA-SP-03 | Unterstützte und eigene Spiele stehen in einer gemeinsamen Liste und sind an ihrem Aussehen unterscheidbar: unterstützte Spiele als Entwicklungskarte mit Bild, eigene als Spielkarte mit ihrem Anfangsbuchstaben. *(geändert in 0.26, E-46; bis dahin ein eigener Bereich „Eigene Spiele“)* |
| FA-SP-04 | Für unterstützte Spiele können eine Spielversion und ein Modus gewählt werden. |
| FA-SP-05 | Spielfarben und Punkte sind spielspezifische Merkmale. Jedes Spiel legt fest, ob es diese unterstützt. In Version 1 unterstützt ausschließlich Catan Spielfarben (Rot, Blau, Weiß, Orange); Catan zählt Siegpunkte, bei denen die meisten gewinnen. Eigene Spiele haben keine Spielfarben; ob sie Punkte zählen, legt ihre Einstellung fest (FA-SP-07). Gruppenfarben (FA-PG-07) sind davon unabhängig. *(geändert in 0.4 und 0.25)* |
| FA-SP-06 | Die Einstellung „Ich hasse Catan!“ (Untertitel „Die Catan-Funktionen werden ausgeblendet.“) blendet Catan app-weit aus: keine Generierung und keine neue Catan-Partie, Catan in keiner Spielauswahl, bei allen Gruppen ist Catan ausgeschlossen und die Bindung „Nur Catan“ nicht wählbar. Bisherige Catan-Ergebnisse bleiben sichtbar. Das Einschalten erfordert eine Bestätigung nach einer Warnung; die Einstellung ist jederzeit umkehrbar und verändert die gespeicherten Einstellungen der Gruppen nicht. Standard ist aus. *(neu in 0.16)* |
| FA-SP-07 | Ein eigenes Spiel hat die Einstellung „Punkte“ mit den Werten „Keine“ (Standard), „Meiste Punkte gewinnen“ und „Wenigste Punkte gewinnen“ (z. B. Skyjo). Sie wird beim Anlegen gewählt und ist später änderbar. Ein Wechsel der Richtung ist nach einer Warnung möglich; danach folgen die Sieger der Ergebnisse mit Punkten der neuen Richtung, Sieger unter den Besten bleiben (E-81). „Keine“ ist nur wählbar, solange kein Ergebnis des Spiels Punkte hat. *(neu in 0.25, E-45, geändert in 0.43)* |

### 5.2 Personen und Gruppen

| ID | Anforderung |
|---|---|
| FA-PG-01 | Nutzer können beliebig viele Personen anlegen. |
| FA-PG-02 | Nutzer können beliebig viele Gruppen anlegen. |
| FA-PG-03 | Eine Gruppe besteht aus einer festen Menge von Personen. Eine Person kann mehreren Gruppen angehören. |
| FA-PG-04 | Eine Gruppe ist entweder global oder an genau ein Spiel gebunden. Eine globale Gruppe kann Catan ausschließen; sie spielt dann alle übrigen Spiele und hat keine Catan-Farben. *(ergänzt in 0.14)* |
| FA-PG-05 | Bei Spielen mit Spielfarben (FA-SP-05) hat jede Person innerhalb einer Gruppe, die dieses Spiel spielen kann, je Spiel eine Standard-Spielfarbe. *(präzisiert in 0.4)* |
| FA-PG-06 | Die Spielfarbe einer Person kann für eine einzelne Partie abweichend gewählt werden, ohne die Standardfarbe zu verändern. |
| FA-PG-07 | Jede Person hat innerhalb einer Gruppe eine Gruppenfarbe aus einer modernen, spielunabhängigen Palette, die auch die vier Catan-Farben enthält. Gruppenfarbe und Catan-Farbe dürfen gleich sein. In an Catan gebundenen Gruppen ist die Catan-Farbe zugleich die Gruppenfarbe. *(neu in 0.4)* |
| FA-PG-08 | Farben gelten ausschließlich innerhalb einer Gruppe und sind dort je Farbart eindeutig. Wird eine bereits belegte Farbe gewählt, tauschen die beiden Personen ihre Farben. Beim Anlegen einer Gruppe werden freie Farben automatisch der Reihe nach vergeben; Farben aus anderen Gruppen werden weder übernommen noch vorgeschlagen. *(neu in 0.4)* |
| FA-PG-09 | Eine Gruppe hat einen Namen und 2 bis 12 Mitglieder. Die Mitglieder sind nach dem Anlegen unveränderlich. Personennamen sind app-weit eindeutig, ebenso Gruppennamen, jeweils auch gegenüber archivierten Datensätzen, damit Personen und Gruppen unterscheidbar bleiben und beim Import eindeutig zugeordnet werden können. *(neu in 0.4, ergänzt in 0.5, geändert in 0.17)* |
| FA-PG-10 | Catan kann nur von Gruppen mit 2 bis 4 Mitgliedern gespielt werden. Eine an Catan gebundene Gruppe hat höchstens 4 Mitglieder. *(neu in 0.4)* |

### 5.3 Ablauf einer Partie mit Generierung

| ID | Anforderung |
|---|---|
| FA-AB-01 | Der Ablauf beginnt mit der Auswahl von Spiel und Gruppe. Alle Mitglieder der Gruppe gelten als beteiligt (E-41). |
| FA-AB-02 | Vor der Generierung werden Spielversion, Modus und Optionen festgelegt, insbesondere welche Losschritte aktiv sind, ob die Platzierungsreihenfolge gelost, selbst festgelegt oder ohne Platzierung gespielt wird und ob Startrohstoffe gezogen werden. *(ergänzt in 0.19)* |
| FA-AB-03 | Jeder Schritt der Generierung muss vom Nutzer ausdrücklich bestätigt werden, bevor der nächste beginnt. Es gibt keinen automatischen Durchlauf. Ein Schritt ist das Losen einer Person (Losschritt oder ein Platz der Reihenfolge), ein Gebäude, eine Straße oder die Startrohstoffe einer Person; jedes Gebäude und jede Straße hat eine eigene Animation. Wechselt die Ansicht (jeder Losschritt, Beginn der Reihenfolge, Beginn der Platzierung, Startrohstoffe jeder Person), zeigt die App den Schritt zuerst ohne Ergebnis; gelost wird erst auf Wunsch. Der Knopf zum Bestätigen nennt, was er tut: „Losen“, wenn er lost, „Weiter“, wenn er ohne zu losen zur nächsten Ansicht führt, „Zur Übersicht“ nach dem letzten Schritt. *(präzisiert in 0.4, ergänzt in 0.19 und 0.20)* |
| FA-AB-04 | Jeder Schritt kann wiederholt werden, solange die Partie läuft. Vor der Wiederholung erscheint eine Warnung. Verworfen werden nur die vom wiederholten Schritt abhängigen Folgeschritte: bei einem Gebäude die zugehörige Straße und alle späteren Gebäude und Straßen, bei der Platzierungsreihenfolge die Platzierung; bei LS-01, LS-03, LS-04, einer Straße oder Startrohstoffen keine. Wiederholungen werden nicht protokolliert. *(präzisiert in 0.4)* |
| FA-AB-05 | Nach Abschluss der Generierung bleibt das Ergebnis während der laufenden Partie einsehbar. |
| FA-AB-06 | Nach der Generierung bietet die App das Eintragen eines Ergebnisses an. Dies ist optional und kein Pflichtschritt. |
| FA-AB-07 | Es gibt höchstens eine laufende Partie. Sie übersteht das Schließen und Neustarten der App unverändert. Das Ergebnis eines Schritts steht fest, bevor seine Animation beginnt; wird die App während einer Animation beendet, wird diese nach dem Neustart mit demselben Ergebnis erneut abgespielt; eine schon abgeschlossene Animation läuft nicht noch einmal ab. Ein laufender Notizblock (5.15) ist ebenfalls eine laufende Partie: Neben ihm läuft keine Catan-Partie und kein zweiter Notizblock. *(neu in 0.4, ergänzt in 0.7, 0.20 und 0.28)* |
| FA-AB-08 | Eine laufende Partie endet mit dem Speichern eines Ergebnisses oder mit „Beenden ohne Ergebnis“. Danach wird die Generierung verworfen; gespeichert bleibt nur ein ggf. erfasstes Ergebnis. *(neu in 0.4)* |
| FA-AB-09 | Solange eine Partie in Generierung oder laufend ist oder ein Notizblock läuft, sind Import, Wiederherstellung eines Sicherungspunkts sowie Archivieren, Löschen und Ändern der Spielbindung der beteiligten Gruppe gesperrt. Die App nennt den Grund und bietet an, die Partie vorher zu beenden. Solange ein Notizblock läuft, lässt sich bei seinem Spiel „Punkte“ nicht abschalten, und das Spiel lässt sich weder archivieren noch löschen (E-94). *(neu in 0.7, ergänzt in 0.28 und 0.46)* |
| FA-AB-10 | Während der Generierung lassen sich frühere Schritte mit ihrem gespeicherten Ergebnis ansehen (Rückblick), ohne dass etwas gelost wird. *(neu in 0.19)* |
| FA-AB-11 | In der Übersicht einer laufenden Catan-Partie misst ein Timer die Spieldauer, beginnend mit dem Abschluss der Generierung. Er lässt sich anhalten und fortsetzen; der Beginn und jede Pause lassen sich korrigieren, Pausen nachtragen und löschen *(ergänzt in 0.26)*, und er übersteht das Schließen und Neustarten der App. Beim Eintragen des Ergebnisses werden die gemessene Dauer und der Beginn übernommen (FA-ER-02, FA-ER-10). *(neu in 0.23, E-43)* |

### 5.4 Losschritte (Catan, Modus „Standard“)

Die Losschritte werden in der Reihenfolge LS-01, LS-03, LS-04, LS-02 ausgeführt; anschließend folgen Platzierung und Startrohstoffe. LS-01, LS-03 und LS-04 sind einzeln aktivierbar bzw. überspringbar. LS-02 ist Standard; statt zu losen, kann die Reihenfolge selbst festgelegt oder ohne Platzierung gespielt werden (FA-LS-07). *(geändert in 0.4 und 0.19)*

| ID | Anforderung |
|---|---|
| FA-LS-01 | Losen, welche Person die gemischten Landschaftsfelder auslegt. |
| FA-LS-02 | Losen der Platzierungsreihenfolge aller beteiligten Personen in aufeinanderfolgenden Ziehungen aus den jeweils verbleibenden Personen; der letzte Platz ergibt sich automatisch. Die Person auf Platz 1 beginnt anschließend auch das Spiel. *(präzisiert in 0.4, geändert in 0.20)* |
| FA-LS-03 | Losen, welche Person die gemischten Häfen auslegt. |
| FA-LS-04 | Losen, welche Person die Zahlenchips aus dem Beutel auf die Felder legt. |
| FA-LS-05 | Das Losen einer Person (FA-LS-01, 03, 04) wird als wiederverwendbarer, spielunabhängiger Baustein umgesetzt. |
| FA-LS-06 | Die Ziehungen von FA-LS-01, 03 und 04 sind unabhängig; dieselbe Person kann mehrfach gelost werden. *(neu in 0.4)* |
| FA-LS-07 | Statt die Platzierungsreihenfolge zu losen, kann die bedienende Person sie selbst festlegen, indem sie die Personen der Reihe nach antippt (der letzte Platz ergibt sich; die Platzierung folgt dieser Reihenfolge), oder ohne Platzierung spielen. Standard ist Losen. *(neu in 0.19)* |

### 5.5 Platzierung von Gebäuden und Straßen

| ID | Anforderung |
|---|---|
| FA-PL-01 | Die App bestimmt zufällig die Position aller Startgebäude und der zugehörigen Straßen nach den Regeln des gewählten Modus (siehe Kapitel 6). |
| FA-PL-02 | Die Platzierung erfolgt in Schlangenreihenfolge auf Basis der gelosten Platzierungsreihenfolge. |
| FA-PL-03 | Im Basisspiel platziert jede Person zwei Siedlungen mit je einer Straße. |
| FA-PL-04 | Mit Städte & Ritter platziert jede Person in der Vorwärtsrunde eine Siedlung und in der Rückwärtsrunde eine Stadt, jeweils mit einer Straße. |
| FA-PL-05 | Siedlungen und Städte sind grafisch klar unterscheidbar. |
| FA-PL-06 | Gebäude und Straßen werden in der Farbe der jeweiligen Person dargestellt. |
| FA-PL-07 | Die Darstellung des Bretts entspricht der Ausrichtung des physischen Bretts: Felder mit nach oben zeigender Spitze in Reihen mit 3, 4, 5, 4 und 3 Feldern von oben nach unten; der Umriss des Bretts ist oben und unten gerade und links und rechts spitz. *(präzisiert in 0.4, vereinheitlicht in 0.7)* |
| FA-PL-08 | Die App kennt in Version 1 weder Landschaften noch Zahlenchips. Das Brett wird ohne Inhalte dargestellt. |
| FA-PL-09 | Die Platzierung gehört zur Generierung, sofern eine Platzierungsreihenfolge feststeht (FA-LS-07). Nach dem Losen der Reihenfolge bietet ein kleiner Button an, sie ausnahmsweise zu überspringen. *(neu in 0.4, geändert in 0.19)* |

### 5.6 Startrohstoffe

| ID | Anforderung |
|---|---|
| FA-SR-01 | Das Ziehen der Startrohstoffe ist eine aktivierbare Option. Standard ist deaktiviert. *(präzisiert in 0.4)* |
| FA-SR-02 | Jede Person erhält eine einstellbare Anzahl von 1 bis 5 Startrohstoffen (Standard: 2), die zufällig aus den fünf Rohstoffarten gezogen werden (Holz, Lehm, Wolle, Getreide, Erz). |
| FA-SR-03 | Einstellbar ist, ob mit oder ohne Zurücklegen gezogen wird. Standard ist mit Zurücklegen, wobei doppelte Rohstoffe möglich sind. Ohne Zurücklegen erhält jede Person nur unterschiedliche Rohstoffe. |
| FA-SR-04 | Die Startrohstoffe werden nach der Platzierung gezogen, je Person ein Schritt in Platzierungsreihenfolge; ohne Reihenfolge in der Sitzreihenfolge der Gruppe. *(neu in 0.4, ergänzt in 0.19)* |
| FA-SR-05 | Die gezogenen Startrohstoffe einer Person liegen zunächst verdeckt; die bedienende Person deckt sie selbst auf, einzeln durch Antippen oder alle auf einmal. Aufgedeckte Karten bleiben aufgedeckt, auch nach einem Neustart. *(neu in 0.20, E-37)* |

### 5.7 Inszenierung

| ID | Anforderung |
|---|---|
| FA-IN-01 | Die Platzierung wird schrittweise dargestellt, wobei Kreuzungen und Kanten vor der Festlegung aufblinken. Bis zur Festlegung verrät die Darstellung nichts über das Ergebnis, auch nicht für jemanden, der ihre Regeln kennt. *(ergänzt in 0.21, E-39)* |
| FA-IN-02 | Das Losen von Personen wird als Ziehen von Karten dargestellt: Vor dem Losen liegen die Personenkarten offen, sie werden gemischt, und die geloste Karte wird aufgedeckt. *(geändert in 0.20, E-36)* |
| FA-IN-03 | Die Generierung wird von dezenten Soundeffekten begleitet. *(nach Version 1 verschoben in 0.21, E-38)* |
| FA-IN-04 | Es wird keine Vibration verwendet. |
| FA-IN-05 | Ein Tonschalter in den Einstellungen schaltet alle Soundeffekte ab. Standard ist eingeschaltet. *(neu in 0.4; nach Version 1 verschoben in 0.21, E-38)* |
| FA-IN-06 | Animationen lassen sich nur über einen klar beschrifteten Button überspringen; Antippen anderer Stellen beschleunigt oder überspringt nichts. Eine Einstellung für das Animationstempo gibt es nicht; der Spannungsmodus (FA-IN-08) ist keine solche Einstellung, sondern eine eigene Darstellung der Platzierung. *(neu in 0.4, ergänzt in 0.21)* |
| FA-IN-07 | Soundeffekte respektieren die Stummschaltung des Geräts, soweit die Plattform das erlaubt, und unterbrechen keine Musikwiedergabe anderer Apps. *(neu in 0.7; nach Version 1 verschoben in 0.21, E-38)* |
| FA-IN-08 | Ein Schalter auf der Platzierung schaltet einen Spannungsmodus ein. Er gilt ab dem nächsten Stein für alle folgenden, bis er wieder ausgeschaltet wird, und ist bei jeder neuen Partie und nach jedem Neustart der App aus. Bei einem Gebäude leuchten alle gültigen Kreuzungen und erlöschen nacheinander; bei zwei verbleibenden hält die Darstellung an, und erst auf Knopfdruck entscheidet ein Duell der beiden. Bei einer Straße erlöschen die freien Kanten nacheinander, ohne Duell. *(neu in 0.21, E-39)* |

### 5.8 Ergebnisse

| ID | Anforderung |
|---|---|
| FA-ER-01 | Ein Ergebnis kann jederzeit eingetragen werden, auch ohne vorherige Generierung, als Nachtrag oder für eigene Spiele. |
| FA-ER-02 | Ein Ergebnis enthält Datum (Standard: heute), Gruppe, Spiel und den Sieger. Ein Unentschieden zwischen mehreren Personen ist möglich. Optional kann eine Uhrzeit erfasst werden, die sich mit „Jetzt“ auf die aktuelle Uhrzeit setzen lässt. Wird das Ergebnis aus einer laufenden Partie eingetragen, ist die Uhrzeit mit dem Beginn der Partie (FA-AB-11) vorbelegt; sie bleibt bei allen Spielen änderbar. *(präzisiert in 0.4, ergänzt in 0.23)* |
| FA-ER-03 | Bei Catan ist die Spielversion Pflicht, der Modus optional. Notizen sind optional. Bei Spielen mit Punkten (FA-SP-05, FA-SP-07) können zusätzlich die Punkte aller beteiligten Personen erfasst werden, bei Catan die Siegpunkte. Kommt das Ergebnis aus einem Notizblock, werden seine Runden und sein Ziel mitgespeichert (FA-NB-07). *(geändert in 0.4 und 0.25, ergänzt in 0.28)* |
| FA-ER-04 | Ergebnisse können nachträglich bearbeitet und gelöscht werden. Zuvor erscheint eine ausdrückliche Warnung, dass dies die Statistik verändert. |
| FA-ER-05 | Kooperative Spiele werden in Version 1 nicht unterstützt. |
| FA-ER-06 | Punkte werden für alle Beteiligten oder für keinen erfasst, als ganze Zahlen; bei Catan ab 0, bei eigenen Spielen auch negativ. Sind alle Punkte eingetragen, ist die Person mit der besten Punktzahl Sieger (bei „Meiste Punkte gewinnen“ die höchste, bei „Wenigste Punkte gewinnen“ die niedrigste). Nur bei Gleichstand an der Spitze wird unter den Besten gewählt: bei eigenen Spielen sind zunächst alle Besten Sieger, also ein Unentschieden, bei Catan muss eine Person gewählt werden. *(neu in 0.4, geändert in 0.25 und 0.26, E-47)* |
| FA-ER-07 | Bei Catan gibt es genau einen Sieger. Bei anderen Spielen ist ein Unentschieden möglich; es umfasst zwei bis alle Beteiligten. Abgebrochene Partien ohne Sieger werden nicht erfasst. *(neu in 0.4, geändert in 0.23, E-42)* |
| FA-ER-08 | Partien werden nach Datum, innerhalb eines Tages nach Uhrzeit sortiert; Partien ohne Uhrzeit folgen denen mit Uhrzeit, untereinander in Erfassungsreihenfolge. *(neu in 0.4)* |
| FA-ER-09 | Bei Catan werden die in der Partie verwendeten Catan-Farben mit dem Ergebnis gespeichert. Sie gehen nicht in die Statistik ein. *(neu in 0.4)* |
| FA-ER-10 | Bei Catan kann die Spieldauer in ganzen Minuten erfasst werden (optional). Aus einer laufenden Partie ist sie mit der gemessenen Dauer vorbelegt (FA-AB-11) und änderbar; bei einem Nachtrag wird sie von Hand eingetragen. Andere Spiele haben keine Spieldauer. *(neu in 0.23, E-43)* |
| FA-ER-11 | Sind Punkte erfasst, ergeben sich daraus die Plätze: Die Sieger haben Platz 1, die übrigen Beteiligten folgen nach ihrer Punktzahl, die beste zuerst (bei „Wenigste Punkte gewinnen“ aufsteigend, sonst absteigend); gleiche Punktzahl ergibt denselben Platz, der folgende Platz wird übersprungen (z. B. 10, 8, 8, 6 Punkte ergeben die Plätze 1, 2, 2, 4). Diese Plätze werden nicht eigens eingegeben. Bei Catan gibt es ohne Siegpunkte keine Plätze. *(neu in 0.23, E-42, verallgemeinert in 0.25)* |
| FA-ER-12 | Statt der Punkte kann eine Rangfolge eingetragen werden, auch wenn das Spiel Punkte zählt, bei Catan statt der Siegpunkte; optional, für alle Beteiligten oder für keinen. Gleiche Plätze sind möglich, der folgende Platz wird übersprungen (1, 2, 2, 4). Wer auf Platz 1 steht, ist Sieger, mehrere auf Platz 1 sind ein Unentschieden; der Sieger wird dann nicht eigens gewählt. Sind Punkte erfasst, ergibt sich die Rangfolge aus ihnen (FA-ER-11). Bei Catan steht genau eine Person auf Platz 1 (FA-ER-07). *(neu in 0.25, E-45; seit 0.26 auch bei Catan, E-49)* |
| FA-ER-13 | Die Liste der Ergebnisse einer Gruppe lässt sich wie die Statistik nach Spiel, Spielversion und Zeitraum filtern (FA-ST-06, FA-ST-07, FA-ST-10); Statistik und Liste teilen denselben Filter. *(neu in 0.45, E-92)* |

### 5.9 Statistik

| ID | Anforderung |
|---|---|
| FA-ST-01 | Statistiken werden ausschließlich pro Gruppe geführt. Gruppenübergreifende Auswertungen sind in Version 1 nicht vorgesehen. |
| FA-ST-02 | Die Anzahl der Partien wird für die Gruppe angegeben, weil an jeder Partie alle Mitglieder beteiligt sind. Folgende Kennzahlen werden je Person bereitgestellt: Siege, Siegquote, Unentschieden (nur wenn im Filter Unentschieden vorkommen), längste Siegesserie, die aktuelle Durststrecke (Partien seit dem letzten Sieg) und die Form der letzten fünf Partien (Sieg, Unentschieden oder keins); Niederlagen und Unentschieden beenden eine Serie. Eine aktuelle Siegesserie kann nur eine Person haben, die die letzte Partie allein gewonnen hat; sie erscheint ab zwei Siegen in Folge als eigener Hinweis für die Gruppe, nicht als Kennzahl je Person (E-57). Der Durchschnittsplatz über alle Partien mit Plätzen (FA-ER-11, FA-ER-12), auch über mehrere Spiele hinweg; die Durchschnittspunkte nur, wenn der Filter ein einzelnes Spiel mit Punkten zeigt, über dessen Partien mit erfassten Punkten (bei Catan Durchschnittssiegpunkte); bei Catan für die Gruppe die durchschnittliche Spieldauer über Partien mit erfasster Dauer. Durchschnittsplatz und Durchschnittspunkte stehen mit zwei Nachkommastellen da, die Siegquote in ganzen Prozent (E-67). *(präzisiert in 0.4, ergänzt in 0.23 und 0.25, geändert in 0.30 und 0.38)* |
| FA-ST-03 | Es gibt eine Rangliste innerhalb der Gruppe. Das Sortierkriterium ist manuell wählbar; Standard sind die Siege. Der Durchschnittsplatz ist wählbar, wenn im Filter Partien mit Plätzen liegen, die Durchschnittspunkte nur bei einem einzelnen Spiel mit Punkten, außerdem die längste Siegesserie. Unentschieden und die aktuelle Siegesserie sind kein eigenes Kriterium (E-57). Verglichen wird der angezeigte, gerundete Wert; gleich angezeigte Werte sind Gleichstand, dann entscheiden die Folgekriterien (E-67). *(präzisiert in 0.4, ergänzt in 0.23 und 0.25, geändert in 0.30 und 0.38)* |
| FA-ST-04 | Es gibt eine grafische Darstellung des Verlaufs über die Partien (kumulierte Siege je Person). ~~Dazu die Verteilung der Siege (je Person und Anteil der Unentschieden).~~ *(präzisiert in 0.4, geändert in 0.32, E-60)* |
| FA-ST-05 | Unentschieden werden als eigene Kategorie gezählt, nicht als Sieg. |
| FA-ST-06 | Bei globalen Gruppen lässt sich die Statistik nach Spiel filtern; zur Wahl stehen die Spiele, von denen die Gruppe Partien hat, und nur wenn es mehr als eines ist. *(ergänzt in 0.30)* |
| FA-ST-07 | Bei Catan lässt sich die Statistik nach Spielversion (Basisspiel, Städte & Ritter) filtern und zusätzlich als Gesamtauswertung über alle Catan-Partien anzeigen; die Wahl erscheint nur, wenn beide Versionen gespielt wurden. *(ergänzt in 0.30)* |
| FA-ST-08 | Rekorde der Gruppe im gewählten Filter: die längste Siegesserie aller Zeiten mit Person und Zeitraum, die längste Durststrecke mit Person und Zeitraum *(neu in 0.30)*, bei Catan die längste und, ab zwei Partien mit Dauer, die kürzeste Partie nach Spieldauer sowie bei eigenen Spielen mit Punkten der Bestwert je Spiel (die höchste bzw. bei „Wenigste Punkte gewinnen“ die niedrigste Punktzahl) mit Person; jeweils mit Datum und Verweis auf die Partie. *(neu in 0.23, E-44, ergänzt in 0.25 und 0.30)* |
| FA-ST-09 | Weitere Auswertungen der Gruppe im gewählten Filter *(neu in 0.25, E-45)*: (1) die Platzverteilung je Person, also wie oft sie welchen Platz belegt hat, über alle Partien mit Plätzen; (2) wie oft eine Person Letzter war (größter Platz einer Partie, sofern nicht alle auf Platz 1 stehen); in der Platzverteilung zählt eine solche Partie als „Letzter“ und nicht zusätzlich bei ihrer Platzzahl (E-58, bis 0.29 „Rote Laterne“); (3) im Filter „Alle Spiele“ das Paradespiel je Person, also das Spiel mit ihrer höchsten Siegquote, nur über Spiele mit mindestens fünf Partien und nur mit mindestens einem Sieg, verglichen in ganzen Prozent wie angezeigt (E-67, ergänzt in 0.38); (4) im Filter „Alle Spiele“ die Anzahl der Partien je Spiel mit dem meistgespielten Spiel. ~~(5) der durchschnittliche Abstand zum Sieger in Punkten je Person~~ *(gestrichen in 0.30, E-59)* |
| FA-ST-10 | Die Statistik lässt sich nach Zeitraum filtern: Gesamt, ein Kalenderjahr mit Partien, die letzten 3 oder 12 Monate oder ein eigener Zeitraum mit Beginn und Ende. Der Filter gilt für alle Kennzahlen, die Rangliste, die Rekorde und die Diagramme. *(neu in 0.30, E-58)* |

### 5.10 Export und Import

| ID | Anforderung |
|---|---|
| FA-EI-01 | Daten können exportiert und importiert werden. Ein Export umfasst je nach Auswahl Personen, Gruppen, Spiele, Partien und Ergebnisse. |
| FA-EI-02 | Der Umfang eines Exports ist frei wählbar: Vollsicherung (FA-EI-09), einzelne oder mehrere Gruppen, einzelne oder mehrere Spiele sowie frei ausgewählte einzelne Partien einer Gruppe (z. B. fünf bestimmte Partien). *(präzisiert in 0.6 und 0.7)* |
| FA-EI-03 | Beim Import fragt die App bei jedem Konflikt mit vorhandenen Daten im Einzelfall nach, wie verfahren werden soll. Konflikte sind: gleiche Kennung mit anderem Inhalt („Meine behalten“ oder „Importierte übernehmen“) und mögliche Dubletten von Partien („Beide behalten“ oder „Importierte überspringen“, indem die Partie einer meiner Partien zugeordnet wird, jede meiner Partien höchstens einmal, E-87). Ein eigenes Spiel mit gleicher Kennung, das in Wahrheit ein anderes Spiel ist, kann stattdessen einem anderen eigenen Spiel zugeordnet oder neu angelegt werden (E-88). Identische Datensätze werden ohne Rückfrage übersprungen. Der Archivstatus und die Farben am Tisch zählen beim Vergleich nicht zum Inhalt; bei vorhandenen Datensätzen bleiben der lokale Archivstatus und meine Farben erhalten (E-89). *(präzisiert in 0.4, 0.7 und 0.44)* |
| FA-EI-04 | Jeder der letzten drei Importe kann nachträglich vollständig rückgängig gemacht werden, indem der Sicherungspunkt vor dem Import wiederhergestellt wird. Spätere Änderungen gehen dabei verloren; darauf wird vorher gewarnt. Jeder dieser Importe zeigt, was er übernommen hat, mit den neuen und geänderten Partien, die sich von dort öffnen und bearbeiten lassen (E-83), mit Personen, Tischen und Spielen einzeln (E-91), und ob er noch wirkt (E-86). *(präzisiert in 0.4, ergänzt in 0.43 und 0.44)* |
| FA-EI-05 | Die App erinnert klein und unaufdringlich an eine Vollsicherung, wenn seit der letzten Vollsicherung Daten geändert wurden und diese mehr als 30 Tage zurückliegt oder seitdem mindestens 10 neue Ergebnisse erfasst wurden. Teilexporte setzen die Erinnerung nicht zurück. „Später“ blendet die Erinnerung für 7 Tage aus. *(präzisiert in 0.4 und 0.7)* |
| FA-EI-06 | Importierte Gruppen, Personen und eigene Spiele mit unbekannter Kennung können vorhandenen Datensätzen zugeordnet oder neu angelegt werden, z. B. um Partien von Freunden der eigenen Gruppe mit denselben Personen zuzuordnen. Zuordnungen werden bei jedem Import manuell getroffen; die App belegt keine Auswahl vor und speichert keine Zuordnungen. Datensätze mit gleichem Namen sind in der Auswahl markiert und stehen vorn (E-85). Fehlerhafte Zuordnungen werden über den Sicherungspunkt vor dem Import behoben (FA-DS-02, FA-EI-04). *(neu in 0.4, geändert in 0.6, ergänzt in 0.44)* |
| FA-EI-07 | Ein Import fügt nur hinzu oder aktualisiert; er löscht nie lokale Daten. *(neu in 0.4)* |
| FA-EI-08 | Teilexporte enthalten automatisch alle benötigten Personen, Gruppen und Spiele. *(neu in 0.4)* |
| FA-EI-09 | Die Vollsicherung enthält alle Personen, Gruppen, eigenen Spiele, Partien und Ergebnisse sowie die Einstellungen und den Stand von Hinweisen und Erinnerungen. Nicht enthalten sind Sicherungspunkte und eine laufende Partie. Teilexporte enthalten keine Einstellungen. *(neu in 0.7)* |
| FA-EI-10 | Enthält eine importierte Datei Einstellungen, fragt die App einmal, ob diese übernommen werden sollen. Beim Einspielen in einen leeren Datenbestand werden alle Datensätze ohne Rückfrage und mit ihren Kennungen übernommen; eine so vollständig eingespielte Vollsicherung gilt als letzte Vollsicherung (E-79). *(neu in 0.7, ergänzt in 0.42)* |
| FA-EI-11 | Würde eine Importoption eine Regel verletzen (z. B. ein schon vergebener Name oder Partien mit Punkten bei einem Spiel ohne Punkte), wird sie deaktiviert und mit Begründung angezeigt; mindestens eine zulässige Option bleibt stets verfügbar. Es gelten dieselben Regeln wie beim Bearbeiten von Hand; ein geändertes eigenes Spiel wird je Einstellung entschieden (E-82), und ein eigenes Spiel ohne Punkte kann nach einer Rückfrage die Punkte der Datei übernehmen (E-84). Die Spielbindung eines Tischs zählt dabei nicht (E-48, E-77). *(neu in 0.7, geändert in 0.42, 0.43 und 0.44)* |
| FA-EI-12 | Exportdateien werden über das Teilen-Menü des Systems weitergegeben oder auf dem Gerät gespeichert (Download); wo das Teilen-Menü fehlt und am PC nur gespeichert (E-65). Exportdateien enden auf `.json.txt`; der Import nimmt auch Dateien mit `.json` an (E-66). Importiert wird über die Dateiauswahl. Ein Austausch per QR-Code ist nicht vorgesehen. *(neu in 0.7, präzisiert in 0.37)* |
| FA-EI-13 | Beim Import wird gewählt, was übernommen wird: alles oder ausgewählte Gruppen, Spiele und einzelne Partien der Datei. Benötigte Personen, Gruppen und Spiele kommen wie beim Teilexport automatisch mit (E-76). *(neu in 0.42)* |

### 5.11 Datensicherung

| ID | Anforderung |
|---|---|
| FA-DS-01 | Die App legt automatisch interne Sicherungspunkte an, aus denen ein früherer Datenstand wiederhergestellt werden kann. |
| FA-DS-02 | Vor jedem Import wird automatisch ein Sicherungspunkt angelegt (Grundlage für FA-EI-04). |
| FA-DS-03 | Die Vollsicherung ist der vorgesehene Schutz gegen Datenverlust durch Deinstallation, Gerätewechsel, Defekt oder das Löschen von Browserdaten. Dies wird dem Nutzer verständlich kommuniziert, einschließlich des Hinweises, dass das Entfernen des App-Symbols einer Deinstallation gleichkommt; einmalig von selbst, sobald Daten gespeichert sind (E-70). *(präzisiert in 0.7, ergänzt in 0.39)* |
| FA-DS-04 | Sicherungspunkte entstehen zusätzlich vor jeder Wiederherstellung, vor jedem Löschen von Person, Gruppe, Spiel oder Ergebnis, vor dem Speichern eines geänderten Ergebnisses (E-71), vor jedem Update sowie beim ersten Start oder der ersten Rückkehr der App in den Vordergrund an einem Kalendertag, sofern sich seit dem letzten Sicherungspunkt etwas geändert hat. *(neu in 0.4, ergänzt in 0.7 und 0.39)* |
| FA-DS-05 | Aufbewahrt werden die 10 neuesten Sicherungspunkte, dazu von jedem der letzten 14 Kalendertage und von jeder der letzten 4 Wochen (Montag bis Sonntag) der jeweils älteste sowie immer die Sicherungspunkte der letzten drei Importe; alle übrigen werden entfernt. Das sind höchstens 29 (E-68). *(neu in 0.4, geändert in 0.39)* |
| FA-DS-06 | Der Nutzer kann zusätzlich manuell einen Sicherungspunkt anlegen. *(neu in 0.4)* |
| FA-DS-07 | Sicherungspunkte umfassen Personen, Gruppen, eigene Spiele, Partien und Ergebnisse, aber keine Einstellungen und keine laufende Partie. Eine Wiederherstellung lässt die Einstellungen unverändert. *(neu in 0.7)* |
| FA-DS-08 | Vor einer Wiederherstellung zeigt die App, was sich dadurch ändert: was seitdem neu ist und danach fehlt, was seitdem gelöscht wurde und wieder da ist und was seitdem geändert wurde und wieder wie damals ist. Direkt danach lässt sich die Wiederherstellung rückgängig machen (E-69). *(neu in 0.39)* |

### 5.12 Updates

| ID | Anforderung |
|---|---|
| FA-UP-01 | Ist eine neue Version verfügbar, zeigt die App einen unaufdringlichen Hinweis. |
| FA-UP-02 | Der Nutzer entscheidet selbst, wann das Update angewendet wird. Eine neue Version wird ausschließlich nach seiner ausdrücklichen Bestätigung aktiv, auch nicht automatisch nach einem Neustart der App. Während einer Partie in Vorbereitung, Generierung oder laufend oder eines laufenden Notizblocks wird kein Update angewendet; der Hinweis sagt dann, was zuerst zu beenden ist. Sonst hält nichts ein Update auf (E-72). *(präzisiert in 0.7 und 0.40)* |
| FA-UP-03 | Vor jedem Update bietet ein Dialog an, zuerst eine Vollsicherung zu erstellen. Er nennt das Datum der letzten Vollsicherung und die seitdem erfassten Ergebnisse. Wird das gewählte Backup nicht erstellt, findet kein Update statt (E-74). *(neu in 0.7, ergänzt in 0.40)* |

### 5.13 Verwaltung *(neu in 0.4)*

| ID | Anforderung |
|---|---|
| FA-VW-01 | Personen können umbenannt werden, sofern der neue Name noch nicht vergeben ist (FA-PG-09), und archiviert werden. Löschen ist nur möglich, wenn die Person keiner Gruppe angehört, auch keiner archivierten. *(ergänzt in 0.5, geändert in 0.17)* |
| FA-VW-02 | Gruppen können umbenannt (mit eindeutigem Namen, FA-PG-09), in ihren Farben geändert und in ihrer Spielbindung geändert werden, sofern die Mitgliederzahl zur neuen Bindung passt; bestehende Ergebnisse bleiben am Tisch, auch wenn ihr Spiel nicht mehr zur Bindung passt. Die Mitglieder sind nicht änderbar. *(ergänzt in 0.17, geändert in 0.26, E-48)* |
| FA-VW-03 | Gruppen können archiviert und wiederbelebt werden; Partien und Statistik bleiben dabei erhalten. Aktive und archivierte Gruppen können nach deutlicher Warnung gelöscht werden; dabei werden alle ihre Partien entfernt. |
| FA-VW-04 | Eigene Spiele können umbenannt und archiviert werden. Löschen ist nur ohne zugehörige Ergebnisse möglich und solange keine Gruppe an das Spiel gebunden ist, auch keine archivierte; die App nennt dann die Gruppen. Beim Archivieren nennt die App die gebundenen Gruppen, weil sie danach nichts Neues mehr spielen können (E-93). Catan kann weder umbenannt noch archiviert noch gelöscht werden. *(ergänzt in 0.46)* |
| FA-VW-05 | Archivierte Personen, Gruppen und Spiele erscheinen in keiner Auswahlliste für neue Daten, bleiben aber in bestehenden Daten und Statistiken sichtbar. |
| FA-VW-06 | Die Personenliste zeigt zu jeder Person ihre Gruppen. Personen und Gruppen lassen sich antippen und öffnen eine Detailansicht: bei Personen mit ihren Gruppen, bei Gruppen mit Bindung, Mitgliedern und deren Farben. Gruppen und Mitglieder sind in den Detailansichten wiederum antippbar. *(neu in 0.12)* |
| FA-VW-07 | Die Verwaltung zeigt „Letzte Partien“: alle Partien aller Tische in einer Liste, die neueste zuerst (FA-ER-08), jede mit Spiel, Tisch, Uhrzeit und Sieger. Die Liste lässt sich nach Spiel, Tisch und Personen durchsuchen; jede Partie öffnet ihre Detailansicht. *(neu in 0.31)* |
| FA-VW-08 | Die Seite einer Person hat die Reiter „Tische“ und „Ergebnisse“. „Tische“ nennt bei jedem Tisch mit Partien ihren Rang nach Siegen und ihre Siege, genau wie die Rangliste der Statistik dieses Tisches (FA-ST-03). „Ergebnisse“ zeigt alle Partien der Person an allen ihren Tischen wie „Letzte Partien“ (FA-VW-07), jede mit ihrem Ergebnis: Sieg, Unentschieden oder, wo es Plätze gibt, ihr Platz. Werte über mehrere Tische werden nicht zusammengerechnet (FA-ST-01, E-61). *(neu in 0.33)* |

### 5.14 Installation und Speicherschutz *(neu in 0.7)*

| ID | Anforderung |
|---|---|
| FA-IS-01 | Unter iOS und iPadOS ist die App nur als installierte App nutzbar, weil installierte App und Browser-Tab dort getrennte Speicher haben. Im Safari-Tab zeigt die App ausschließlich eine bebilderte Installationsanleitung, in anderen Browsern den Hinweis, die Seite in Safari zu öffnen. Sind im Browser-Tab schon Daten gespeichert, bieten beide zusätzlich eine Vollsicherung an (FA-EI-09), damit sich die Daten in die installierte App übernehmen lassen (E-63). *(ergänzt in 0.36)* |
| FA-IS-02 | Unter Android und Windows zeigt die App im Browser-Tab einen wegklickbaren Hinweis zur Installation. |
| FA-IS-03 | Die App fordert beim Start persistenten Speicher an und zeigt dessen Status im Bereich „Sicherung“. Ist er nicht gewährt, warnt sie deutlich und erklärt mögliche Ursachen, etwa eine Browsereinstellung, die Websitedaten beim Schließen löscht. |

---

### 5.15 Notizblock *(neu in 0.28)*

| ID | Anforderung |
|---|---|
| FA-NB-01 | Für eigene Spiele, die Punkte zählen (FA-SP-07), gibt es einen Notizblock, der die Punkte während des Spiels Runde für Runde mitschreibt. Er startet über „Notizblock“ auf dem Start (erst das Spiel, dann der Tisch) oder aus dem Formular eines neuen Ergebnisses mit Spiel und Tisch des Formulars. Catan und eigene Spiele ohne Punkte haben keinen Notizblock. |
| FA-NB-02 | Ein laufender Notizblock ist eine laufende Partie (FA-AB-07): Es gibt höchstens einen, nicht neben einer Catan-Partie; er übersteht das Schließen und Neustarten der App unverändert, und die Sperren aus FA-AB-09 gelten für seinen Tisch. Er endet mit dem Speichern des Ergebnisses oder mit „Beenden ohne Ergebnis“ nach Rückfrage (FA-AB-08). Der Start zeigt den laufenden Notizblock mit Spiel, Tisch und Runde und führt mit einem Tipp zurück. |
| FA-NB-03 | Der Notizblock ist eine Tabelle mit den Personen des Tischs als Spalten und den Runden als Zeilen. Jede Zelle zeigt den Stand nach der Runde und die Punkte der Runde; darunter stehen die Plätze nach dem aktuellen Stand wie bei einem Ergebnis (FA-ER-11, geteilte Plätze 1, 2, 2, 4). Punkte sind ganze Zahlen, auch negative; Punkte einer Runde und Stand liegen im Betrag bis 99 999 (Spezifikation 3.6). Passen nicht alle Personen nebeneinander, lässt sich die Tabelle waagerecht verschieben. |
| FA-NB-04 | Eine Runde wird gespeichert, sobald für alle Personen ein Wert eingetragen ist; fehlt jemand, weist die App darauf hin. Jede Zahl einer gespeicherten Runde lässt sich ändern, jede Runde nach Rückfrage löschen. |
| FA-NB-05 | Je Notizblock gilt eine Rechenweise, jederzeit umschaltbar: „App rechnet“ (die Punkte der Runde werden eingetippt, Stand und Plätze rechnet die App) oder „Selbst rechnen“ (der neue Stand wird eingetippt, die App speichert die Differenz zum vorigen Stand als Punkte der Runde). Ändert man beim Selbstrechnen einen Stand, bleiben die späteren Stände gleich. Gespeichert werden immer die Punkte der Runden. |
| FA-NB-06 | Je Notizblock kann ein Ziel gelten, beim Start eingestellt und jederzeit änderbar: eine Punktzahl oder eine Rundenzahl; Standard ist kein Ziel. Das Punktziel ist erreicht, sobald der Stand einer Person die Punktzahl erreicht oder überschreitet, das Rundenziel, sobald so viele Runden gespeichert sind. Ist es erreicht, weist die App einmal darauf hin und bietet „Weiterspielen“ oder „Ergebnis speichern“ an; sie beendet den Notizblock nie selbst. Wer gewinnt, bleibt eine Einstellung des Spiels (FA-SP-07). |
| FA-NB-07 | „Ergebnis speichern“ öffnet das Ergebnisformular (FA-ER-02) mit den Ständen als Punkten und dem Datum und der Uhrzeit des Starts. Mit dem Ergebnis werden alle Runden und ein Ziel gespeichert; Ergebnis speichern und Notizblock beenden geschehen zusammen. |
| FA-NB-08 | Die Detailansicht eines Ergebnisses mit Runden zeigt die Runden als Notizblock zum Nachlesen. Beim Bearbeiten (FA-ER-04) ändert man die Runden, die Punkte folgen aus ihnen. Wer stattdessen auf „Sieger oder Rangfolge“ umschaltet, verwirft nach einer Warnung die Runden. |
| FA-NB-09 | Die Runden gehen in Version 1 nicht in die Statistik ein (PP-24), aber in Export und Vollsicherung. |

## 6. Regelwerk Catan, Modus „Standard“

### 6.1 Brett

- Standardbrett mit 19 Feldern, 54 Kreuzungen und 72 Kanten
- 24 der 54 Kreuzungen sind Inlandkreuzungen; es sind genau die Eckpunkte des Mittelfelds und der sechs umliegenden Felder
- 2 bis 4 beteiligte Personen

### 6.2 Gebäude

1. Gebäude dürfen ausschließlich auf Inlandkreuzungen platziert werden.
2. Es gilt die Abstandsregel: Eine Kreuzung ist ungültig, wenn sie direkt an eine Kreuzung mit einem bestehenden Gebäude angrenzt.
3. Jede gültige Kreuzung hat bei jeder einzelnen Ziehung eines Durchlaufs exakt dieselbe Auswahlwahrscheinlichkeit. Was das verdeckte Neulosen an den gezeigten Ziehungen ändert, steht in 6.2.6. *(präzisiert in 0.47)*
4. *(korrigiert in 0.4)* Bei 2 und 3 Personen (höchstens 6 Gebäude) steht stets eine gültige Kreuzung zur Verfügung, da 5 Gebäude höchstens 20 Inlandkreuzungen blockieren. Bei 4 Personen (8 Gebäude) kann dagegen eine Sackgasse entstehen. Beispiel: Die sechs Inlandkreuzungen, die von den Ecken des Mittelfelds jeweils eine Kante nach außen liegen, grenzen nicht aneinander, blockieren zusammen aber alle 24 Inlandkreuzungen. Die bisherige Aussage, dass bei 4 Personen stets eine gültige Kreuzung verbleibt, war falsch. *(ergänzt in 0.47)* Diese Stellung ist die einzige Sackgasse: Sie entsteht genau dann, wenn die ersten sechs Gebäude auf diesen sechs Kreuzungen stehen; mit sieben Gebäuden gibt es keine weitere. Ein Durchlauf mit 4 Personen endet deshalb mit der Wahrscheinlichkeit 1/4096 (rund 0,024 %) in einer Sackgasse.
5. *(neu in 0.4)* Behandlung von Sackgassen: Ein Durchlauf, der in eine Sackgasse führt, wird verworfen und neu gelost, ab Beginn der Platzierung bzw. ab dem wiederholten Gebäude. Bereits angezeigte und bestätigte Gebäude werden dabei nie zurückgenommen; eine Sackgasse ist für Nutzer nie sichtbar (E-09).
6. *(neu in 0.4, berichtigt in 0.47)* Folge für die Fairness: Bei 2 und 3 Personen gibt es keine Sackgasse, jede gezeigte Ziehung ist exakt gleichverteilt. Bei 4 Personen ist jede Ziehung innerhalb eines Durchlaufs gleichverteilt; gezeigt wird aber nur ein Durchlauf ohne Sackgasse, und dadurch sind die gezeigten Ziehungen geringfügig verschoben. Beim ersten Gebäude liegt jede Kreuzung höchstens 0,073 % (relativ) neben dem gleichen Anteil. Je mehr Gebäude auf den sechs Kreuzungen aus 6.2.4 stehen, desto stärker wird die letzte freie davon benachteiligt, desto seltener ist aber dieser Stand. Im äußersten Fall stehen die ersten fünf Gebäude auf fünf dieser Kreuzungen (1 von 1.365 Platzierungen mit 4 Personen): Dann kann das sechste Gebäude die sechste nicht bekommen, obwohl sie nach 6.2.2 gültig ist und beim Aufblinken leuchtet; die drei übrigen gültigen Kreuzungen kommen mit je 1/3. Das wird bewusst in Kauf genommen (E-95). Eine vorausschauende Gültigkeitsprüfung ist als PP-14 geparkt.

### 6.3 Straßen

1. Die Straße wird zufällig und gleichverteilt aus allen an das jeweilige Gebäude angrenzenden Kanten gewählt.
2. Es gelten keine weiteren Einschränkungen: Straßen dürfen an der Küste entlang verlaufen, in Richtungen zeigen, in denen kein weiteres Gebäude möglich ist, und an Straßen oder Gebäude anderer Personen angrenzen.

### 6.4 Platzierungsreihenfolge

| Runde | Basisspiel | Städte & Ritter |
|---|---|---|
| Vorwärts (P1 → Pn) | Siedlung + Straße | Siedlung + Straße |
| Rückwärts (Pn → P1) | Siedlung + Straße | Stadt + Straße |

---

## 7. Nicht-funktionale Anforderungen

### 7.1 Zufall und Fairness

| ID | Anforderung |
|---|---|
| NFA-ZF-01 | Alle Zufallsentscheidungen verwenden den kryptografisch sicheren Zufallsgenerator des Betriebssystems bzw. der Laufzeitumgebung. Das gilt für den gesamten Produktivcode einschließlich rein dekorativer Zufallswerte in Animationen; deterministische Zufallsquellen gibt es ausschließlich im Testcode. *(präzisiert in 0.7)* |
| NFA-ZF-02 | Die Umrechnung von Zufallswerten in Auswahlentscheidungen erfolgt ohne Verzerrung (insbesondere ohne Modulo-Bias), sodass jede Option exakt gleich wahrscheinlich ist. Die Verzerrungsfreiheit der Umrechnung wird durch vollständiges Durchzählen exakt nachgewiesen, die Gleichverteilung der Ziehungen zusätzlich statistisch geprüft. *(präzisiert in 0.7)* |
| NFA-ZF-03 | Die Zufallsquelle ist hinter einer eigenen Schnittstelle gekapselt, damit sie testbar und austauschbar ist. |

### 7.2 Plattformen und Betrieb

| ID | Anforderung |
|---|---|
| NFA-PL-01 | Die App läuft auf Android, iOS (Smartphone und iPad) und Windows. Abgenommen wird mit Brave unter Android und Windows sowie mit Safari unter iOS und iPadOS; Chrome dient als Vergleichsbrowser. *(präzisiert in 0.7)* |
| NFA-PL-02 | Die App ist so plattformunabhängig wie möglich umgesetzt. |
| NFA-PL-03 | Die App funktioniert nach der Installation vollständig offline. Internet wird nur für Updates benötigt. |
| NFA-PL-04 | Die Darstellung passt sich an Smartphone- und Tablet-Bildschirme an. Smartphones werden im Hochformat genutzt; im Querformat zeigt die App auf Smartphones nur einen Hinweis, das Gerät zu drehen. Tablets und PC sind in beiden Ausrichtungen nutzbar. *(präzisiert in 0.15, E-29)* |

### 7.3 Datenhaltung und Datenschutz

| ID | Anforderung |
|---|---|
| NFA-DH-01 | Alle Nutzerdaten werden ausschließlich lokal auf dem Gerät gespeichert. |
| NFA-DH-02 | Nutzerdaten verlassen das Gerät nur durch einen vom Nutzer ausgelösten Export. |
| NFA-DH-03 | Es gibt keine Benutzerkonten, keine Anmeldung und kein Tracking. |
| NFA-DH-04 | Das Exportformat ist versioniert, damit Exporte auch mit späteren App-Versionen importiert werden können. |
| NFA-DH-05 | Jeder Datensatz erhält bei seiner Anlage eine zufällig erzeugte, weltweit eindeutige Kennung. Catan hat eine fest eingebaute, auf allen Geräten gleiche Kennung. *(neu in 0.4)* |

### 7.4 Gestaltung und Bedienung

| ID | Anforderung |
|---|---|
| NFA-GB-01 | Modernes, frisches Erscheinungsbild mit eigenständiger Handschrift, bewusst kein generischer „KI-Look“. |
| NFA-GB-02 | Version 1 erhält ausschließlich einen Dunkelmodus in angenehmen, mitteldunklen Tönen, kein reines Schwarz. |
| NFA-GB-03 | Das Erscheinungsbild ist über Designs wählbar. Ein Design legt Oberflächen, Text, Hintergrund und eine Standard-Akzentfarbe fest; Catan- und Gruppenfarben sind in allen Designs gleich. Version 1 enthält die Designs „Holz“ (Standard), „Tiefsee“, „Wald“ und „Glas“; weitere Designs lassen sich ohne Umbau ergänzen. Zusätzlich kann der Nutzer die Akzentfarbe aus 6 bis 8 vordefinierten Tönen wählen; ohne Auswahl gilt die Standard-Akzentfarbe des Designs. *(präzisiert in 0.4, geändert in 0.13: vorher eine Akzentfarbe mit Standard Lila)* |
| NFA-GB-04 | Mikroanimationen wie Hover-Effekte. Auf Touch-Geräten werden gleichwertige Effekte bei Berührung eingesetzt. |
| NFA-GB-05 | Farben werden zentral als Design-Tokens definiert, damit ein späterer Hellmodus ohne Umbau möglich ist. |
| NFA-GB-06 | Die Darstellung des Bretts ist eine eigenständige, generische Grafik ohne Verwendung von Original-Grafiken des Spiels. |

### 7.5 Internationalisierung

| ID | Anforderung |
|---|---|
| NFA-I18N-01 | Die App ist in Version 1 auf Deutsch. |
| NFA-I18N-02 | Alle Texte sind von Beginn an ausgelagert, sodass weitere Sprachen, zunächst Englisch, ohne Codeänderungen ergänzt werden können. |

### 7.6 Erweiterbarkeit und Wartbarkeit

| ID | Anforderung |
|---|---|
| NFA-EW-01 | Spiele sind als eigenständige Module angelegt. Weitere Spiele können ergänzt werden, ohne bestehende Spiele zu verändern. |
| NFA-EW-02 | Platzierungsregeln sind als kombinierbare Bausteine umgesetzt und werden je Modus zusammengestellt. |
| NFA-EW-03 | Das Brettmodell erlaubt, dass Felder später optional einen Inhalt (Landschaft, Zahl) besitzen. |
| NFA-EW-04 | Die Architektur ermöglicht eine spätere Brettgenerierung durch die App sowie inhaltsabhängige Regeln. |
| NFA-EW-05 | Abweichende Brettformen (z. B. Seefahrer) sind nicht geplant, sollen aber nicht grundsätzlich verbaut werden. |
| NFA-EW-06 | Die Datenhaltung verbaut keine spätere Synchronisation zwischen Geräten. |
| NFA-EW-07 | Spiellogik und Zufall sind durch automatisierte Tests abgesichert. |
| NFA-EW-08 | Die Behandlung von Sackgassen ist ein austauschbarer Baustein, damit später die vorausschauende Gültigkeit (PP-14) ergänzt werden kann. *(neu in 0.4)* |

---

## 8. Rahmenbedingungen

| ID | Rahmenbedingung |
|---|---|
| RB-01 | Es dürfen keine Kosten entstehen, weder für Hosting noch für Entwicklerkonten oder App-Stores. |
| RB-02 | Es wird kein eigener Server betrieben. Zulässig ist ein kostenloser Dienst, der ausschließlich statische Dateien ausliefert. |
| RB-03 | Die Entwicklung erfolgt unter Windows. |
| RB-04 | Der Code wird überwiegend von Claude geschrieben. Der Product Owner muss ihn nachvollziehen und pflegen können. |
| RB-05 | Die Programmiersprache und das Framework werden nach fachlicher Eignung gewählt. |
| RB-06 | Es gibt keinen festen Termin für die Fertigstellung. |

---

## 9. Entwicklungsprozess

### 9.1 Vorgehensmodell

Das Projekt folgt einem strukturierten, sequenziellen Vorgehen:

1. Anforderungserhebung (abgeschlossen, dieses Dokument)
2. Spezifikation mit User Stories, Abnahmekriterien und Priorisierung nach MoSCoW (abgeschlossen, Spezifikation)
3. Architektur und Technologieentscheidung (abgeschlossen, Architektur)
4. Einrichtung von Entwicklungsumgebung und Repository (Planung abgeschlossen; Durchführung nach `docs/Setup-Anleitung.md`, abgeschlossen bei erfüllter `docs/Setup-DoD.md`)
5. Iterative Umsetzung
6. Test und Abnahme
7. Veröffentlichung als Release

### 9.2 Versionsverwaltung und Branches

| ID | Festlegung |
|---|---|
| EP-01 | Die Versionsverwaltung erfolgt mit Git auf GitHub. |
| EP-02 | Es wird mit Branches gearbeitet. Der Branch `main` enthält ausschließlich freigegebene, veröffentlichungsreife Stände. Vor Release 1.0 enthält `main` Vorabversionen (0.x) nach abgeschlossenen Inkrementen, veröffentlicht nur nach Freigabe durch den Product Owner (E-40). Der erste Stand war der Platzhalter aus der Setup-Phase (Release 0.1.0): eine Seite ohne Service Worker und ohne Datenspeicherung, mit der die Veröffentlichungskette nachgewiesen wurde (E-25). *(präzisiert in 0.8 und 0.22)* |
| EP-03 | Die Entwicklung findet in separaten Branches statt: `develop` als Integrationsstand sowie kurzlebige Arbeitsbranches, die von `develop` abzweigen und jeweils ein Bündel zusammengehöriger User Stories oder eine Aufgabe enthalten. Pushes in diese Branches haben keine Auswirkung auf die veröffentlichte App. *(präzisiert in 0.8)* |
| EP-04 | Änderungen gelangen ausschließlich per Pull Request und Merge nach `develop` und `main`, nachdem sie getestet wurden. Nach `main` gelangen nur Pull Requests aus `develop` (Release) oder aus einem Hotfix-Branch. GitHub erzwingt dies über Schutzregeln. *(präzisiert in 0.8)* |
| EP-05 | Jede Veröffentlichung wird als Release mit Versionsnummer nach Semantic Versioning (z. B. 1.0.0) und einer kurzen Änderungsbeschreibung markiert. |
| EP-06 | Tests erfolgen vor jedem Merge lokal unter Windows im Browser und bei Bedarf auf Mobilgeräten im lokalen Netzwerk. Der lokale Entwicklungsserver läuft dafür über HTTPS mit einem lokal ausgestellten Zertifikat, weil Service Worker und Kennungserzeugung einen sicheren Kontext erfordern. *(präzisiert in 0.7)* |
| EP-07 | Bis zur Einrichtung des Repositorys ist die vom Product Owner lokal gespeicherte Datei die Masterkopie. Claude liefert Änderungen als neue Dateiversion, die die alte Version im Claude-Projekt ersetzt. Im Projekt liegt stets nur eine Version je Dokument. |
| EP-08 | In der Setup-Phase wird die gesamte Projektdokumentation (Anforderungen, Spezifikation, Architektur) in den Ordner `docs/` des Repositorys überführt. |
| EP-09 | Ab diesem Zeitpunkt ist `docs/` die einzige Masterkopie. Dokumente werden dort direkt (z. B. mit Claude Code) bearbeitet und wie Code über Branches und Merges versioniert. |
| EP-10 | Claude Code setzt ein Bündel zusammengehöriger User Stories in einem Arbeitsbranch eigenständig um, führt alle Prüfungen lokal aus und eröffnet einen Pull Request nach `develop`. Es hält an und fragt den Product Owner, wenn eine Anforderung unklar oder widersprüchlich ist, eine Lösung von der Architektur abweichen würde, eine neue Abhängigkeit nötig wäre oder Anforderungen bzw. Spezifikation geändert werden müssten (Haltepunkte). *(neu in 0.8)* |
| EP-11 | Der Product Owner nimmt jeden Pull Request lokal ab und führt den Merge selbst durch. Die automatischen Prüfungen auf GitHub müssen vorher bestanden sein. *(neu in 0.8)* |
| EP-12 | Verbindliche Regeln für Code, Tests, Git, Abhängigkeiten und Dokumentation stehen in `docs/Entwicklungsrichtlinien.md`. Die Datei `CLAUDE.md` im Repository enthält deren Kurzfassung für Claude Code. *(neu in 0.8)* |

---

## 10. Getroffene Entscheidungen

| ID | Entscheidung | Begründung |
|---|---|---|
| E-01 | Zufall aus dem kryptografisch sicheren Generator des Betriebssystems | Unvorhersehbar und manipulationssicher, funktioniert offline und ohne externe Dienste |
| E-02 | Keine Protokollierung von Ziehungen oder Wiederholungen | Die Gruppe vertraut auf die Ehrlichkeit der Spielenden |
| E-03 | Daten ausschließlich lokal, Austausch nur per Export und Import | Kein Hosting, keine Kosten, volle Datenhoheit |
| E-04 | Progressive Web App (PWA) ohne nativen Wrapper; in der Architekturphase bestätigt (ADR-001) | Einzige praktikable kostenlose Option für iOS; native iOS-Apps erfordern ein kostenpflichtiges Entwicklerkonto oder wöchentliches Neusignieren über einen Mac |
| E-05 | Bereitstellung über GitHub Pages | Kostenlos, kein Serverbetrieb, später mit geringem Aufwand austauschbar (Alternativen: Cloudflare Pages, Netlify) |
| E-06 | Öffentlich einsehbarer Quellcode wird akzeptiert | Voraussetzung für GitHub Pages im kostenlosen Tarif; Nutzerdaten sind davon nicht betroffen |
| E-07 | Gruppen mit fester Zusammensetzung | Saubere, vergleichbare Statistik pro Gruppe |
| E-08 | Unentschieden als eigene Kategorie | Keine Verfälschung von Siegquoten |
| E-09 | Sackgassen bei der Platzierung werden durch verdecktes Neulosen behandelt (Variante B); die vorausschauende Gültigkeit (Variante A) ist geparkt | Einfach umzusetzen und zu verstehen; Sackgassen sind selten; Variante A bleibt als Baustein nachrüstbar (NFA-EW-08) |
| E-10 | Version 1 wird erst mit dem vollständigen Umfang dieses Dokuments veröffentlicht; MoSCoW steuert nur die Umsetzungsreihenfolge | Kein Termindruck (RB-06), gewünscht ist ein rundes erstes Release |
| E-11 | Weltweit eindeutige, zufällige Kennungen; Zuordnungen beim Import stets manuell und ohne Speicherung | Unabhängig erfasste Daten kollidieren nie; Partien von Freunden lassen sich der eigenen Gruppe zuordnen; jede Zuordnung ist eine bewusste Entscheidung, Fehler sind über den Sicherungspunkt vor dem Import behebbar |
| E-12 | Mitglieder einer Gruppe sind unveränderlich; es gibt keine Funktion zum Kopieren von Gruppen | Vergleichbarkeit der Statistik; einfache Bedienung |
| E-13 | Die Generierung wird mit dem Ende der Partie verworfen; gespeichert wird nur das Ergebnis | Folgerichtig zu E-02; schlanke Datenhaltung |
| E-14 | TypeScript, React mit React Compiler, Motion für Animationen und Vite als Build-Werkzeug; die Fachlogik ist framework-frei (ADR-002 bis ADR-006) | Größte Verbreitung und Routine bei der Codeerzeugung; Animationen gleichwertig umsetzbar; Fachlogik bleibt bei einem späteren Wechsel der Oberfläche erhalten |
| E-15 | IndexedDB mit Dexie als Speicher, eine Datenbank mit mehreren Stores (ADR-007) | Einziger geeigneter Browserspeicher; Transaktionen über alle Stores; Schema-Migrationen eingebaut |
| E-16 | Exportformat: versioniertes JSON; Austausch über Teilen-Menü bzw. Download; kein QR-Code (ADR-012) | Lesbar, robust, auf allen Plattformen verarbeitbar; QR-Codes fassen zu wenig Daten und sind am Tisch umständlich |
| E-17 | Unter iOS und iPadOS nur als installierte App nutzbar; persistenter Speicher wird angefordert (ADR-016) | Getrennte Speicher von Safari-Tab und installierter App würden sonst zu fehlenden Daten führen |
| E-18 | Kontrollierte Update-Umschaltung über versionierte Caches; Sicherungsdialog vor jedem Update (ADR-015) | Das Standardverhalten von PWAs würde neue Versionen beim Neustart ohne Zustimmung aktivieren |
| E-19 | Vollsicherung einschließlich Einstellungen ersetzt den Export „Alle Daten“ | Vollständige Wiederherstellung nach Neuinstallation des Browsers oder Gerätewechsel |
| E-20 | Während einer laufenden Partie sind Import, Wiederherstellung und strukturelle Änderungen der beteiligten Gruppe gesperrt | Die laufende Partie darf nicht auf geänderte oder fehlende Daten verweisen |
| E-21 | Die App wird dauerhaft unter `https://boardbrain.github.io/` veröffentlicht: GitHub-Organisation `boardbrain`, Repository `boardbrain.github.io` (Architektur ADR-022). Die Adresse wird nie geändert. *(neu in 0.8)* | Eigene Herkunft, damit kein anderes Projekt die Daten der App sieht; kostenlos; kurz und gut weiterzugeben; ein späterer Wechsel würde alle Nutzer von ihren Daten trennen |
| E-22 | Schnelle Umsetzung hat Vorrang vor feingranularer Steuerung: Claude Code setzt Story-Bündel eigenständig bis zum Pull Request um; der Product Owner nimmt im Pull Request ab und mergt (EP-10, EP-11) *(neu in 0.8)* | Ein nutzbarer Stand entsteht schnell; die Kontrolle über alles, was nach `develop` und `main` gelangt, bleibt beim Product Owner; Haltepunkte sichern Entscheidungen, die ihm vorbehalten sind |
| E-23 | Der Quellcode steht unter der PolyForm Strict License 1.0.0 mit dem Hinweis „Required Notice: Copyright (c) 2026 Jonasss29“; er ist öffentlich einsehbar (E-06), aber nicht Open Source: Nutzung nur für nichtkommerzielle Zwecke, Weitergabe und Änderungen durch Dritte sind nicht erlaubt. Klänge und Schriften behalten ihre eigenen Lizenzen *(neu in 0.8, geändert in 0.9: vorher MIT)* | Der Product Owner behält die Kontrolle über Weitergabe und kommerzielle Nutzung; standardisierter, verständlicher Lizenztext; verträglich mit den Lizenzen der Abhängigkeiten (MIT, ISC, BSD, Apache 2.0 erlauben die Verwendung in nicht offenem Code); enthält einen Haftungsausschluss; Pseudonym statt Klarname |
| E-24 | Barrierefreiheit ist kein Ziel von Version 1 *(neu in 0.8)* | Die App wird nur im Freundeskreis genutzt. Unberührt bleiben die Erkennbarkeit von Gebäuden und Straßen (FA-PL-05, FA-PL-06, US-PL-04) und die technische Regel, echte Bedienelemente mit Beschriftung zu verwenden (Entwicklungsrichtlinien) |
| E-25 | Erste Veröffentlichung ist ein Platzhalter (Release 0.1.0) ohne Service Worker und ohne Datenspeicherung; über Vorabversionen der echten App vor 1.0 wird nach Inkrement I2 entschieden (OP-13) *(neu in 0.8)* | Die Veröffentlichungskette wird früh auf der echten Adresse nachgewiesen, ohne dass etwas auf den Geräten zurückbleibt |
| E-26 | Farbwerte nach Design D-1: Standarddesign „Holz“ (warmes, mitteldunkles Braun, Akzent Bernstein); weitere Designs „Tiefsee“ (Petrol), „Wald“ (Grüngrau) und „Glas“ (Farbverlauf mit Milchglasflächen); kräftige Catan-Farben und eine gedeckte Gruppenfarben-Palette; 6 Akzentfarben (Indigo, Blau, Petrol, Grün, Bernstein, Beere). Die Werte stehen ausschließlich in `src/ui/styles/tokens.css` *(neu in 0.13; Gruppenfarben und Kontrastregel geändert in 0.14 durch E-28)* | Auswahl des Product Owners anhand einer Vorschau auf den Abnahmegeräten; alle Werte erreichen in allen Designs mindestens 4,5 : 1 für Text, sodass die App unabhängig vom Design lesbar bleibt |
| E-27 | Eine globale Gruppe kann Catan ausschließen; sie hat dann auch bei 2 bis 4 Mitgliedern nur Gruppenfarben *(neu in 0.14)* | Wer mit einer kleinen Gruppe nie Catan spielt, muss keine Catan-Farben vergeben; die Gruppe bleibt dennoch für alle übrigen Spiele offen. Wunsch des Product Owners bei der Abnahme von I1-C |
| E-28 | Überarbeitete Gruppenfarben-Palette mit 12 gut unterscheidbaren, gedeckten Farben: Rot, Blau, Orange und Weiß (Catan-Töne), Gelb, Moosgrün, Indigo (hell), Petrol, Magenta, Kaffee, Rosé, Steingrau. Spielfarben erreichen mindestens 3 : 1 zum Hintergrund jedes Designs und mindestens 2,3 : 1 auf dessen Karten *(neu in 0.14)* | Die Unterscheidbarkeit der Personenfarben untereinander hat Vorrang vor dem Kontrast zum Hintergrund: In der Palette aus D-1 waren Grün, Limette und Petrol sowie Violett und Indigo zu ähnlich (Farbabstand ΔE bis 13); die neue Palette erreicht mindestens ΔE 29. Ausgewählt vom Product Owner in der Farbvorschau auf den Abnahmegeräten, in allen vier Designs geprüft |
| E-29 | Smartphones nur im Hochformat; im Querformat erscheint statt der App ein Hinweis zum Drehen. Tablets (auch aufgeklappte Falt-Smartphones) und PC in beiden Ausrichtungen *(neu in 0.15)* | Im Querformat ist ein Smartphone zu niedrig für Navigation und Inhalt; ein Hinweis wirkt auf Android und iOS gleich, eine echte Sperre gibt es nur unter Android und würde dort auch Tablets sperren. Entscheidung des Product Owners in Design D-3 |
| E-30 | Einstellung „Ich hasse Catan!“ blendet die Catan-Funktionen app-weit aus; Einschalten nur nach Warnung und Bestätigung; umkehrbar ohne Änderung gespeicherter Gruppeneinstellungen; Gruppen, die währenddessen angelegt werden, schließen Catan aus und können es später wieder zulassen *(neu in 0.16)* | Voraussichtlich nutzen viele die App ganz ohne Catan, nur für Ergebnisse und Statistik; für sie sind Generierung, Catan-Farben und Catan-Auswahl nur Ballast. Entscheidung des Product Owners nach Design D-3 |
| E-31 | Personen- und Gruppennamen sind app-weit eindeutig, auch gegenüber archivierten Datensätzen; Groß- und Kleinschreibung sowie Leerzeichen am Anfang und Ende zählen nicht. Die App prüft schon bei der Eingabe *(neu in 0.17)* | Personen und Tische bleiben in Listen, Suche, Ergebnissen und beim Import unterscheidbar; ein bloßer Hinweis ließe Verwechslungen zu. Entscheidung des Product Owners bei der Abnahme von I1-F |
| E-32 | Umgesetzt wird in fachlichen Blöcken: Ein Inkrement schließt einen Block vollständig ab, mit allen zugehörigen Must-, Should- und Could-Stories. Die Generierung (I2) umfasst damit auch Inszenierung, Startrohstoffe, abweichende Farben einer Partie und das Überspringen der Platzierung. Präzisiert E-10; der Umfang von Version 1 bleibt unverändert *(neu in 0.18)* | Ein Bereich soll fertig sein, bevor ein anderer beginnt, statt über mehrere Inkremente verteilt zu bleiben. Animationen und Design gehören zum Kern der App. Entscheidung des Product Owners beim Zuschnitt von I2 |
| E-33 | Die Platzierungsreihenfolge ist abschaltbar: Statt zu losen, wird sie selbst festgelegt (die Platzierung folgt ihr) oder es wird ohne Platzierung gespielt; Startrohstoffe folgen dann der festgelegten Reihenfolge bzw. der Sitzreihenfolge der Gruppe *(neu in 0.19)* | Manche Gruppen wollen Reihenfolge oder Startaufstellung selbst bestimmen und trotzdem Losschritte und Startrohstoffe der App nutzen. Entscheidung des Product Owners im Design von I2-C |
| E-34 | Der Vorwärts-Knopf im Ablauf nennt, was er tut („Losen“, „Blättern“, „Zur Übersicht“); frühere Schritte lassen sich im Rückblick ansehen, ohne neu zu losen *(neu in 0.19)* | Am Tisch soll niemand versehentlich einen Schritt losen, der schon feststeht; bei Unklarheiten kann man nachschauen, ohne etwas zu verändern. Entscheidung des Product Owners im Design von I2-C |
| E-35 | Ein Schritt erscheint zuerst ohne Ergebnis, wenn die Ansicht wechselt (jeder Losschritt, Beginn der Reihenfolge, Beginn der Platzierung, Startrohstoffe jeder Person); innerhalb von Reihenfolge und Platzierung geht es direkt mit „Losen“ weiter. Der Knopf „Weiter“ führt ohne zu losen zur nächsten Ansicht *(neu in 0.20)* | Am Tisch sollen alle sehen, was als Nächstes gelost wird, statt mit einem Ergebnis begrüßt zu werden; wo der nächste Schritt offensichtlich ist, kostet eine eigene Seite nur Tipps. Entscheidung des Product Owners im Design von I2-D |
| E-36 | Personen werden mit Karten gelost statt mit einem Glücksrad: Die Karten liegen offen, werden gemischt, und die geloste Karte wird aufgedeckt; die Reihenfolge wird einmal gemischt, verdeckt ausgeteilt und Platz für Platz aufgedeckt *(neu in 0.20)* | Karten passen zum Stil der App (Spielkarten, Kartenhand) und zeigen vor dem Losen, wer im Spiel ist; das Mischen ist am Tisch vertraut und nachvollziehbar. Entscheidung des Product Owners im Design von I2-D |
| E-37 | Startrohstoffe werden verdeckt ausgeteilt und von Hand aufgedeckt *(neu in 0.20)* | Eine kurze Bewegung statt einer langen Animation je Karte spart Zeit; das Aufdecken macht die bedienende Person selbst, so spannend, wie sie will. Entscheidung des Product Owners im Design von I2-D |
| E-38 | Klänge (FA-IN-03, FA-IN-05, FA-IN-07, US-IN-03) sind nicht Teil von Version 1; sie stehen als Idee nach dem ersten Release im Parkplatz (PP-20). Ausnahme zu E-10 *(neu in 0.21)* | Ton ist unter iOS und iPadOS der heikelste Teil der Inszenierung (Stummschalter, Musik anderer Apps, Freischaltung) und nur von Hand prüfbar; die Einstellungsseite für den Tonschalter gehört ohnehin zu I6; die Spannung entsteht schon durch Karten und Aufblinken. Entscheidung des Product Owners im Design D-2 (11.11.2026) |
| E-39 | Aufblinken und Spannungsmodus der Platzierung nach `docs/design/d2-staging-final-preview.html`: Standard ist ein Lauflicht in der Farbe der Person, danach wird der Stein von oben gesetzt; der Spannungsmodus (FA-IN-08) zeigt bei Gebäuden Ausschluss, Halt bei zwei und ein Duell auf Knopfdruck mit rein zufälligem Gegner. Die Darstellung entsteht ohne Kenntnis des Ergebnisses (Start, Reihenfolge, Länge zufällig), erst die Landung zeigt es *(neu in 0.21)* | Am Tisch soll die Platzierung spannend sein, wenn man will, und schnell, wenn nicht. Fairness ist das Kernversprechen der App: Wer die Darstellung kennt und oft spielt, darf daraus nichts ablesen; eine Wahl des Gegners nach Abstand hätte das Ergebnis teilweise verraten und wurde deshalb verworfen. Entscheidung des Product Owners im Design D-2 (11.11.2026) |
| E-40 | Vorabversionen der echten App erscheinen vor Release 1.0 unter der echten Adresse `https://boardbrain.github.io/`, jeweils nach einem abgeschlossenen Inkrement und nur nach Freigabe durch den Product Owner; die erste ist 0.2.0 nach I2. Die Versionsnummer folgt Semantic Versioning wie bisher (EP-05, je Inkrement eine neue MINOR-Version); das GitHub-Release ist ein normales Release und damit als „Latest“ markiert, weil es der Stand ist, der unter der echten Adresse läuft; dass er unfertig ist, zeigt die Nummer 0.x. Das Häkchen „Pre-release“ bleibt Vorabstufen wie Betas oder Release-Kandidaten (etwa `1.0.0-rc.1`) vorbehalten; nur der Platzhalter 0.1.0 (EP-02) ist als Pre-release markiert *(geändert in 0.24)*. Für Daten aus Vorabversionen gilt kein Versprechen: Sie dürfen bei einer Änderung des Datenbankschemas verloren gehen; ob Release 1.0 mit leerer Datenbank beginnt oder die Daten übernimmt, wird vor 1.0 entschieden. Ab 0.3.0 gilt als Arbeitsregel: Kein Update verliert gespeicherte Personen, Tische, eigene Spiele oder Ergebnisse (Architektur 7.3, Entwicklungsrichtlinien 8.2); verbindlich zugesagt wird das erst ab 1.0, README und `CHANGELOG.md` versprechen nichts. Der Wechsel von 0.2.0 auf 0.3.0 darf noch Daten verlieren, eine laufende Partie aus 0.2.0 wird nicht übernommen *(ergänzt in 0.35)*. Bis zum Update-Weg aus I4 (US-UP-01) wird eine neue Version erst aktiv, wenn die App ganz geschlossen und neu geöffnet wurde. Die App zeigt keinen Hinweis „Testversion“; die Versionsnummer steht in der Diagnose *(neu in 0.22)* | Freunde sollen den bisherigen Stand am Spieleabend ausprobieren können, auch auf dem iPhone und ohne lokales Zertifikat (OP-13, NFA-PL-01). Eine getrennte Testadresse hätte eine zweite GitHub-Organisation erfordert, weil ein Unterordner dieselbe Herkunft und damit dieselbe Datenbank hat. Datenverlust ist vor 1.0 hinnehmbar; Übergangsregeln für Testdaten wären Aufwand ohne Nutzen. Ab 0.3.0 sammeln die Testpersonen aber Ergebnisse und Statistik über viele Abende; die gehen nicht mehr verloren, weil jedes Update seine Daten umbaut und ein Test die Datenbank jedes Releases öffnet (Entscheidung des Product Owners 30.11.2026). Normales Release statt Pre-release: Mit lauter Pre-releases zeigte GitHub den alten Platzhalter 0.1.0 als „Latest“ oder gar kein „Latest“, obwohl 0.2.0 live ist; die Nummer 0.x sagt bereits, dass es vor 1.0 keine Zusagen gibt, und die Testpersonen sehen ohnehin nur die App. Entscheidung des Product Owners (12.11.2026, Markierung geändert am 15.11.2026) |
| E-41 | Eine Gruppe ist ein fester Tisch: An jeder Partie sind alle Mitglieder beteiligt, auch bei der Ergebniserfassung. Fehlt jemand, wird für die kleinere Runde eine eigene Gruppe angelegt *(neu in 0.23)* | Eine Siegquote aus Partien mit unterschiedlich vielen Beteiligten vergleicht Ungleiches: Zu dritt gewinnt man im Schnitt jede dritte Partie, zu viert jede vierte, und wer öfter fehlt, hat kleine, wenig aussagekräftige Zahlen. Feste Tische halten jede Statistik in sich vergleichbar und das Datenmodell einfach. Entscheidung des Product Owners in I3-0 (15.11.2026) |
| E-42 | Bei Catan gibt es genau einen Sieger; die Plätze ergeben sich aus den Siegpunkten (FA-ER-11) und werden nicht eigens erfasst. Bei anderen Spielen bleiben Unentschieden möglich; Punkte und Rangfolge regelt dort E-45 *(neu in 0.23, geändert in 0.25)* | Nach den Catan-Regeln gewinnt, wer in seinem Zug die Zielpunkte erreicht; ein Gleichstand an der Spitze kommt nicht vor. Am Ende einer Partie liegen alle Siegpunkte offen, deshalb kosten die Plätze keine zusätzliche Eingabe. Entscheidung des Product Owners in I3-0 (15.11.2026) |
| E-43 | Die Spieldauer wird nur bei Catan erfasst: gemessen mit einem anhaltbaren Timer in der laufenden Partie oder von Hand nachgetragen; ihr Beginn liefert die Uhrzeit des Ergebnisses *(neu in 0.23)* | Der Timer erfasst die Dauer ohne Aufwand am Tisch; anhalten und nachträglich ändern fängt Pausen und ein spätes Eintragen ab. Die Uhrzeit vom Beginn ordnet mehrere Partien eines Abends richtig, auch wenn das Ergebnis später eingetragen wird. Entscheidung des Product Owners in I3-0 (15.11.2026) |
| E-44 | Statistik in Version 1 nach FA-ST-02, FA-ST-03 und FA-ST-08. Nicht aufgenommen: Siegquote nach Catan-Farbe, direkter Vergleich zweier Personen, Siegquote nach Startplatz, Abendsieger (PP-15, PP-22, PP-23) *(neu in 0.23)* | An einem festen Tisch hat meist jede Person immer dieselbe Farbe, die Farbe stünde also nur für die Person; ein direkter Vergleich zeigt dasselbe wie die Rangliste, weil stets alle mitspielen. Startplatz und Abendsieger sind erst bei vielen Partien aussagekräftig. Entscheidung des Product Owners in I3-0 (15.11.2026) |
| E-45 | Eigene Spiele können Punkte zählen (meiste oder wenigste gewinnen) und statt der Punkte eine Rangfolge erfassen; daraus folgen Ø Platz, Platzverteilung und weitere Auswertungen (FA-SP-07, FA-ER-12, FA-ST-09). Catan bleibt bei E-42 *(neu in 0.25)* | Auch bei Spielen wie Skyjo oder Kniffel interessiert mehr als der Sieger; oft liegt am Ende aber kein Zettel mit Punkten vor, die Reihenfolge ist trotzdem bekannt. Die Richtung gehört zum Spiel, nicht zum Abend, deshalb ist sie eine Einstellung am Spiel. Weil an einem festen Tisch stets gleich viele Personen spielen (E-41), ist der Ø Platz auch über verschiedene Spiele vergleichbar; Punkte verschiedener Spiele dagegen nicht. Bei Catan liegen am Ende alle Siegpunkte offen, eine Rangfolge von Hand brächte nichts. Der Umbau erfolgte vor I3-B, als noch keine Version Ergebnisse speicherte, also ohne Migration. Entscheidung des Product Owners (16.11.2026) |
| E-46 | Unterstützte und eigene Spiele stehen in einer gemeinsamen Liste, in der Partie wie unter „Spiele“, und unterscheiden sich am Aussehen statt an getrennten Bereichen (FA-SP-03) *(neu in 0.26)* | Die gemeinsame Spielliste ist seit I3-0 der Einstieg in jede Partie (E-41 bis E-43); getrennte Bereiche zerrissen sie, obwohl die meisten Tische nur zwei, drei Spiele haben. Catan als Entwicklungskarte mit Bild und eigene Spiele als Spielkarte mit Anfangsbuchstaben zeigen auf einen Blick, wofür es eine Generierung gibt. Dieselben Karten auf beiden Seiten machen ein Spiel überall wiedererkennbar. Entscheidung des Product Owners in der Design-Planung von I3-B (17.11.2026) |
| E-47 | Bei Punkten ergibt sich der Sieger aus der besten Punktzahl; gewählt wird nur bei Gleichstand an der Spitze. Wer keine Punkte hat, trägt bei eigenen Spielen nur den Sieger oder alle Plätze ein (FA-ER-06, FA-ER-12) *(neu in 0.26)* | Ein Sieger ohne die beste Punktzahl kommt in den Spielen am Tisch nicht vor; die Warnung dazu war eine Hürde ohne Nutzen. Der einzige echte Sonderfall, eine eigene Regel bei Gleichstand, bleibt mit der Wahl unter den Besten möglich. Entscheidung des Product Owners in der Design-Planung von I3-B (17.11.2026) |
| E-48 | Die Spielbindung eines Tischs ist frei änderbar, geprüft wird nur die Mitgliederzahl; bestehende Ergebnisse bleiben am Tisch, auch wenn ihr Spiel nicht mehr zur Bindung passt (FA-VW-02) *(neu in 0.26)* | Die Bindung bestimmt, was künftig gespielt wird, nicht was gespielt wurde. Eine Prüfung gegen bestehende Partien hätte einen Tisch, der früher Catan gespielt hat, für immer festgelegt; Ergebnisse und Statistik bleiben ohnehin beim Tisch. Entscheidung des Product Owners in der Planung von I3-B (17.11.2026) |
| E-49 | Auch bei Catan kann statt der Siegpunkte eine Rangfolge von Hand eingetragen werden, mit genau einer Person auf Platz 1; ohne Siegpunkte und ohne Rangfolge nur der Sieger. Damit verhält sich Catan im Formular wie ein eigenes Spiel mit Punkten: Siegpunkte für alle oder „Sieger oder Rangfolge“ (FA-ER-12) *(neu in 0.26, ersetzt den Ausschluss aus E-45)* | Ob die Siegpunkte notiert werden oder nur die Reihenfolge, soll die Person beim Eintragen selbst entscheiden; nicht an jedem Abend liegen am Ende alle Siegpunkte noch offen. Ein gleiches Formular für alle Spiele ist leichter zu lernen. Entscheidung des Product Owners bei der Abnahme von I3-B (20.11.2026) |
| E-50 | Personenfarben in dieser Reihenfolge der automatischen Vergabe: Rot, Blau, Gelb, Grün, Lila, Orange, Türkis, Pink, Braun, Rosa, Grau, Weiß. Rot, Blau, Orange und Weiß bleiben die Catan-Töne; neu sind Lila, Pink und Rosa, die übrigen Farben bleiben unverändert. Ersetzt die Farbnamen und die Palette aus E-28; die Kontrastregel aus E-28 gilt weiter *(neu in 0.27)* | In der alten Palette waren Indigo und Grau sowie Magenta und Rosé zu ähnlich, und Namen wie „Kaffee“ oder „Moosgrün“ wirkten ungewohnt. Lila ist jetzt kräftig violett, Pink hell und leuchtend, Rosa zart; Pink und Rosa bleiben beide, weil der Product Owner beide möchte. Engstes Paar ist Blau–Lila mit ΔE 26,8 (CIE76, Regel mindestens 25). Ausgewählt vom Product Owner in vier Runden der Farbvorschau mit echten Bildschirmen der App; die bisherigen Werte stehen als Sicherung in Architektur 13.4 |
| E-51 | Der Notizblock ist eine laufende Partie: höchstens eine insgesamt, also auch nicht neben einer Catan-Partie, mit denselben Sperren (FA-AB-07, FA-NB-02) *(neu in 0.28)* | Am Tisch wird ohnehin nur ein Spiel gleichzeitig gespielt; eine zweite laufende Partie bräuchte eine Auswahl auf dem Start und eigene Regeln für die Sperren. Entscheidung des Product Owners in der Klärung von I3-C2 (23.11.2026) |
| E-52 | Ziel und Rechenweise gelten je Notizblock und werden bei jedem Start eingestellt, Standard: kein Ziel, „App rechnet“; die App erinnert beim Ziel nur und beendet nie selbst (FA-NB-05, FA-NB-06) *(neu in 0.28)* | Dasselbe Spiel wird mal bis 100, mal kürzer gespielt; eine Einstellung am Spiel müsste man ständig umstellen. Ein automatisches Ende würde Sonderregeln wie eine letzte Runde abschneiden. Beim Selbstrechnen trägt man am Tisch üblicherweise den neuen Stand ein, deshalb speichert die App die Differenz. Entscheidungen des Product Owners in der Klärung und den Designrunden 4 bis 7 (23. und 24.11.2026) |
| E-53 | Alle Runden und das Ziel werden mit dem Ergebnis gespeichert, nicht nur die Endsummen (FA-NB-07) *(neu in 0.28)* | Zum Nachlesen und für eine spätere Statistik (PP-24); ein später ergänztes Feld bräuchte eine Migration. Eine Partie mit Runden belegt etwa 1 KB, 1000 solche Partien etwa 1 MB. Entscheidung des Product Owners in der Klärung von I3-C2 (23.11.2026) |
| E-54 | Eingabe über die Tastatur des Geräts mit einer Leiste darüber (alle Personen, Name, Zahl, Knopf ±), keine eigene Zahlentastatur (FA-NB-04) *(neu in 0.28)* | Die Gerätetastatur ist vertraut und braucht keinen Platz auf dem Bildschirm. Weil die Zifferntastatur des iPhones kein Minus hat, liefert die App den Knopf ±. Entscheidung des Product Owners in den Designrunden 1 und 3 (24.11.2026) |
| E-55 | Die Zahlen im Notizblock stehen in einer Handschrift (Patrick Hand, SIL Open Font License), die die App als Schriftdatei mitliefert; das Papier ist dunkel (FA-NB-03) *(neu in 0.28)* | Der Block soll wie ein echter Notizblock wirken, bleibt aber im dunklen Stil der App. Systemschriften haben keine verlässliche Handschrift auf allen Geräten. Die Datei ist klein (etwa 24 KB) und darf frei mitgeliefert werden. Entscheidung des Product Owners in den Designrunden 3 und 4 (24.11.2026), Freigabe der Schriftdatei am 24.11.2026 |
| E-56 | Die Statistik eines Tischs zeigt oben ein Podest der ersten drei nach dem gewählten Kriterium, darunter die Rangliste zum Aufklappen, Rekorde, Plätze und Partien je Spiel; erreichbar über eine eigene Karte „Statistik“ in der Kartenhand, die zu den Tischen führt, und den Reiter „Statistik“ am Tisch. Gestaltung im flachen, holzbraunen Stil der App mit wenigen warmen Akzenten und Bewegung (Zahlen zählen, Balken wachsen, Zeilen gleiten) *(neu in 0.30)* | Das Podest zeigt am Spieltisch auf einen Blick, wer vorn liegt; alles Weitere ist einen Tipp entfernt. Ein eigener moderner Stil hätte sich zu sehr vom Rest der App abgehoben, der flache Holzstil soll bleiben. Entscheidungen des Product Owners in den Designrunden 1 bis 4 von I3-D (25.11.2026) |
| E-57 | Die aktuelle Siegesserie ist kein Kriterium der Rangliste und keine Kennzahl je Person; ab zwei Siegen in Folge zeigt die Statistik sie als eigene schmale Karte unter dem Podest (FA-ST-02, FA-ST-03) *(neu in 0.30)* | Eine aktuelle Serie hat höchstens eine Person, nämlich die alleinige Siegerin oder den alleinigen Sieger der letzten Partie; alle anderen stehen auf 0. Als Kriterium sortiert sie nichts. Ein einzelner Sieg ist noch keine Serie. Frage und Vorschlag des Product Owners in Designrunde 3 und 4 von I3-D (25.11.2026) |
| E-58 | „Letzter“ statt „Rote Laterne“: In der Platzverteilung erscheint der letzte Platz einer Partie als eigener dunkelroter Abschnitt rechts, die Partie zählt dort und nicht zusätzlich bei ihrer Platzzahl (FA-ST-09). Neu ist ein Filter nach Zeitraum mit Jahren, den letzten 3 oder 12 Monaten und einem eigenen Zeitraum (FA-ST-10) *(neu in 0.30)* | Ein Balken, der aus allen Partien besteht, ist ohne Doppelzählung leichter zu lesen; „Letzter“ versteht jede Person sofort. Den Zeitraum frei zu wählen erlaubt etwa die Statistik eines Urlaubs oder einer Saison. Wünsche des Product Owners in Designrunde 2 und 3 von I3-D (25.11.2026) |
| E-59 | Der durchschnittliche Abstand zum Sieger in Punkten entfällt (bisher FA-ST-09 (5), OP-15). Das Paradespiel zählt ab fünf Partien eines Spiels (FA-ST-09) *(neu in 0.30)* | Punkte sind je Spiel ganz anders verteilt, der Abstand wäre schwer zu deuten und zeigte kaum mehr als Ø Punkte und Platzverteilung. Bei weniger als fünf Partien entscheidet ein einzelner Glückstreffer über das Paradespiel. Entscheidungen des Product Owners in der Planung und Designrunde 3 von I3-D (25.11.2026) |
| E-60 | Die Statistik zeigt nur ein Diagramm: den Verlauf der kumulierten Siege je Person über die Partien. Die Verteilung der Siege als eigenes Diagramm entfällt (bisher FA-ST-04) *(neu in 0.32)* | Siegquote je Person und Platzverteilung zeigen die Verteilung schon; ein Ring oder Balken hätte dieselben Zahlen ein drittes Mal gezeigt. Entscheidung des Product Owners in der Designrunde von I3-E (30.11.2026) |
| E-61 | Die Personenseite zeigt die Partien einer Person an allen Tischen und je Tisch ihren Rang, aber keine Statistik über mehrere Tische hinweg; FA-ST-01 bleibt *(neu in 0.33)* | Siegquote und Durchschnittsplatz hängen von der Tischgröße ab: am 3er-Tisch gewinnt man im Schnitt jede dritte, am 6er-Tisch jede sechste Partie. Zusammengerechnet wären sie nicht vergleichbar, ein fairer Ausgleich bräuchte eine erklärungsbedürftige Rechnung (PP-07). Weil sich Gesamtwerte jederzeit aus den gespeicherten Partien rechnen lassen, geht durch das Weglassen nichts verloren. Entscheidung des Product Owners in der Klärung von I3-E2 (30.11.2026) |
| E-62 | Im Platzbalken der Statistik haben die Plätze 1 bis 3 je einen Abschnitt, die Plätze ab 4 einen gemeinsamen grauen. Jeder Abschnitt zeigt seine Zahl und ist mindestens so breit wie sie, mit möglichst wenig Rand; der Balken ist dadurch nicht ganz maßstabsgetreu. Die Rechnung der Platzverteilung (FA-ST-09) bleibt *(neu in 0.34)* | Die Plätze ab 4 waren schon gleich grau und in der Legende als „4.+“ zusammengefasst, ihre Abschnitte ließen sich nicht unterscheiden. Am 12er-Tisch mit vielen Partien liefen auf 320 px fast alle Balken über, Zahlen wurden abgeschnitten. Die Vorschau mit Grenzfällen zeigte: Erst das Zusammenfassen beseitigt den Überlauf, der knappe Rand halbiert die Abweichung vom Maßstab etwa. Eine eigene Zahlenreihe unter dem Balken oder Fähnchen hätten mehr Platz gebraucht. Entscheidung des Product Owners zu K-21 (30.11.2026) |
| E-63 | Unter iOS und iPadOS bietet die Installationsanleitung im Browser-Tab zusätzlich „Daten sichern“ an, wenn dort schon Daten gespeichert sind; sonst bleibt es bei der Anleitung allein (FA-IS-01) *(neu in 0.36)* | Bis einschließlich Release 0.3.1 ließ sich BoardBrain unter iOS auch im Browser-Tab nutzen. Weil installierte App und Tab dort getrennte Speicher haben, wären Daten aus dem Tab mit der Sperre nicht gelöscht, aber nicht mehr erreichbar. Über die Vollsicherung lassen sie sich in der installierten App importieren. Verworfen: die Anleitung ohne Ausweg. Entscheidung des Product Owners beim Zuschnitt von I4 (02.12.2026) |
| E-64 | Die Oberfläche nennt die Vollsicherung „Backup“; Dokumente und Code bleiben bei „Vollsicherung“ bzw. `full` *(neu in 0.37)* | „Backup“ ist im Alltag geläufiger und kürzer, „Vollsicherung“ ließ sich leicht mit den Sicherungspunkten im Reiter „Sicherung“ verwechseln. Entscheidung des Product Owners in der Designrunde von I4-B (03.12.2026, B2) |
| E-65 | Auf Geräten mit Teilen-Menü bieten Backup und Teilexport Teilen und Speichern nebeneinander an, das Naheliegende groß: beim Backup „Speichern“, beim Teilexport „Teilen“. Am PC und ohne Teilen-Menü gibt es nur „Speichern“. In der installierten App auf iPhone und iPad gibt es nur den großen Knopf; er öffnet das Teilen-Menü, das auch „In Dateien sichern“ bietet *(neu in 0.37)* | Ein Backup bleibt meist auf dem eigenen Gerät oder in der eigenen Cloud, ein Teilexport geht an andere. Am PC ist das Teilen-Menü umständlich und kann je nach Browser keine Dateien weitergeben. Entscheidung des Product Owners in der Designrunde von I4-B (03.12.2026, S5). iOS speichert in installierten Web-Apps keine Downloads, sondern zeigt nur eine Vorschau (Abnahme auf dem iPad, 04.12.2026) |
| E-66 | Exportdateien enden auf `.json.txt`, beim Teilen und beim Speichern, auf allen Geräten; der Inhalt bleibt JSON. Der Import nimmt `.json.txt`, `.txt` und `.json` an *(neu in 0.37)* | Chrome und Brave lassen Dateien mit der Endung `.json` nicht teilen; auf Android landete „Teilen“ deshalb immer im Download. `.txt` lässt sich überall teilen. Eine Endung für alles statt zwei Namen für dieselbe Datei; dass der Import auch `.json` nimmt, hilft, wenn jemand die Endung `.txt` für falsch hält und entfernt. Verworfen: Teilen `.json.txt` und Speichern `.json`, nur `.txt`, auf Android kein Teilen. Entscheidung des Product Owners bei der Abnahme von I4-B (03.12.2026) |
| E-67 | Die Statistik vergleicht, was sie anzeigt: Ø Platz und Ø Punkte bzw. Ø Siegpunkte überall mit zwei Nachkommastellen, die Siegquote in ganzen Prozent. Rangliste, Folgekriterien, Podest, Spitzenreiter der Tischkarte, Balkenlänge und Paradespiel verwenden genau diese gerundeten Werte; gleich angezeigte Werte sind Gleichstand. Gerundet wird aus den ganzen Zahlen, halbe Stellen weg von der Null *(neu in 0.38)* | Bisher standen die Durchschnitte mit einer Nachkommastelle da, die Rangliste verglich aber den ungerundeten Wert: An einem Tisch zeigten Person A (Ø Platz 1,957, 7 Siege) und Person B (2,043, 8 Siege) beide „2,0“, Person A stand vorn, und die Siege wurden nie gefragt. Anzeige und Reihenfolge dürfen sich nie widersprechen, jeder am Tisch muss die Rangliste nachvollziehen können. Zwei Nachkommastellen trennen solche Fälle meist schon in der Anzeige. Meldung und Entscheidung des Product Owners (04.12.2026, K-36) |
| E-68 | Sicherungspunkte werden nach einer Zeitstaffel aufbewahrt: die 10 neuesten, von jedem der letzten 14 Kalendertage und jeder der letzten 4 Wochen der älteste, dazu immer die der letzten drei Importe; höchstens 29 statt bisher 15 (FA-DS-05) *(neu in 0.39)* | Bei „die 15 neuesten“ verdrängte ein Schub, etwa 15-mal Löschen beim Aufräumen alter Testdaten, mehrere Importe hintereinander oder ein paar Mal Wiederherstellen ausprobieren, alles Ältere; wie weit die Sicherungspunkte zurückreichen, hing davon ab, wie viel man tat. Mit der Staffel reichen sie bei einem Spieleabend pro Woche etwa 3 bis 4 Wochen zurück, auch nach einem Schub, und damit ungefähr bis zur Erinnerung an ein Backup nach 30 Tagen (FA-EI-05); was älter ist, schützt das Backup. Der älteste eines Tages ist der Stand vor allem, was an diesem Tag geschah. Ein Sicherungspunkt kostet etwa 0,6 KB je gespeicherter Partie, nach einem Jahr zusammen rund 2 MB. Entscheidung des Product Owners (04.12.2026, Planung I4-C) |
| E-69 | Vor dem Wiederherstellen nennt die App je Art (Partien, Personen, Tische, Spiele), was seitdem neu ist und danach fehlt, was seitdem gelöscht wurde und wieder da ist und was seitdem geändert wurde und wieder wie damals ist; ist der Stand gleich, sagt sie das. Direkt danach bietet sie „Rückgängig“ an, das den Sicherungspunkt „Vor Wiederherstellung“ wiederherstellt (FA-DS-08) *(neu in 0.39)* | Ein Zeitpunkt allein sagt nicht, was verloren geht: Wer den Stand von Samstag wiederherstellt, um eine gelöschte Partie zurückzuholen, verliert ohne Hinweis alles, was seitdem erfasst wurde. Die Folgen vorher zu sehen verhindert das, „Rückgängig“ macht einen Fehlgriff ohne Suchen in der Liste wieder gut. Der Sicherungspunkt „Vor Wiederherstellung“ entsteht ohnehin (FA-DS-04). Entscheidung des Product Owners (04.12.2026, Planung I4-C) |
| E-70 | Der Hinweis zum Schutz vor Datenverlust erscheint einmalig von selbst, sobald Daten gespeichert sind, nicht schon beim ersten Start der leeren App (FA-DS-03) *(neu in 0.39)* | Beim ersten Start gibt es noch nichts zu verlieren, der Hinweis würde weggetippt, bevor er etwas bedeutet. Sobald Daten da sind, ist er verständlich und wichtig. Auch wer von einer Version ohne den Hinweis kommt, sieht ihn so einmal. Entscheidung des Product Owners (04.12.2026, Planung I4-C) |
| E-71 | Vor dem Speichern eines bearbeiteten Ergebnisses entsteht der Sicherungspunkt „Vor Bearbeiten“, wenn sich etwas ändert (FA-DS-04) *(neu in 0.39)* | Beim Korrigieren eines Ergebnisses lassen sich Punkte, Plätze oder Runden versehentlich überschreiben; wie beim Löschen holt ein Sicherungspunkt den Stand davor zurück. Nur Ergebnisse: Umbenennen von Personen, Tischen und Spielen lässt sich leicht selbst zurücknehmen und würde die Liste der Sicherungspunkte unnötig füllen. Ohne Änderung entsteht keiner. Viele Korrekturen hintereinander verdrängen ältere Tage nicht, weil je Tag der älteste bleibt (E-68). Entscheidung des Product Owners (04.12.2026, Abnahme I4-C) |
| E-72 | Nur eine laufende Partie oder ein laufender Notizblock darf ein Update aufhalten. Scheitert etwas anderes, bietet die App einen Weg: Scheitert der Sicherungspunkt „Vor Update“, kann man trotzdem aktualisieren; öffnet die neue Version die Daten nicht, startet die vorige wieder, die Daten bleiben unverändert; stammen die Daten von einer neueren Version, startet die neueste; nach einem unerwarteten Fehler bietet die Fehlerseite eine bereitliegende neue Version an (FA-UP-02) *(neu in 0.40)* | Ein Fehler, der Updates sperrt, ließe sich nur mit einem Update beheben: Die App säße auf einem fehlerhaften Stand fest, und die Daten wären nur noch über ein Backup zu retten. Partie und Notizblock bleiben die einzige Sperre, weil sie einen laufenden Spieleabend schützen und sich jederzeit beenden lassen. Entscheidung des Product Owners (05.12.2026, Planung I4-D) |
| E-73 | Ob eine neue Version angeboten wird, entscheidet die Version ihres Datenformats (Datenbankversion), nie die Versionsnummer oder das Datum des Builds: Eine Version mit älterem Datenformat wird nie angeboten (FA-UP-01) *(neu in 0.40)* | Eine versehentlich zu hohe Versionsnummer, etwa 4.0.0 statt 0.4.0, würde sonst jedes spätere Update sperren; das Datum sagt nichts darüber, ob eine Version die Daten lesen kann. Gegen Tippfehler prüft der Release-PR, dass die Versionsnummer genau einen Schritt über dem letzten Release liegt. Entscheidung des Product Owners (05.12.2026, Planung I4-D) |
| E-74 | Vor dem Update heißen die Wege „Mit Backup aktualisieren“ und „Ohne Backup aktualisieren“; wird das gewählte Backup nicht erstellt, etwa weil das Teilen-Menü ohne Speichern geschlossen wurde, gibt es kein Update, und der Dialog sagt das (FA-UP-03) *(neu in 0.40)* | „Backup“ ist die Datei mit allen Daten, „Sicherungspunkt“ ein Stand in der App; „Sichern“ hätte beides bedeuten können. Wer ein Backup wollte, soll nicht ohne eines aktualisieren, nur weil das Teilen-Menü zuging. Entscheidung des Product Owners (05.12.2026, Planung und Gestaltung I4-D) |
| E-75 | Dauerhafte Hinweise auf dem Start (Datenverlust, neue Version) verschieben nie den Inhalt: Sie liegen in normaler Größe über dem Logo, mehrere als Stapel mit „1/2“, der Datenhinweis vorn, ein neu erschienener einmal vorn. Ein Tipp auf den ganzen Hinweis öffnet ihn (Pfeil „›“), der Hinweis zum Datenverlust heißt „Warum ein Backup?“. Die laufende Partie ist kein Hinweis mehr, sondern steht am Stapel „Partie“ mit Spiel und Tisch wie ein laufender Notizblock; kurze Meldungen schweben genau über dem Platz der Hinweise *(neu in 0.41)* | Auf kleinen Handys und am PC schob schon ein Hinweis Notizblock, Partie und Karten nach unten, bis zu drei waren möglich. Das Logo bleibt stehen und darf am Rand durchscheinen; die Partie führt vom Stapel „Partie“ ohnehin an dieselbe Stelle, und sie betrifft nur Catan. Entscheidung des Product Owners (05.12.2026, K-37: S5, P2, K1, R3, W1, T2; bei der Abnahme 06.12.2026: H2, ganzer Hinweis antippbar statt eigener Knöpfe, „Wichtig zu deinen Daten“ las sich wie ein unvollständiger Satz) |
| E-76 | Beim Import wird zuerst gewählt, was übernommen wird: alles oder ausgewählte Tische, Spiele und einzelne Partien, wie beim Teilexport; Benötigtes kommt mit, gefragt wird nur zum gewählten Teil (FA-EI-13) *(neu in 0.42)* | Bisher ließen sich nur Konflikte entscheiden; wer aus einem Backup der Freunde nur einen Abend oder einen Tisch wollte, musste alles übernehmen und danach löschen. Dieselbe Auswahl wie beim Export ist bekannt und hält die Regeln ein, weil nie eine Partie ohne ihren Tisch oder ihr Spiel ankommt. Entscheidung des Product Owners (06.12.2026, Planung I4-E, F6) |
| E-77 | Jede importierte Person hat für die ganze Datei genau eine Zuordnung, keine Person hier wird zwei importierten zugeordnet, und eine Person mit bekannter Kennung bleibt sie selbst. Ein Tisch wird nur nach der Zahl seiner Mitglieder zugeordnet, die Spielbindung zählt nicht. Ein neu angelegter Tisch, dessen Personen zugeordnet wurden, erhält eine neue Kennung; eine Datei mit einem Tisch, den es hier mit gleicher Kennung und anderen Personen gibt, wird abgelehnt (FA-EI-06, FA-EI-11) *(neu in 0.42)* | Sonst könnte dieselbe Person in einer Partie zweimal vorkommen oder ein Tisch auf zwei Geräten mit derselben Kennung verschiedene Personen haben; ein späterer Import fände dann Unterschiede, die sich nicht auflösen lassen. Die Bindung beschränkt seit E-48 nicht, was am Tisch gespielt wurde; sie beim Import zu prüfen, hätte Zuordnungen grundlos gesperrt. Entscheidung des Product Owners (06.12.2026, Planung I4-E, F1 und F2) |
| E-78 | Importierte Datensätze behalten Anlage- und Eintragszeitpunkt aus der Datei, höchstens jetzt; als zuletzt geändert gilt der Import. Importierte Partien zählen für „Zuletzt eingetragen“ nach ihrem Eintrag auf dem anderen Gerät (US-EI-02 AK-5) *(neu in 0.42)* | Für die Auswahl „Zuletzt eingetragen“ zählt, wann eine Partie eingetragen wurde, nicht über welches Gerät; ein eigenes Feld für die Herkunft bräuchte eine neue Datenbankversion ohne Nutzen. Zeitpunkte aus der Zukunft, etwa von einem Gerät mit falscher Uhr, werden auf jetzt begrenzt, damit sie keine Reihenfolge verfälschen. Entscheidung des Product Owners (06.12.2026, Planung I4-E, F3) |
| E-79 | Nur eine Vollsicherung, die vollständig in einen leeren Datenbestand übernommen wird, gilt als letzte Vollsicherung, mit dem Zeitpunkt der Datei, höchstens jetzt. Den Stand von Hinweisen und Erinnerungen übernimmt ein Import nie; die Frage nach den Einstellungen kommt mit den Einstellungen in I6 (FA-EI-05, FA-EI-10) *(neu in 0.42)* | Nach dem Einspielen in leere Daten, etwa auf einem neuen Gerät, sind die Daten genau dieses Backup; die Erinnerung muss nicht sofort zu einem neuen drängen. In bestehende Daten eingespielt, sichert die Datei die eigenen Daten nicht. Gelesene Hinweise gehören zum Gerät, nicht zu den Daten. Entscheidung des Product Owners (06.12.2026, Planung I4-E, F4) |
| E-80 | Ein Import, der nichts ändert, schreibt nichts: kein Sicherungspunkt „Vor Import“, kein Eintrag in der Liste der letzten Importe *(neu in 0.42)* | Wer dieselbe Datei zweimal einspielt, soll keinen leeren Sicherungspunkt erhalten, der ältere verdrängt und in der Liste der letzten Importe einen echten ersetzt. Entscheidung des Product Owners (06.12.2026, Planung I4-E, F5) |
| E-81 | Wird die Wertung eines eigenen Spiels umgekehrt, folgen die Sieger der Ergebnisse mit Punkten der neuen Richtung: Sieger, die alle unter den Besten sind, bleiben, sonst gewinnen alle mit der besten Punktzahl. Ändert sich ein Sieger, entsteht vorher der Sicherungspunkt „Vor Bearbeiten“. Ergebnisse aus früheren Versionen, deren Sieger ihren Punkten widersprechen, korrigiert das Update (FA-SP-07, FA-ER-06, FA-DS-04) *(neu in 0.43)* | Die Richtung wird kaum je geändert, weil sich die Regel eines Spiels ändert, sondern weil sie anfangs falsch eingestellt war; dann waren die alten Sieger falsch. Bisher blieben sie stehen, ein Sieger konnte die schlechteste Punktzahl haben, und ein Backup danach ließ sich nicht mehr einspielen. Zurückgestellt kommen die alten Sieger wieder; nur eine Wahl von Hand bei Gleichstand an der Spitze geht dabei verloren, über den Sicherungspunkt bleibt sie erreichbar. Entscheidung des Product Owners (06.12.2026, nach der Planung von I4-E, K-38) |
| E-82 | Unterscheidet sich ein eigenes Spiel in der Datei von meinem, wähle ich je Einstellung (Name, Punkte) meine oder die importierte. Es gelten die Regeln von „Spiel bearbeiten“: „Keine Punkte“ ist gesperrt, solange Partien des Spiels Punkte hätten; eine andere Richtung ist wählbar, und die Sieger folgen den Punkten (E-81). Keine importierte Partie wird weggelassen (FA-EI-11) *(neu in 0.43)* | Bisher hieß es „mein Spiel oder ihres“, und Partien, die nicht zu meinem passten, blieben draußen. Je Einstellung lässt sich etwa der eigene Name behalten und die Punkte einschalten; so gehen weder Partien noch Punkte verloren, und der Import kennt keine eigenen Regeln. Eine Wahl bleibt immer: Punkte einschalten schadet keiner Partie ohne Punkte. Wie sich das in der Oberfläche anfühlt, prüft der Product Owner in I4-F. Entscheidung des Product Owners (06.12.2026, nach der Planung von I4-E) |
| E-83 | Die letzten drei Importe zeigen, was sie übernommen haben: neue und geänderte Partien, die sich öffnen und bearbeiten lassen, dazu die Zahl neuer Personen, Tische und Spiele; der Verlauf bleibt auf dem Gerät und kommt in kein Backup (FA-EI-04) *(neu in 0.43)* | Nach einem Import will man prüfen, ob alles richtig gelaufen ist, und einzelne Partien anpassen. In „Letzte Partien“ stehen importierte Partien nach ihrem Spieltag zwischen den eigenen und sind nicht zu erkennen. Der Verlauf gehört zum Sicherungspunkt „Vor Import“, der ohnehin für die letzten drei Importe bleibt. Entscheidung des Product Owners (06.12.2026, nach der Planung von I4-E; umgesetzt in I4-F) |
| E-84 | Ein unbekanntes Spiel der Datei, dessen Partien Punkte haben, lässt sich einem eigenen Spiel ohne Punkte zuordnen: Eine Rückfrage nennt, dass mein Spiel ab jetzt Punkte in der Richtung der Datei zählt und meine Partien ohne Punkte ihre Sieger behalten; statt dessen kann ich das Spiel neu anlegen. Ohne Bestätigung ändert der Import kein eigenes Spiel (FA-EI-11) *(neu in 0.44)* | Bisher war die Zuordnung gesperrt, und es blieb nur „Neu anlegen“ mit anderem Namen, etwa „Skyjo 2“; dieselben Abende lägen dann bei zwei Spielen. Punkte einzuschalten schadet keiner Partie ohne Punkte (E-82). Weil sich dabei ein eigenes Spiel ändert, geschieht das nie nebenbei, sondern erst nach der Rückfrage. Entscheidung des Product Owners (07.12.2026, Planung I4-F, F1; Rückfrage in der Designrunde, E1) |
| E-85 | In der Auswahl beim Zuordnen sind Personen, Tische und Spiele mit gleichem Namen markiert („gleicher Name“) und stehen nach „Neu anlegen“ vorn; vorbelegt ist trotzdem nichts, jede Zuordnung wird angetippt. Gleich heißt wie bei der Prüfung von Namen (E-31) (FA-EI-06) *(neu in 0.44)* | Meist ist die Person mit gleichem Namen gemeint, aber nicht immer: zwei Annas in verschiedenen Runden. Eine Vorbelegung würde ungeprüft übernommen; die Markierung spart die Suche, ohne die Entscheidung abzunehmen. Entscheidung des Product Owners (07.12.2026, Planung I4-F, F4; Designrunde S1) |
| E-86 | Die letzten drei Importe zeigen genau, welche noch wirken: Wird ein Import rückgängig gemacht oder ein Sicherungspunkt von davor wiederhergestellt, gilt er als nicht mehr wirksam; wird das wieder rückgängig gemacht, wirkt er wieder. Der Verlauf liegt in einem eigenen Eintrag auf dem Gerät, nicht im Sicherungspunkt „Vor Import“, und kommt in kein Backup (FA-EI-04) *(neu in 0.44)* | Ein Import, der schon rückgängig gemacht ist, darf nicht wie ein wirksamer mit „Rückgängig“ erscheinen. Den Verlauf aus den Sicherungspunkten zu lesen hieße, beim Öffnen des Reiters bis zu einige Megabyte zu laden, und der Reiter würde wie in K-40 aufblinken. Wie ein nicht mehr wirksamer Import aussieht, entscheidet die Designrunde. Entscheidung des Product Owners (07.12.2026, Planung I4-F, F2 und F3; ändert die Ablage aus E-83) |
| E-87 | Eine mögliche Dublette einer Partie wird einer meiner Partien zugeordnet („überspringen“) oder neben ihnen behalten. Jede meiner Partien steht höchstens für eine Partie der Datei; eine schon gewählte ist für die anderen gesperrt und nennt, für welche. Die Uhrzeit entscheidet nie, ob zwei Partien dieselben sind; als Vorschlag erscheint nur eine meiner Partien, gegen die nichts spricht (Punkte nicht verschieden, höchstens 60 Minuten auseinander oder ohne Uhrzeit), vorbelegt ist auch sie nicht (FA-EI-03) *(neu in 0.44)* | Bisher hieß es nur „Beide behalten“ oder „Importierte überspringen“. Wurden an einem Abend zwei Catan-Partien mit demselben Sieger auf beiden Geräten erfasst, konnten beide Partien der Datei für dieselbe meiner Partien übersprungen werden, und eine ging verloren. Die Uhrzeit wird oft erst später eingetragen und ist dann nur ungefähr. Entscheidung des Product Owners (07.12.2026, Designrunde I4-F, P3) |
| E-88 | Unterscheidet sich ein eigenes Spiel der Datei mit gleicher Kennung von meinem, kann es auch ein anderes Spiel sein (z. B. eine andere Ausgabe unter neuem Namen): Statt je Einstellung zu wählen, ordne ich es einem anderen eigenen Spiel zu oder lege es neu an. Mein Spiel bleibt dann unverändert, meine Partien bleiben bei ihm; von den Partien der Datei kommen nur die zum gewählten Spiel, die ich noch nicht habe (FA-EI-03) *(neu in 0.44)* | Bisher musste ich bei gleicher Kennung entweder mein Spiel behalten oder es mit Name und Punkten der Datei überschreiben, auch wenn auf dem anderen Gerät aus „Azul“ inzwischen ein anderes Spiel geworden war. Entscheidung des Product Owners (08.12.2026, Abnahme I4-F, Variante B) |
| E-89 | Die Farben der Personen eines Tischs (Tischfarbe, Catan-Farbe) zählen beim Import nicht zum Inhalt: Ein Tisch, der sich nur in den Farben unterscheidet, gilt als gleich. Bei vorhandenen Tischen bleiben immer meine Farben, auch wenn ich eine andere Änderung übernehme; neu angelegte Tische übernehmen die Farben der Datei (FA-EI-03) *(neu in 0.44)* | Farben stellt jedes Gerät nach Geschmack ein; eine Frage dazu hält nur auf, und „Importierte übernehmen“ für die Spielbindung soll nicht nebenbei meine Farben ändern. Entscheidung des Product Owners (08.12.2026, Abnahme I4-F, Variante A „nie übernehmen“) |
| E-90 | Eine mögliche Dublette kann auch über Mitternacht liegen: Gefragt wird außer am selben Tag auch nach einer meiner Partien vom Vortag oder Folgetag, wenn beide eine Uhrzeit haben und höchstens 120 Minuten auseinander liegen oder die spätere keine Uhrzeit hat. Vorgeschlagen wird eine Partie ohne Uhrzeit nur am selben Tag; sind zwei meiner Partien gleich gut, wird keine vorgeschlagen. Ein anderer Tag steht im Hinweis vorn und ist hervorgehoben (FA-EI-03; ergänzt E-87) *(neu in 0.44)* | Eine Partie in der App trägt Tag und Uhrzeit ihres Beginns, ein von Hand eingetragenes Ergebnis den Tag des Eintrags ohne Uhrzeit. Trägt eine Seite nach Mitternacht von Hand ein, lag dieselbe Partie an einem anderen Tag und wäre ohne Frage doppelt gezählt worden. Nur diese beiden Lagen werden zusätzlich gefragt, damit Partien an Tagen hintereinander keine unnötigen Fragen auslösen; eine Frage zu viel kostet einen Tipp, eine verpasste Dublette verfälscht still die Statistik. Bei Gleichstand wäre ein Vorschlag Zufall und täuschte Sicherheit vor. Entscheidung des Product Owners (09.12.2026, Abnahme I4-F) |
| E-91 | Die Seite eines Imports nennt außer den Partien auch die Personen, Tische und Spiele einzeln: was neu ist, was sich geändert hat (z. B. der Name vorher, die Wertung, was ein Tisch spielt) und was unter anderem Namen einem eigenen zugeordnet wurde; bei geänderten Partien steht, was sich geändert hat (FA-EI-04; ergänzt E-83) *(neu in 0.44)* | Eine Zahl wie „1 Spiel geändert“ sagt nicht, ob der Import das Richtige getan hat; eine falsche Zuordnung ist der häufigste Grund, einen Import rückgängig zu machen. Die Angaben gelten für den Zeitpunkt des Imports und bleiben richtig, auch wenn später etwas umbenannt wird. Entscheidung des Product Owners (09.12.2026, Abnahme I4-F) |
| E-92 | Der Filter der Statistik (Spiel, Spielversion, Zeitraum) gilt auch für die Liste der Ergebnisse einer Gruppe und bleibt beim Wechsel zwischen den Ansichten der Gruppe stehen, bis man sie verlässt; die Sortierung der Rangliste betrifft nur die Statistik (FA-ER-13) *(neu in 0.45)* | Wer in der Statistik etwa nur Catan oder ein Jahr ansieht, will die Partien dahinter sehen, ohne sie in der ganzen Liste zu suchen; ein gemeinsamer Filter zeigt in beiden Ansichten dieselben Partien. Wunsch des Product Owners (06.12.2026, K-39), umgesetzt nach seinem Plan (09.12.2026) |
| E-93 | Ein eigenes Spiel lässt sich nicht löschen, solange eine Gruppe daran gebunden ist, auch eine archivierte; die App nennt die Gruppen. Archivieren bleibt erlaubt und nennt die gebundenen Gruppen vorher (FA-VW-04) *(neu in 0.46)* | Eine Gruppe, die nur ein gelöschtes Spiel spielt, verwiese auf ein Spiel, das es nicht gibt; die Prüfung jedes Backups und Imports würde sie ablehnen. Die Bindung beim Löschen still auf „Alle Spiele“ umzustellen, änderte einen Tisch, ohne dass man ihn öffnet. So gilt dieselbe Regel wie für Personen an Tischen (FA-VW-01). Entscheidung des Product Owners beim Zuschnitt von I5 (14.12.2026) |
| E-94 | Das Spiel eines laufenden Notizblocks lässt sich weder archivieren noch löschen (FA-AB-09) *(neu in 0.46)* | Ein archiviertes Spiel nimmt keine neuen Ergebnisse an; der Notizblock ließe sich am Ende nicht speichern. Die Sperren galten bisher nur für den Tisch. Entscheidung des Product Owners beim Zuschnitt von I5 (14.12.2026) |
| E-95 | Die Verschiebung der gezeigten Ziehungen durch das verdeckte Neulosen bei 4 Personen (6.2.6) wird hingenommen; das Aufblinken zeigt weiter alle Kreuzungen, die nach 6.2.2 gültig sind, auch im seltenen Stand, in dem eine davon nicht gelost werden kann *(neu in 0.47)* | Die Verschiebung ist am Spieltisch nicht spürbar: höchstens 0,073 % beim ersten Gebäude, der unmögliche Leuchtplatz in 1 von 1.365 Platzierungen mit 4 Personen. Die vorausschauende Gültigkeit (PP-14) machte jede gezeigte Ziehung exakt gleichverteilt, ändert aber E-09 und die Architektur; sie bleibt geparkt, ebenso der Verzicht auf den gespeicherten verdeckten Plan. Ergebnis der Prüfung von Zufall und Fairness (16.11.2026, Fund G-2 Weg A), Entscheidung des Product Owners (17.12.2026) |

---

## 11. Offene Punkte

| ID | Offener Punkt | Klärung in Phase | Status |
|---|---|---|---|
| OP-01 | Endgültige Technologiewahl (PWA, Framework, Programmiersprache, Speichertechnologie) | Architektur | geklärt: E-14, E-15, Architektur ADR-001 bis ADR-007 |
| OP-02 | Exportformat und Darstellung des Austauschs (Datei, ggf. QR-Code) | Architektur | geklärt: E-16, FA-EI-12, Architektur ADR-012 |
| OP-03 | Konkrete Konfliktfälle beim Import und deren Auflösungsoptionen | Spezifikation | geklärt: FA-EI-03, FA-EI-06 bis -08, Spezifikation 3.9 |
| OP-04 | Häufigkeit und Anzahl der internen Sicherungspunkte | Spezifikation | geklärt: FA-DS-04 bis -06, Spezifikation 3.10 |
| OP-05 | Intervall und Form der Export-Erinnerung | Spezifikation | geklärt: FA-EI-05, Spezifikation 3.11 |
| OP-06 | Gestaltung von Glücksrad, Aufblinken, Tempo und Sounds im Detail | Design | geklärt: Funktion in FA-IN-05, FA-IN-06; Losen mit Karten (E-36, Referenz `docs/design/i2d-running-match-final-preview.html`); Aufblinken, Spannungsmodus und Tempo (E-39, FA-IN-08, Referenz `docs/design/d2-staging-final-preview.html`); Klänge nach Version 1 (E-38) |
| OP-07 | Verwaltungsfunktionen: Bearbeiten, Löschen und ggf. Archivieren von Personen, Gruppen und Spielen sowie Auswirkungen auf bestehende Statistiken | Spezifikation | geklärt: FA-VW-01 bis -05 |
| OP-08 | Verhalten der Standardfarben bei Personen in mehreren Gruppen und bei Farbkonflikten innerhalb einer Partie | Spezifikation | geklärt: FA-PG-05 bis -08, Spezifikation 3.3 |
| OP-09 | Persistenz des Speichers unter iOS (Installation auf dem Home-Bildschirm erforderlich) | Architektur | geklärt: E-17, FA-IS-01 bis -03, Architektur ADR-016 |
| OP-10 | Priorisierung aller Anforderungen nach MoSCoW und Festlegung des Umfangs von Version 1 | Spezifikation | geklärt: E-10, Spezifikation Kapitel 2 |
| OP-11 | Konkrete Farbwerte der Catan-Farben, der Gruppenfarben-Palette und der Akzentfarben unter Berücksichtigung der Lesbarkeit im Dunkelmodus | Design | geklärt: E-26, NFA-GB-03, Architektur 13.4 |
| OP-12 | Dauerhafte Adresse (Herkunft) der App: eigene GitHub-Organisation mit eigener Herkunft (Empfehlung) oder Projektseite unter dem persönlichen Konto. Ein späterer Wechsel trennt die Nutzer von ihren Daten. | Setup | geklärt: E-21, Architektur ADR-022 |
| OP-13 | Veröffentlichung von Vorabversionen der echten App (0.x) vor Release 1.0, etwa für Test-Spieleabende außerhalb des Heimnetzes. Erfordert eine Festlegung zum Umgang mit Daten aus Vorabversionen und einen funktionierenden Update-Mechanismus. Zusätzlich gilt: Der Product Owner besitzt kein eigenes iPhone; die Abnahme auf dem iPhone (NFA-PL-01) ist nur über Geräte von Freunden möglich. Vorabversionen unter der echten Adresse würden das erleichtern, weil dafür kein lokales Zertifikat auf fremden Geräten nötig ist. *(neu in 0.8, präzisiert in 0.10)* | Umsetzung (nach I2) | geklärt: E-40, EP-02 |
| OP-14 | Punkte bei eigenen Spielen: ob ein eigenes Spiel Punkte zählen kann und ob dabei die meisten oder die wenigsten Punkte gewinnen (z. B. Skyjo). Heute unterstützt nur Catan Siegpunkte (FA-SP-05). Das Datenmodell bleibt in beiden Fällen verträglich: Ein eigenes Spiel ohne diese Einstellung hat keine Punkte. *(neu in 0.23)* | Design (I3-B) | geklärt: FA-SP-07, FA-ER-12, E-45 (vor I3-B) |
| OP-15 | Ø Abstand zum Sieger in Punkten (FA-ST-09 (5)): Der Product Owner ist skeptisch, weil die Punkte je Spiel ganz anders verteilt sind. Vor dem Bau ausdrücklich fragen, ob die Auswertung gestrichen wird. *(neu in 0.25)* | Design (I3-D) | geklärt: gestrichen, E-59 |

---

## 12. Parkplatz (spätere Erweiterungen)

Die folgenden Ideen sind ausdrücklich nicht Teil von Version 1, werden aber bei der Architektur berücksichtigt.

| ID | Idee |
|---|---|
| PP-01 | Weitere Modi für Catan, z. B. Küstenkreuzungen mit mindestens zwei angrenzenden Landfeldern |
| PP-02 | Ausgleichende Regeln (z. B. Mindestanzahl verschiedener Rohstoffe pro Person) |
| PP-03 | Brettgenerierung durch die App: Landschaften, Zahlenchips und Häfen nach Regeln |
| PP-04 | Inhaltsabhängige Platzierungsregeln (z. B. keine doppelten Zahlen, Ausschluss der Wüste) |
| PP-05 | Weitere unterstützte Spiele mit eigener Generierung |
| PP-06 | Synchronisation zwischen Geräten |
| PP-07 | Gruppenübergreifende Statistik pro Person. *Ansatz aus I3-E2 (E-61):* Tischgrößen fair ausgleichen, indem jede Person mit dem Zufall an genau ihren Tischen verglichen wird. Siege: echte Siege gegen faire Siege Σ 1/n über ihre Partien (n = Personen am Tisch; erwartungstreu, je Partie Nullsumme; ein Unentschieden zählt hier anteilig 1/k). Plätze: Anteil geschlagener Mitspieler, paarweise vorn 1, gleichauf ½, hinten 0, geteilt durch n − 1 (Erwartung bei jeder Tischgröße 50 %). Erst ab einer Mindestzahl an Partien, weil der Zufall bei wenigen Partien stark schwankt (bei 20 Partien zu viert etwa ±10 Prozentpunkte). Die Stärke der Gegner gleicht das nicht aus; eine Wertungszahl wie Elo wurde verworfen. *(ergänzt in 0.33)* |
| PP-08 | Erfassung der Spieldauer – *für Catan aufgenommen in 0.23 (FA-ER-10, E-43)* |
| PP-09 | Hellmodus |
| PP-10 | Englische Sprachversion |
| PP-11 | Abweichende Brettformen, z. B. Seefahrer |
| PP-12 | Kooperative Spiele in der Ergebniserfassung |
| PP-13 | Nachprüfbares Protokoll aller Ziehungen einer Partie |
| PP-14 | Vorausschauende Gültigkeit bei der Platzierung: Eine Kreuzung gilt nur als gültig, wenn danach alle restlichen Gebäude noch platzierbar sind (Variante A zu E-09) |
| PP-15 | Statistik nach Farbe (z. B. Siegquote je Catan-Farbe); an festen Tischen wenig aussagekräftig (E-44) |
| PP-16 | Weitere Diagramme und Auswertungen |
| PP-17 | Eigene Spielfarben-Paletten für weitere Spiele |
| PP-18 | Sammelentscheidung für gleichartige Konflikte beim Import |
| PP-19 | Gruppenübergreifende Auswahl einzelner Partien beim Export |
| PP-20 | Soundeffekte mit Tonschalter (FA-IN-03, FA-IN-05, FA-IN-07, US-IN-03), etwa ein Trommelwirbel im Spannungsmodus; nach dem ersten Release (E-38) *(neu in 0.21)* |
| PP-21 | Brett einer Partie mit dem Ergebnis speichern (Gebäude, Straßen, Startrohstoffe) für einen Rückblick in der Detailansicht; eine Auswertung des Startvorteils bräuchte zusätzlich die Zahlenchips, die die App nicht kennt *(neu in 0.23)* |
| PP-22 | Abendsieger: wer an einem Spieleabend die meisten Partien gewonnen hat *(neu in 0.23)* |
| PP-23 | Siegquote nach Startplatz bei Catan; setzt voraus, dass die Platzierungsreihenfolge mit dem Ergebnis gespeichert wird *(neu in 0.23)* |
| PP-24 | Statistik aus den Runden des Notizblocks, etwa Rundensiege, beste Runde oder der Verlauf des Stands *(neu in 0.28)* |

---

## 13. Nächste Schritte

1. Setup durchführen nach `docs/Setup-Anleitung.md`, bis alle Punkte der `docs/Setup-DoD.md` erfüllt sind; dabei Überführung der Dokumentation nach `docs/` (EP-08) – *abgeschlossen am 07.10.2026 mit Release 0.1.0*
2. Umsetzung ab Inkrement I1 gemäß Spezifikation, Kapitel 2.3, in Story-Bündeln (EP-10); Reihenfolge, Zuschnitt und Ablauf in `docs/Umsetzungsplan.md`
3. Design der Farbwerte (OP-11) parallel zu Inkrement I1; Design der Inszenierung (OP-06) innerhalb von Inkrement I2, sobald der Ablauf einer Partie steht und bevor Aufblinken und Klänge gebaut werden (E-32; das Losen mit Karten ist seit 0.20 mit I2-D festgelegt, E-36). Die Farbwerte blockieren nichts, weil sie nur in den Design-Tokens stehen – *OP-11 erledigt am 07.10.2026 (E-26); OP-06 verschoben in 0.18, erledigt am 11.11.2026 (E-38, E-39)*
4. Nach Inkrement I2: Entscheidung über Vorabversionen (OP-13) – *erledigt am 12.11.2026 (E-40); erste Vorabversion 0.2.0*
