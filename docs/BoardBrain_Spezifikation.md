# BoardBrain – Spezifikation

| Feld | Inhalt |
|---|---|
| Projekt | BoardBrain |
| Dokumenttyp | Spezifikation (User Stories, Abnahmekriterien, Priorisierung) |
| Version | 0.54 |
| Status | Final – freigegeben für die Durchführung des Setups und die Umsetzung |
| Stand | 29.12.2026 |
| Grundlage | BoardBrain_Anforderungsdokumentation.md; technische Umsetzung in BoardBrain_Architektur.md; Arbeitsregeln in Entwicklungsrichtlinien.md |
| Sprache | Deutsch |

## Änderungshistorie

| Version | Datum | Änderung |
|---|---|---|
| 0.1 | 05.10.2026 | Erstfassung nach Klärung der offenen Punkte OP-03 bis OP-08 und OP-10 |
| 0.2 | 05.10.2026 | Abnahme durch den Product Owner: Annahmen bestätigt; Personennamen innerhalb einer Gruppe eindeutig; freie Auswahl einzelner Partien beim Export, auch gruppenübergreifend; Zuordnungen beim Import werden vorgeschlagen und jedes Mal bestätigt |
| 0.3 | 05.10.2026 | Zuordnungen beim Import stets manuell, ohne Vorbelegung und ohne Speicherung; Auswahl einzelner Partien beim Export auf eine Gruppe beschränkt (gruppenübergreifend geparkt als PP-19) |
| 0.4 | 06.10.2026 | Ergebnisse der Architekturphase: „Alle Daten“ wird zur Vollsicherung mit Einstellungen (US-EI-01, US-EI-02, US-EI-03, US-EI-07, 3.9, 3.11); Sicherungspunkt erst unmittelbar vor der Übernahme eines Imports (US-EI-03 AK-1); Konfliktregeln präzisiert (US-EI-04, US-EI-05, 3.9); Sperren während einer laufenden Partie (3.5, US-VW-02, US-VW-03, US-EI-03, US-DS-02); unterbrochene Animation wird erneut abgespielt (US-AB-05); Sicherungspunkte vor Updates, Tagesregel und Umfang (3.10, US-DS-01, US-DS-02); Update nur nach Bestätigung und Sicherungsdialog (neu 3.12, US-UP-01, neu US-UP-02); Installation und Speicherschutz (neu 3.13, neu US-IS-01 bis US-IS-03, US-DS-04); Ton respektiert die Stummschaltung (US-IN-03); Prüfkriterien und Abnahmeplattformen präzisiert (Kapitel 5); Kapitel 8 auf das Ergebnis der Architekturphase umgestellt |
| 0.5 | 06.10.2026 | Ergebnisse der Setup-Planung: Bezug auf Anforderungsdokumentation v0.8; Umsetzung in Story-Bündeln und Platzhalter-Release 0.1.0 vor 1.0 (2.3); Hinweis zur Barrierefreiheit (Kapitel 5, E-24); Kapitel 8 um die Ergebnisse der Setup-Planung ergänzt (OP-12 geklärt, OP-13 neu) |
| 0.6 | 07.10.2026 | Neue Story US-VW-05 „Personen und Gruppen im Überblick“ (Must, I1) zu FA-VW-06 (2.3, 2.5, 4.3, 6) (PR #13) |
| 0.7 | 07.10.2026 | Design D-1 (Anforderungsdokumentation 0.13, NFA-GB-03, E-26): US-GB-01 wird „Design und Akzentfarbe wählen“ mit Standarddesign „Holz“ statt Standard Lila (2.5, 4.15); Vollsicherung enthält das gewählte Design (3.9) |
| 0.8 | 08.10.2026 | Abnahme von I1-C (Anforderungsdokumentation 0.14): globale Gruppen können Catan ausschließen (FA-PG-04, E-27; 3.3, 3.4, US-PG-02 AK-7, US-PG-03 AK-2 und AK-4, US-AB-01 AK-1, US-VW-02 AK-6); Farbwerte nach E-28 (3.3). Bearbeiten nach Wunsch des Product Owners vorgezogen: neu US-VW-06 „Person umbenennen“ und US-VW-07 „Eigenes Spiel umbenennen“ (Must, I1) aus US-VW-01 und US-VW-04; US-VW-02 „Gruppe bearbeiten“ wird Must in I1; US-VW-01 und US-VW-04 behalten Archivieren und Löschen (2.3, 2.5, 4.3, 6) |
| 0.9 | 08.10.2026 | Design D-3 (Anforderungsdokumentation 0.15, E-29): Smartphones nur im Hochformat, im Querformat ein Hinweis zum Drehen; Tablets in beiden Ausrichtungen (US-PL-01 AK-3, NFA-PL-04) |
| 0.10 | 09.10.2026 | Neue Story US-SP-05 „Catan app-weit ausblenden („Ich hasse Catan!“)“ (Must, I6) zu FA-SP-06 und E-30 (Anforderungsdokumentation 0.16); US-VW-02 AK-7 (2.3, 2.5, 4.1, 4.3, 6) |
| 0.11 | 26.10.2026 | Abnahme von I1-F (Anforderungsdokumentation 0.17, E-31): Personen- und Gruppennamen app-weit eindeutig, geprüft schon bei der Eingabe (3.4, US-PG-01 AK-3, neu US-PG-02 AK-8, US-VW-02 AK-1, US-VW-06 AK-2, A-02); „Neu anlegen“ beim Import mit vergebenem Namen nur mit anderem Namen (3.9) |
| 0.12 | 29.10.2026 | Zuschnitt von I2 (Anforderungsdokumentation 0.18, E-32): Umsetzung in fachlichen Blöcken (2.2); Inkremente neu nach Blöcken geschnitten, I5 wird „Verwaltung und Archiv“, I6 „Einstellungen und Feinschliff“ (2.3); US-PG-04, US-SR-01, US-IN-01 bis US-IN-04 und US-PL-05 nach I2, US-ER-02, US-ER-03, US-ST-03 und US-ST-04 nach I3, US-EI-02, US-EI-07, US-DS-03, US-DS-04 und US-IS-02 nach I4 (2.5); Summe in 2.5 berichtigt (61 statt 59 Stories) |
| 0.13 | 02.11.2026 | Design I2-C (Anforderungsdokumentation 0.19, E-33, E-34): Platzierungsreihenfolge abschaltbar, dann selbst festlegen oder ohne Platzierung (3.1, US-AB-01 AK-3, US-LS-03 AK-1 und AK-3, US-PL-05 AK-1, neu AK-3, US-SR-01 AK-1); Vorwärts-Knopf „Losen“, „Blättern“, „Zur Übersicht“ (US-AB-02 AK-1); Rückblick auf frühere Schritte (neu US-AB-04 AK-3 und AK-4); Rückverfolgbarkeit (6) |
| 0.14 | 09.11.2026 | Design I2-D (Anforderungsdokumentation 0.20, E-35 bis E-37): Schritt zuerst ohne Ergebnis, wenn die Ansicht wechselt, Knopf „Weiter“ (US-AB-02 AK-1, neu AK-3, US-AB-03 AK-1, US-AB-04 AK-4); Losen mit Karten statt Glücksrad (2.3, 2.5, 3.1, 3.3, US-IN-01 „Karten ziehen“ mit neuem AK-3, US-IN-03 AK-1); Startrohstoffe verdeckt, von Hand aufdecken (neu US-SR-01 AK-6); nach einem Neustart nur eine unterbrochene Animation erneut (3.5, US-AB-05 AK-3); Rückkehr zur laufenden Partie vom Start und Rückfrage bei neuer Partie (US-AB-04 AK-2, US-AB-05 AK-2); Hinweis auf die gesperrte Spielbindung im Tisch-Editor (3.5, US-VW-02 AK-5); Rückverfolgbarkeit (6); Wiederholen der Reihenfolge ab Platz k statt immer ganz (3.1, US-AB-03 AK-5, Entscheidung des Product Owners 10.11.2026) |
| 0.15 | 10.11.2026 | Bündel I2-H: Steine auf dem Brett antippen und wiederholen, der Stein und die mit verworfenen Steine sind markiert, solange die Rückfrage offen ist (neu US-AB-03 AK-8, Entscheidung des Product Owners 10.11.2026); Rückblick und „Blättern“ gehen ganze Ansichten statt einzelner Schritte, Reihenfolge und Platzierung erscheinen als Ganzes (US-AB-04 AK-3, AK-4, Entscheidung des Product Owners 10.11.2026) |
| 0.16 | 11.11.2026 | Design D-2 (Anforderungsdokumentation 0.21, E-38, E-39): Klänge nach Version 1 (US-IN-03, 2.1, 2.3, 3.9, Rückverfolgung); Aufblinken nach der Referenz `docs/design/d2-staging-final-preview.html`, verrät nichts über das Ergebnis, mit Spannungsmodus (US-IN-02 neu AK-3 bis AK-7, FA-IN-08) |
| 0.17 | 12.11.2026 | Bündel I2-E: „Animation überspringen“ steht als gleich großer Knopf „Überspringen“ an der Stelle von „Wiederholen“, solange eine Bewegung läuft (US-IN-04 AK-1, Entscheidung des Product Owners 11.11.2026) |
| 0.18 | 12.11.2026 | OP-13 geklärt (Anforderungsdokumentation 0.22, E-40): Vorabversionen 0.x nach abgeschlossenen Inkrementen unter der echten Adresse, erste ist 0.2.0 nach I2 (2.3, 8) |
| 0.19 | 15.11.2026 | Klärung I3-0 Daten und Statistik (Anforderungsdokumentation 0.23, E-41 bis E-44): gemeinsame Spielliste als Einstieg (US-SP-01 neu gefasst, US-ER-01 AK-1 und AK-5, US-SP-05 AK-3; Entscheidung des Product Owners 02.11.2026); bei Catan genau ein Sieger und Plätze aus den Siegpunkten (3.6, US-ER-01 AK-4, neu US-ER-02 AK-5); Spieldauer bei Catan mit Timer (3.5, 3.6, neu US-AB-07, US-AB-06 AK-2, neu US-ER-01 AK-7); Kennzahlen, Rangliste und Rekorde neu gefasst (3.8, US-ST-01, US-ST-03 AK-4, neu US-ST-05); Umfang und Übersicht (2.3, 2.4, 2.5); Rückverfolgbarkeit (6) |
| 0.20 | 15.11.2026 | Entscheidungen des Product Owners in I3-A: Der Timer läuft nach dem Wiederholen eines Schritts der laufenden Partie weiter (3.5, neu US-AB-07 AK-5); beim Bearbeiten eines Ergebnisses stehen Gruppe und Spiel fest (neu US-ER-05 AK-4) |
| 0.21 | 16.11.2026 | Punkte und Rangfolge bei eigenen Spielen (Anforderungsdokumentation 0.25, E-45, OP-14 geklärt): Einstellung „Punkte“ am eigenen Spiel (neu US-SP-02 AK-4, US-SP-02 AK-3, US-VW-07 neu „Eigenes Spiel bearbeiten“ mit AK-3 und AK-4); Ergebnis mit Punkten oder Rangfolge (3.6, US-ER-02 neu gefasst als „Punkte erfassen“ mit neu AK-6, neu US-ER-06 „Rangfolge erfassen“); Kennzahlen, Rangliste und Rekorde für Plätze und Punkte aller Spiele, neu Platzverteilung, Rote Laterne, Paradespiel, Partien je Spiel und Ø Abstand zum Sieger (3.8, US-ST-01, US-ST-03 AK-4, neu US-ST-05 AK-5, neu US-ST-06); Umfang und Übersicht (2.3, 2.5); Rückverfolgbarkeit (6) |
| 0.22 | 18.11.2026 | Design I3-B (Anforderungsdokumentation 0.26, E-46 bis E-48): Spiele in einer gemeinsamen Liste, unterscheidbar am Aussehen (US-SP-03 AK-1, nach I3 vorgezogen); „Neues Spiel“ als eigene Seite (US-SP-02 AK-1); Sieger aus der besten Punktzahl, gewählt nur bei Gleichstand an der Spitze, Punkte oder „Sieger oder Rangfolge“ (3.6, US-ER-02 AK-4 entfällt, AK-6 neu gefasst); Grenzen im Formular: Datum nicht in der Zukunft, Punkte bis 99 999 im Betrag, Notizen bis 1000 Zeichen, Warnung bei mehr als 8 Stunden Spieldauer (3.6, US-ER-01 AK-8 neu); Spielbindung frei, nur die Mitgliederzahl wird geprüft (US-VW-02 AK-3); Spieldauer in der laufenden Partie korrigieren (3.5, US-AB-07 AK-6 neu); Rangfolge von Hand auch bei Catan (3.6, US-ER-06, E-49); Spieldauer im Formular in Stunden und Minuten (3.6, US-ER-01 AK-7); Uhr nach der Abnahme neu: Verlauf mit einzeln erfassten Pausen, Pausen nachtragen, ändern und löschen, „Fertig“ speichert (3.5, US-AB-07 AK-1, AK-6, neu AK-7); Umfang (2.3, 2.5) |
| 0.23 | 24.11.2026 | Notizblock für eigene Spiele mit Punkten (Anforderungsdokumentation 0.28, FA-NB-01 bis FA-NB-09, E-51 bis E-55): neu 4.16 mit US-NB-01 bis US-NB-05; der laufende Notizblock als laufende Partie mit denselben Sperren (3.5); Runden und Ziel im Ergebnis (3.6); Umfang und Übersicht (2.3, 2.5); Rückverfolgbarkeit (6); Abnahme: kein Namensvorschlag für neue Gruppen mehr, das Namensfeld bleibt leer mit Beispiel (US-PG-02 AK-2, K-19) |
| 0.24 | 25.11.2026 | Design I3-D Statistik (Anforderungsdokumentation 0.30, E-56 bis E-59): aktuelle Siegesserie nur noch als Hinweis ab zwei Siegen in Folge, kein Kriterium und keine Kennzahl je Person; Form der letzten fünf Partien; „Letzter“ statt „Rote Laterne“ ohne Doppelzählung; Filter nach Zeitraum (neu US-ST-03 AK-5, AK-6); längste Durststrecke als Rekord, kürzeste Partie ab zwei Partien mit Dauer, Bestwert in der Rekordtabelle; Paradespiel ab fünf Partien und nur mit Sieg; Ø Abstand zum Sieger gestrichen (US-ST-06 AK-5); Einstieg über die Karte „Statistik“ (neu US-ST-01 AK-6, AK-7); Filter nur mit Spielen und Versionen, die gespielt wurden (3.8, US-ST-01 bis US-ST-06) |
| 0.25 | 29.11.2026 | Aufgabe K-23 (Anforderungsdokumentation 0.31): neu US-VW-08 „Letzte Partien“ (Should, I3) zu FA-VW-07, alle Partien aller Tische mit Suche in der Verwaltung, Design `docs/design/k23-recent-matches-final-preview.html` (2.3, 2.5, 4.3, 6) |
| 0.26 | 30.11.2026 | Design I3-E Diagramme (Anforderungsdokumentation 0.32, E-60): US-ST-04 nur noch Verlauf der Siege, AK-2 (Verteilung) entfällt; neu AK-4 bis AK-7 (Mindestzahl, Münzen, Hervorheben, einzelne Partien ablesen) (4.10) |
| 0.27 | 30.11.2026 | Bündel I3-E2 (Anforderungsdokumentation 0.33, E-61): neu US-VW-09 „Partien einer Person“ (Should, I3) zu FA-VW-08, Personenseite mit den Reitern „Tische“ und „Ergebnisse“, Rang nach Siegen je Tisch, Partien aller Tische mit ihrem Ergebnis und Suche; keine Statistik über mehrere Tische (US-ST-01 AK-5 bleibt) (2.3, 2.5, 4.3, 6) |
| 0.28 | 30.11.2026 | K-21 (Anforderungsdokumentation 0.34, E-62): Im Platzbalken bilden die Plätze ab 4 einen gemeinsamen grauen Abschnitt; jede Zahl steht im Abschnitt, der Balken ist dafür nicht ganz maßstabsgetreu (3.8, US-ST-06 AK-1) |
| 0.29 | 30.11.2026 | K-10 (Entscheidung des Product Owners): Die Startperson ist nur beim Losen der Reihenfolge gekennzeichnet, die Karte von Platz 1 zeigt „Start“; in der Übersicht und bei einer selbst festgelegten Reihenfolge genügt die Platznummer 1 (US-LS-03 AK-3, US-AB-04 AK-1, US-PL-05 AK-2) |
| 0.30 | 02.12.2026 | Zuschnitt von I4 (Anforderungsdokumentation 0.36, E-63): Unter iOS und iPadOS bietet die Installationsanleitung im Browser-Tab „Daten sichern“ an, wenn dort schon Daten liegen (3.13, US-IS-01 AK-1, AK-2, neu AK-4); Kopfzeile „Grundlage“ ohne veraltete Versionsnummern (K-13) |
| 0.31 | 03.12.2026 | Designrunde von I4-B (Anforderungsdokumentation 0.37, E-64, E-65): Exportdateien wahlweise teilen oder speichern, am PC nur speichern, in der installierten App auf iPhone und iPad ein Knopf über das Teilen-Menü; Dateiname mit Uhrzeit (3.9, US-EI-01 AK-4); ein abgebrochenes Teilen-Menü ist keine Vollsicherung (US-EI-01 AK-5); neu US-EI-02 AK-5 „Zuletzt eingetragen“ und AK-6 „Gedrückt halten und ziehen“; Exportdateien enden auf `.json.txt`, der Import nimmt auch `.json` (3.9, US-EI-01 AK-4, E-66) |
| 0.32 | 04.12.2026 | K-36 (Anforderungsdokumentation 0.38, E-67): Die Statistik vergleicht, was sie anzeigt; Ø Platz und Ø Punkte mit zwei Nachkommastellen, Siegquote in ganzen Prozent; Rangliste, Folgekriterien, Podest und Paradespiel vergleichen den angezeigten Wert (3.8, neu US-ST-01 AK-8, US-ST-02 AK-3) |
| 0.34 | 04.12.2026 | Gestaltung von I4-C (Entscheidungen des Product Owners in den Vorschau-Runden): Schaltfläche „Sicherungspunkt anlegen“ (US-DS-03 AK-1); Speicherstatus im Erklärblatt des Bereichs „Sicherung“, oben nur die Warnung, wenn er nicht geschützt ist (US-IS-03 AK-2); Hinweis zum Datenverlust über ein Banner auf dem Start, bis er gelesen ist, als eigene Seite mit Rat für das Gerät, dem Backup mindestens im Download-Ordner und dem Hinweis, dass es für verlorene Daten keine Haftung gibt, erst nach 15 Sekunden zu schließen (US-DS-04 AK-1, AK-2, neu AK-3, AK-4; im Browser-Tab nie als gut); „Rückgängig“ in einer Leiste für 10 Sekunden (US-DS-02 AK-6); Sicherungspunkt „Vor Bearbeiten“ vor dem Speichern eines geänderten Ergebnisses (3.10, neu US-ER-05 AK-5; Anforderungsdokumentation E-71) |
| 0.33 | 04.12.2026 | Planung von I4-C (Anforderungsdokumentation 0.39, E-68 bis E-70): Sicherungspunkte nach Zeitstaffel, höchstens 29 (3.10, US-DS-01 AK-2); vor dem Wiederherstellen die Folgen je Art, gleicher Stand ohne Wiederherstellen (US-DS-02 AK-2, neu AK-5); „Rückgängig“ direkt danach (neu US-DS-02 AK-6); Sperre auch während eines Notizblocks (US-DS-02 AK-4); Hinweis zum Datenverlust einmalig, sobald Daten da sind (US-DS-04 AK-2); Rückverfolgbarkeit (6) |
| 0.35 | 05.12.2026 | Planung und Gestaltung von I4-D (Anforderungsdokumentation 0.40, E-72 bis E-74): Hinweis „Neue Version“ mit „Aktualisieren“, während einer Partie oder eines Notizblocks ohne Knopf mit „Zum Aktualisieren … beenden“ (3.12, US-UP-01 AK-1, AK-2; A-06); Dialog mit den Versionen, „Mit Backup aktualisieren“ und „Ohne Backup aktualisieren“, ein nicht erstelltes Backup stoppt das Update (US-UP-02 AK-1, AK-3); neue Abnahmekriterien zu den Wegen nach einem Fehler, zur Datenbankversion, zur Bestätigung danach und zu anderen Fenstern (US-UP-01 neu AK-6 bis AK-11) sowie zu gescheitertem Sicherungspunkt, Sperre und Ladekreis (US-UP-02 neu AK-6 bis AK-8) |
| 0.36 | 06.12.2026 | K-37 (Anforderungsdokumentation 0.41, E-75): Hinweise auf dem Start verschieben nie den Inhalt; sie liegen als Stapel über dem Logo (neu US-DS-04 AK-5); die laufende Partie zeigt der Stapel „Partie“ mit Spiel und Tisch statt eines Hinweises oben (US-AB-04 AK-2); ein Tipp auf den ganzen Hinweis öffnet ihn statt der Knöpfe „Lesen“ und „Aktualisieren“, der Hinweis zum Datenverlust heißt „Warum ein Backup?“ (US-DS-04 AK-3, US-UP-01 AK-1, AK-2, US-UP-02 AK-1, 3.12) |
| 0.37 | 06.12.2026 | Planung von I4-E (Anforderungsdokumentation 0.42, FA-EI-13, E-76 bis E-80): beim Import alles oder ausgewählte Tische, Spiele und einzelne Partien, Benötigtes kommt mit (3.9 Regel 13, neu US-EI-03 AK-11); Tisch zuordnen nur nach Mitgliederzahl, die Spielbindung zählt nicht (3.9 Regel 2, US-EI-05 AK-1); je importierter Person eine Zuordnung für die ganze Datei, bekannte Personen bleiben sie selbst, neuer Tisch mit zugeordneten Personen bekommt eine neue Kennung (3.9 Regel 2, US-EI-05 AK-2); Partien, die nach „Meine behalten“ bei einem Spiel nicht zu dessen Regeln passen, kommen nicht mit (3.9 Regel 9); Zeitpunkte importierter Datensätze, „Zuletzt eingetragen“ (neu 3.9 Regel 14); vollständig in leere Daten übernommene Vollsicherung gilt als letzte Vollsicherung, Einstellungen erst ab I6 (3.9 Regel 10); ein Import ohne Änderung schreibt nichts (3.9 Regel 11, neu US-EI-03 AK-12); Rückverfolgbarkeit (6) |
| 0.38 | 06.12.2026 | Nach der Planung von I4-E (Anforderungsdokumentation 0.43, E-81 bis E-83): beim Umkehren der Wertung folgen die Sieger den Punkten, Sieger unter den Besten bleiben, vorher „Vor Bearbeiten“, wenn sich ein Sieger ändert (US-VW-07 AK-3, neu AK-5, 3.10); ein geändertes eigenes Spiel wird beim Import je Einstellung entschieden, mit den Regeln von „Spiel bearbeiten“, keine importierte Partie wird weggelassen (3.9 Regel 9, US-EI-04 neu AK-6); die letzten drei Importe zeigen, was sie übernommen haben (US-EI-06 neu AK-3, AK-4); Rückverfolgbarkeit (6) |
| 0.39 | 08.12.2026 | Planung und Umsetzung von I4-F (Anforderungsdokumentation 0.44, E-84 bis E-90): eine mögliche Dublette wird einer meiner Partien zugeordnet, jede höchstens einmal, ein Vorschlag nur ohne Widerspruch (3.9 K4, US-EI-04 AK-2); gleiche Namen markiert, nichts vorbelegt (3.9 Regel 3, US-EI-05 AK-1, AK-2); ein eigenes Spiel ohne Punkte übernimmt nach Rückfrage die Punkte der Datei, ebenso ein geändertes eigenes Spiel (3.9 Regel 9, neu US-EI-04 AK-7, AK-6); Fragen in Schritten, nach einer geänderten Antwort „Neu gefragt“ (neu 3.9 Regel 15, neu US-EI-05 AK-8); „Das passiert“ vor der Übernahme (neu 3.9 Regel 16, neu US-EI-03 AK-13); die letzten Importe zeigen, ob sie noch wirken (US-EI-06 neu AK-5); ein geändertes eigenes Spiel kann ein anderes Spiel sein (3.9 Regel 9, neu US-EI-04 AK-8, E-88); Farben am Tisch zählen nicht, meine bleiben (3.9 Regel 7, E-89); die Spielbindung, die mehr offen lässt, und die passendste Dublette wie ein Vorschlag gezeichnet, Catan-Farben als Münzen, bei K4 die Frage „Dieselbe Partie bei dir?“ mit „deine bleibt“, mögliche Dubletten auch über Mitternacht, kein Vorschlag bei Gleichstand (3.9 K4, Regel 3, E-90) und Farben auf „Das passiert“ (3.9 Regel 16) |
| 0.40 | 09.12.2026 | Umsetzung des Verlaufs der Importe in I4-F: Die Liste der letzten Importe kommt aus einem eigenen Verlauf, nicht aus den Sicherungspunkten, wie in E-86 entschieden (3.10); die Seite eines Imports nennt Personen, Tische und Spiele einzeln und bei geänderten Partien, was sich geändert hat (US-EI-06 AK-3, E-91) |
| 0.41 | 09.12.2026 | K-39: Der Filter der Statistik gilt auch für die Ergebnisse einer Gruppe und bleibt beim Wechsel der Reiter stehen (neu US-ER-04 AK-3, ergänzt US-ST-03 AK-3 und 3.8; Anforderungsdokumentation 0.45, FA-ER-13, E-92) |
| 0.42 | 10.12.2026 | I4-G: Die Export-Erinnerung liegt wie jeder Hinweis auf dem Start im Stapel über dem Logo und öffnet mit einem Tipp ein Blatt mit „Speichern“ und „Später“ (Anforderungsdokumentation E-75); statt „Jetzt sichern“ und „Daten sichern“ heißt es „Backup speichern“, weil „sichern“ in der App nur zu Sicherungspunkten gehört (E-64) (3.11, 3.13, US-EI-07 AK-1, AK-3, US-IS-01 AK-1, AK-2, AK-4) |
| 0.43 | 14.12.2026 | Zuschnitt von I5 (Anforderungsdokumentation 0.46, E-93, E-94): Ein eigenes Spiel, an das eine Gruppe gebunden ist, lässt sich nicht löschen, Archivieren nennt die gebundenen Gruppen (neu US-VW-04 AK-6); das Spiel eines laufenden Notizblocks lässt sich weder archivieren noch löschen (3.5, neu US-VW-04 AK-7); Rückverfolgbarkeit (6) |
| 0.44 | 15.12.2026 | Design von I5-B: Archivierte Gruppen liegen zugeklappt unter „Archiviert“ am Ende der Gruppenliste statt in einem eigenen Bereich „Archiv“ (US-VW-03 AK-1); eine einzelne Stelle heißt immer „Platz“, nicht „Rang“, „Rangliste“ und „Rangfolge“ bleiben (US-VW-09 AK-2, Product Owner bei der Abnahme) |
| 0.45 | 15.12.2026 | I5-C: Nach dem Löschen und Ändern bestätigt eine kurze Meldung, was geschehen ist; hat der Vorgang einen Sicherungspunkt angelegt, bietet sie „Wiederherstellen“ mit genau diesem an; jede Rückfrage vor dem Löschen nennt den Sicherungspunkt „Vor Löschen“ (3.10, Entscheidung des Product Owners 15.12.2026) |
| 0.46 | 17.12.2026 | Kleine Aufgabe K-49: Der Hinweis zum Datenverlust endet nur mit „Verstanden“; „Zum Backup“ daneben sah aus wie „Später erinnern“ und entfällt, ans Backup erinnert US-EI-07 (US-DS-04 AK-4, Meldung und Entscheidung des Product Owners 17.12.2026) |
| 0.47 | 17.12.2026 | K-14 (Anforderungsdokumentation 0.47, E-95): Fairness der Platzierung berichtigt; jede Ziehung ist innerhalb eines Durchlaufs gleichverteilt, bei 4 Personen sind die gezeigten Ziehungen durch das verdeckte Neulosen geringfügig verschoben, und im seltenen Stand aus Anforderungsdokumentation 6.2.6 leuchtet beim Aufblinken ein Platz, der nicht gelost werden kann (3.2, US-PL-02 AK-3, US-IN-02 AK-3); die Sackgassenquote ist exakt nachgewiesen (NFA-EW-08, Test aus K-15) |
| 0.48 | 17.12.2026 | Zuschnitt von I6 (Anforderungsdokumentation 0.48, E-96, E-97): Nach I6 folgt die Vorabversion 0.6.0 statt Release 1.0; Release 1.0 übernimmt die Daten der Vorabversionen (2.3); Parkplatz bis PP-25, ohne Symbole für eigene Spiele (2.4) |
| 0.49 | 18.12.2026 | Beratung I6-0 über weitere Einstellungen (Anforderungsdokumentation 0.49, E-98 bis E-101): neu US-NB-06 „Bildschirm bleibt an im Notizblock“ (C), US-ST-07 „Freundliche Statistik“ (C) und US-UP-03 „Was ist neu?“ (S), alle in I6; 75 Stories (2.3, 2.5, 3.8, 3.12, 4.10, 4.13, 4.16, 6); Parkplatz bis PP-26 mit „Wer fängt an?“ für jedes Spiel (2.4) |
| 0.50 | 18.12.2026 | Planung I6-A (Anforderungsdokumentation 0.50, E-102 bis E-105): „Ich hasse Catan!“ lässt sich während einer Catan-Partie nicht einschalten (3.5, neu US-SP-05 AK-8); Catan-Ergebnisse aus einem Import kommen auch bei eingeschalteter Einstellung mit (US-SP-05 AK-6); die Vollsicherung enthält alle Einstellungen (3.9); die Frage nach den Einstellungen beim Import nur bei abweichenden Einstellungen (3.9 Regel 10, US-EI-03 AK-8) |
| 0.51 | 18.12.2026 | Umsetzung I6-B (Anforderungsdokumentation 0.51, E-106, E-107): Catan verschwindet nur aus Auswahlen, mit denen etwas Neues beginnt (US-SP-05 AK-3); die Frage nach den Einstellungen beim Import mit Vorauswahl, Rückgängig lässt die Einstellungen (3.9 Regel 10, US-EI-03 AK-8); der Schalter für den Bildschirm heißt „Bildschirm beim Notizblock an“, weil die Einstellungsseite keine Zwischenüberschriften hat (US-NB-06 AK-1) |
| 0.52 | 22.12.2026 | Umsetzung I6-B2 (Anforderungsdokumentation 0.52, E-108 bis E-110): „Frühere Versionen“ in „Was ist neu?“ (neu US-UP-03 AK-5), das Blatt ersetzt die kurze Meldung nach dem Update, außer die Versionsnummer ist dieselbe (3.12, US-UP-03 AK-1, AK-2); Hinweis am Ende der freundlichen Statistik (3.8, neu US-ST-07 AK-6) |
| 0.53 | 23.12.2026 | Umsetzung I6-C (Anforderungsdokumentation 0.53, E-111 bis E-114): Designs „Holz“, „Filz“, „Schiefer“ und „Samt“ (US-GB-01 AK-1); je Design eine eigene Auswahl an Akzentfarben, Standard nach dem Wechsel des Designs (AK-2); Design schon beim Start (AK-3); was in jedem Design gleich bleibt (AK-4); verstecktes Design „Glas“ finden und wieder verstecken (neu AK-5, AK-6, 3.9) |
| 0.54 | 29.12.2026 | Rückmeldung an den Entwickler (Anforderungsdokumentation 0.55, E-116): neu US-RM-01 „Feedback geben“ (C, 4.17) |

## Inhaltsverzeichnis

1. Einleitung
2. Umfang von Version 1 und Priorisierung
3. Fachliche Festlegungen
4. User Stories
5. Nicht-funktionale Anforderungen: Prüfkriterien
6. Rückverfolgbarkeit
7. Bestätigte Annahmen
8. Ergebnis der Architekturphase und Übergabe an die Setup-Phase

---

## 1. Einleitung

### 1.1 Zweck

Diese Spezifikation übersetzt die Anforderungsdokumentation in umsetzbare und prüfbare User Stories. Sie ist die Grundlage für Architektur, Umsetzung und Abnahme. Die Anforderungsdokumentation bleibt die verbindliche Quelle für das *Was*; diese Spezifikation legt fest, *woran* die Erfüllung erkannt wird. Widersprüche zwischen beiden Dokumenten werden in beiden bereinigt.

### 1.2 Konventionen

| Element | Konvention |
|---|---|
| User Story | „Als ‹Rolle› möchte ich ‹Ziel›, damit ‹Nutzen›.“ |
| Rollen | *Bedienende Person* (bedient das Gerät am Tisch), *Nutzer* (verwaltet Daten), *Spielende* (nehmen an Partien teil) |
| Story-ID | `US-‹Bereich›-‹Nr›`, Bereiche wie in der Anforderungsdokumentation (SP, PG, VW, AB, LS, PL, SR, IN, ER, ST, EI, DS, UP, IS, GB) |
| Abnahmekriterien | `AK-n` je Story, Form: **Gegeben** ‹Ausgangslage›, **wenn** ‹Handlung›, **dann** ‹erwartetes Ergebnis› |
| Bezug | Anforderungs-IDs aus der Anforderungsdokumentation v0.8 |
| Priorität | M = Must, S = Should, C = Could (Bedeutung siehe 2.2) |
| Verweise | „→ 3.x“ verweist auf eine fachliche Festlegung in Kapitel 3 |

---

## 2. Umfang von Version 1 und Priorisierung

### 2.1 Releasekriterium

Version 1.0 wird erst veröffentlicht, wenn **alle** User Stories dieser Spezifikation (Must, Should und Could) umgesetzt und abgenommen sind und alle Prüfkriterien aus Kapitel 5 erfüllt sind (Entscheidung E-10).

### 2.2 Bedeutung der MoSCoW-Stufen

Da es keinen festen Termin gibt (RB-06) und Version 1 erst mit dem vollen Umfang erscheint, bestimmt MoSCoW in diesem Projekt **nicht den Umfang**.

| Stufe | Bedeutung |
|---|---|
| Must | Kern. Ohne ihn ist die App am Spieleabend nicht sinnvoll nutzbar. |
| Should | Wichtig für das vorgesehene Erlebnis und den Alltag. |
| Could | Komfort und Feinschliff. |
| Won't (V1) | Nicht Teil von Version 1. Entspricht dem Parkplatz (Anforderungsdokumentation, Kapitel 12). |

**Reihenfolge nach Blöcken (E-32):** Umgesetzt wird in fachlichen Blöcken. Ein Inkrement schließt seinen Block vollständig ab, mit allen zugehörigen Must-, Should- und Could-Stories, bevor das nächste beginnt (2.3). Innerhalb eines Blocks kommen die Must-Stories in der Regel zuerst; Bündel und ihre Reihenfolge legt der Umsetzungsplan fest. *(geändert in 0.12; bis 0.11 kamen alle Should-Stories nach allen Must-Stories)*

### 2.3 Umsetzungsinkremente

| Inkrement | Inhalt | Ergebnis |
|---|---|---|
| I1 Fundament | Personen, Gruppen, Farben, eigene Spiele, Übersicht über Personen und Gruppen, Umbenennen und Gruppen bearbeiten, Brettdarstellung, Losbaustein *(ergänzt in 0.8)* | Stammdaten anlegbar und korrigierbar, Brett sichtbar |
| I2 Generierung | Gesamter Ablauf einer Partie: Vorbereitung mit Spielversion, Optionen und abweichenden Farben, Losschritte, Platzierung (auch überspringbar), Startrohstoffe, laufende Partie; Inszenierung mit Karten, Aufblinken, Spannungsmodus und Überspringen der Animation *(geändert in 0.12, 0.14 und 0.16; Klänge nach Version 1)* | Vollständige Generierung, wie sie in Version 1 sein soll, am Spieleabend nutzbar |
| I3 Ergebnisse und Statistik | Gemeinsame Spielliste als Einstieg, Ergebniserfassung mit Siegpunkten, Catan-Farben und Spieldauer, Punkte und Rangfolge bei eigenen Spielen, Notizblock für eigene Spiele mit Punkten, Ergebnisliste, „Letzte Partien“ aller Tische, Partien einer Person, Kennzahlen, Rangliste, Rekorde, Platzverteilung und Spielvergleich, Filter, Diagramme *(geändert in 0.12, 0.19, 0.21, 0.25 und 0.27)* | Langzeitstatistik nutzbar |
| I4 Daten und Updates | Vollsicherung, Teilexport und Export-Erinnerung, Import mit Konflikten und Zuordnung, automatische und manuelle Sicherungspunkte, Update mit Sicherungsdialog, Installation unter iOS und Hinweis unter Android und Windows, Speicherschutz und Hinweis zum Schutz vor Datenverlust *(geändert in 0.12)* | Daten sicher und teilbar |
| I5 Verwaltung und Archiv | Personen, Gruppen und eigene Spiele archivieren, wiederbeleben und löschen *(geändert in 0.12 und 0.22; die Unterscheidung der Spiele kam mit I3)* | Stammdaten vollständig pflegbar |
| I6 Einstellungen und Feinschliff | US-SP-05 „Ich hasse Catan!“, Design und Akzentfarbe, Bildschirm anlassen im Notizblock, freundliche Statistik, „Was ist neu?“ nach einem Update *(geändert in 0.12 und 0.49)* | Vorabversion 0.6.0; danach Release 1.0 nach der Abnahme auf allen Geräten *(geändert in 0.48, E-96; bis 0.47 „Kandidat für Release 1.0“)* |

Jedes Inkrement wird gemäß EP-03 bis EP-06 und EP-10 in Arbeitsbranches entwickelt, die jeweils ein Bündel zusammengehöriger User Stories enthalten (etwa zwei bis vier Bündel je Inkrement, bei einem großen Block wie I2 mehr; der Zuschnitt wird zu Beginn eines Inkrements festgelegt), und vom Product Owner im Pull Request abgenommen (EP-11). Nach `main` gelangte zuerst der Platzhalter aus der Setup-Phase (Release 0.1.0, EP-02). Vor Release 1.0 folgen Vorabversionen (0.x) nach abgeschlossenen Inkrementen, nur nach Freigabe durch den Product Owner und ohne Versprechen für ihre Daten, beginnend mit 0.2.0 nach I2 (E-40); nach I6 folgt die Vorabversion 0.6.0, danach Release 1.0, das die Daten der Vorabversionen übernimmt (E-96). *(präzisiert in 0.5 und 0.18, geändert in 0.48)*

### 2.4 Abgrenzung: nicht in Version 1

Nicht Teil von Version 1 sind alle Punkte des Parkplatzes (Anforderungsdokumentation, PP-01 bis PP-26; von PP-08 ist die Spieldauer bei Catan seit 0.19 Teil von Version 1), insbesondere: weitere Catan-Modi und die vorausschauende Gültigkeit bei der Platzierung, Landschaften und Zahlenchips in der App, weitere Spiele mit Generierung, Synchronisation, gruppenübergreifende Statistik, Statistik nach Farbe oder Startplatz, Abendsieger, das Brett einer Partie im Ergebnis, Statistik aus den Runden des Notizblocks, Symbole für eigene Spiele, „Wer fängt an?“ für jedes Spiel, Spieldauer bei anderen Spielen als Catan, Hellmodus, Englisch, kooperative Spiele, ein Protokoll der Ziehungen sowie die gruppenübergreifende Auswahl einzelner Partien beim Export. Ein Austausch per QR-Code ist nicht vorgesehen, auch nicht in späteren Versionen.

### 2.5 Übersicht aller User Stories

| ID | Titel | Prio | Inkrement |
|---|---|---|---|
| US-SP-01 | Spiel aus der Spielliste wählen | M | I2, I3 |
| US-SP-02 | Eigenes Spiel anlegen | M | I1, I3 |
| US-SP-03 | Unterstützte und eigene Spiele unterscheiden | S | I3 |
| US-SP-04 | Spielversion und Modus wählen | M | I2 |
| US-SP-05 | Catan app-weit ausblenden („Ich hasse Catan!“) | M | I6 |
| US-PG-01 | Person anlegen | M | I1 |
| US-PG-02 | Gruppe anlegen | M | I1 |
| US-PG-03 | Farben einer Gruppe festlegen | M | I1 |
| US-PG-04 | Catan-Farbe für eine Partie abweichend wählen | S | I2 |
| US-VW-01 | Person archivieren und löschen | S | I5 |
| US-VW-02 | Gruppe bearbeiten | M | I1 |
| US-VW-03 | Gruppe archivieren, wiederbeleben und löschen | S | I5 |
| US-VW-04 | Eigenes Spiel archivieren und löschen | S | I5 |
| US-VW-05 | Personen und Gruppen im Überblick | M | I1 |
| US-VW-06 | Person umbenennen | M | I1 |
| US-VW-07 | Eigenes Spiel bearbeiten | M | I1, I3 |
| US-VW-08 | Letzte Partien *(neu in 0.25)* | S | I3 |
| US-VW-09 | Partien einer Person *(neu in 0.27)* | S | I3 |
| US-AB-01 | Partie vorbereiten | M | I2 |
| US-AB-02 | Schritte einzeln bestätigen | M | I2 |
| US-AB-03 | Schritt wiederholen | M | I2 |
| US-AB-04 | Laufende Partie einsehen | M | I2 |
| US-AB-05 | Laufende Partie übersteht einen Neustart | M | I2 |
| US-AB-06 | Partie beenden | M | I2 |
| US-AB-07 | Spieldauer messen | S | I3 |
| US-LS-01 | Person losen (wiederverwendbarer Baustein) | M | I1 |
| US-LS-02 | Landschaften, Häfen und Zahlenchips verlosen | M | I2 |
| US-LS-03 | Platzierungsreihenfolge losen | M | I2 |
| US-PL-01 | Brett darstellen | M | I1 |
| US-PL-02 | Gebäude zufällig platzieren | M | I2 |
| US-PL-03 | Straßen zufällig platzieren | M | I2 |
| US-PL-04 | Gebäude und Straßen erkennbar darstellen | M | I2 |
| US-PL-05 | Platzierung überspringen | C | I2 |
| US-SR-01 | Startrohstoffe ziehen | S | I2 |
| US-IN-01 | Karten ziehen | S | I2 |
| US-IN-02 | Aufblinken bei der Platzierung | S | I2 |
| US-IN-03 | Soundeffekte und Tonschalter *(nach Version 1, E-38)* | S | – |
| US-IN-04 | Animation überspringen | S | I2 |
| US-ER-01 | Ergebnis erfassen | M | I3 |
| US-ER-02 | Punkte erfassen | S | I3 |
| US-ER-03 | Catan-Farben im Ergebnis | C | I3 |
| US-ER-04 | Ergebnisse einer Gruppe ansehen | M | I3 |
| US-ER-05 | Ergebnis bearbeiten und löschen | M | I3 |
| US-ER-06 | Rangfolge erfassen | S | I3 |
| US-ST-01 | Kennzahlen je Person | M | I3 |
| US-ST-02 | Rangliste | M | I3 |
| US-ST-03 | Statistik filtern | S | I3 |
| US-ST-04 | Diagramme | S | I3 |
| US-ST-05 | Rekorde | C | I3 |
| US-ST-06 | Platzverteilung und Spielvergleich | C | I3 |
| US-EI-01 | Vollsicherung exportieren | M | I4 |
| US-EI-02 | Teilumfang exportieren | S | I4 |
| US-EI-03 | Daten importieren | M | I4 |
| US-EI-04 | Konflikte beim Import im Einzelfall lösen | M | I4 |
| US-EI-05 | Importierte Daten vorhandenen Daten zuordnen | M | I4 |
| US-EI-06 | Import rückgängig machen | M | I4 |
| US-EI-07 | Export-Erinnerung | S | I4 |
| US-DS-01 | Automatische Sicherungspunkte | M | I4 |
| US-DS-02 | Sicherungspunkt wiederherstellen | M | I4 |
| US-DS-03 | Manuellen Sicherungspunkt anlegen | C | I4 |
| US-DS-04 | Hinweis zum Schutz vor Datenverlust | S | I4 |
| US-UP-01 | Update-Hinweis und selbstbestimmtes Update | M | I4 |
| US-UP-02 | Sicherung vor dem Update | M | I4 |
| US-IS-01 | Nutzung unter iOS nur als installierte App | M | I4 |
| US-IS-02 | Installationshinweis unter Android und Windows | S | I4 |
| US-IS-03 | Persistenten Speicher sicherstellen | M | I4 |
| US-GB-01 | Design und Akzentfarbe wählen | C | I6 |
| US-NB-01 | Notizblock starten *(neu in 0.23)* | S | I3 |
| US-NB-02 | Runden eintragen und korrigieren *(neu in 0.23)* | S | I3 |
| US-NB-03 | Ziel und Rechenweise *(neu in 0.23)* | S | I3 |
| US-NB-04 | Notizblock beenden *(neu in 0.23)* | S | I3 |
| US-NB-05 | Runden im Ergebnis *(neu in 0.23)* | S | I3 |
| US-NB-06 | Bildschirm bleibt an im Notizblock *(neu in 0.49)* | C | I6 |
| US-ST-07 | Freundliche Statistik *(neu in 0.49)* | C | I6 |
| US-UP-03 | Was ist neu? *(neu in 0.49)* | S | I6 |
| US-RM-01 | Feedback geben *(neu in 0.54)* | C | nach I6 |

Summe: 76 User Stories (40 Must, 27 Should, 9 Could). *(berichtigt in 0.12, ergänzt in 0.19, 0.21, 0.23, 0.25, 0.27, 0.49 und 0.54)*

---

## 3. Fachliche Festlegungen

Dieses Kapitel bündelt die in der Spezifikationsphase geklärten fachlichen Regeln. Die Abnahmekriterien in Kapitel 4 verweisen darauf.

### 3.1 Ablauf der Generierung und Definition eines Schritts

**Ablauf (Catan, Modus „Standard“):**

| Nr. | Phase | Aktiv |
|---|---|---|
| 1 | Auswahl von Spiel und Gruppe | immer |
| 2 | Optionen: Spielversion, Modus, Losschritte, Startrohstoffe | immer |
| 3 | Farben der Partie prüfen und ggf. abweichend wählen | immer |
| 4 | LS-01: Wer legt die Landschaftsfelder aus? | abschaltbar, Standard an |
| 5 | LS-03: Wer legt die Häfen aus? | abschaltbar, Standard an |
| 6 | LS-04: Wer legt die Zahlenchips aus? | abschaltbar, Standard an |
| 7 | LS-02: Platzierungsreihenfolge | Standard: gelost; abschaltbar: selbst festlegen oder ohne Platzierung *(geändert in 0.13)* |
| 8 | Platzierung von Gebäuden und Straßen | wenn eine Reihenfolge feststeht; kann nach dem Losen der Reihenfolge übersprungen werden *(geändert in 0.13)* |
| 9 | Startrohstoffe | abschaltbar, Standard aus |
| 10 | Abschluss: Übersicht der laufenden Partie | immer |

**Ein Schritt** ist die kleinste Einheit, die einzeln animiert, bestätigt und wiederholt wird:

- das Losen einer Person (LS-01, LS-03 und LS-04 je eine Ziehung; LS-02 besteht aus n−1 Ziehungen, „Drehs“ genannt, wenn die Reihenfolge gelost wird, der letzte Platz ergibt sich automatisch) *(geändert in 0.14)*,
- ein Gebäude (Siedlung oder Stadt),
- eine Straße,
- die Startrohstoffe einer Person.

Beispiel: 4 Personen, Städte & Ritter, alle Optionen aktiv: 3 Losschritte + 3 Drehs für die Reihenfolge + 8 Gebäude + 8 Straßen + 4 Startrohstoff-Schritte = 26 Schritte.

**Abhängigkeiten bei Wiederholung:**

| Wiederholter Schritt | Verworfene Folgeschritte |
|---|---|
| LS-01, LS-03 oder LS-04 | keine |
| ein Dreh von LS-02 (Platz k) | Platz k und alle späteren Plätze werden neu gelost, die früheren bleiben; die gesamte Platzierung wird verworfen *(geändert in 0.14)* |
| Gebäude k | Straße k sowie alle später platzierten Gebäude und Straßen |
| Straße k | keine |
| Startrohstoffe einer Person | keine |

Verworfene Schritte werden anschließend wieder Schritt für Schritt durchlaufen. Wiederholungen sind möglich, solange die Partie läuft (→ 3.5).

### 3.2 Platzierung und Sackgassen

Es gelten die Regeln aus Kapitel 6 der Anforderungsdokumentation. Ergänzend:

- **Sackgasse:** Bei 4 Personen kann die Platzierung einen Stand erreichen, in dem für ein weiteres Gebäude keine gültige Inlandkreuzung mehr existiert (Anforderungsdokumentation 6.2.4). Es gibt genau eine solche Stellung; ein Durchlauf endet mit der Wahrscheinlichkeit 1/4096 darin. Bei 2 und 3 Personen ist eine Sackgasse ausgeschlossen. *(ergänzt in 0.47)*
- **Behandlung (Variante B, E-09):** Ein Durchlauf, der in eine Sackgasse führt, wird verworfen und neu gelost – ab Beginn der Platzierung bzw. ab dem wiederholten Gebäude. Bereits angezeigte und bestätigte Gebäude werden dabei nie zurückgenommen. Für Nutzer ist eine Sackgasse nie sichtbar.
- **Fairness:** Innerhalb eines Durchlaufs ist jede Ziehung gleichverteilt über alle gültigen Kreuzungen bzw. Kanten. Bei 2 und 3 Personen gilt das exakt auch für jede gezeigte Ziehung. Bei 4 Personen wird nur ein Durchlauf ohne Sackgasse gezeigt; dadurch sind die gezeigten Ziehungen geringfügig verschoben (beim ersten Gebäude höchstens 0,073 %), und in 1 von 1.365 Platzierungen kann das sechste Gebäude eine gültige Kreuzung nicht bekommen. Das wird bewusst in Kauf genommen (Anforderungsdokumentation 6.2.6, E-95). Die vorausschauende Gültigkeit (Variante A) ist als PP-14 geparkt. *(berichtigt in 0.47)*
- **Umsetzung:** Zu Beginn der Platzierung bzw. ab einem wiederholten Gebäude werden alle verbleibenden Gebäude verdeckt vorausberechnet und erst Schritt für Schritt angezeigt (Architektur, ADR-010).

### 3.3 Farbmodell

| Farbart | Palette | Gilt für | Eindeutigkeit |
|---|---|---|---|
| Catan-Farbe (Spielfarbe) | Rot, Blau, Weiß, Orange | Personen in Gruppen, die Catan spielen können (→ 3.4) | je Gruppe eindeutig |
| Gruppenfarbe | moderne, spielunabhängige Palette mit 12 Farben, enthält Töne für Rot, Blau, Weiß und Orange | Personen in allen Gruppen außer an Catan gebundenen | je Gruppe eindeutig |

Regeln:

1. Farben gelten ausschließlich innerhalb einer Gruppe. Eine Person kann in verschiedenen Gruppen verschiedene Farben haben.
2. In globalen Gruppen mit 2 bis 4 Personen, die Catan nicht ausschließen, hat jede Person eine Gruppenfarbe und eine Catan-Farbe. Beide dürfen derselbe Farbton sein. *(präzisiert in 0.8)*
3. In an Catan gebundenen Gruppen ist die Catan-Farbe zugleich die Gruppenfarbe.
4. In globalen Gruppen mit mehr als 4 Personen, in globalen Gruppen, die Catan ausschließen, und in Gruppen, die an ein eigenes Spiel gebunden sind, gibt es nur die Gruppenfarbe. *(ergänzt in 0.8)*
5. Beim Anlegen einer Gruppe werden die Farben automatisch der Reihe nach mit freien Farben der Palette belegt und sind änderbar. Farben aus anderen Gruppen werden nicht übernommen oder vorgeschlagen.
6. Wählt man für eine Person eine Farbe, die in der Gruppe bzw. Partie bereits belegt ist, tauschen die beiden Personen ihre Farben.
7. Die Catan-Farbe kann für eine einzelne Partie abweichend gewählt werden; die Standardfarbe bleibt unverändert.
8. Verwendung: Catan-Farben auf dem Brett, auf den Personenkarten der Catan-Generierung und im Catan-Ergebnis; Gruppenfarben in Ergebnislisten, Rangliste und Diagrammen.
9. Die konkreten Farbwerte stehen in Architektur 13.4 (Anforderungsdokumentation E-26, E-28). *(geändert in 0.8)*

### 3.4 Gruppen und Spiele: Verträglichkeit

| Gruppentyp | Erlaubte Spiele | Mitglieder |
|---|---|---|
| Global | alle Spiele; Catan nur bei 2 bis 4 Mitgliedern | 2 bis 12 |
| Global ohne Catan *(neu in 0.8)* | alle Spiele außer Catan | 2 bis 12 |
| An Catan gebunden | nur Catan | 2 bis 4 |
| An ein eigenes Spiel gebunden | nur dieses Spiel | 2 bis 12 |

Die Mitglieder einer Gruppe sind nach dem Anlegen unveränderlich. Personennamen sind app-weit eindeutig, ebenso Gruppennamen, jeweils auch gegenüber archivierten Datensätzen (ohne Beachtung von Groß- und Kleinschreibung sowie von Leerzeichen am Anfang und Ende), damit Personen und Gruppen unterscheidbar bleiben und beim Import eindeutig zugeordnet werden können. Die App prüft das schon bei der Eingabe und lässt das Speichern eines vergebenen Namens nicht zu. *(geändert in 0.11)*

### 3.5 Lebenszyklus einer laufenden Partie

| Zustand | Beschreibung | Übergang |
|---|---|---|
| Keine | Es läuft keine Partie. | „Neue Partie“ startet die Vorbereitung. |
| Vorbereitung | Spiel, Gruppe, Optionen und Farben werden gewählt. | „Generierung starten“ |
| Generierung | Schritte werden nacheinander durchlaufen. | Letzter Schritt bestätigt |
| Laufend | Die Generierung ist abgeschlossen, die Übersicht bleibt einsehbar. | Ergebnis speichern oder „Beenden ohne Ergebnis“ |
| Beendet | Die Generierung wird verworfen, nur ein ggf. gespeichertes Ergebnis bleibt. | – |

- Es gibt höchstens eine Partie in den Zuständen Vorbereitung, Generierung oder Laufend.
- Generierung und Laufend überstehen das Schließen und Neustarten der App. Die Vorbereitung wird nicht gespeichert.
- Das Ergebnis eines Schritts wird gespeichert, bevor seine Animation beginnt. Wird die App während einer Animation beendet, wird diese nach dem Neustart mit demselben Ergebnis erneut abgespielt; danach wartet die App auf die Bestätigung. Eine schon abgeschlossene Animation läuft nicht noch einmal ab, aufgedeckte Startrohstoffe bleiben aufgedeckt. *(ergänzt in 0.14)*
- „Beenden ohne Ergebnis“ ist ab Beginn der Generierung jederzeit möglich.
- **Spieldauer:** Mit dem Übergang in „Laufend“ beginnt ein Timer. Er lässt sich anhalten und fortsetzen; gespeichert werden nur Zeitpunkte, deshalb läuft er auch weiter, während die App geschlossen ist, solange er nicht angehalten ist. Der Beginn und die gemessene Dauer gehen ins Ergebnis ein (3.6, US-AB-07). Wird danach ein Schritt wiederholt, läuft der Timer weiter. Die Übersicht zeigt die Dauer mit kleinen Sekunden; antippen öffnet den Verlauf mit dem Beginn und jeder Pause. Beginn und Pausen lassen sich ändern, Pausen löschen und in Minuten nachtragen (US-AB-07 AK-6, AK-7). *(neu in 0.19, E-43, ergänzt in 0.20 und 0.22)*
- **Sperren:** Solange eine Partie in Generierung oder laufend ist, sind Import, Wiederherstellung eines Sicherungspunkts sowie Archivieren, Löschen und Ändern der Spielbindung der beteiligten Gruppe gesperrt, während einer Catan-Partie auch das Einschalten von „Ich hasse Catan!“ (US-SP-05 AK-8, E-102). Die App nennt den Grund und bietet an, die Partie vorher zu beenden. Im Tisch-Editor steht der Hinweis direkt bei der Spielbindung, die Auswahl ist gesperrt und nach dem Beenden sofort frei. *(ergänzt in 0.14 und 0.50)*
- **Notizblock** *(neu in 0.23, FA-NB-02, E-51)*: Ein laufender Notizblock ist eine laufende Partie im Zustand „Laufend“ ohne Generierung. Er beginnt mit „Starten“ im Blatt „Los geht’s“ (die Wahl von Spiel und Tisch davor wird wie die Vorbereitung nicht gespeichert) und endet mit dem Speichern des Ergebnisses oder mit „Beenden ohne Ergebnis“. Neben ihm startet keine Catan-Partie und kein zweiter Notizblock; die Sperren gelten für seinen Tisch, dazu lässt sich bei seinem Spiel „Punkte“ nicht abschalten, und das Spiel lässt sich weder archivieren noch löschen (E-94, *ergänzt in 0.43*). Jede gespeicherte Runde, jede Änderung und die Einstellungen übersteht einen Neustart; eine angefangene, noch nicht vollständige Runde nicht.

### 3.6 Ergebnis

| Feld | Pflicht | Regel |
|---|---|---|
| Datum | ja | Standard: heute; nicht in der Zukunft *(ergänzt in 0.22)* |
| Uhrzeit | nein | Mit „Jetzt“ auf die aktuelle Uhrzeit setzbar; aus einer laufenden Partie mit dem Beginn vorbelegt (3.5) und änderbar *(ergänzt in 0.19)* |
| Gruppe | ja | Nur aktive Gruppen (nicht archiviert) |
| Spiel | ja | Nur mit der Gruppe verträgliche, aktive Spiele (→ 3.4) |
| Spielversion | bei Catan ja | Basisspiel oder Städte & Ritter |
| Modus | nein | Nur bei Catan; Standard „Standard“ |
| Sieger | ja | Bei Catan genau eine Person. Bei anderen Spielen mindestens eine Person; zwei oder mehr Personen bedeuten Unentschieden zwischen diesen. Bei vollständigen Punkten die beste Punktzahl, gewählt nur bei Gleichstand an der Spitze; bei einer Rangfolge die Personen auf Platz 1 *(geändert in 0.19, E-42, 0.21 und 0.22, E-47)* |
| Catan-Farben | – | Nur bei Catan; vorbelegt aus der Partie bzw. den Standardfarben |
| Punkte | nein | Bei Catan die Siegpunkte, bei eigenen Spielen nur mit der Einstellung „Meiste“ oder „Wenigste Punkte gewinnen“ (FA-SP-07); für alle Beteiligten oder für keinen; ganze Zahlen bis 99 999, bei Catan ab 0, bei eigenen Spielen auch negativ bis −99 999. Bei eigenen Spielen mit Punkten entweder Punkte für alle oder „Sieger oder Rangfolge“ *(geändert in 0.21 und 0.22)* |
| Rangfolge | nein | Nur ohne Punkte, auch wenn das Spiel Punkte zählt; bei Catan genau eine Person auf Platz 1 *(seit 0.22, E-49)*; ein Platz je Beteiligtem, für alle oder für keinen (nur die Sieger auf Platz 1 heißt: keine Rangfolge); gleiche Plätze möglich, der folgende Platz wird übersprungen (1, 2, 2, 4) *(neu in 0.21, FA-ER-12)* |
| Spieldauer | nein | Nur bei Catan; ganze Minuten ab 1, eingegeben in Stunden und Minuten (0 bis 59); aus einer laufenden Partie mit der gemessenen Dauer vorbelegt (3.5) und änderbar *(neu in 0.19, E-43, ergänzt in 0.22)* |
| Notizen | nein | Freitext bis 1000 Zeichen *(ergänzt in 0.22)* |
| Runden | nein | Nur aus einem Notizblock (FA-NB-07): die Punkte jeder Person je Runde, mindestens eine Runde, für alle Beteiligten; ganze Zahlen im Betrag bis 99 999. Die Punkte des Ergebnisses sind dann die Summen der Runden und werden nicht eigens eingegeben. Nie mit einer Rangfolge; wer beim Bearbeiten auf „Sieger oder Rangfolge“ schaltet, verwirft die Runden nach Warnung *(neu in 0.23)* |
| Ziel | nein | Nur mit Runden: das Ziel des Notizblocks, Punktzahl oder Rundenzahl von 1 bis 99 999 (FA-NB-06) *(neu in 0.23)* |

**Sieger aus Punkten** *(neu in 0.21, geändert in 0.22, E-47)*: Sind alle Punkte eingetragen, sind die Personen mit der besten Punktzahl die Sieger (bei „Wenigste Punkte gewinnen“ die niedrigste, sonst die höchste). Gewählt wird nur bei Gleichstand an der Spitze, und nur unter den Besten: bei eigenen Spielen sind zunächst alle Besten Sieger, also ein Unentschieden, und ich kann es auf einen Teil von ihnen verkleinern, etwa wenn ein Spiel den Gleichstand mit einer eigenen Regel auflöst; bei Catan wähle ich genau eine Person. Bei einer Rangfolge sind die Personen auf Platz 1 die Sieger; sie werden nicht eigens gewählt.

**Punkte oder „Sieger oder Rangfolge“** *(neu in 0.22)*: Bei einem Spiel mit Punkten, auch bei Catan (E-49), trage ich entweder die Punkte aller Beteiligten ein, oder ich schalte auf „Sieger oder Rangfolge“ und trage nur den Sieger oder alle Plätze ein. Gespeichert wird nur der gewählte Weg. Bei einem eigenen Spiel ohne Punkte gibt es nur den zweiten Weg.

Plausibilitätswarnung (Speichern nach Bestätigung möglich): Die Spieldauer ist länger als 8 Stunden, etwa nach einem Tippfehler wie 20 statt 2 Stunden. Abgebrochene Partien ohne Sieger werden nicht erfasst. *(geändert in 0.22: Die Warnungen zu einem Sieger ohne beste Punktzahl entfallen, weil sich der Sieger aus den Punkten ergibt)*

**Plätze** *(neu in 0.19, FA-ER-11; verallgemeinert in 0.21, FA-ER-12)*: Sind Punkte erfasst, ergeben sich daraus die Plätze. Die Sieger haben Platz 1, die übrigen Beteiligten folgen nach ihrer Punktzahl, die beste zuerst (bei „Wenigste Punkte gewinnen“ aufsteigend, sonst absteigend); gleiche Punktzahl ergibt denselben Platz, der folgende Platz wird übersprungen (10, 8, 8, 6 Punkte ergeben 1, 2, 2, 4). Das gilt auch, wenn nach der Plausibilitätswarnung ein Sieger ohne die beste Punktzahl gespeichert wurde. Diese Plätze werden nicht gespeichert, sondern bei Bedarf berechnet; ändert sich die Richtung eines Spiels (FA-SP-07), ändern sich mit ihr die Plätze. Eine Rangfolge von Hand wird so gespeichert, wie sie eingetragen ist. Ohne Punkte und ohne Rangfolge gibt es keine Plätze.

### 3.7 Reihenfolge von Partien

Partien werden sortiert nach (1) Datum, (2) innerhalb eines Tages nach Uhrzeit, (3) Partien ohne Uhrzeit nach denen mit Uhrzeit, untereinander nach dem Zeitpunkt der Erfassung. Diese Reihenfolge bestimmt Ergebnislisten, Siegesserien und den Verlauf in Diagrammen.

### 3.8 Statistik-Kennzahlen *(neu gefasst in 0.19, E-44)*

Alle Kennzahlen beziehen sich auf eine Gruppe und den aktuell gewählten Filter (→ US-ST-03). An jeder Partie sind alle Mitglieder beteiligt (E-41).

| Kennzahl | Bezug | Definition |
|---|---|---|
| Partien | Gruppe | Anzahl der Partien im Filter. Sie ist für alle Mitglieder gleich und wird deshalb einmal für die Gruppe angegeben. |
| Siege | Person | Anzahl der Partien, in denen die Person alleiniger Sieger ist |
| Siegquote | Person | Siege ÷ Partien, in ganzen Prozent *(präzisiert in 0.32)* |
| Unentschieden | Person | Anzahl der Partien, in denen die Person zu mehreren Siegern gehört; nur angezeigt, wenn im Filter Unentschieden vorkommen (bei Catan nie, 3.6) |
| Aktuelle Siegesserie | Gruppe | Anzahl aufeinanderfolgender Siege der Person, die die letzte Partie allein gewonnen hat; nur sie kann eine haben. Angezeigt ab 2 als eigener Hinweis mit Person, nicht als Kennzahl je Person und nicht als Kriterium der Rangliste (E-57); nur, wenn der Filter bis zur neuesten Partie seines Spiels reicht, denn in einem vergangenen Zeitraum ist nichts „aktuell“ (Product Owner 26.11.2026). Ebenso „läuft“ eine Serie oder Durststrecke nur dann noch („seit“) *(geändert in 0.24)* |
| Längste Siegesserie | Person | Größte Anzahl aufeinanderfolgender Siege |
| Aktuelle Durststrecke | Person | Anzahl der Partien seit dem letzten Sieg der Person; ohne Sieg im Filter alle Partien. Ein Unentschieden ist kein Sieg. |
| Längste Durststrecke | Person | Die längste Folge von Partien ohne Sieg der Person im Filter, klein unter der aktuellen *(neu in 0.24, Product Owner 26.11.2026)* |
| Form | Person | Ergebnis der letzten fünf Partien im Filter, die jüngste zuletzt: Sieg, Unentschieden oder keins *(neu in 0.24)* |
| Durchschnittspunkte | Person | Mittelwert der Punkte über alle Partien mit erfassten Punkten; nur wenn der Filter ein einzelnes Spiel mit Punkten zeigt, bei Catan als „Durchschnittssiegpunkte“; mit zwei Nachkommastellen; ohne Daten „–“ *(geändert in 0.21 und 0.32)* |
| Durchschnittsplatz | Person | Mittelwert der Plätze (3.6) über alle Partien mit Plätzen, aus Punkten oder aus einer Rangfolge, auch über mehrere Spiele; mit zwei Nachkommastellen; ohne Daten „–“ *(geändert in 0.21 und 0.32)* |
| Durchschnittliche Spieldauer | Gruppe | Mittelwert der Spieldauer über alle Partien mit erfasster Dauer, in Minuten; nur bei Catan; ohne Daten „–“ |
| Platzverteilung | Person | Wie oft die Person Platz 1, 2, 3 usw. belegt hat und wie oft sie Letzter war, über alle Partien mit Plätzen; eine Partie als Letzter zählt nur dort, nicht zusätzlich bei ihrer Platzzahl (E-58). Im Balken stehen die Plätze ab 4 zusammen (E-62) *(neu in 0.21, geändert in 0.24 und 0.28)* |
| Letzter | Person | Wie oft die Person Letzter war, also den größten Platz einer Partie hatte, über alle Partien mit Plätzen; stehen alle auf Platz 1, ist niemand Letzter (bis 0.23 „Rote Laterne“) *(neu in 0.21, umbenannt in 0.24)* |
| Paradespiel | Person | Das Spiel mit der höchsten Siegquote der Person; nur im Filter „Alle Spiele“, nur über Spiele mit mindestens 5 Partien und nur mit mindestens einem Sieg; bei gleicher Quote (in ganzen Prozent, wie angezeigt) das Spiel mit mehr Partien; sind auch die Partien gleich, alle diese Spiele, das zuerst gespielte zuerst *(neu in 0.21, ergänzt und geändert in 0.24, präzisiert in 0.32)* |
| Partien je Spiel | Gruppe | Anzahl der Partien je Spiel, das meistgespielte zuerst, bei Gleichstand das zuerst gespielte; nur im Filter „Alle Spiele“ *(neu in 0.21, ergänzt in 0.24)* |

Niederlagen und Unentschieden beenden eine Siegesserie. Mit einem Sieg endet die Durststrecke; ist die aktuelle Siegesserie größer als 0, ist die aktuelle Durststrecke 0.

**Filter** *(neu in 0.24)*: Spiel (nur Spiele, von denen die Gruppe im Zeitraum Partien hat, und nur bei mehr als einem; bei einer Gruppe mit einem Spiel steht es fest), bei Catan die Spielversion (nur wenn im Zeitraum beide gespielt wurden) und der Zeitraum: Gesamt, ein Kalenderjahr mit Partien, die letzten 3 oder 12 Monate (bis einschließlich heute) oder ein eigener Zeitraum mit Beginn und Ende, beide einschließlich. Ein eigener Zeitraum braucht Beginn und Ende, der Beginn liegt nicht nach dem Ende und das Ende nicht nach heute. Als Schnellwahl stehen nur die Jahre mit Partien im laufenden und in den zwei vorigen Kalenderjahren bereit; ältere Jahre wählt man über den eigenen Zeitraum, ein ganzes Kalenderjahr heißt dann wie das Jahr (Product Owner 26.11.2026). Der Filter gilt auch für die Liste der Ergebnisse der Gruppe; Statistik und Liste teilen ihn, er bleibt beim Wechsel zwischen „Am Tisch“, „Ergebnisse“ und „Statistik“ stehen, bis man die Gruppe verlässt. Die Sortierung der Rangliste betrifft nur die Statistik (E-92). *(ergänzt in 0.41)*

**Rangliste:** Das Sortierkriterium ist manuell wählbar: Siege (Standard), Durchschnittsplatz (wenn im Filter Partien mit Plätzen liegen), Durchschnittspunkte (nur bei einem einzelnen Spiel mit Punkten), längste Siegesserie. Die aktuelle Siegesserie ist kein Kriterium (E-57). *(geändert in 0.24)* Bei Gleichstand im gewählten Kriterium entscheiden nacheinander Siege, Unentschieden, Durchschnittsplatz und Durchschnittspunkte, soweit sie im Filter vorkommen. Ein kleinerer Durchschnittsplatz ist besser, ebenso kleinere Durchschnittspunkte bei „Wenigste Punkte gewinnen“; Personen ohne Wert („–“) stehen hinter denen mit Wert. *(geändert in 0.21)* **Was angezeigt wird, entscheidet:** Verglichen wird überall der angezeigte, gerundete Wert, also Durchschnitte auf zwei Nachkommastellen; gleich angezeigte Werte sind Gleichstand, dann entscheiden die Folgekriterien. Gerundet wird aus den ganzen Zahlen (Summe · 100 ÷ Anzahl), halbe Stellen weg von der Null, also 2,045 zu 2,05 und −2,045 zu −2,05. Das gilt ebenso für Podest, Spitzenreiter der Tischkarte und die Länge der Balken (E-67). *(neu in 0.32)* Bei vollständigem Gleichstand teilen sich Personen einen Rang. **Podest:** die Ränge 1 bis 3; wer einen Rang teilt, steht mit auf dessen Stufe, und wer bei Siegen oder der längsten Serie 0 hat, steht nicht darauf (Product Owner 26.11.2026). Unter dem Podest stehen die Zahl der Partien und „seit“ der ersten Partie; reicht der Filter nicht bis zur neuesten Partie, die Spanne von der ersten bis zur letzten. Siegquote und Siege ergeben in einer Gruppe stets dieselbe Reihenfolge und sind deshalb kein eigenes Kriterium; Unentschieden sind kein Sortierkriterium.

**Rekorde** (→ US-ST-05):

| Rekord | Definition |
|---|---|
| Ewige Serie | Die längste Siegesserie im Filter mit Person sowie Datum der ersten und der letzten Partie der Serie, erst ab zwei Siegen; bei Gleichstand alle gleich langen, auch zwei derselben Person, die zuerst erreichte zuerst; läuft sie noch, „seit“ ihrer ersten Partie *(Gleichstand und Mindestlänge geändert in 0.24, Product Owner 26.11.2026)* |
| Längste Durststrecke | Die längste Folge von Partien ohne Sieg einer Person im Filter, mit Person sowie Datum der ersten und der letzten Partie, erst ab zwei Partien; bei Gleichstand alle gleich langen wie bei der ewigen Serie; läuft sie noch, „seit“ ihrer ersten Partie *(neu in 0.24)* |
| Längste Partie | Die Partie mit der größten Spieldauer; nur bei Catan; bei Gleichstand alle, die frühere zuerst nach 3.7 *(geändert in 0.24)* |
| Kürzeste Partie | Die Partie mit der kleinsten Spieldauer; nur bei Catan und erst ab zwei Partien mit Dauer, und nicht, wenn alle so lang sind wie die längste; bei Gleichstand alle, die frühere zuerst nach 3.7 *(ergänzt in 0.24)* |
| Bestwert | Die beste Punktzahl einer Person (die höchste, bei „Wenigste Punkte gewinnen“ die niedrigste); nur bei einem einzelnen eigenen Spiel mit Punkten; bei Gleichstand alle Partien mit diesem Wert, die frühere zuerst nach 3.7, je Partie alle Personen mit diesem Wert *(in die Tabelle übernommen und geändert in 0.24)* |

**Freundliche Statistik** *(neu in 0.49, E-99)*: Mit der Einstellung „Freundliche Statistik“ (→ US-ST-07) entfallen die Kennzahlen „Aktuelle Durststrecke“, „Längste Durststrecke“ und „Letzter“, der Rekord „Längste Durststrecke“ und ihre Erklärungen. In der Platzverteilung zählt eine Partie als Letzter dann bei ihrer Platzzahl wie jede andere. Alle übrigen Kennzahlen, Rangliste, Podest, Rekorde und Diagramme bleiben unverändert; die Einstellung ändert keine Daten. Am Ende der Statistik nennt eine kleine Zeile die Einstellung und führt zu ihr *(ergänzt in 0.52, E-109)*.

### 3.9 Kennungen, Export und Import

**Kennungen:** Jeder Datensatz (Person, Gruppe, Spiel, Partie) erhält bei seiner Anlage eine zufällig erzeugte, weltweit eindeutige Kennung. Zwei unabhängig angelegte Datensätze haben daher nie dieselbe Kennung – auch nicht, wenn zwei Personen auf ihren Geräten Partien desselben Abends erfassen. Dieselbe Kennung auf zwei Geräten entsteht nur, wenn ein Datensatz per Export und Import übertragen wurde. Catan hat eine fest eingebaute Kennung, die auf allen Geräten gleich ist.

**Exportumfang:** Vollsicherung; eine oder mehrere Gruppen (mit allen ihren Partien); ein oder mehrere Spiele (mit allen Partien dieser Spiele über alle Gruppen); frei ausgewählte einzelne Partien einer Gruppe (z. B. fünf bestimmte Partien), über eine nach Spiel filterbare Liste der Partien dieser Gruppe. Benötigte Personen, Gruppen und Spiele werden automatisch mit exportiert.

**Vollsicherung:** Enthält alle Personen, Gruppen, eigenen Spiele, Partien und Ergebnisse sowie alle Einstellungen (Design, Akzentfarbe, ob „Glas“ gefunden ist, „Ich hasse Catan!“, Bildschirm anlassen im Notizblock, freundliche Statistik; Ton erst nach Version 1, E-38; *ergänzt in 0.50*, E-104) und den Stand von Hinweisen und Erinnerungen. Nicht enthalten sind Sicherungspunkte und eine laufende Partie. Teilexporte enthalten keine Einstellungen.

**Austausch:** Das Format ist JSON. Exportdateien werden über das Teilen-Menü des Systems weitergegeben oder auf dem Gerät gespeichert; wo das Teilen-Menü fehlt und am PC wird nur gespeichert (E-65). Der Dateiname nennt Datum, Uhrzeit und Umfang und endet auf `.json.txt` (E-66). *(präzisiert in 0.31)* Importiert wird über die Dateiauswahl; sie nimmt Dateien mit `.json.txt`, `.txt` und `.json` an. Einen Austausch per QR-Code gibt es nicht.

**Konfliktfälle beim Import:**

| Fall | Situation | Typisches Beispiel | Optionen |
|---|---|---|---|
| K1 | Gleiche Kennung, gleicher Inhalt | Dieselbe Partie wird erneut importiert | Kein Konflikt, wird übersprungen |
| K2 | Gleiche Kennung, anderer Inhalt (ohne Archivstatus, nach Anwendung der Zuordnungen) | Ein übertragenes Ergebnis wurde auf einem Gerät nachträglich korrigiert | „Meine behalten“ oder „Importierte übernehmen“; die Unterschiede werden angezeigt |
| K3 | Unbekannte Kennung bei Gruppe, Person oder eigenem Spiel | Freunde haben dieselbe Gruppe auf ihrem Gerät selbst angelegt | „Vorhandenem zuordnen“ (manuelle Auswahl ohne Vorbelegung) oder „Neu anlegen“ |
| K4 | Unbekannte Kennung bei einer Partie, aber gleiche Gruppe, gleiches Spiel, gleiche Sieger und gleiches Datum oder über Mitternacht der Vortag oder Folgetag: beide mit Uhrzeit höchstens 120 Minuten auseinander oder die spätere ohne Uhrzeit (E-90) | Zwei Personen haben dieselbe Partie unabhängig erfasst, eine trägt sie nach Mitternacht von Hand ein | „Beide behalten“ oder „Importierte überspringen“: Die Partie wird einer dieser Partien von mir zugeordnet; jede meiner Partien steht höchstens für eine Partie der Datei (E-87) *(präzisiert in 0.39)* |

Regeln:

1. Jeder Konflikt wird einzeln entschieden; eine Sammelentscheidung wird nicht angeboten.
2. Bei K3 für eine Gruppe ist eine Zuordnung nur zu einer Gruppe mit gleicher Mitgliederzahl möglich; die Spielbindung zählt nicht, wie bei Ergebnissen, deren Spiel nicht mehr zur Bindung passt (E-48). Anschließend wird jede importierte Person genau einem Mitglied der Zielgruppe zugeordnet. Jede importierte Person hat für die ganze Datei genau eine Zuordnung, und keine Person hier wird zwei importierten Personen zugeordnet; eine Person, deren Kennung es hier schon gibt, bleibt sie selbst. Über die Personen eines neu angelegten Tischs wird bei den übrigen Personen entschieden. Ein neu angelegter Tisch, dessen Personen ganz oder teilweise zugeordnet wurden, erhält eine neue Kennung, weil derselbe Tisch sonst auf zwei Geräten verschiedene Personen hätte; eine Datei mit einem Tisch, den es hier mit gleicher Kennung, aber anderen Personen gibt, wird vollständig abgelehnt (E-77). *(geändert in 0.37)*
3. Zuordnungen werden bei jedem Import manuell getroffen. Die App belegt keine Auswahl vor, weder aus früheren Importen noch aufgrund gleicher Namen, und speichert keine Zuordnungen. Datensätze mit gleichem Namen (Vergleich wie in 3.4) sind in der Auswahl markiert und stehen nach „Neu anlegen“ vorn (E-85). Bei K4 schlägt die App höchstens eine meiner Partien vor, und nur, wenn nichts dagegen spricht: noch frei, Punkte nicht verschieden, höchstens 60 Minuten auseinander oder ohne Uhrzeit am selben Tag; sind zwei gleich gut, schlägt sie keine vor; die Uhrzeit entscheidet nie, ob zwei Partien dieselben sind (E-87, E-90). Unterscheidet sich ein Tisch nur darin, was an ihm gespielt wird, ist die Wahl, die mehr Spiele zulässt, wie ein Vorschlag gezeichnet (gold gestrichelt, die andere mit normalem Rahmen); vorbelegt ist auch sie nicht. Ebenso ist in der Auswahl einer möglichen Dublette die am besten passende meiner Partien gold gestrichelt umrandet. Diese Hinweise verschieben nichts in der Karte; Bildschirmleser nennen den Grund („lässt mehr offen“, „passt am besten“). Bei K4 fragt jede Partie der Datei „Dieselbe Partie bei dir?“; meine Partien heißen „Deine von ‹Uhrzeit›“ und nennen, dass meine bleibt („deine bleibt“), die erste Wahl der Auswahl heißt „Nein · neue Partie“. Liegt meine Partie an einem anderen Tag, steht ihr Tag im Hinweis vorn und ist hervorgehoben wie „andere Punkte“, auch nach der Wahl. Catan-Farben erscheinen in der Karte als Münzen in der Farbe mit Anfangsbuchstaben, in „Vergleichen“ als Münzen mit Namen, auf beiden Seiten in derselben Reihenfolge. Eine fehlerhafte Zuordnung wird behoben, indem der Import rückgängig gemacht wird (Sicherungspunkt vor dem Import). *(ergänzt in 0.39)*
4. Ein Import fügt nur hinzu oder aktualisiert. Er löscht nie lokale Daten.
5. Wird der Import vor Abschluss abgebrochen, bleibt der Datenbestand unverändert.
6. Das Exportformat ist versioniert. Exporte älterer Formatversionen werden übernommen; Exporte neuerer Formatversionen werden mit dem Hinweis abgelehnt, die App zu aktualisieren. Eine fehlerhafte oder unvollständige Datei wird vollständig abgelehnt.
7. Der Archivstatus zählt beim Vergleich nicht zum Inhalt. Bei vorhandenen Datensätzen bleibt der lokale Archivstatus erhalten; neu angelegte Datensätze übernehmen den Status aus der Datei. Ebenso zählen die Farben der Personen eines Tischs (Tischfarbe, Catan-Farbe) nicht: Bei vorhandenen Tischen bleiben meine Farben, auch wenn eine andere Änderung des Tischs übernommen wird; neu angelegte Tische übernehmen die Farben der Datei (E-89). *(ergänzt in 0.39)*
8. Importierte Partien behalten ihre Kennung. Bei einem erneuten Import werden sie nach Anwendung der neu getroffenen Zuordnungen verglichen; bei gleicher Zuordnung ergibt sich K1, bei abweichender K2.
9. Würde eine Option eine Regel verletzen (z. B. ein schon vergebener Name, Partien, die nicht zu den Regeln eines Spiels passen, etwa Punkte bei einem Spiel ohne Punkte, oder die Zuordnung zweier importierter Personen zu derselben Person), wird sie deaktiviert und mit Begründung angezeigt. Mindestens eine zulässige Option („Meine behalten“ bzw. „Neu anlegen“) bleibt stets verfügbar. Ist der Name einer neu anzulegenden Person, Gruppe oder eines Spiels schon vergeben, verlangt „Neu anlegen“ einen anderen Namen (→ 3.4). Unterscheidet sich ein eigenes Spiel der Datei von meinem, wird je Einstellung (Name, Punkte) „Meine behalten“ oder „Importierte übernehmen“ gewählt; es gelten die Regeln von „Spiel bearbeiten“ (US-VW-07): „Keine Punkte“ ist gesperrt, solange Partien des Spiels hier oder aus der Datei Punkte hätten, und bei anderer Richtung folgen die Sieger den Punkten (E-81); die Frage nennt vorher, wie viele Ergebnisse neu bestimmt werden. Geänderte Spiele werden vor unbekannten Spielen gefragt, damit eine Zuordnung schon die gewählten Einstellungen kennt. Keine importierte Partie wird weggelassen (E-82). Ein unbekanntes Spiel, dessen Partien Punkte haben, lässt sich einem eigenen Spiel ohne Punkte zuordnen, wenn eine Rückfrage bestätigt, dass dieses ab jetzt Punkte in der Richtung der Datei zählt; meine Partien ohne Punkte behalten ihre Sieger (E-84). Eine meiner Partien, die schon für eine andere Partie der Datei gewählt ist, ist bei K4 gesperrt und nennt, für welche (E-87). Ist ein geändertes eigenes Spiel in Wahrheit ein anderes Spiel, wird es statt je Einstellung einem anderen eigenen Spiel zugeordnet oder neu angelegt; mein Spiel und meine Partien bleiben unverändert, von den Partien der Datei kommen nur die mit, die ich noch nicht habe (E-88). *(ergänzt in 0.11, geändert in 0.37, 0.38 und 0.39)*
10. Weichen die Einstellungen der Datei von meinen ab, fragt die App einmal, ob sie übernommen werden sollen; gleiche Einstellungen oder eine Datei ohne Einstellungen lösen keine Frage aus (E-105). Die Frage steht in „Das passiert“; vorausgewählt ist bei leeren Daten „Übernehmen“, sonst „Meine behalten“, und ein Rückgängigmachen des Imports lässt die Einstellungen (E-107). In einen leeren Datenbestand werden alle Datensätze ohne Rückfrage mit ihren Kennungen übernommen. Wird eine Vollsicherung vollständig in einen leeren Datenbestand übernommen, gilt sie als letzte Vollsicherung (mit dem Zeitpunkt der Datei, höchstens jetzt). Den Stand von Hinweisen und Erinnerungen übernimmt ein Import nie (E-79). *(ergänzt in 0.37, 0.50 und 0.51)*
11. Der Sicherungspunkt „Vor Import“ wird unmittelbar vor der Übernahme angelegt, nachdem alle Entscheidungen getroffen sind; er trägt den Namen der Datei. Ein abgebrochener Import erzeugt keinen Sicherungspunkt und erscheint nicht in der Liste der letzten Importe, ebenso ein Import, der nichts ändert (E-80). *(ergänzt in 0.37)*
12. Während einer laufenden Partie ist der Import gesperrt (→ 3.5).
13. Vor den Fragen wird gewählt, was importiert wird: alles oder ausgewählte Tische, Spiele und einzelne Partien der Datei. Benötigte Personen, Tische und Spiele kommen wie beim Teilexport automatisch mit; gefragt wird nur zum gewählten Teil (FA-EI-13, E-76). *(neu in 0.37)*
14. Importierte Datensätze behalten den Zeitpunkt ihrer Anlage und ihres Eintrags aus der Datei, höchstens jetzt; als zuletzt geändert gilt der Import. Importierte Partien zählen deshalb für „Zuletzt eingetragen“ (US-EI-02 AK-5) nach ihrem Eintrag auf dem anderen Gerät (E-78). *(neu in 0.37)*
15. Gefragt wird in Schritten: Spiele, Tische mit ihren Personen, übrige Personen, Partien. Ein Schritt erscheint erst, wenn die Schritte davor beantwortet sind, weil jede Antwort die späteren Fragen ändern kann. Wird eine frühere Antwort geändert, bleiben spätere Antworten nur, wenn ihre Frage gleich geblieben ist; sonst wird die Frage mit „Neu gefragt“ wieder gestellt. *(neu in 0.39)*
16. Vor der Übernahme zeigt „Das passiert“, was der Import mit den gegebenen Antworten anlegt, zuordnet und überspringt, und nennt zuerst, was sich an meinen eigenen Daten ändert (z. B. ein Spiel, das ab jetzt Punkte zählt). Neues ist grün, eine Änderung meiner Daten blau, nur was bleibt, ist grau. Erst „Importieren“ schreibt. Wer den Import mit Antworten verlässt, wird vorher gefragt (Regel 5). *(neu in 0.39)*

**Rückgängig:** Ein Import wird rückgängig gemacht, indem der vor ihm angelegte Sicherungspunkt wiederhergestellt wird. Möglich für die letzten 3 Importe. Alle Änderungen nach dem Import gehen dabei verloren; darauf wird vorher gewarnt.

### 3.10 Sicherungspunkte

| Auslöser | Anlass im Verlauf |
|---|---|
| Vor jedem Import | „Vor Import“ |
| Vor jeder Wiederherstellung eines Sicherungspunkts | „Vor Wiederherstellung“ |
| Vor jedem Löschen von Person, Gruppe, Spiel oder Ergebnis | „Vor Löschen“ |
| Vor dem Speichern eines bearbeiteten Ergebnisses, wenn sich etwas ändert *(neu in 0.34, E-71)*, und vor dem Umkehren der Wertung eines Spiels, wenn sich dabei ein Sieger ändert *(ergänzt in 0.38, E-81)* | „Vor Bearbeiten“ |
| Vor jedem Update, unmittelbar vor dem Wechsel auf die neue Version | „Vor Update“ |
| Beim ersten Start oder der ersten Rückkehr der App in den Vordergrund an einem Kalendertag, sofern sich seit dem letzten Sicherungspunkt etwas geändert hat | „Täglich“ |
| Manuell durch den Nutzer | „Manuell“ |

Aufbewahrt werden *(geändert in 0.33, E-68)*:

- die 10 neuesten Sicherungspunkte,
- von jedem der letzten 14 Kalendertage, den heutigen eingeschlossen, der älteste,
- von jeder der letzten 4 Wochen (Montag bis Sonntag), die laufende eingeschlossen, der älteste,
- immer die Sicherungspunkte der letzten 3 Importe.

Alle übrigen werden entfernt, sobald ein neuer entsteht; das sind höchstens 29. Der neu entstandene wird nie entfernt, auch wenn die Uhr des Geräts zurückgestellt wurde. Die Liste im Bereich „Sicherung“ nennt die Regel in einer Zeile. Sicherungspunkte liegen auf dem Gerät und schützen nicht vor Deinstallation, Gerätewechsel oder Defekt.

Sicherungspunkte umfassen Personen, Gruppen, eigene Spiele, Partien und Ergebnisse, aber keine Einstellungen und keine laufende Partie. Eine Wiederherstellung lässt die Einstellungen unverändert. Während einer laufenden Partie ist die Wiederherstellung gesperrt (→ 3.5). Die Liste der letzten 3 Importe (US-EI-06) liegt in einem eigenen Verlauf auf dem Gerät (E-86); rückgängig gemacht wird ein Import über seinen Sicherungspunkt „Vor Import“. *(geändert in 0.40)*

**Bestätigung nach Löschen und Ändern** *(neu in 0.45)*: Nach dem Löschen oder Ändern einer Person, Gruppe, eines eigenen Spiels oder eines Ergebnisses bestätigt eine kurze Meldung oben, was geschehen ist, etwa „Ergebnis gelöscht“, „Ergebnis geändert“ oder „„Spieleabend“ geändert“. Hat der Vorgang einen Sicherungspunkt angelegt („Vor Löschen“, „Vor Bearbeiten“), bietet die Meldung „Wiederherstellen“ an und öffnet genau diesen Sicherungspunkt; Archivieren und Wiederbeleben bieten „Rückgängig“. Ohne Änderung und beim Neuanlegen erscheint keine Meldung, denn das Neue steht sichtbar in der Liste. Jede Rückfrage vor dem Löschen nennt „Zurückholbar über Sicherungspunkt „Vor Löschen““.

### 3.11 Export-Erinnerung

Die Erinnerung erscheint, wenn seit der letzten Vollsicherung Daten geändert wurden **und** entweder die letzte Vollsicherung (bzw. die erste Datenanlage) mehr als 30 Tage zurückliegt oder seitdem mindestens 10 neue Ergebnisse erfasst wurden. Sie erscheint als kleines Banner „Backup fällig“ auf dem Startbildschirm; ein Tipp darauf öffnet ein Blatt mit „Backup speichern“ und „Später“ *(geändert in 0.42)*. „Später“ blendet sie für 7 Tage aus. Nur eine Vollsicherung setzt die Erinnerung zurück, Teilexporte nicht.

### 3.12 Updates

| Nr. | Ablauf |
|---|---|
| 1 | Die App prüft beim Start und bei der Rückkehr in den Vordergrund, ob eine neue Version verfügbar ist (nur mit Internetverbindung). Die neue Version wird im Hintergrund geladen, aber nicht aktiv. |
| 2 | Ist keine Partie in Vorbereitung, Generierung oder laufend und kein Notizblock offen, zeigt der Start oben den Hinweis „Neue Version“ mit dem Pfeil „›“, den man antippt; sonst lässt er sich nicht antippen und hat die zweite Zeile „Zum Aktualisieren Partie beenden“ bzw. „Zum Aktualisieren Notizblock beenden“. Angeboten wird nur eine Version, die das Datenformat der laufenden lesen kann (E-73). *(geändert in 0.35 und 0.36)* |
| 3 | Ein Tipp auf den Hinweis „Neue Version“ öffnet immer den Sicherungsdialog mit den Versionen, dem Datum der letzten Vollsicherung und der Anzahl der seitdem erfassten Ergebnisse bzw. dem Hinweis, dass es keine Änderungen gab. Optionen: „Mit Backup aktualisieren“, „Ohne Backup aktualisieren“, „Abbrechen“. Wird das Backup nicht erstellt, gibt es kein Update (E-74). *(geändert in 0.35 und 0.36)* |
| 4 | Vor dem Wechsel legt die App den Sicherungspunkt „Vor Update“ an. Anschließend wird die neue Version aktiv, und notwendige Datenmigrationen laufen beim ersten Start. Danach zeigt die App einmal „Was ist neu?“ und bestätigt darin die neue Version (US-UP-03); gibt es zu ihr keine Texte oder ist die Versionsnummer dieselbe geblieben (E-110), bestätigt sie eine kurze Meldung. *(ergänzt in 0.49, geändert in 0.52)* |
| 5 | Nur eine laufende Partie oder ein Notizblock hält das Update auf. Scheitert der Sicherungspunkt, kann man trotzdem aktualisieren; öffnet die neue Version die Daten nicht, startet die vorige wieder; stammen die Daten von einer neueren Version, startet die neueste (E-72). *(neu in 0.35)* |

Eine neue Version wird nie ohne diese Bestätigung aktiv, auch nicht nach einem vollständigen Neustart der App.

### 3.13 Installation und Speicherschutz

| Plattform | Nutzung im Browser-Tab | Installierte App |
|---|---|---|
| iOS und iPadOS | Nicht möglich. In Safari erscheint ausschließlich eine bebilderte Installationsanleitung („Teilen“ → „Zum Home-Bildschirm“), in anderen Browsern der Hinweis, die Seite in Safari zu öffnen. Sind im Tab schon Daten gespeichert, bieten beide zusätzlich „Backup speichern“ an, damit sie sich in die installierte App übernehmen lassen *(ergänzt in 0.30, geändert in 0.42)*. | Volle Nutzung |
| Android, Windows | Volle Nutzung mit wegklickbarem Installationshinweis; Browser-Tab und installierte App teilen dieselben Daten. | Volle Nutzung |

Die App fordert beim Start persistenten Speicher an. Der Status erscheint im Bereich „Sicherung“. Ist er nicht gewährt, erscheint eine deutliche Warnung mit möglichen Ursachen, etwa einer Browsereinstellung, die Websitedaten beim Schließen löscht.

---

## 4. User Stories

### 4.1 Spiele (SP)

#### US-SP-01 Spiel aus der Spielliste wählen · M *(geändert in 0.19)*
Als bedienende Person möchte ich zu Beginn das Spiel aus einer Liste aller Spiele wählen, damit mich die App zur passenden Generierung oder direkt zum Ergebnis führt.
Bezug: FA-SP-01, FA-AB-01, FA-ER-01

- **AK-1:** Gegeben die Startansicht und keine laufende Partie, wenn ich „Partie“ wähle, dann zeigt die App eine gemeinsame Spielliste mit allen aktiven Spielen, unterstützten (in Version 1 Catan) wie eigenen. *(geändert in 0.19)*
- **AK-2:** Gegeben die Spielliste, wenn ich ein eigenes Spiel wähle, dann öffnet sich direkt „Ergebnis eintragen“ mit diesem Spiel; wenn ich Catan wähle, dann fragt die App „Neue Partie“ (Hauptaktion) oder „Ergebnis eintragen“. *(geändert in 0.19)*
- **AK-3:** Gegeben eine Partie in Generierung oder laufend, wenn ich „Partie“ wähle, dann führt die App zu dieser Partie statt zur Spielliste. *(neu in 0.19)*

#### US-SP-02 Eigenes Spiel anlegen · M
Als Nutzer möchte ich eigene Spiele wie Uno anlegen, damit ich auch deren Ergebnisse erfassen kann.
Bezug: FA-SP-02, FA-SP-05, FA-SP-07

- **AK-1:** Gegeben die Seite „Spiele“, wenn ich „Neues Spiel“ wähle, auf der eigenen Seite „Neues Spiel“ einen Namen eingebe und „Spiel anlegen“ wähle, dann erscheint das Spiel unter „Spiele“ und in der Spielliste. *(geändert in 0.22)*
- **AK-2:** Gegeben ein Spiel mit gleichem Namen existiert bereits (ohne Beachtung der Groß- und Kleinschreibung, einschließlich Catan), wenn ich speichere, dann weist die App darauf hin und speichert nicht.
- **AK-3:** Gegeben ein eigenes Spiel, wenn ich dafür ein Ergebnis erfasse, dann gibt es keine Felder für Spielversion, Modus, Farben oder Spieldauer; Punktfelder nur, wenn das Spiel Punkte zählt (AK-4). *(geändert in 0.21)*
- **AK-4:** Gegeben ich lege ein eigenes Spiel an, dann wähle ich bei „Punkte“ zwischen „Keine“ (vorausgewählt), „Meiste Punkte gewinnen“ und „Wenigste Punkte gewinnen“. *(neu in 0.21, FA-SP-07)*

#### US-SP-03 Unterstützte und eigene Spiele unterscheiden · S
Als Nutzer möchte ich unterstützte und eigene Spiele klar unterscheiden können, damit ich weiß, wofür die App eine Generierung anbietet. *(geändert in 0.22)*
Bezug: FA-SP-03

- **AK-1:** Gegeben die Spielliste der Partie oder die Seite „Spiele“, dann stehen alle Spiele in einem gemeinsamen Raster; unterstützte Spiele erscheinen als Entwicklungskarte mit Bild, eigene als Spielkarte mit ihrem Anfangsbuchstaben, auf beiden Seiten gleich. *(geändert in 0.22, E-46; bis dahin getrennte Bereiche)*

#### US-SP-04 Spielversion und Modus wählen · M
Als bedienende Person möchte ich Spielversion und Modus festlegen, damit die Generierung den passenden Regeln folgt.
Bezug: FA-SP-04, FA-AB-02

- **AK-1:** Gegeben die Optionen einer Catan-Partie, dann kann ich zwischen „Basisspiel“ (vorausgewählt) und „Städte & Ritter“ wählen.
- **AK-2:** Gegeben die Optionen einer Catan-Partie, dann ist der Modus „Standard“ vorausgewählt und in Version 1 die einzige Option.

#### US-SP-05 Catan app-weit ausblenden („Ich hasse Catan!“) · M *(neu in 0.10)*
Als Nutzer, der kein Catan spielt, möchte ich alle Catan-Funktionen ausblenden, damit die App nur zeigt, was ich brauche: Ergebnisse und Statistik meiner Spiele.
Bezug: FA-SP-06, E-30

- **AK-1:** Gegeben die Einstellungen, dann gibt es den Schalter „Ich hasse Catan!“ mit dem Untertitel „Die Catan-Funktionen werden ausgeblendet.“; Standard ist aus.
- **AK-2:** Gegeben ich schalte ihn ein, dann erklärt eine Warnung, was ausgeblendet wird, und die Einstellung wird erst nach Bestätigung aktiv; Abbrechen lässt alles unverändert. Das Ausschalten wirkt ohne Rückfrage.
- **AK-3:** Gegeben die Einstellung ist an, dann erscheint Catan weder in der Spielliste (US-SP-01) noch in einer anderen Spielauswahl, mit der etwas Neues beginnt, oder der Spieleverwaltung; jedes Spiel der Spielliste führt damit direkt zu „Ergebnis eintragen“. Auswahlen über bisherige Ergebnisse (Statistikfilter, Teilexport) zeigen Catan, solange es Catan-Ergebnisse gibt (E-106). *(geändert in 0.19 und 0.51)*
- **AK-4:** Gegeben die Einstellung ist an, wenn ich eine Gruppe anlege oder bearbeite, dann ist „Catan ausschließen“ eingeschaltet und nicht änderbar und die Bindung „Nur Catan“ ausgegraut und nicht wählbar; neu angelegte Gruppen werden mit „Catan ausschließen“ gespeichert.
- **AK-5:** Gegeben die Einstellung ist an, dann erscheinen bestehende Gruppen ohne Catan-Farben und Gruppen mit der Bindung „Nur Catan“ ausgegraut; ihre bisherigen Ergebnisse bleiben erreichbar, neue Partien und Ergebnisse sind für sie nicht möglich.
- **AK-6:** Gegeben bisherige Catan-Ergebnisse, dann bleiben sie in Ergebnislisten und Statistik sichtbar; neue Catan-Ergebnisse kommen nicht hinzu. Catan-Ergebnisse aus einem Import sind keine neuen: Sie werden auch bei eingeschalteter Einstellung übernommen (E-103). *(ergänzt in 0.50)*
- **AK-7:** Gegeben ich schalte die Einstellung aus, dann ist alles wie zuvor: Die gespeicherten Einstellungen der Gruppen wurden nicht verändert. Gruppen, die währenddessen angelegt wurden, behalten „Catan ausschließen“ und können Catan über US-VW-02 AK-6 wieder zulassen.
- **AK-8:** Gegeben eine Catan-Partie läuft, auch während der Generierung, wenn ich „Ich hasse Catan!“ einschalten will, dann ist das gesperrt, und die App bietet „Partie beenden“ an (FA-AB-09, E-102); Ausschalten und andere Einstellungen sind nie gesperrt. *(neu in 0.50)*

### 4.2 Personen und Gruppen (PG)

#### US-PG-01 Person anlegen · M
Als Nutzer möchte ich Personen anlegen, damit ich sie Gruppen zuordnen kann.
Bezug: FA-PG-01

- **AK-1:** Gegeben die Personenverwaltung, wenn ich einen Namen eingebe und speichere, dann erscheint die Person in der Personenliste.
- **AK-2:** Gegeben ein leerer Name, wenn ich speichern will, dann ist das nicht möglich.
- **AK-3:** Gegeben eine Person mit gleichem Namen existiert bereits (auch archiviert), wenn ich den Namen eingebe, dann zeigt die App das sofort an und lässt das Speichern nicht zu (→ 3.4). *(geändert in 0.11)*

#### US-PG-02 Gruppe anlegen · M
Als Nutzer möchte ich Gruppen mit fester Zusammensetzung anlegen, damit Statistiken vergleichbar bleiben.
Bezug: FA-PG-02, FA-PG-03, FA-PG-04, FA-PG-09, FA-PG-10 → 3.4

- **AK-1:** Gegeben mindestens zwei Personen, wenn ich 2 bis 12 Mitglieder auswähle, eine Bindung (global oder genau ein Spiel) festlege und speichere, dann ist die Gruppe angelegt.
- **AK-2:** Gegeben ich lege eine Gruppe an, dann ist das Namensfeld leer und zeigt nur ein Beispiel („z. B. Freitagsrunde“); die App schlägt keinen Namen vor. Der Name ist Pflicht. *(geändert in 0.23: vorher ein Vorschlag aus den Vornamen der Mitglieder, der bei vielen Mitgliedern zu lang wurde; einen selbst gewählten Namen findet man immer wieder, Entscheidung des Product Owners 25.11.2026)*
- **AK-3:** Gegeben weniger als 2 oder mehr als 12 Mitglieder, wenn ich speichern will, dann ist das nicht möglich.
- **AK-4:** Gegeben mehr als 4 Mitglieder, dann ist die Bindung an Catan nicht wählbar und die App nennt den Grund.
- **AK-5:** Gegeben eine Person gehört bereits einer Gruppe an, wenn ich sie einer weiteren Gruppe hinzufüge, dann ist das zulässig.
- **AK-6:** Gegeben zwei ausgewählte Personen haben denselben Namen (ohne Beachtung von Groß- und Kleinschreibung), wenn ich speichern will, dann verhindert die App das und nennt die betroffenen Personen.
- **AK-7:** Gegeben ich lege eine globale Gruppe mit 2 bis 4 Mitgliedern an, dann kann ich Catan ausschließen; die Gruppe kann dann kein Catan spielen. Bei mehr als 4 Mitgliedern ist Catan ohnehin ausgeschlossen. *(neu in 0.8)*
- **AK-8:** Gegeben eine Gruppe mit gleichem Namen existiert bereits (auch archiviert), auch wenn es der vorgeschlagene Name ist, dann zeigt die App das sofort an und lässt das Speichern nicht zu (→ 3.4). *(neu in 0.11)*

#### US-PG-03 Farben einer Gruppe festlegen · M
Als Nutzer möchte ich jeder Person in einer Gruppe Farben zuweisen, damit sie auf dem Brett und in Statistiken erkennbar ist.
Bezug: FA-PG-05, FA-PG-07, FA-PG-08, FA-SP-05 → 3.3

- **AK-1:** Gegeben ich lege eine Gruppe an, dann sind die Farben automatisch der Reihe nach mit freien Farben belegt, ohne Übernahme aus anderen Gruppen.
- **AK-2:** Gegeben eine globale Gruppe mit 2 bis 4 Mitgliedern, die Catan nicht ausschließt, dann hat jede Person eine Gruppenfarbe und eine Catan-Farbe, und beide dürfen derselbe Farbton sein. *(präzisiert in 0.8)*
- **AK-3:** Gegeben eine an Catan gebundene Gruppe, dann hat jede Person nur eine Catan-Farbe, die zugleich als Gruppenfarbe dient.
- **AK-4:** Gegeben eine an ein eigenes Spiel gebundene Gruppe, eine globale Gruppe mit mehr als 4 Mitgliedern oder eine globale Gruppe, die Catan ausschließt, dann hat jede Person nur eine Gruppenfarbe. *(ergänzt in 0.8)*
- **AK-5:** Gegeben Person A hat Rot, wenn ich Person B Rot zuweise, dann erhält A die bisherige Farbe von B.

#### US-PG-04 Catan-Farbe für eine Partie abweichend wählen · S
Als bedienende Person möchte ich für eine einzelne Partie andere Farben vergeben, damit die App zu den heute tatsächlich genutzten Spielfiguren passt.
Bezug: FA-PG-06

- **AK-1:** Gegeben die Vorbereitung einer Catan-Partie, wenn ich die Catan-Farbe einer Person ändere, dann gilt sie nur für diese Partie und die Standardfarbe in der Gruppe bleibt unverändert.
- **AK-2:** Gegeben die gewählte Farbe ist in der Partie bereits belegt, dann tauschen die beiden Personen für diese Partie ihre Farben.

### 4.3 Verwaltung (VW)

#### US-VW-01 Person archivieren und löschen · S
Als Nutzer möchte ich Personen archivieren und löschen, damit meine Personenliste aktuell bleibt. *(geändert in 0.8: Umbenennen ist jetzt US-VW-06)*
Bezug: FA-VW-01, FA-VW-05

- **AK-1:** *(verschoben nach US-VW-06 AK-1 in 0.8)*
- **AK-2:** Gegeben eine Person ist Mitglied mindestens einer Gruppe (auch einer archivierten), wenn ich sie löschen will, dann verhindert die App das und nennt die betroffenen Gruppen.
- **AK-3:** Gegeben eine Person ohne Gruppenzugehörigkeit, wenn ich sie lösche und die Warnung bestätige, dann wird zuvor ein Sicherungspunkt angelegt und die Person entfernt.
- **AK-4:** Gegeben eine Person, wenn ich sie archiviere, dann erscheint sie nicht mehr in der Auswahl für neue Gruppen; bestehende Gruppen, Ergebnisse und Statistiken bleiben unverändert. Ich kann sie jederzeit reaktivieren.
- **AK-5:** *(verschoben nach US-VW-06 AK-2 in 0.8)*

#### US-VW-02 Gruppe bearbeiten · M
Als Nutzer möchte ich Name, Farben und Spielbindung einer Gruppe ändern können, damit sie zur Realität passt.
Bezug: FA-VW-02 → 3.3, 3.4

- **AK-1:** Gegeben eine Gruppe, dann kann ich Namen und Farben ändern; der Name muss eindeutig sein wie in US-PG-02 AK-8. *(ergänzt in 0.11)*
- **AK-2:** Gegeben eine Gruppe, dann bietet die App keine Möglichkeit, Mitglieder hinzuzufügen oder zu entfernen.
- **AK-3:** Gegeben ich ändere die Spielbindung, wenn die Mitgliederzahl zur neuen Bindung passt, dann wird die Änderung übernommen; andernfalls verhindert die App sie und nennt den Grund. Bestehende Ergebnisse bleiben am Tisch, auch wenn ihr Spiel nicht mehr zur Bindung passt. *(geändert in 0.22, E-48)*
- **AK-4:** Gegeben die neue Bindung erfordert zusätzliche Farben, dann werden diese gemäß 3.3 automatisch belegt und sind änderbar.
- **AK-5:** Gegeben die Gruppe ist an einer Partie in Generierung oder laufend beteiligt, dann ist die Änderung der Spielbindung gesperrt (→ 3.5); der Editor nennt den Grund bei der Spielbindung und bietet „Partie beenden“ an. *(ergänzt in 0.14)*
- **AK-6:** Gegeben eine globale Gruppe, wenn ich Catan ausschließe oder wieder zulasse, dann entfallen die Catan-Farben bzw. werden gemäß 3.3 automatisch belegt; für das Zulassen gilt AK-3. *(neu in 0.8)*
- **AK-7:** Gegeben die Einstellung „Ich hasse Catan!“ ist an, dann kann ich Catan nicht wieder zulassen und keine Bindung „Nur Catan“ wählen (→ US-SP-05). *(neu in 0.10)*

*Hinweis (0.8):* Die Story ist nach Wunsch des Product Owners von Should (I5) nach Must (I1) vorgezogen. Bis I2 gibt es keine Partien; AK-3 wird deshalb in I1 für die Mitgliederzahl nachgewiesen, AK-5 mit dem Ablauf einer Partie (I2). Seit 0.22 prüft AK-3 bestehende Partien nicht mehr (E-48).

#### US-VW-03 Gruppe archivieren, wiederbeleben und löschen · S
Als Nutzer möchte ich nicht mehr aktive Gruppen archivieren und bei Bedarf wiederbeleben oder endgültig löschen, damit die Übersicht aufgeräumt bleibt, ohne Statistik zu verlieren.
Bezug: FA-VW-03, FA-VW-05

- **AK-1:** Gegeben eine aktive Gruppe, wenn ich sie archiviere, dann erscheint sie nicht mehr in der Auswahl für neue Partien und Ergebnisse; ihre Partien und Statistik bleiben einsehbar, die Gruppe selbst über „Archiviert“ am Ende der Gruppenliste. *(geändert in 0.44)*
- **AK-2:** Gegeben eine archivierte Gruppe, wenn ich sie wiederbelebe, dann ist sie wieder normal nutzbar.
- **AK-3:** Gegeben eine aktive oder archivierte Gruppe, wenn ich „Löschen“ wähle, dann erscheint eine deutliche Warnung mit der Anzahl der betroffenen Partien.
- **AK-4:** Gegeben ich bestätige das Löschen, dann wird zuvor ein Sicherungspunkt angelegt, und die Gruppe wird mit allen ihren Partien entfernt; die Personen bleiben erhalten.
- **AK-5:** Gegeben die Gruppe ist an einer Partie in Generierung oder laufend beteiligt, dann sind Archivieren und Löschen gesperrt (→ 3.5).

#### US-VW-04 Eigenes Spiel archivieren und löschen · S
Als Nutzer möchte ich eigene Spiele archivieren und löschen können, damit die Spieleliste übersichtlich bleibt. *(geändert in 0.8: Umbenennen ist jetzt US-VW-07)*
Bezug: FA-VW-04, FA-VW-05, FA-AB-09

- **AK-1:** *(verschoben nach US-VW-07 AK-1 in 0.8)*
- **AK-2:** Gegeben ein eigenes Spiel ohne Ergebnisse, wenn ich es lösche und bestätige, dann wird zuvor ein Sicherungspunkt angelegt und das Spiel entfernt.
- **AK-3:** Gegeben ein eigenes Spiel mit Ergebnissen, wenn ich es löschen will, dann verhindert die App das und bietet stattdessen das Archivieren an.
- **AK-4:** Gegeben ein archiviertes Spiel, dann erscheint es nicht in der Auswahl für neue Ergebnisse oder Gruppen; bestehende Daten und Statistiken bleiben erhalten, und ich kann es reaktivieren.
- **AK-5:** Gegeben Catan, dann gibt es weder Archivieren noch Löschen (für Umbenennen siehe US-VW-07 AK-2). *(geändert in 0.8)*
- **AK-6:** Gegeben ein eigenes Spiel, an das mindestens eine Gruppe gebunden ist (auch eine archivierte), wenn ich es löschen will, dann verhindert die App das und nennt die Gruppen. Wenn ich es archiviere, nennt die Warnung vorher die gebundenen Gruppen, weil sie danach nichts Neues mehr spielen können (E-93). *(neu in 0.43)*
- **AK-7:** Gegeben ein Notizblock läuft für das Spiel, dann sind Archivieren und Löschen gesperrt (→ 3.5, E-94). *(neu in 0.43)*

#### US-VW-05 Personen und Gruppen im Überblick · M
Als Nutzer möchte ich sehen, wer in welcher Gruppe ist, und von dort zu Personen und Gruppen springen, damit ich Zusammensetzung und Farben jederzeit nachsehen kann.
Bezug: FA-VW-06

- **AK-1:** Gegeben die Personenliste, dann zeigt sie zu jeder Person die Namen ihrer Gruppen oder einen Hinweis, dass sie keiner Gruppe angehört.
- **AK-2:** Gegeben die Personenliste, wenn ich eine Person antippe, dann öffnet sich ihre Detailansicht mit Name und Gruppen.
- **AK-3:** Gegeben die Verwaltung, dann gibt es eine Gruppenliste. Wenn ich dort oder in der Detailansicht einer Person eine Gruppe antippe, dann öffnet sich die Detailansicht der Gruppe mit Name, Bindung (global oder Spiel), Mitgliedern und deren Farben (→ 3.3).
- **AK-4:** Gegeben die Detailansicht einer Gruppe, wenn ich ein Mitglied antippe, dann öffnet sich die Detailansicht dieser Person.
- **AK-5:** Gegeben eine Detailansicht, wenn ich „Zurück“ wähle (auch die Zurück-Taste unter Android), dann komme ich zur vorherigen Ansicht.

#### US-VW-06 Person umbenennen · M
Als Nutzer möchte ich Personen umbenennen, damit ich Tippfehler korrigieren kann. *(neu in 0.8, aus US-VW-01)*
Bezug: FA-VW-01, FA-PG-09

- **AK-1:** Gegeben eine Person, wenn ich sie umbenenne, dann erscheint der neue Name überall, auch in bestehenden Ergebnissen und Statistiken. *(bisher US-VW-01 AK-1; Ergebnisse und Statistiken werden mit I3 nachgewiesen)*
- **AK-2:** Gegeben der neue Name gleicht dem Namen einer anderen Person (auch archiviert), wenn ich ihn eingebe, dann zeigt die App das sofort an und lässt das Umbenennen nicht zu (→ 3.4). *(bisher US-VW-01 AK-5, geändert in 0.11)*

#### US-VW-07 Eigenes Spiel bearbeiten · M
Als Nutzer möchte ich eigene Spiele umbenennen und ihre Punkte einstellen, damit ich Tippfehler korrigieren und die Wertung anpassen kann. *(neu in 0.8, aus US-VW-04; erweitert in 0.21, bis dahin „Eigenes Spiel umbenennen“)*
Bezug: FA-VW-04, FA-SP-07

- **AK-1:** Gegeben ein eigenes Spiel, dann kann ich es umbenennen (eindeutiger Name wie in US-SP-02). *(bisher US-VW-04 AK-1)*
- **AK-2:** Gegeben Catan, dann gibt es kein Umbenennen. *(bisher Teil von US-VW-04 AK-5)*
- **AK-3:** Gegeben ein eigenes Spiel, dann kann ich die Einstellung „Punkte“ ändern (US-SP-02 AK-4). Haben Ergebnisse des Spiels Punkte, warnt die App vor dem Wechsel der Richtung, dass Sieger und Plätze dieser Ergebnisse neu bestimmt werden; nach Bestätigung wird gespeichert. *(neu in 0.21, geändert in 0.38)*
- **AK-4:** Gegeben ein Ergebnis des Spiels hat Punkte, dann ist „Keine“ nicht wählbar, und die App nennt den Grund. *(neu in 0.21)*
- **AK-5:** Gegeben ich kehre die Richtung um, dann folgen die Sieger jedes Ergebnisses mit vollständigen Punkten der neuen Richtung: Sind alle bisherigen Sieger unter den Besten, bleiben sie, sonst gewinnen alle mit der besten Punktzahl. Ändert sich dabei ein Sieger, wird vorher der Sicherungspunkt „Vor Bearbeiten“ angelegt; stelle ich die Richtung zurück, kommen die alten Sieger wieder, außer einer Wahl von Hand bei Gleichstand (E-81). *(neu in 0.38)*

#### US-VW-08 Letzte Partien · S *(neu in 0.25)*
Als Nutzer möchte ich alle Partien aller Tische in einer Liste sehen und durchsuchen, damit ich eine Partie finde, ohne zu wissen, an welchem Tisch sie war.
Bezug: FA-VW-07, FA-ER-08 → 3.7

- **AK-1:** Gegeben die Verwaltung, dann gibt es neben Personen, Tischen und Spielen die Karte „Letzte Partien“ mit der Anzahl aller Partien und darunter Spiel und Tag der letzten, etwa „Uno · heute“; ohne Partien „noch keine Partien“. Die Startansicht zeigt die Karte nicht.
- **AK-2:** Gegeben ich öffne die Karte, dann zeigt eine Liste alle Ergebnisse aller Tische, die neueste zuerst gemäß 3.7, mit einer Überschrift je Tag. Jede Zeile gleicht der Ergebnisliste eines Tisches (US-ER-04) und nennt zusätzlich den Tisch nach der Uhrzeit, etwa „19:30 · Spieleabend“.
- **AK-3:** Gegeben die Liste, wenn ich nach einem Text suche, dann bleiben die Partien, deren Spiel, Tisch oder eine beteiligte Person ihn enthält, wie bei den übrigen Suchen der App; ohne Treffer sagt die App das.
- **AK-4:** Gegeben ein Eintrag, wenn ich ihn öffne, dann sehe ich seine Detailansicht (US-ER-04 AK-2); „Zurück“ führt wieder zur Liste.
- **AK-5:** Gegeben es gibt noch kein Ergebnis, dann sagt die Liste das. Wird ein Ergebnis eingetragen, bearbeitet oder gelöscht, sind Liste und Karte sofort aktuell.

#### US-VW-09 Partien einer Person · S *(neu in 0.27)*
Als Nutzer möchte ich auf der Seite einer Person sehen, wie sie an ihren Tischen steht und welche Partien sie gespielt hat, damit ich ihre Spiele nachsehen kann, ohne jeden Tisch einzeln zu öffnen.
Bezug: FA-VW-08, FA-ER-08 → 3.7, FA-ST-03 → 3.8, E-61

- **AK-1:** Gegeben die Seite einer Person, dann hat sie die Reiter „Tische“ und „Ergebnisse“ und öffnet auf „Tische“ mit Karte, Zahlen, „Umbenennen“ und ihren Tischen (US-VW-05 AK-2, US-VW-06). Der Reiter steht in der Adresse; „Zurück“ aus einem Ergebnis führt in denselben Reiter.
- **AK-2:** Gegeben ein Tisch der Person mit Partien, dann nennt seine Zeile ihren Platz in der Rangliste nach Siegen und ihre Siege, etwa „Platz 2 · 12 Siege“, genau wie die Rangliste der Statistik dieses Tisches ohne Filter (US-ST-02, Folgekriterien nach 3.8); Platz 1 bis 3 in Gold, Silber und Bronze. *(geändert in 0.44: „Platz“ statt „Rang“)* Ohne Partien steht dort nichts. Zusammengerechnete Werte über mehrere Tische gibt es nicht (US-ST-01 AK-5, E-61).
- **AK-3:** Gegeben der Reiter „Ergebnisse“, dann zeigt er alle Partien der Person an allen ihren Tischen wie „Letzte Partien“ (US-VW-08 AK-2) und vorn in der Zeile ihr Ergebnis: „Sieg“, „Unentschieden“, wenn sie mit anderen gewonnen hat, sonst bei Partien mit Plätzen ihren Platz, etwa „Platz 2 · 19:30 · Spieleabend“.
- **AK-4:** Gegeben der Reiter „Ergebnisse“, dann kann ich die Partien wie in „Letzte Partien“ durchsuchen (US-VW-08 AK-3); ein Eintrag öffnet seine Detailansicht, „Zurück“ führt wieder zur Liste.
- **AK-5:** Gegeben die Person hat noch keine Partie, dann sagt die Liste das. Wird ein Ergebnis eingetragen, bearbeitet oder gelöscht, sind Liste und Rang sofort aktuell.

### 4.4 Ablauf einer Partie (AB)

#### US-AB-01 Partie vorbereiten · M
Als bedienende Person möchte ich Gruppe und Optionen festlegen, bevor die Generierung beginnt, damit sie zu unserem Abend passt.
Bezug: FA-AB-01, FA-AB-02, FA-PG-10 → 3.1, 3.4

- **AK-1:** Gegeben ich habe Catan gewählt, dann zeigt die App nur aktive Gruppen, die Catan spielen können (globale Gruppen mit 2 bis 4 Mitgliedern, die Catan nicht ausschließen, und an Catan gebundene Gruppen). *(präzisiert in 0.8)*
- **AK-2:** Gegeben ich habe eine Gruppe gewählt, dann zeigt die App alle Mitglieder als Beteiligte an; eine Abwahl einzelner Mitglieder ist nicht möglich.
- **AK-3:** Gegeben die Optionen, dann kann ich LS-01, LS-03 und LS-04 einzeln an- und abschalten (Standard: an). „Reihenfolge losen“ (LS-02) ist an; schalte ich es ab, wähle ich „Selbst festlegen“ (ich tippe die Personen der Reihe nach an, der letzte Platz ergibt sich; erneutes Antippen nimmt ab dieser Person zurück) oder „Ohne Platzierung“. Weiter geht es erst, wenn die selbst festgelegte Reihenfolge vollständig ist. *(geändert in 0.13, FA-LS-07)*
- **AK-4:** Gegeben die Optionen, dann kann ich die Startrohstoffe aktivieren (Standard: aus) und dabei die Anzahl von 1 bis 5 (Standard: 2) sowie „mit Zurücklegen“ (Standard) oder „ohne Zurücklegen“ einstellen.
- **AK-5:** Gegeben ich starte die Generierung, dann laufen die aktiven Phasen in der Reihenfolge aus 3.1 ab.

#### US-AB-02 Schritte einzeln bestätigen · M
Als bedienende Person möchte ich jeden Schritt selbst bestätigen, damit alle am Tisch jedes Ergebnis sehen und umsetzen können.
Bezug: FA-AB-03 → 3.1

- **AK-1:** Gegeben ein Schritt ist abgeschlossen, dann bleibt sein Ergebnis sichtbar, bis ich den Vorwärts-Knopf wähle; es gibt keinen automatischen Übergang. Der Knopf heißt „Losen“, wenn er lost (den angezeigten Schritt ohne Ergebnis oder den nächsten Schritt derselben Ansicht), „Weiter“, wenn er den neuesten Schritt bestätigt und ohne zu losen zur nächsten Ansicht führt, „Blättern“, solange spätere Schritte schon gelost sind (geht einen Schritt vor, ohne zu losen), und „Zur Übersicht“ auf dem letzten Schritt. *(geändert in 0.13 und 0.14)*
- **AK-2:** Gegeben die Platzierung, dann ist jedes Gebäude und jede Straße ein eigener Schritt mit eigener Animation und eigener Bestätigung.
- **AK-3:** Gegeben die Ansicht wechselt (jeder Losschritt, Beginn der Reihenfolge, Beginn der Platzierung mit leerem Brett, Startrohstoffe jeder Person), auch nach „Generierung starten“ und nach einer Wiederholung, dann zeigt die App den Schritt zuerst ohne Ergebnis, mit dem, was gelost wird; ohne Ergebnis ist „Wiederholen“ ausgegraut, steht aber an seinem Platz, damit sich nichts verschiebt. In Reihenfolge und Platzierung geht es danach in derselben Ansicht direkt mit „Losen“ weiter; das Band unter dem Brett nennt „Als Nächstes“ das nächste Stück. *(neu in 0.14, E-35)*

#### US-AB-03 Schritt wiederholen · M
Als bedienende Person möchte ich einen Schritt wiederholen können, damit Fehler oder Missverständnisse am Tisch korrigierbar sind.
Bezug: FA-AB-04 → 3.1

- **AK-1:** Gegeben ein abgeschlossener Schritt, wenn ich „Wiederholen“ wähle, dann erscheint eine Warnung; nach Bestätigung zeigt die App den Schritt ohne Ergebnis, und „Losen“ lost ihn neu. *(geändert in 0.14)*
- **AK-2:** Gegeben der Schritt hat abhängige Folgeschritte gemäß 3.1, dann nennt die Warnung, welche Schritte verworfen werden.
- **AK-3:** Gegeben ich wiederhole LS-01, LS-03, LS-04, eine Straße oder die Startrohstoffe einer Person, dann bleiben alle anderen Schritte unverändert.
- **AK-4:** Gegeben ich wiederhole Gebäude k, dann werden Straße k und alle späteren Gebäude und Straßen verworfen und anschließend Schritt für Schritt neu durchlaufen.
- **AK-5:** Gegeben ich wiederhole den Dreh von LS-02 für Platz k, dann bleiben die Plätze vor k, Platz k und alle späteren Plätze werden aus den übrigen Personen neu gelost, und eine bereits begonnene Platzierung wird verworfen. Bei Platz 1 ist das die ganze Reihenfolge. *(geändert in 0.14)*
- **AK-6:** Gegeben die Generierung ist abgeschlossen, dann kann ich in der Übersicht der laufenden Partie jeden Schritt auswählen und wiederholen.
- **AK-7:** Gegeben eine Wiederholung, dann wird sie nirgends protokolliert.
- **AK-8:** Gegeben ein Brett mit Gebäuden und Straßen (im Ablauf, im Rückblick oder in der Übersicht), wenn ich einen Stein antippe, dann folgt die Rückfrage zu genau diesem Stein, und er ist markiert, solange sie offen ist; bei einem Gebäude auch die Steine, die mit verworfen werden. *(neu in 0.15)*

#### US-AB-04 Laufende Partie einsehen · M
Als bedienende Person möchte ich das Ergebnis der Generierung während der Partie jederzeit einsehen, damit wir bei Unklarheiten nachschauen können.
Bezug: FA-AB-05

- **AK-1:** Gegeben die Generierung ist abgeschlossen, dann zeigt eine Übersicht das Brett mit allen Gebäuden und Straßen, die Ergebnisse von LS-01, LS-03 und LS-04, die Platzierungsreihenfolge mit Platznummern und ggf. die Startrohstoffe. *(geändert in 0.29, K-10)*
- **AK-2:** Gegeben eine Partie in Generierung oder laufend, wenn ich die Startansicht öffne, dann zeigt der Stapel „Partie“ in der Akzentfarbe Spiel und Tisch („Catan · ‹Tisch›“) wie die Zeile „Notizblock“ bei einem laufenden Notizblock, und ich gelange mit einem Tipp zurück zum aktuellen Schritt bzw. zur Übersicht. *(präzisiert in 0.14, geändert in 0.36: vorher ein Hinweis „‹Gruppe› spielt gerade“ oben, K-37)*
- **AK-3:** Gegeben die Generierung läuft und ich bin nicht auf der ersten Ansicht, wenn ich „Zurück“ wähle, dann zeigt die App die vorherige Ansicht mit ihren gespeicherten Ergebnissen und dem Hinweis „Rückblick“ mit „Zum aktuellen Schritt“; es wird nichts gelost. Eine Ansicht ist ein Losschritt, die ganze Reihenfolge, die ganze Platzierung oder die Startrohstoffe einer Person. *(neu in 0.13, FA-AB-10, geändert in 0.15)*
- **AK-4:** Gegeben der Rückblick oder die Wiederholung eines früheren Schritts, dann führt „Blättern“ genau eine Ansicht weiter bis zur neuesten; erst dort lost der Knopf wieder bzw. führt mit „Weiter“ zur nächsten Ansicht. *(neu in 0.13, ergänzt in 0.14, geändert in 0.15)*

#### US-AB-05 Laufende Partie übersteht einen Neustart · M
Als bedienende Person möchte ich, dass die laufende Partie erhalten bleibt, auch wenn die App geschlossen wird, damit nichts verloren geht.
Bezug: FA-AB-07 → 3.5

- **AK-1:** Gegeben eine Partie in Generierung oder laufend, wenn die App geschlossen und neu gestartet wird, dann öffnet sie exakt denselben Stand einschließlich des aktuellen Schritts.
- **AK-2:** Gegeben eine laufende Partie, wenn ich eine neue Partie starten will, dann fragt die App, ob die laufende ohne Ergebnis beendet werden soll („Neu beginnen“), oder kehrt auf Wunsch zu ihr zurück („Zur Partie“, Standard). *(präzisiert in 0.14)*
- **AK-3:** Gegeben die App wird während der Animation eines Schritts beendet, wenn sie neu startet, dann wird die Animation mit demselben Ergebnis erneut abgespielt, und der Schritt wartet auf Bestätigung; eine schon abgeschlossene Animation läuft nicht noch einmal ab. *(ergänzt in 0.14)*

#### US-AB-06 Partie beenden · M
Als bedienende Person möchte ich eine Partie mit oder ohne Ergebnis beenden, damit die App für die nächste Partie bereit ist.
Bezug: FA-AB-06, FA-AB-08 → 3.5

- **AK-1:** Gegeben die Übersicht der laufenden Partie, dann gibt es „Ergebnis eintragen“ und „Partie beenden ohne Ergebnis“.
- **AK-2:** Gegeben ich wähle „Ergebnis eintragen“, dann ist das Formular mit Spiel, Gruppe, Spielversion, Modus, den Catan-Farben der Partie, Datum und Uhrzeit des Beginns sowie der gemessenen Spieldauer vorbelegt (US-AB-07); nach dem Speichern ist die Partie beendet. *(ergänzt in 0.19)*
- **AK-3:** Gegeben die Generierung läuft oder ist abgeschlossen, wenn ich „Partie beenden ohne Ergebnis“ wähle und bestätige, dann wird die Generierung verworfen und nichts gespeichert.
- **AK-4:** Gegeben eine Partie ist beendet, dann ist ihre Generierung nicht mehr abrufbar.

#### US-AB-07 Spieldauer messen · S *(neu in 0.19)*
Als bedienende Person möchte ich, dass die App die Dauer einer Partie misst, damit wir sie nicht selbst stoppen müssen.
Bezug: FA-AB-11, FA-ER-10, E-43 → 3.5

- **AK-1:** Gegeben die Generierung ist abgeschlossen, dann beginnt ein Timer, und die Übersicht der laufenden Partie zeigt die bisherige Dauer in Stunden und Minuten, die Sekunden klein daneben. *(ergänzt in 0.22)*
- **AK-2:** Gegeben der Timer läuft, dann kann ich ihn anhalten und wieder fortsetzen; angehaltene Zeit zählt nicht mit.
- **AK-3:** Gegeben die App wird geschlossen und neu gestartet, dann zeigt der Timer die seit dem Beginn vergangene Zeit ohne die angehaltene; ein angehaltener Timer bleibt angehalten.
- **AK-4:** Gegeben ich trage aus der Partie ein Ergebnis ein, dann sind Spieldauer (auf ganze Minuten gerundet, mindestens 1) und Beginn übernommen und im Formular änderbar.
- **AK-5:** Gegeben ich wiederhole nach Abschluss der Generierung einen Schritt (US-AB-03 AK-6), dann läuft der Timer weiter und beginnt nicht neu; eine falsche Dauer korrigiere ich im Formular. *(neu in 0.20)*
- **AK-6:** Gegeben die Übersicht der laufenden Partie, wenn ich die Spieldauer antippe, dann zeigt ein Blatt die laufende Dauer und den Verlauf der Partie von oben: Beginn, gespielte Strecken, jede Pause mit Anfang, Ende und Dauer, jetzt. Ich kann den Beginn und die Uhrzeiten jeder Pause ändern, eine Pause löschen und in einer gespielten Strecke eine Pause in Minuten nachtragen (5, 15, 30 oder frei eingegeben, höchstens so lang wie die Strecke); sie liegt in der Mitte der Strecke. Eine Uhrzeit, durch die sich Pausen überschneiden, eine Pause vor dem Beginn liegt oder vor ihrem Anfang endet, wird nicht übernommen, und die App nennt den Grund. Anhalten und Fortsetzen wirken sofort. *(neu in 0.22, nach der Abnahme neu gefasst)*
- **AK-7:** Gegeben ich habe im Blatt den Beginn oder Pausen geändert, dann speichert erst „Fertig“; schließe ich es anders (nach unten ziehen, daneben tippen, zurück), fragt die App, ob die Änderungen übernommen oder verworfen werden. *(neu in 0.22)*

### 4.5 Losschritte (LS)

#### US-LS-01 Person losen (wiederverwendbarer Baustein) · M
Als Spielende möchten wir, dass Personen fair gelost werden, damit niemand bevorzugt wird.
Bezug: FA-LS-05, FA-LS-06, NFA-ZF-01, NFA-ZF-02

- **AK-1:** Gegeben eine Menge von n Personen, wenn eine Person gelost wird, dann hat jede Person die Wahrscheinlichkeit 1/n (Nachweis durch automatisierte Tests, siehe Kapitel 5).
- **AK-2:** Gegeben der Baustein, dann ist er ohne Abhängigkeit von Catan nutzbar (Nachweis durch automatisierte Tests mit beliebigen Personenmengen).
- **AK-3:** Gegeben LS-01, LS-03 und LS-04, dann sind die Ziehungen unabhängig; dieselbe Person kann mehrfach gelost werden.

#### US-LS-02 Landschaften, Häfen und Zahlenchips verlosen · M
Als bedienende Person möchte ich losen lassen, wer welchen Teil des Bretts aufbaut, damit der Aufbau fair verteilt ist.
Bezug: FA-LS-01, FA-LS-03, FA-LS-04 → 3.1

- **AK-1:** Gegeben die Losschritte sind aktiv, dann werden sie in der Reihenfolge LS-01, LS-03, LS-04 als je ein Schritt ausgeführt.
- **AK-2:** Gegeben ein Ergebnis, dann wird es als klarer Satz angezeigt, z. B. „Anna legt die Landschaftsfelder aus.“
- **AK-3:** Gegeben ein Losschritt ist deaktiviert, dann wird er übersprungen und nicht angezeigt.

#### US-LS-03 Platzierungsreihenfolge losen · M
Als Spielende möchten wir eine zufällige Platzierungsreihenfolge, damit niemand dauerhaft den Vorteil des ersten Zugs hat.
Bezug: FA-LS-02 → 3.1

- **AK-1:** Gegeben die Reihenfolge wird gelost, dann wird LS-02 nach LS-04 ausgeführt. *(geändert in 0.13)*
- **AK-2:** Gegeben n Personen, dann wird die Reihenfolge in n−1 Drehs aus den jeweils verbleibenden Personen gelost; der letzte Platz ergibt sich automatisch.
- **AK-3:** Gegeben die Reihenfolge wird gelost, dann zeigt die Karte von Platz 1 „Start“ statt „Platz 1“; die Person auf Platz 1 beginnt auch das Spiel (FA-LS-02). Bei einer selbst festgelegten Reihenfolge genügt die Platznummer 1. *(ergänzt in 0.13, geändert in 0.29, K-10)*
- **AK-4:** Gegeben n Personen, dann ist jede der n! Reihenfolgen gleich wahrscheinlich (Nachweis durch automatisierte Tests).

### 4.6 Platzierung (PL)

#### US-PL-01 Brett darstellen · M
Als bedienende Person möchte ich ein Brett sehen, das wie unser physisches Brett ausgerichtet ist, damit ich Positionen direkt übertragen kann.
Bezug: FA-PL-07, FA-PL-08, NFA-GB-06, NFA-PL-04

- **AK-1:** Gegeben die Platzierung, dann zeigt die App 19 Felder mit nach oben zeigender Spitze in Reihen zu 3, 4, 5, 4 und 3 Feldern; der Umriss ist oben und unten gerade und links und rechts spitz.
- **AK-2:** Gegeben die Darstellung, dann tragen die Felder keine Landschaften oder Zahlen und es werden keine Original-Grafiken des Spiels verwendet.
- **AK-3:** Gegeben Hochformat auf einem Smartphone oder Hoch- oder Querformat auf einem Tablet, dann ist das Brett vollständig sichtbar und behält seine Ausrichtung. *(geändert in 0.9, E-29)*

#### US-PL-02 Gebäude zufällig platzieren · M
Als Spielende möchten wir, dass die App unsere Startgebäude regelkonform und fair platziert, damit niemand die besten Plätze wählen kann.
Bezug: FA-PL-01 bis FA-PL-04, Anforderungsdokumentation Kapitel 6.2 und 6.4 → 3.2

- **AK-1:** Gegeben die Platzierungsreihenfolge P1 … Pn, dann wird in der Reihenfolge P1 … Pn, Pn … P1 platziert.
- **AK-2:** Gegeben das Basisspiel, dann erhält jede Person zwei Siedlungen; gegeben Städte & Ritter, dann erhält jede Person in der Vorwärtsrunde eine Siedlung und in der Rückwärtsrunde eine Stadt.
- **AK-3:** Gegeben ein neues Gebäude, dann steht es auf einer Inlandkreuzung, die an keine Kreuzung mit bestehendem Gebäude angrenzt, und jede solche Kreuzung hatte bei dieser Ziehung innerhalb des Durchlaufs dieselbe Wahrscheinlichkeit; bei 4 Personen verschiebt das verdeckte Neulosen die gezeigte Ziehung geringfügig (3.2, Anforderungsdokumentation 6.2.6). *(präzisiert in 0.47)*
- **AK-4:** Gegeben 4 Personen, dann werden immer alle 8 Gebäude regelkonform gesetzt, ohne dass ein bereits angezeigtes Gebäude zurückgenommen oder eine Sackgasse sichtbar wird.

#### US-PL-03 Straßen zufällig platzieren · M
Als Spielende möchten wir, dass auch die Straßen zufällig gesetzt werden, damit der gesamte Startaufbau fair ist.
Bezug: FA-PL-01, Anforderungsdokumentation Kapitel 6.3

- **AK-1:** Gegeben ein soeben gesetztes Gebäude, dann folgt als eigener Schritt eine Straße an einer der an dieses Gebäude angrenzenden Kanten, jede mit gleicher Wahrscheinlichkeit.
- **AK-2:** Gegeben eine Straße, dann gelten keine weiteren Einschränkungen gemäß 6.3; sie darf an Straßen und Gebäude anderer Personen angrenzen.

#### US-PL-04 Gebäude und Straßen erkennbar darstellen · M
Als Spielende möchten wir Gebäude und Straßen auf einen Blick zuordnen können, damit der Aufbau am Tisch schnell geht.
Bezug: FA-PL-05, FA-PL-06

- **AK-1:** Gegeben ein Gebäude oder eine Straße, dann wird es in der Catan-Farbe der jeweiligen Person für diese Partie dargestellt.
- **AK-2:** Gegeben eine Siedlung und eine Stadt, dann unterscheiden sie sich durch ihre Form, nicht nur durch Größe oder Farbe.
- **AK-3:** Gegeben die Farbe Weiß auf dem dunklen Hintergrund, dann bleiben Gebäude und Straßen durch eine Kontur klar erkennbar.

#### US-PL-05 Platzierung überspringen · C
Als bedienende Person möchte ich die Platzierung ausnahmsweise überspringen können, damit wir die App auch nutzen können, wenn wir einmal selbst wählen wollen.
Bezug: FA-PL-09

- **AK-1:** Gegeben der Beginn der Platzierung nach einer gelosten Reihenfolge *(ergänzt in 0.13)*, dann gibt es einen kleinen, unauffälligen Button „Platzierung überspringen“.
- **AK-2:** Gegeben ich bestätige das Überspringen, dann geht es mit den Startrohstoffen (falls aktiv) oder mit dem Abschluss weiter; die Übersicht zeigt die Reihenfolge mit Platznummern, aber keine Gebäude. *(geändert in 0.29, K-10)*
- **AK-3:** Gegeben „Ohne Platzierung“, dann entfällt die Platzierung von Anfang an; die Übersicht zeigt die Sitzreihenfolge ohne Startperson und keine Gebäude. *(neu in 0.13, FA-LS-07)*

### 4.7 Startrohstoffe (SR)

#### US-SR-01 Startrohstoffe ziehen · S
Als Spielende möchten wir auf Wunsch zufällige Startrohstoffe erhalten, damit der Spielbeginn abwechslungsreicher wird.
Bezug: FA-SR-01 bis FA-SR-05

- **AK-1:** Gegeben die Option ist aktiv, dann werden die Startrohstoffe nach der Platzierung (bzw. nach LS-02, falls die Platzierung übersprungen wurde) gezogen, je Person ein Schritt in Platzierungsreihenfolge; ohne Reihenfolge („Ohne Platzierung“) in der Sitzreihenfolge der Gruppe. *(ergänzt in 0.13)*
- **AK-2:** Gegeben die eingestellte Anzahl k, dann erhält jede Person genau k Rohstoffe aus Holz, Lehm, Wolle, Getreide und Erz.
- **AK-3:** Gegeben „mit Zurücklegen“, dann ist jede Ziehung gleichverteilt über alle fünf Rohstoffe und Doppelungen sind möglich.
- **AK-4:** Gegeben „ohne Zurücklegen“, dann erhält jede Person nur unterschiedliche Rohstoffe, und jede Ziehung ist gleichverteilt über die für diese Person noch verbleibenden.
- **AK-5:** Gegeben ein Ergebnis, dann werden die Rohstoffe mit eigenem Symbol und Namen angezeigt.
- **AK-6:** Gegeben die Rohstoffe einer Person sind gezogen, dann liegen sie verdeckt; ich decke sie einzeln durch Antippen oder alle mit „Alle umdrehen“ auf, erst danach führt der Knopf mit „Weiter“ fort. Aufgedeckte Karten bleiben aufgedeckt, auch nach einem Neustart. *(neu in 0.14, FA-SR-05)*

### 4.8 Inszenierung (IN)

#### US-IN-01 Karten ziehen · S *(bis 0.13 „Glücksrad“)*
Als Spielende möchten wir das Losen als Ziehen von Karten erleben, damit der Aufbau spannend und nachvollziehbar wird.
Bezug: FA-IN-02

- **AK-1:** Gegeben ein Losschritt oder die Reihenfolge, dann liegen vor dem Losen die Karten aller zur Wahl stehenden Personen offen, mit Name und Farbe. *(geändert in 0.14)*
- **AK-2:** Gegeben die Ziehung, dann werden die Karten gemischt, und die Karte der gelosten Person wird sichtbar aufgedeckt; die Animation bestimmt oder verändert das Ergebnis nicht. *(geändert in 0.14)*
- **AK-3:** Gegeben die Reihenfolge, dann mischt das erste „Losen“ einmal, legt alle Karten verdeckt auf die Plätze und deckt Platz 1 auf; jedes weitere „Losen“ deckt den nächsten Platz auf, der letzte deckt sich von selbst auf. Gelost und gespeichert wird weiterhin Platz für Platz. *(neu in 0.14, E-36)*

#### US-IN-02 Aufblinken bei der Platzierung · S
Als Spielende möchten wir sehen, wie mögliche Positionen aufblinken, bevor eine festgelegt wird, damit die Platzierung spannend und nachvollziehbar wirkt.
Bezug: FA-IN-01, FA-IN-08 *(ergänzt in 0.16)*

- **AK-1:** Gegeben die Platzierung eines Gebäudes, dann blinken vor der Festlegung mehrere gültige Kreuzungen auf, bevor die geloste hervorgehoben wird.
- **AK-2:** Gegeben die Animation, dann blinken nur gültige Kreuzungen bzw. die an das Gebäude angrenzenden Kanten auf.
- **AK-3:** Gegeben die Animation, dann entsteht sie ohne Kenntnis des Ergebnisses: Start, Reihenfolge und Länge sind zufällig, jeder noch leuchtende Platz ist bis zur Landung gleich wahrscheinlich das Ergebnis, erst die Landung zeigt es. *(neu in 0.16, E-39)* Ausnahme bei 4 Personen: Die leuchtenden Plätze sind wegen des verdeckten Neulosens nicht ganz gleich wahrscheinlich, und im seltenen Stand aus Anforderungsdokumentation 6.2.6 leuchtet einer, der nicht gelost werden kann (E-95). *(ergänzt in 0.47)*
- **AK-4:** Gegeben ein Stein ist gelost, dann springt ein Licht in der Farbe der Person über die gültigen Plätze, wird langsamer und landet auf dem Ergebnis; danach wird der Stein von oben gesetzt, und ein Lichtring läuft nach außen (Referenz `docs/design/d2-staging-final-preview.html`). *(neu in 0.16)*
- **AK-5:** Gegeben die Platzierung, dann gibt es oben rechts einen Schalter „Spannungsmodus“; eingeschaltet gilt er ab dem nächsten Stein für alle folgenden, bis ich ihn ausschalte. Bei jeder neuen Partie und nach einem Neustart der App ist er aus. *(neu in 0.16, FA-IN-08)*
- **AK-6:** Gegeben der Spannungsmodus und ein Gebäude, dann wird das Brett dunkler, alle gültigen Kreuzungen leuchten und erlöschen in zufälliger Reihenfolge, bis zwei bleiben; der Gegner ist rein zufällig. Dann hält die Darstellung mit „Zwei übrig“ an, und erst der Knopf „Duell“ startet das Duell, in dem der Stein zwischen beiden springt und auf dem Ergebnis landet. *(neu in 0.16, FA-IN-08)*
- **AK-7:** Gegeben der Spannungsmodus und eine Straße, dann wird das Brett dunkler, die freien Kanten leuchten und erlöschen nacheinander, ohne Duell und ohne Halt; das Haus an der Straße bleibt hell darüber. *(neu in 0.16, FA-IN-08)*

#### US-IN-03 Soundeffekte und Tonschalter · S *(nach Version 1 verschoben in 0.16, E-38)*
Als bedienende Person möchte ich dezente Soundeffekte, die ich abschalten kann, damit die Stimmung passt, ohne zu stören.
Bezug: FA-IN-03, FA-IN-04, FA-IN-05

Nicht Teil von Version 1 (Anforderungsdokumentation E-38, PP-20). AK-3 (keine Vibration, FA-IN-04) gilt in Version 1 weiter.

- **AK-1:** Gegeben der Ton ist an, dann begleiten dezente Soundeffekte das Ziehen der Karten, Aufblinken und Festlegung.
- **AK-2:** Gegeben die Einstellungen, dann gibt es einen Tonschalter (Standard: an); ist er aus, erklingt kein Ton. Die Einstellung bleibt gespeichert.
- **AK-3:** Gegeben die gesamte App, dann wird keine Vibration ausgelöst.
- **AK-4:** Gegeben das Gerät ist stummgeschaltet, dann erklingt kein Ton, soweit die Plattform das erlaubt; gegeben eine andere App spielt Musik, dann wird diese durch die Soundeffekte nicht unterbrochen.

#### US-IN-04 Animation überspringen · S
Als bedienende Person möchte ich eine Animation gezielt überspringen können, damit es bei Bedarf schneller geht, ohne versehentlich etwas zu überspringen.
Bezug: FA-IN-06

- **AK-1:** Gegeben eine laufende Animation, dann steht an der Stelle von „Wiederholen“ ein gleich großer, klar beschrifteter Button „Überspringen“ mit eigenem Symbol, vorgelesen als „Animation überspringen“; er erscheint sofort mit der Animation, danach steht dort wieder „Wiederholen“. *(geändert in 0.17)*
- **AK-2:** Gegeben ich nutze ihn, dann erscheint sofort das Ergebnis, und der Schritt muss weiterhin bestätigt werden.
- **AK-3:** Gegeben ein Tippen außerhalb dieses Buttons, dann beeinflusst es die Animation nicht.
- **AK-4:** Gegeben die Einstellungen, dann gibt es keine Einstellung für das Animationstempo.

### 4.9 Ergebnisse (ER)

#### US-ER-01 Ergebnis erfassen · M
Als Nutzer möchte ich jederzeit ein Ergebnis eintragen können, auch ohne Generierung, damit alle Partien in die Statistik eingehen.
Bezug: FA-ER-01, FA-ER-02, FA-ER-03, FA-ER-07, FA-ER-10 → 3.4, 3.6

- **AK-1:** Gegeben die Spielliste (US-SP-01) oder eine Gruppe, wenn ich „Ergebnis eintragen“ wähle bzw. in der Spielliste ein eigenes Spiel, dann öffnet sich das Formular, ohne dass eine Generierung nötig ist. Aus der Spielliste steht das Spiel fest, danach folgt die Gruppe; von einer Gruppe aus steht die Gruppe fest, danach folgt das Spiel. *(geändert in 0.19)*
- **AK-2:** Gegeben das Formular, dann sind Datum (Standard: heute), Gruppe, Spiel und Sieger Pflicht, bei Catan zusätzlich die Spielversion.
- **AK-3:** Gegeben das Feld Uhrzeit, dann ist es optional, und „Jetzt“ setzt die aktuelle Uhrzeit.
- **AK-4:** Gegeben ein anderes Spiel als Catan und ich wähle mehrere Sieger, dann wird das Ergebnis als Unentschieden zwischen diesen Personen gespeichert; alle Beteiligten können gleichzeitig Sieger sein. Bei Catan ist genau ein Sieger wählbar. *(geändert in 0.19, E-42)*
- **AK-5:** Gegeben ein feststehendes Spiel, dann stehen nur damit verträgliche, aktive Gruppen zur Wahl; gegeben eine feststehende Gruppe, dann stehen nur mit ihr verträgliche, aktive Spiele zur Wahl. Die Mitglieder der Gruppe sind die Beteiligten (E-41). *(geändert in 0.19)*
- **AK-6:** Gegeben Catan, dann ist der Modus optional und mit „Standard“ vorbelegt; Notizen sind bei allen Spielen optional.
- **AK-7:** Gegeben Catan, dann kann ich optional die Spieldauer in Stunden und Minuten eintragen, zusammen mindestens 1 Minute; bei anderen Spielen gibt es kein Feld für die Spieldauer. *(neu in 0.19, E-43, geändert in 0.22)*
- **AK-8:** Gegeben das Formular, dann lässt sich kein Datum in der Zukunft wählen, Punkte sind auf 99 999 im Betrag und Notizen auf 1000 Zeichen begrenzt; bei einer Spieldauer über 8 Stunden weist die App vor dem Speichern darauf hin, nach Bestätigung wird gespeichert. *(neu in 0.22)*

#### US-ER-02 Punkte erfassen · S *(neu gefasst in 0.21, bis dahin „Siegpunkte erfassen“)*
Als Nutzer möchte ich bei Catan die Siegpunkte und bei eigenen Spielen mit Punkten die Punkte aller Beteiligten erfassen, damit Plätze und Durchschnittswerte möglich werden.
Bezug: FA-ER-03, FA-ER-06, FA-ER-11, FA-SP-07 → 3.6

- **AK-1:** Gegeben ein Spiel ohne Punkte (ein eigenes Spiel mit der Einstellung „Keine“), dann gibt es keine Punktfelder. *(geändert in 0.21)*
- **AK-2:** Gegeben Punkte sind nur für einen Teil der Beteiligten eingetragen, wenn ich speichern will, dann ist das erst möglich, wenn alle oder keine Felder ausgefüllt sind.
- **AK-3:** Gegeben eine Eingabe, dann sind nur ganze Zahlen zulässig, bei Catan ab 0, bei eigenen Spielen auch negative. *(geändert in 0.21)*
- **AK-4:** *entfällt seit 0.22 (E-47): Der Sieger ergibt sich aus den Punkten, deshalb gibt es keinen Sieger ohne beste Punktzahl mehr, vor dem gewarnt werden müsste.*
- **AK-5:** Gegeben Punkte sind erfasst, dann zeigen Formular und Detailansicht die daraus berechneten Plätze nach 3.6 (z. B. 1, 2, 2, 4), bei „Wenigste Punkte gewinnen“ mit der niedrigsten Punktzahl vorn. *(neu in 0.19, E-42, ergänzt in 0.21)*
- **AK-6:** Gegeben alle Punkte sind eingetragen, dann sind die Personen mit der besten Punktzahl die Sieger; nur bei Gleichstand an der Spitze wähle ich unter ihnen (bei eigenen Spielen zunächst alle als Unentschieden, bei Catan genau eine Person). Bei einem eigenen Spiel mit Punkten sind die Punkte aller Beteiligten Pflicht, solange ich nicht auf „Sieger oder Rangfolge“ schalte. *(neu in 0.21, geändert in 0.22, E-47)*

#### US-ER-03 Catan-Farben im Ergebnis · C
Als Nutzer möchte ich sehen, wer in einer Partie welche Farbe hatte, damit ich mich an die Partie erinnern kann.
Bezug: FA-ER-09

- **AK-1:** Gegeben ein Catan-Ergebnis, dann sind die Catan-Farben aus der Partie bzw. die Standardfarben vorbelegt und änderbar (mit Tausch bei Konflikt).
- **AK-2:** Gegeben die Detailansicht eines Ergebnisses, dann werden die Farben angezeigt; in die Statistik gehen sie nicht ein.

#### US-ER-04 Ergebnisse einer Gruppe ansehen · M
Als Nutzer möchte ich alle Ergebnisse einer Gruppe chronologisch sehen, damit ich die Historie nachvollziehen kann.
Bezug: FA-ER-08, FA-ER-13 → 3.7, 3.8

- **AK-1:** Gegeben eine Gruppe, dann zeigt eine Liste alle Ergebnisse mit Datum, ggf. Uhrzeit, Spiel und Sieger bzw. Unentschieden, neueste zuerst gemäß 3.7.
- **AK-2:** Gegeben ein Eintrag, wenn ich ihn öffne, dann sehe ich alle erfassten Daten.
- **AK-3:** Gegeben ein Filter nach Spiel, Spielversion oder Zeitraum (US-ST-03), dann zeigt die Liste nur die passenden Ergebnisse; der Filter steht über der Liste wie in der Statistik und bleibt beim Wechsel zwischen Liste und Statistik stehen, auch beim Weg über „Am Tisch“ und zurück aus einem geöffneten Ergebnis. Gibt es im Zeitraum kein Ergebnis, erscheint derselbe Hinweis wie in der Statistik (US-ST-03 AK-6). *(neu in 0.41, E-92)*

#### US-ER-05 Ergebnis bearbeiten und löschen · M
Als Nutzer möchte ich Ergebnisse korrigieren oder löschen, damit Fehler die Statistik nicht verfälschen.
Bezug: FA-ER-04

- **AK-1:** Gegeben ich habe ein Ergebnis bearbeitet, wenn ich speichere, dann erscheint vorher eine ausdrückliche Warnung, dass dies die Statistik verändert.
- **AK-2:** Gegeben ich lösche ein Ergebnis und bestätige die Warnung, dann wird zuvor ein Sicherungspunkt angelegt und das Ergebnis entfernt.
- **AK-5:** Gegeben ich speichere ein bearbeitetes Ergebnis mit einer Änderung, dann wird zuvor der Sicherungspunkt „Vor Bearbeiten“ mit dem bisherigen Stand angelegt; ohne Änderung entsteht keiner (E-71). *(neu in 0.34)*
- **AK-3:** Gegeben eine Änderung oder Löschung, dann sind alle Statistiken sofort aktualisiert.
- **AK-4:** Gegeben ich bearbeite ein Ergebnis, dann stehen Gruppe und Spiel fest, alle übrigen Felder sind änderbar, auch wenn die Gruppe inzwischen archiviert ist. Ein Ergebnis mit falscher Gruppe oder falschem Spiel lösche ich und trage es neu ein. *(neu in 0.20)*

#### US-ER-06 Rangfolge erfassen · S *(neu in 0.21)*
Als Nutzer möchte ich die Plätze eintragen, auch ohne Punkte, damit Plätze in die Statistik eingehen, wenn niemand mitgeschrieben hat. *(seit 0.22 auch bei Catan)*
Bezug: FA-ER-12, E-45, E-49 → 3.6

- **AK-1:** Gegeben keine Punkte eingetragen, dann kann ich optional für alle Beteiligten die Plätze eintragen, auch wenn das Spiel Punkte zählt. Bei Catan steht genau eine Person auf Platz 1; wähle ich eine andere, rückt die bisherige von Platz 1 weg. *(geändert in 0.22, E-49)*
- **AK-2:** Gegeben eine Rangfolge, dann ist sie nur für alle Beteiligten oder für keinen speicherbar; gleiche Plätze sind möglich, der folgende Platz wird übersprungen (1, 2, 2, 4). Nur den Sieger einzutragen ist ein Ergebnis ohne Rangfolge. *(ergänzt in 0.22)*
- **AK-3:** Gegeben eine Rangfolge, dann sind die Personen auf Platz 1 die Sieger, mehrere auf Platz 1 ein Unentschieden; einen Sieger wähle ich dann nicht eigens.
- **AK-4:** Gegeben Punkte sind eingetragen, dann ergibt sich die Rangfolge aus den Punkten (US-ER-02 AK-5) und lässt sich nicht zusätzlich eintragen.
- **AK-5:** Gegeben eine Rangfolge ist gespeichert, dann zeigt die Detailansicht die Plätze.

### 4.10 Statistik (ST)

#### US-ST-01 Kennzahlen je Person · M
Als Spielende möchten wir Kennzahlen je Person sehen, damit wir wissen, wer wie erfolgreich ist.
Bezug: FA-ST-01, FA-ST-02, FA-ST-05 → 3.8

- **AK-1:** Gegeben eine Gruppe, dann zeigt die Statistik die Anzahl der Partien einmal für die Gruppe und für jedes Mitglied Siege, Siegquote, längste Siegesserie, die aktuelle Durststrecke und die Form der letzten fünf Partien, Unentschieden nur, wenn es im Filter welche gibt; den Durchschnittsplatz, wenn im Filter Partien mit Plätzen liegen; die Durchschnittspunkte bei einem einzelnen Spiel mit Punkten (bei Catan Durchschnittssiegpunkte); bei Catan die durchschnittliche Spieldauer der Gruppe. *(geändert in 0.19, 0.21 und 0.24)*
- **AK-2:** Gegeben ein Unentschieden, dann zählt es für die beteiligten Sieger als Unentschieden, nicht als Sieg, und beendet ihre Siegesserie.
- **AK-3:** Gegeben Partien teils mit, teils ohne Punkte, Plätze bzw. Spieldauer, dann werden Durchschnittspunkte nur über Partien mit Punkten, der Durchschnittsplatz nur über Partien mit Plätzen und die durchschnittliche Spieldauer nur über Partien mit Dauer gebildet; ohne solche Partien wird „–“ angezeigt. *(ergänzt in 0.19 und 0.21)*
- **AK-4:** Gegeben eine Gruppe ohne Partien im Filter, dann erscheint ein verständlicher Hinweis statt leerer Zahlen.
- **AK-5:** Gegeben die App, dann gibt es keine gruppenübergreifende Statistik.
- **AK-6:** Gegeben eine Person hat die letzten zwei oder mehr Partien im Filter allein gewonnen, dann zeigt die Statistik unter dem Podest einen eigenen Hinweis mit Person und Zahl der Siege in Folge; antippen zeigt ihre Kennzahlen. Bei weniger als zwei entfällt er (E-57). *(neu in 0.24)*
- **AK-7:** Gegeben die Karte „Statistik“ in der Kartenhand, wenn ich sie antippe, dann sehe ich die Tische als Karten mit Partien, letztem Spieltag, Spitzenreiter und den ersten drei genau wie auf dem Podest der Statistikseite des Tisches (Rangliste nach Siegen über alle Partien mit denselben Folgekriterien; nur bei vollständigem Gleichstand „Gleichstand“ und gemeinsam auf einer Stufe, ohne Sieg „noch kein Sieg“; Product Owner 27.11.2026), zuletzt gespielte zuerst; ein Tisch öffnet seinen Reiter „Statistik“. *(neu in 0.24, E-56)*
- **AK-8:** Gegeben Durchschnittsplatz oder Durchschnittspunkte, dann stehen sie überall mit zwei Nachkommastellen da, etwa „2,00“ oder „-12,35“, die Siegquote in ganzen Prozent; Rangliste und Podest vergleichen genau diese Werte (3.8, E-67). *(neu in 0.32)*

#### US-ST-02 Rangliste · M
Als Spielende möchten wir eine Rangliste, deren Sortierung wir wählen können, damit wir uns aus verschiedenen Blickwinkeln vergleichen können.
Bezug: FA-ST-03 → 3.8

- **AK-1:** Gegeben die Rangliste, dann ist sie standardmäßig nach Siegen sortiert.
- **AK-2:** Gegeben die Rangliste, dann kann ich das Sortierkriterium aus den in 3.8 genannten Kriterien wählen.
- **AK-3:** Gegeben Gleichstand im gewählten Kriterium, auch nur im angezeigten, gerundeten Wert (E-67), dann entscheiden die Folgekriterien aus 3.8; bei vollständigem Gleichstand teilen sich die Personen einen Rang. *(ergänzt in 0.32)*

#### US-ST-03 Statistik filtern · S
Als Spielende möchten wir die Statistik nach Spiel und Spielversion filtern, damit wir Vergleichbares vergleichen.
Bezug: FA-ST-06, FA-ST-07, FA-ST-10

- **AK-1:** Gegeben eine globale Gruppe, dann kann ich zwischen „Alle Spiele“ und einem einzelnen Spiel filtern.
- **AK-2:** Gegeben der Filter steht auf Catan (oder die Gruppe ist an Catan gebunden), dann kann ich zusätzlich zwischen „Gesamt“, „Basisspiel“ und „Städte & Ritter“ wählen.
- **AK-3:** Gegeben ein Filter, dann gilt er für Kennzahlen, Rangliste und Diagramme gleichermaßen und ebenso für die Liste der Ergebnisse der Gruppe (US-ER-04 AK-3). *(ergänzt in 0.41)*
- **AK-4:** Gegeben der Filter umfasst mehrere Spiele, dann werden keine Durchschnittspunkte, keine durchschnittliche Spieldauer und keine Rekorde einzelner Spiele angezeigt; der Durchschnittsplatz bleibt, weil an einem festen Tisch stets gleich viele Personen spielen (E-45). *(ergänzt in 0.19, geändert in 0.21 und 0.24)*
- **AK-5:** Gegeben die Statistik, dann kann ich den Zeitraum nach 3.8 wählen (Gesamt, Jahre mit Partien bis zwei Jahre zurück, letzte 3 oder 12 Monate, eigener Zeitraum); der Zeitraum gilt wie der übrige Filter für alles. *(neu in 0.24, FA-ST-10)*
- **AK-6:** Gegeben ein eigener Zeitraum ohne Beginn oder Ende, mit Beginn nach dem Ende oder Ende nach heute, dann sehe ich den Fehler sofort und kann ihn nicht übernehmen; sonst zeigt die Schaltfläche, wie viele Partien darin liegen. Gibt es im Zeitraum keine Partie, erscheint ein Hinweis mit einer Schaltfläche, den Zeitraum zu ändern. *(neu in 0.24)*

#### US-ST-04 Diagramme · S
Als Spielende möchten wir den Verlauf der Siege grafisch sehen, damit Entwicklungen auf einen Blick erkennbar sind. *(geändert in 0.26, bis 0.25 „Verlauf und Verteilung“)*
Bezug: FA-ST-04, E-60 → 3.7, 3.8

- **AK-1:** Gegeben eine Gruppe mit Partien, dann zeigt ein Liniendiagramm die kumulierten Siege je Person über die Partien in der Reihenfolge aus 3.7. Jede Partie ist ein gleich breiter Schritt; die Linien beginnen am Anfang des Filters bei 0, ein Unentschieden ist kein Sieg (3.8). *(ergänzt in 0.26)*
- ~~**AK-2:** Verteilung der Siege je Person und Anteil der Unentschieden~~ *(entfällt seit 0.26, E-60: Siegquote und Platzverteilung zeigen sie schon)*
- **AK-3:** Gegeben die Diagramme, dann werden die Gruppenfarben verwendet und der aktive Filter berücksichtigt.
- **AK-4:** Gegeben weniger als drei Partien im Filter, dann entfällt der Verlauf; ab drei Partien steht er als eigener Abschnitt unter der Rangliste. *(neu in 0.26)*
- **AK-5:** Gegeben der Verlauf, dann steht am Ende jeder Linie eine Münze in der Farbe der Person mit ihrem Anfangsbuchstaben; liegen Münzen zu dicht, rücken sie in der Reihenfolge des Stands auseinander und eine gepunktete Linie verbindet sie mit dem Ende ihrer Linie. *(neu in 0.26)*
- **AK-6:** Gegeben der Verlauf, wenn ich eine Linie oder Münze antippe, dann ist diese Person hervorgehoben (die übrigen Linien blass, oben Name und Siege); antippe ich sie erneut oder daneben, sehe ich wieder alle. *(neu in 0.26)*
- **AK-7:** Gegeben der Verlauf, wenn ich seitlich darüber wische (am PC: mit der Maus darüberfahre oder mit den Pfeiltasten), dann sehe ich zur Partie unter dem Finger Nummer, Datum, Spiel und Sieger, und die Münzen zeigen den Stand nach dieser Partie; nach dem Loslassen wieder das Ende. Senkrechtes Wischen scrollt die Seite. *(neu in 0.26)*

#### US-ST-05 Rekorde · C *(neu in 0.19)*
Als Spielende möchten wir die Rekorde unseres Tisches sehen, damit besondere Partien und Serien in Erinnerung bleiben.
Bezug: FA-ST-08, E-44 → 3.7, 3.8

- **AK-1:** Gegeben eine Gruppe mit Partien, dann zeigt die Statistik die ewige Serie und die längste Durststrecke jeweils mit Person, Länge sowie Datum der ersten und der letzten Partie. *(ergänzt in 0.24)*
- **AK-2:** Gegeben der Filter steht auf Catan und es gibt Partien mit Spieldauer, dann zeigt die Statistik die längste und, ab zwei solchen Partien, die kürzeste Partie mit Dauer und Datum. *(ergänzt in 0.24)*
- **AK-3:** Gegeben ein Rekord, der zu einer Partie gehört, wenn ich ihn antippe, dann öffnet sich die Detailansicht dieser Partie. Gegeben eine Serie oder Durststrecke, wenn ich sie antippe, dann sehe ich ihre Partien wie in den Ergebnissen des Tisches, und jede davon öffnet ihre Detailansicht (Product Owner 27.11.2026). *(ergänzt in 0.24)*
- **AK-4:** Gegeben Gleichstand, dann gilt die Regel aus 3.8; gegeben keine passenden Partien, dann entfällt der Rekord.
- **AK-5:** Gegeben der Filter steht auf ein eigenes Spiel mit Punkten und es gibt Partien mit Punkten, dann zeigt die Statistik den Bestwert (die höchste bzw. bei „Wenigste Punkte gewinnen“ die niedrigste Punktzahl) mit Person und Datum. *(neu in 0.21)*

#### US-ST-06 Platzverteilung und Spielvergleich · C *(neu in 0.21)*
Als Spielende möchten wir sehen, wer wie oft welchen Platz belegt und in welchem Spiel wer am stärksten ist, damit die Statistik mehr zeigt als die Siege.
Bezug: FA-ST-09, E-45 → 3.8

- **AK-1:** Gegeben Partien mit Plätzen im Filter, dann zeigt die Statistik je Person als Balken, wie oft sie welchen Platz belegt hat, rechts dunkelrot, wie oft sie Letzter war; zusammen ergeben sie die Partien mit Plätzen (E-58). Die Plätze 1 bis 3 haben je einen Abschnitt, die Plätze ab 4 einen gemeinsamen grauen; jeder Abschnitt zeigt seine Zahl und ist mindestens so breit wie sie (E-62). *(geändert in 0.24 und 0.28)*
- **AK-2:** Gegeben Partien mit Plätzen im Filter, dann zeigt die Statistik je Person, wie oft sie Letzter war, nach 3.8. *(geändert in 0.24, bis 0.23 „Rote Laterne“)*
- **AK-3:** Gegeben der Filter „Alle Spiele“, dann zeigt die Statistik je Person ihr Paradespiel nach 3.8; erreicht kein Spiel die Mindestzahl an Partien, entfällt es.
- **AK-4:** Gegeben der Filter „Alle Spiele“, dann zeigt die Statistik die Anzahl der Partien je Spiel, das meistgespielte zuerst.
- ~~**AK-5:** Ø Abstand zum Sieger~~ *(gestrichen in 0.24, E-59)*

#### US-ST-07 Freundliche Statistik · C *(neu in 0.49)*
Als Spielende möchten wir eine Statistik ohne Werte, die Verlierer herausstellen, damit niemand am Tisch vorgeführt wird.
Bezug: FA-ST-11, E-99 → 3.8

- **AK-1:** Gegeben die Einstellungen, dann gibt es den Schalter „Freundliche Statistik“; Standard ist aus. Die Einstellung bleibt gespeichert.
- **AK-2:** Gegeben der Schalter ist an, dann zeigt die Statistik keine Durststrecke (aktuelle und längste), keine Kennzahl „Letzter“ und keinen Rekord „Längste Durststrecke“, und „So rechnet die Statistik“ erklärt sie nicht (3.8).
- **AK-3:** Gegeben der Schalter ist an und Partien mit Plätzen im Filter, dann hat der Balken der Platzverteilung keinen Abschnitt „Letzter“; jede Partie zählt bei ihrer Platzzahl.
- **AK-4:** Gegeben der Schalter ist an, dann bleiben alle übrigen Kennzahlen, Rangliste, Podest, Rekorde, Diagramme und die Plätze einzelner Partien unverändert.
- **AK-5:** Gegeben ich schalte ihn aus, dann ist alles wie zuvor; die gespeicherten Daten haben sich nie geändert.
- **AK-6:** Gegeben der Schalter ist an und die Statistik eines Tisches, dann steht an ihrem Ende klein „Freundliche Statistik · Einstellungen“; ein Tipp führt zu den Einstellungen und lässt den Schalter aufleuchten. *(neu in 0.52, E-109)*

### 4.11 Export und Import (EI)

#### US-EI-01 Vollsicherung exportieren · M
Als Nutzer möchte ich alle Daten einschließlich der Einstellungen in eine Datei sichern, damit ich nach einer Neuinstallation oder auf einem anderen Gerät alles wiederherstellen kann.
Bezug: FA-EI-01, FA-EI-09, FA-EI-12, NFA-DH-02, NFA-DH-04 → 3.9

- **AK-1:** Gegeben „Exportieren“ mit Umfang „Vollsicherung“, dann entsteht eine Datei mit allen Personen, Gruppen, eigenen Spielen, Partien, Ergebnissen, den Einstellungen, dem Stand von Hinweisen und Erinnerungen und der Formatversion.
- **AK-2:** Gegeben eine Vollsicherung, dann enthält sie weder Sicherungspunkte noch eine laufende Partie.
- **AK-3:** Gegeben die App, dann verlassen Daten das Gerät nur durch eine vom Nutzer ausgelöste Export-Aktion.
- **AK-4:** Gegeben das Teilen-Menü des Systems kann Dateien weitergeben und das Gerät ist kein PC, dann kann ich die Datei teilen oder auf dem Gerät speichern; andernfalls wird sie gespeichert (Download). In der installierten App auf iPhone und iPad öffnet ein einziger Knopf das Teilen-Menü, das auch „In Dateien sichern“ anbietet; ein geschlossenes Menü ist kein Backup. Der Dateiname nennt Datum, Uhrzeit und Umfang und endet auf `.json.txt`. *(präzisiert in 0.31, E-65, E-66)*
- **AK-5:** Gegeben eine Vollsicherung ist abgeschlossen, dann gilt ihr Zeitpunkt als letzte Vollsicherung (→ 3.11, 3.12). Bricht der Nutzer das Teilen-Menü ab, ändert sich nichts. *(ergänzt in 0.31)*

#### US-EI-02 Teilumfang exportieren · S
Als Nutzer möchte ich gezielt einzelne Gruppen, Spiele oder Partien exportieren, damit ich Freunden nur das schicke, was sie betrifft.
Bezug: FA-EI-02, FA-EI-08 → 3.9

- **AK-1:** Gegeben der Export, dann kann ich als Umfang wählen: Vollsicherung, eine oder mehrere Gruppen, ein oder mehrere Spiele oder frei ausgewählte einzelne Partien einer Gruppe.
- **AK-2:** Gegeben ein Teilexport, dann enthält er automatisch alle benötigten Personen, Gruppen und Spiele.
- **AK-3:** Gegeben der Umfang „Ausgewählte Partien“ und eine gewählte Gruppe, dann zeigt die App eine nach Spiel filterbare Liste aller Partien dieser Gruppe, in der ich beliebig viele Partien einzeln markieren kann; die Anzahl der markierten Partien wird angezeigt.
- **AK-4:** Gegeben ein Teilexport, dann enthält er keine Einstellungen und setzt die Export-Erinnerung nicht zurück.
- **AK-5:** Gegeben es gibt Partien, dann bietet der Export „Zuletzt eingetragen“ an: die Partien des Tischs mit der zuletzt eingetragenen Partie, rückwärts so weit, wie zwischen zwei aufeinanderfolgend eingetragenen Partien höchstens 6 Stunden liegen. Es öffnet die Liste aus AK-3 mit diesen Partien markiert; die Zeile nennt Tisch, Anzahl und Tag. *(neu in 0.31)*
- **AK-6:** Gegeben eine Liste zum Markieren (Partien, Tische, Spiele) mit mehr als einer Zeile, dann kann ich eine Zeile gedrückt halten und ohne Loslassen über weitere ziehen: Alle Zeilen zwischen der ersten und der aktuellen bekommen den Zustand, den die erste bekommt (markiert oder gelöst), am oberen und unteren Rand scrollt die Liste mit. Ein kurzes Wischen scrollt wie gewohnt. *(neu in 0.31)*

#### US-EI-03 Daten importieren · M
Als Nutzer möchte ich eine Exportdatei importieren, damit ich Daten von einem anderen Gerät übernehmen kann.
Bezug: FA-EI-01, FA-EI-07, FA-EI-10, FA-EI-12, FA-EI-13, FA-DS-02, FA-AB-09, NFA-DH-04 → 3.9

- **AK-1:** Gegeben alle Entscheidungen zu Konflikten und Zuordnungen sind getroffen, wenn die Übernahme beginnt, dann wird zuerst der Sicherungspunkt „Vor Import“ angelegt; Sicherungspunkt und Übernahme erfolgen gemeinsam oder gar nicht.
- **AK-2:** Gegeben Datensätze, die bereits identisch vorhanden sind (K1), dann werden sie ohne Rückfrage übersprungen.
- **AK-3:** Gegeben ein Import, dann werden keine lokalen Daten gelöscht.
- **AK-4:** Gegeben eine Datei mit neuerer Formatversion, dann lehnt die App den Import mit dem Hinweis ab, die App zu aktualisieren; eine ältere Formatversion wird übernommen.
- **AK-5:** Gegeben ich breche den Import vor Abschluss ab, dann ist der Datenbestand unverändert.
- **AK-6:** Gegeben der Import ist abgeschlossen, dann zeigt eine Zusammenfassung, wie viele Datensätze neu, aktualisiert und übersprungen wurden.
- **AK-7:** Gegeben eine Partie in Generierung oder laufend, wenn ich importieren will, dann ist das gesperrt, die App nennt den Grund und bietet an, die Partie vorher zu beenden.
- **AK-8:** Gegeben die Einstellungen der Datei weichen von meinen ab, dann fragt die App in „Das passiert“ einmal, ob sie übernommen werden sollen, vorausgewählt bei leeren Daten „Übernehmen“, sonst „Meine behalten“; ohne abweichende Einstellungen fragt sie nicht (E-105). Ein Rückgängigmachen des Imports lässt die Einstellungen (E-107). *(geändert in 0.50 und 0.51)*
- **AK-9:** Gegeben der Datenbestand ist leer, wenn ich eine Vollsicherung importiere, dann werden alle Datensätze ohne Rückfrage mit ihren Kennungen übernommen.
- **AK-10:** Gegeben eine fehlerhafte oder unvollständige Datei, dann lehnt die App sie vollständig ab und ändert nichts.
- **AK-11:** Gegeben eine Datei, wenn ich importiere, dann wähle ich alles oder einzelne Tische, Spiele und Partien daraus; benötigte Personen, Tische und Spiele kommen mit, und die App fragt nur zum gewählten Teil (FA-EI-13). *(neu in 0.37)*
- **AK-12:** Gegeben der Import würde nichts ändern, wenn ich ihn abschließe, dann schreibt die App nichts: kein Sicherungspunkt, kein Eintrag in der Liste der letzten Importe; die Zusammenfassung zeigt alles als übersprungen. *(neu in 0.37)*
- **AK-13:** Gegeben alle Fragen sind beantwortet, dann zeigt die App vor der Übernahme „Das passiert“ mit dem, was sich an meinen Daten ändert, und den Zahlen je Art; erst „Importieren“ schreibt, und verlasse ich den Import mit Antworten, fragt die App vorher (3.9 Regel 16). *(neu in 0.39)*

#### US-EI-04 Konflikte beim Import im Einzelfall lösen · M
Als Nutzer möchte ich bei jedem Konflikt selbst entscheiden, damit nichts ungewollt überschrieben wird.
Bezug: FA-EI-03, FA-EI-11 → 3.9

- **AK-1:** Gegeben ein Datensatz mit gleicher Kennung, aber anderem Inhalt (K2), dann zeigt die App die Unterschiede und bietet „Meine behalten“ oder „Importierte übernehmen“.
- **AK-2:** Gegeben eine mögliche Dublette einer Partie (K4), dann bietet die App „Beide behalten“ oder „Importierte überspringen“, indem ich sie einer meiner Partien zuordne; jede meiner Partien ist nur für eine Partie der Datei wählbar (E-87). *(präzisiert in 0.39)*
- **AK-3:** Gegeben mehrere Konflikte, dann wird jeder einzeln entschieden; eine Sammelentscheidung gibt es nicht.
- **AK-4:** Gegeben zwei Datensätze unterscheiden sich nur im Archivstatus, dann gelten sie als identisch (K1); der lokale Archivstatus bleibt erhalten.
- **AK-5:** Gegeben eine Option würde eine Regel verletzen (→ 3.9, Regel 9), dann ist sie deaktiviert und nennt den Grund; mindestens eine zulässige Option bleibt verfügbar.
- **AK-6:** Gegeben ein eigenes Spiel der Datei unterscheidet sich von meinem, dann wähle ich je Einstellung (Name, Punkte) meine oder die importierte, nach den Regeln von „Spiel bearbeiten“; die Frage nennt, wie viele Ergebnisse neu bestimmt werden, und alle importierten Partien kommen mit (E-82). Übernehme ich die Punkte der Datei, fragt die App vorher wie bei AK-7, was sich an meinem Spiel ändert. *(neu in 0.38, ergänzt in 0.39)*
- **AK-7:** Gegeben ein unbekanntes Spiel der Datei mit Punkten, wenn ich es einem eigenen Spiel ohne Punkte zuordne, dann fragt die App vorher, ob mein Spiel ab jetzt Punkte zählt, oder ich lege es neu an; ohne Bestätigung ändert sich mein Spiel nicht (E-84). *(neu in 0.39)*
- **AK-8:** Gegeben ein eigenes Spiel der Datei unterscheidet sich von meinem, wenn es ein anderes Spiel ist, dann kann ich es mit „Eigenes Spiel wählen“ einem anderen eigenen Spiel zuordnen oder neu anlegen; mein Spiel bleibt, wie es ist, meine Partien bleiben bei ihm, und von den Partien der Datei kommen nur die mit, die ich noch nicht habe. Eine geänderte Partie, die nicht zu den Regeln meines Spiels passt, kann ich nicht übernehmen (E-88). *(neu in 0.39)*

#### US-EI-05 Importierte Daten vorhandenen Daten zuordnen · M
Als Nutzer möchte ich importierte Partien meiner Freunde meiner eigenen Gruppe mit denselben Personen zuordnen, damit unsere Partien in einer gemeinsamen Statistik landen.
Bezug: FA-EI-06 → 3.9

- **AK-1:** Gegeben eine importierte Gruppe mit unbekannter Kennung (K3), dann kann ich sie einer vorhandenen Gruppe mit gleicher Mitgliederzahl zuordnen, gleich mit welcher Spielbindung, oder neu anlegen; die Auswahl ist nicht vorbelegt, ein Tisch mit gleichem Namen ist markiert (E-85). *(geändert in 0.37 und 0.39)*
- **AK-2:** Gegeben ich ordne eine Gruppe zu, dann ordne ich jede importierte Person genau einem Mitglied der Zielgruppe zu; die Auswahl ist nicht vorbelegt, und keine Person darf doppelt zugeordnet werden. Eine Person, die es hier schon gibt oder die ich schon zugeordnet habe, steht fest; sitzt sie nicht am Zieltisch, ist dieser gesperrt. Eine Person mit gleichem Namen ist markiert; ist ein Mitglied schon vergeben, kann ich tauschen (E-85). *(ergänzt in 0.37 und 0.39)*
- **AK-3:** Gegeben eine unbekannte Person außerhalb einer Gruppenzuordnung oder ein unbekanntes eigenes Spiel, dann kann ich es einem vorhandenen Datensatz zuordnen oder neu anlegen.
- **AK-4:** Gegeben Daten mit denselben Kennungen wurden bei einem früheren Import bereits zugeordnet, wenn sie erneut importiert werden, dann muss die Zuordnung erneut manuell getroffen werden; die App merkt sich keine Zuordnungen.
- **AK-5:** Gegeben Catan, dann wird es immer automatisch erkannt.
- **AK-6:** Gegeben eine Zuordnung erweist sich nach dem Import als falsch, dann kann ich den Import über US-EI-06 vollständig rückgängig machen.
- **AK-7:** Gegeben Partien wurden nach einer Zuordnung importiert, wenn dieselbe Datei erneut importiert und dieselbe Zuordnung getroffen wird, dann werden die Partien als identisch erkannt (K1) und nicht doppelt angelegt.
- **AK-8:** Gegeben ich ändere eine frühere Antwort, dann bleiben spätere Antworten, deren Frage gleich bleibt; die übrigen fragt die App mit „Neu gefragt“ erneut (3.9 Regel 15). *(neu in 0.39)*

#### US-EI-06 Import rückgängig machen · M
Als Nutzer möchte ich einen Import vollständig rückgängig machen, damit ein fehlerhafter Import keinen Schaden anrichtet.
Bezug: FA-EI-04, FA-DS-02 → 3.9

- **AK-1:** Gegeben die letzten 3 Importe, dann werden sie mit Datum und Uhrzeit angezeigt und haben jeweils „Rückgängig“.
- **AK-2:** Gegeben ich wähle „Rückgängig“, dann warnt die App, dass alle Änderungen seit diesem Import verloren gehen; nach Bestätigung wird der Sicherungspunkt vor dem Import wiederhergestellt.
- **AK-3:** Gegeben einer der letzten 3 Importe, dann zeigt die App, was er übernommen hat: die neuen und geänderten Partien, die sich öffnen und bearbeiten lassen, bei geänderten mit dem, was sich geändert hat, die Zahl neuer und geänderter Personen, Tische und Spiele und jede davon einzeln: neu, geändert mit dem, was sich geändert hat, oder unter anderem Namen zugeordnet (E-83, E-91). *(neu in 0.38, geändert in 0.40)*
- **AK-4:** Gegeben ein Backup, dann enthält es diesen Verlauf nicht; er bleibt auf dem Gerät (E-83). *(neu in 0.38)*
- **AK-5:** Gegeben ein Import wurde rückgängig gemacht oder ein Sicherungspunkt von vor ihm wiederhergestellt, dann zeigt die Liste ihn nicht mehr als wirksam und bietet kein „Rückgängig“; wird das wieder rückgängig gemacht, wirkt er wieder (E-86). *(neu in 0.39)*

#### US-EI-07 Export-Erinnerung · S
Als Nutzer möchte ich unaufdringlich an einen Export erinnert werden, damit ich meine Daten nicht verliere.
Bezug: FA-EI-05 → 3.11

- **AK-1:** Gegeben die Bedingungen aus 3.11 sind erfüllt, dann erscheint auf dem Startbildschirm ein kleines Banner „Backup fällig“ mit dem Grund; ein Tipp darauf öffnet ein Blatt mit „Backup speichern“ und „Später“. *(geändert in 0.42)*
- **AK-2:** Gegeben ich wähle „Später“, dann erscheint das Banner frühestens nach 7 Tagen wieder.
- **AK-3:** Gegeben ich wähle „Backup speichern“, dann wird eine Vollsicherung erstellt. *(geändert in 0.42)*
- **AK-4:** Gegeben es gibt seit der letzten Vollsicherung keine Änderungen, dann erscheint keine Erinnerung.
- **AK-5:** Gegeben ich erstelle nur einen Teilexport, dann bleibt die Erinnerung bestehen.

### 4.12 Datensicherung (DS)

#### US-DS-01 Automatische Sicherungspunkte · M
Als Nutzer möchte ich, dass die App automatisch Sicherungspunkte anlegt, damit ich versehentliche Änderungen zurücknehmen kann.
Bezug: FA-DS-01, FA-DS-02, FA-DS-04, FA-DS-05, FA-DS-07 → 3.10

- **AK-1:** Gegeben einer der automatischen Auslöser aus 3.10, dann wird vor der Aktion ein Sicherungspunkt mit Datum, Uhrzeit und Anlass angelegt.
- **AK-2:** Gegeben ein neuer Sicherungspunkt entsteht, dann bleiben die 10 neuesten, von jedem der letzten 14 Kalendertage und jeder der letzten 4 Wochen der älteste und die Sicherungspunkte der letzten 3 Importe erhalten; alle übrigen werden entfernt (3.10). *(geändert in 0.33)*
- **AK-3:** Gegeben die App bleibt über Mitternacht geöffnet, wenn sie am neuen Kalendertag in den Vordergrund zurückkehrt und sich seit dem letzten Sicherungspunkt etwas geändert hat, dann entsteht ein Sicherungspunkt „Täglich“.
- **AK-4:** Gegeben ein Sicherungspunkt, dann enthält er alle Nutzerdaten, aber weder Einstellungen noch eine laufende Partie.

#### US-DS-02 Sicherungspunkt wiederherstellen · M
Als Nutzer möchte ich einen früheren Datenstand wiederherstellen, damit Fehler rückgängig zu machen sind.
Bezug: FA-DS-01, FA-DS-04, FA-DS-07, FA-DS-08, FA-AB-09 → 3.10

- **AK-1:** Gegeben der Bereich „Sicherung“, dann sehe ich alle Sicherungspunkte mit Datum, Uhrzeit und Anlass.
- **AK-2:** Gegeben ich wähle einen Sicherungspunkt, dann nennt die App je Art (Partien, Personen, Tische, Spiele), was seitdem neu ist und danach fehlt, was seitdem gelöscht wurde und wieder da ist und was seitdem geändert wurde und wieder wie damals ist; nach Bestätigung wird zuerst ein Sicherungspunkt „Vor Wiederherstellung“ angelegt und dann der gewählte Stand wiederhergestellt. *(geändert in 0.33)*
- **AK-3:** Gegeben eine Wiederherstellung, dann bleiben die Einstellungen unverändert.
- **AK-4:** Gegeben eine Partie in Generierung oder laufend oder ein laufender Notizblock, dann ist die Wiederherstellung gesperrt, und die App bietet an, die Partie bzw. den Notizblock vorher zu beenden. *(ergänzt in 0.33)*
- **AK-5:** Gegeben der gewählte Sicherungspunkt hat denselben Stand wie jetzt, dann sagt die App das und bietet kein Wiederherstellen an. *(neu in 0.33)*
- **AK-6:** Gegeben eine Wiederherstellung ist gerade erfolgt, dann bietet die App 10 Sekunden lang in einer Leiste „Rückgängig“ an; es stellt den Sicherungspunkt „Vor Wiederherstellung“ wieder her, dabei entsteht wie bei jeder Wiederherstellung zuerst ein Sicherungspunkt. Danach bleibt „Vor Wiederherstellung“ in der Liste wählbar. *(neu in 0.33, präzisiert in 0.34)*

#### US-DS-03 Manuellen Sicherungspunkt anlegen · C
Als Nutzer möchte ich selbst einen Sicherungspunkt anlegen, damit ich vor größeren Änderungen einen definierten Stand habe.
Bezug: FA-DS-06

- **AK-1:** Gegeben der Bereich „Sicherung“, wenn ich „Sicherungspunkt anlegen“ wähle, dann entsteht ein Sicherungspunkt mit Anlass „Manuell“. *(geändert in 0.34)*

#### US-DS-04 Hinweis zum Schutz vor Datenverlust · S
Als Nutzer möchte ich verständlich erfahren, wovor Sicherungspunkte schützen und wovor nicht, damit ich rechtzeitig exportiere.
Bezug: FA-DS-03

- **AK-1:** Gegeben der Bereich „Sicherung“, dann erklärt sein Erklärblatt (ⓘ), dass Sicherungspunkte auf dem Gerät liegen und nur eine Vollsicherung vor Deinstallation, Gerätewechsel, Defekt oder dem Löschen von Browserdaten schützt, und dass das Entfernen des App-Symbols einer Deinstallation gleichkommt.
- **AK-2:** Gegeben es sind erstmals Daten gespeichert, dann wird dieser Hinweis einmalig von selbst angeboten (AK-3), auch nach einem Update aus einer Version ohne den Hinweis; die leere App zeigt ihn nicht (E-70). *(geändert in 0.33)*
- **AK-3:** Gegeben es sind Daten gespeichert und der Hinweis ist noch nicht gelesen, dann bietet ihn auf dem Start der Hinweis „Warum ein Backup?“ mit Info-Symbol und Pfeil „›“ an, bis er gelesen ist; ein Tipp darauf öffnet ihn als eigene Seite über dem Start. Oben steht, ob der Speicher auf diesem Gerät geschützt ist, im Browser-Tab auch bei geschütztem Speicher nie als gut, sondern als Hinweis, dass die installierte App sicherer ist, und was hier hilft (z. B. die App installieren, unter Android am besten mit Chrome), darunter, dass auch die installierte App ihre Daten über den Browser verlieren kann, dass nur ein Backup schützt, mindestens im Download-Ordner, besser außerhalb des Geräts, und dass es für verlorene Daten keine Haftung gibt. *(neu in 0.34, geändert in 0.36)*
- **AK-4:** Gegeben der Hinweis ist geöffnet, dann lässt sich „Verstanden“ erst nach 15 Sekunden wählen, und bis dahin lässt sich die Seite nicht verlassen. „Verstanden“ ist der einzige Knopf; ans Backup erinnert US-EI-07. *(neu in 0.34, geändert in 0.46)*
- **AK-5:** Gegeben dauerhafte Hinweise auf dem Start (dieser Hinweis, „Neue Version“ aus US-UP-01), dann liegen sie in normaler Größe über dem Logo, das an seinem Platz bleibt, und verschieben nichts: „Notizblock“, „Partie“ und die Karten stehen mit und ohne Hinweis an derselben Stelle. Mehrere bilden einen Stapel: Dahinter liegt sichtbar der nächste Hinweis, darunter steht „1/2“; ein Tipp auf „1/2“ oder seitliches Wischen irgendwo auf dem Stapel zeigt den nächsten, ein Tipp auf den vorderen Hinweis öffnet ihn. Vorn liegt der Hinweis zum Datenverlust, ein Hinweis, der erscheint, während der Start offen ist, einmal vorn. Kurze Meldungen wie „Aktualisiert auf …“ oder nach dem Speichern eines Ergebnisses schweben genau über diesem Platz. *(neu in 0.36, K-37)*

### 4.13 Updates (UP)

#### US-UP-01 Update-Hinweis und selbstbestimmtes Update · M
Als Nutzer möchte ich selbst entscheiden, wann ein Update angewendet wird, damit kein Spieleabend gestört wird.
Bezug: FA-UP-01, FA-UP-02 → 3.12

- **AK-1:** Gegeben eine neue Version ist verfügbar und keine Partie läuft, dann zeigt der Start oben den Hinweis „Neue Version“ mit dem Pfeil „›“; ein Tipp darauf führt zum Sicherungsdialog (US-UP-02). *(geändert in 0.35 und 0.36)*
- **AK-2:** Gegeben eine Partie in Vorbereitung, Generierung oder laufend oder ein laufender Notizblock, dann wird kein Update angewendet; der Hinweis lässt sich nicht antippen, hat keinen Pfeil und sagt „Zum Aktualisieren Partie beenden“ bzw. „Zum Aktualisieren Notizblock beenden“; nach ihrem Ende lässt er sich antippen. *(ergänzt in 0.35, geändert in 0.36)*
- **AK-3:** Gegeben ein Update wurde angewendet, dann sind alle Daten und Einstellungen unverändert vorhanden.
- **AK-4:** Gegeben eine neue Version wurde geladen, aber nicht bestätigt, wenn die App vollständig geschlossen und neu gestartet wird, dann läuft weiterhin die bisherige Version.
- **AK-5:** Gegeben die Einstellungen, dann wird dort die aktuelle Versionsnummer angezeigt.
- **AK-6:** Gegeben die neue Version kann die Daten beim ersten Start nicht öffnen, dann zeigt die App „Update fehlgeschlagen“ mit „Vorige Version starten“; danach läuft die vorige Version mit unveränderten Daten (E-72). *(neu in 0.35)*
- **AK-7:** Gegeben die Daten stammen von einer neueren Version als der laufenden, dann ändert die App nichts an ihnen und bietet „Neueste Version starten“ an, ohne Internet „Neu laden“ (E-72). *(neu in 0.35)*
- **AK-8:** Gegeben ein unerwarteter Fehler und eine neue Version liegt bereit, dann bietet die Fehlerseite „Neue Version starten“ als ersten Weg an (E-72). *(neu in 0.35)*
- **AK-9:** Gegeben eine neue Version mit älterem Datenformat als die laufende, dann wird sie nicht angeboten, unabhängig von Versionsnummer und Datum (E-73). *(neu in 0.35)*
- **AK-10:** Gegeben ein Update oder der Weg zurück wurde ausgeführt, dann bestätigt eine kurze Meldung oben die Version: „Aktualisiert auf 0.4.0“ bzw. „Vorige Version 0.3.1 · Daten unverändert“. *(neu in 0.35)*
- **AK-11:** Gegeben die App ist in mehreren Fenstern geöffnet, wenn in einem aktualisiert wird, dann laden die anderen die neue Version. *(neu in 0.35)*

#### US-UP-02 Sicherung vor dem Update · M
Als Nutzer möchte ich vor jedem Update an eine Sicherung erinnert werden, damit ich bei einem Problem nichts verliere.
Bezug: FA-UP-03, FA-DS-04 → 3.12

- **AK-1:** Gegeben ich tippe auf den Hinweis „Neue Version“, dann erscheint immer ein Dialog mit der bisherigen und der neuen Version, bei gleicher Versionsnummer mit dem Zeitpunkt der neuen, und mit „Mit Backup aktualisieren“, „Ohne Backup aktualisieren“ und „Abbrechen“. *(geändert in 0.35 und 0.36)*
- **AK-2:** Gegeben der Dialog, dann nennt er das Datum der letzten Vollsicherung und die Anzahl der seitdem erfassten Ergebnisse bzw. den Hinweis, dass es seitdem keine Änderungen gab; gab es noch nie eine Vollsicherung, sagt er das.
- **AK-3:** Gegeben ich wähle „Mit Backup aktualisieren“, dann wird zuerst eine Vollsicherung erstellt und weitergegeben (US-EI-01), danach wird aktualisiert; wird sie nicht erstellt, etwa weil das Teilen-Menü ohne Speichern geschlossen wurde, gibt es kein Update, und der Dialog sagt das (E-74). *(geändert in 0.35)*
- **AK-4:** Gegeben ich wähle eine der beiden Aktualisieren-Optionen, dann wird vor dem Wechsel der Sicherungspunkt „Vor Update“ angelegt.
- **AK-5:** Gegeben ich wähle „Abbrechen“, dann bleibt die bisherige Version aktiv, und der Hinweis bleibt bestehen.
- **AK-6:** Gegeben der Sicherungspunkt „Vor Update“ lässt sich nicht anlegen, dann sagt der Dialog das und bietet „Trotzdem aktualisieren“ und „Abbrechen“ an (E-72). *(neu in 0.35)*
- **AK-7:** Gegeben beim Bestätigen läuft eine Partie oder ein Notizblock, etwa in einem anderen Fenster begonnen, dann wird nicht aktualisiert, und der Dialog zeigt die Sperre mit „Beenden“. *(neu in 0.35)*
- **AK-8:** Gegeben das Update läuft, dann steht an Stelle der Knöpfe ein Ladekreis in gleicher Höhe, und der Dialog lässt sich nicht schließen. *(neu in 0.35)*

#### US-UP-03 Was ist neu? · S *(neu in 0.49)*
Als Nutzer möchte ich nach einem Update sehen, was neu ist, damit ich neue Funktionen bemerke und nutze.
Bezug: FA-UP-04, E-100 → 3.12

- **AK-1:** Gegeben ein Update auf eine neue Version wurde angewendet, dann zeigt die App beim ersten Start dieser Version einmal die wichtigsten Neuerungen dieser Version in wenigen Stichworten; danach erscheinen sie nicht mehr von selbst.
- **AK-2:** Gegeben die App wurde zum ersten Mal installiert oder die vorige Version wurde gestartet (US-UP-01 AK-6), dann erscheint „Was ist neu?“ nicht; nach einem neuen Build mit derselben Versionsnummer meldet die App nur kurz „Aktualisiert auf …“. *(ergänzt in 0.52, E-110)*
- **AK-3:** Gegeben die Einstellungen, dann lässt sich bei der Versionsnummer (US-UP-01 AK-5) jederzeit anzeigen, was in dieser Version neu ist.
- **AK-4:** Gegeben die Version 0.6.0 oder neuer, dann gibt es zu ihr Texte für „Was ist neu?“; sie entstehen mit dem Release.
- **AK-5:** Gegeben es gibt frühere Versionen mit Texten, dann lassen sie sich in „Was ist neu?“ unter „Frühere Versionen“ aufklappen, höchstens vier, die neueste zuerst, jede mit ihrem Datum; auch nach einem Sprung über mehrere Versionen zeigt die App von selbst nur die neueste. *(neu in 0.52, E-108)*

### 4.14 Installation und Speicherschutz (IS)

#### US-IS-01 Nutzung unter iOS nur als installierte App · M
Als Nutzer möchte ich unter iOS sicher zur installierten App geführt werden, damit meine Daten nicht unbemerkt in einem getrennten Browserspeicher landen.
Bezug: FA-IS-01 → 3.13

- **AK-1:** Gegeben iOS oder iPadOS und die App läuft in einem Safari-Tab, dann zeigt sie ausschließlich eine bebilderte Installationsanleitung und keine weiteren Funktionen, abgesehen von „Backup speichern“ nach AK-4.
- **AK-2:** Gegeben iOS oder iPadOS und ein anderer Browser als Safari, dann zeigt die App ausschließlich den Hinweis, die Seite in Safari zu öffnen und dort zu installieren, abgesehen von „Backup speichern“ nach AK-4.
- **AK-3:** Gegeben die App wurde zum Home-Bildschirm hinzugefügt und von dort gestartet, dann sind alle Funktionen verfügbar.
- **AK-4:** Gegeben iOS oder iPadOS, die App läuft in einem Browser-Tab, und dort sind schon Personen, Tische, eigene Spiele oder Ergebnisse gespeichert, dann bieten Anleitung bzw. Hinweis aus AK-1 und AK-2 zusätzlich „Backup speichern“ an; es erstellt eine Vollsicherung (US-EI-01), die sich in der installierten App importieren lässt (US-EI-03). Ohne gespeicherte Daten erscheint es nicht. *(neu in 0.30, E-63, geändert in 0.42)*

#### US-IS-02 Installationshinweis unter Android und Windows · S
Als Nutzer möchte ich erfahren, dass ich die App installieren kann, damit ich sie wie eine normale App starten kann.
Bezug: FA-IS-02 → 3.13

- **AK-1:** Gegeben Android oder Windows und die App läuft im Browser-Tab, dann erscheint ein wegklickbarer Hinweis mit kurzer Anleitung zur Installation.
- **AK-2:** Gegeben die App läuft installiert, dann erscheint kein Installationshinweis.
- **AK-3:** Gegeben ich habe den Hinweis weggeklickt, dann erscheint er nicht erneut.

#### US-IS-03 Persistenten Speicher sicherstellen · M
Als Nutzer möchte ich wissen, ob meine Daten vor automatischer Löschung geschützt sind, damit ich bei Gefahr rechtzeitig reagieren kann.
Bezug: FA-IS-03 → 3.13

- **AK-1:** Gegeben der Start der App, dann fordert sie persistenten Speicher an, sofern er noch nicht gewährt ist.
- **AK-2:** Gegeben der Bereich „Sicherung“, dann zeigt er, ob der Speicher geschützt ist: im Erklärblatt (ⓘ) mit dem belegten Speicher, oben im Bereich nur dann, wenn er nicht geschützt ist (AK-3). *(präzisiert in 0.34)*
- **AK-3:** Gegeben der Speicher ist nicht geschützt, dann erscheint eine deutliche Warnung mit möglichen Ursachen und Abhilfen, z. B. eine Ausnahme für die App, wenn der Browser Websitedaten beim Schließen löscht, und der Empfehlung einer Vollsicherung.

### 4.15 Erscheinungsbild (GB)

#### US-GB-01 Design und Akzentfarbe wählen · C
Als Nutzer möchte ich Design und Akzentfarbe ändern, damit die App meinem Geschmack entspricht.
Bezug: NFA-GB-03

- **AK-1:** Gegeben die Einstellungen, dann kann ich eines der Designs „Holz“, „Filz“, „Schiefer“ und „Samt“ wählen; Standard ist „Holz“. „Holz“ und seine Akzentfarbe Bernstein tragen das Schild „Empfohlen“. *(geändert in 0.53)*
- **AK-2:** Gegeben die Einstellungen, dann kann ich aus den Akzentfarben wählen, die das gewählte Design anbietet (drei, bei „Schiefer“ vier, E-112), jede mit ihrem Namen, zweifarbige mit beiden Farben; ohne Auswahl und nach jedem Wechsel des Designs gilt die Standard-Akzentfarbe des Designs (Bernstein, bei „Glas“ Violett), die ein Punkt markiert. *(geändert in 0.53)*
- **AK-3:** Gegeben ich wähle ein Design oder eine Akzentfarbe, dann wirkt die Wahl sofort und bleibt gespeichert; auch beim nächsten Start erscheint die App von Anfang an im gewählten Design. *(ergänzt in 0.53)*
- **AK-4:** Gegeben ein beliebiges Design, dann sind Catan- und Gruppenfarben, das Brett, die Karten einer Partie und die Farben der Plätze unverändert und gut erkennbar. *(ergänzt in 0.53)*
- **AK-5:** Gegeben „Glas“ ist noch nicht gefunden, dann steht es nicht in den Einstellungen; wenn ich auf dem Start fünfmal schnell nacheinander auf das Logo tippe, dann spielt jeder Tipp eine Karte aus, die App wechselt zu „Glas“ und meldet „Joker gezogen!“, und „Glas“ steht ab dann mit einer kleinen Joker-Karte in der Auswahl, auch nach einem Neustart. Weitere Tipps spielen nur Karten aus, ohne Ende; nach einer Pause sieht das Logo aus wie vorher. Das Einspielen eines Backups nimmt „Glas“ nie weg. *(neu in 0.53)*
- **AK-6:** Gegeben „Glas“ ist gefunden, dann zeigt die Diagnose bei den Einstellungen unter Design und Akzentfarbe „Joker zurücklegen“; wenn ich es antippe, dann steht „Glas“ nicht mehr in der Auswahl, die App meldet „Joker zurückgelegt“, und ich kann „Glas“ wie in AK-5 neu finden. War „Glas“ gewählt, gilt wieder „Holz“ mit seiner Standard-Akzentfarbe, sonst bleiben Design und Akzentfarbe. Ist „Glas“ nicht gefunden, verrät die Diagnose nichts davon. *(neu in 0.53)*

### 4.16 Notizblock (NB) *(neu in 0.23)*

#### US-NB-01 Notizblock starten · S
Als Nutzer möchte ich bei einem eigenen Spiel mit Punkten einen Notizblock starten, damit die App die Punkte während des Spiels mitschreibt.
Bezug: FA-NB-01, FA-NB-02, FA-AB-07, E-51 → 3.5

- **AK-1:** Gegeben der Start, wenn ich „Notizblock“ wähle, dann sehe ich nur die aktiven eigenen Spiele mit Punkten; nach dem Spiel wähle ich den Tisch, bei nur einem passenden Tisch entfällt die Wahl.
- **AK-2:** Gegeben das Formular eines neuen Ergebnisses zu einem eigenen Spiel mit Punkten, dann startet ein Knopf neben der Überschrift „Ergebnis“ den Notizblock mit diesem Spiel und Tisch. Bei Catan, bei Spielen ohne Punkte, beim Bearbeiten und aus einer laufenden Partie fehlt der Knopf.
- **AK-3:** Gegeben Spiel und Tisch sind gewählt, dann öffnet sich der leere Notizblock mit dem Blatt „Los geht’s“ (US-NB-03); erst „Starten“ startet ihn. Zurück verwirft die Wahl.
- **AK-4:** Gegeben ein Notizblock läuft, dann zeigt der Start ihn mit Spiel, Tisch und Runde, und ein Tipp öffnet ihn; wähle ich „Partie“, weist die App auf den laufenden Notizblock hin und bietet „Zum Notizblock“ an. Läuft eine Catan-Partie, startet kein Notizblock, die App bietet „Zur Partie“ an.
- **AK-5:** Gegeben ein laufender Notizblock, wenn ich die App schließe und neu öffne, dann sind alle gespeicherten Runden und die Einstellungen unverändert.

#### US-NB-02 Runden eintragen und korrigieren · S
Als Nutzer möchte ich nach jeder Runde die Punkte aller Personen eintragen und Fehler korrigieren, damit Stand und Plätze jederzeit stimmen.
Bezug: FA-NB-03, FA-NB-04, E-54, E-55 → 3.5

- **AK-1:** Gegeben der Notizblock, dann sehe ich je Person eine Spalte und je Runde eine Zeile mit dem Stand nach der Runde und den Punkten der Runde, darunter die neue Runde und die Plätze nach dem Stand (geteilte Plätze wie 1, 2, 2, 4). Die Namenszeile bleibt beim Scrollen stehen; passen nicht alle Personen nebeneinander, verschiebe ich die Tabelle waagerecht, die Rundennummern bleiben stehen.
- **AK-2:** Gegeben ich tippe ein Feld der neuen Runde, dann erscheint die Tastatur des Geräts und darüber eine Leiste mit allen Personen, Name, Runde, der Zahl und einem Knopf ±, der das Vorzeichen wechselt; „Weiter“ springt zur nächsten Person, ein Tipp auf eine Person in der Leiste zu ihr.
- **AK-3:** Gegeben für alle Personen ist ein Wert eingetragen, wenn ich „Weiter“ bzw. „Fertig“ tippe oder die Tastatur schließe, dann ist die Runde gespeichert. Fehlt noch jemand, bleibt die Runde offen und die App sagt „Noch nicht alle eingetragen“.
- **AK-4:** Gegeben eine gespeicherte Runde, wenn ich eine Zahl antippe, dann kann ich sie ändern; Stand und Plätze folgen sofort. Tippe ich die Rundennummer an, fragt die App „Runde ‹n› löschen?“ und löscht sie nach Bestätigung.
- **AK-5:** Gegeben eine Eingabe, dann sind nur ganze Zahlen im Betrag bis 99 999 zulässig, auch für den Stand.

#### US-NB-03 Ziel und Rechenweise · S
Als Nutzer möchte ich je Notizblock ein Ziel und die Rechenweise festlegen, damit die App an das Ende erinnert und so rechnet, wie wir am Tisch zählen.
Bezug: FA-NB-05, FA-NB-06, E-52

- **AK-1:** Gegeben der Start eines Notizblocks, dann öffnet sich einmal das Blatt „Los geht’s“ mit „Ziel“ (Kein Ziel, Punkte, Runden) und „Rechnen“ (App rechnet, Selbst rechnen); Standard ist kein Ziel und „App rechnet“. Später öffnet der Regler im Kopf dasselbe Blatt als „Einstellungen“; Änderungen gelten nur für diesen Notizblock.
- **AK-2:** Gegeben „Punkte“ oder „Runden“, dann wähle ich 50, 100, 200, 500 bzw. 5, 10, 15, 20 oder unter „Andere“ eine eigene Zahl von 1 bis 99 999; der Kopf zeigt das Ziel als „100P“ bzw. „15R“.
- **AK-3:** Gegeben „Selbst rechnen“, dann tippe ich den neuen Stand ein und die App speichert die Differenz als Punkte der Runde; der Notizblock zeigt nur die Stände, die Plätze bleiben. Ändere ich einen Stand, bleiben die späteren Stände gleich. Umschalten ist jederzeit möglich, nichts geht verloren.
- **AK-4:** Gegeben ein Ziel, wenn eine gespeicherte Runde es erreicht, dann zeigt die App einmal „Ziel erreicht“ mit dem Stand nach Plätzen und den Knöpfen „Weiterspielen“ und „Ergebnis speichern“; danach erinnert sie nicht erneut, bis das Ziel geändert wird. Sie beendet den Notizblock nie selbst.

#### US-NB-04 Notizblock beenden · S
Als Nutzer möchte ich den Notizblock als Ergebnis speichern oder verwerfen, damit die Partie ohne Abschreiben in die Ergebnisse kommt.
Bezug: FA-NB-02, FA-NB-07, FA-AB-08 → 3.6

- **AK-1:** Gegeben mindestens eine Runde, wenn ich „Ergebnis speichern“ wähle, dann öffnet sich das Ergebnisformular mit den Ständen als Punkten, den Siegern daraus, Datum und Uhrzeit des Starts; Zurück führt in den Notizblock. Ohne Runde ist der Knopf nicht wählbar.
- **AK-2:** Gegeben das Formular aus dem Notizblock, wenn ich speichere, dann werden Ergebnis, Runden und Ziel gespeichert und der Notizblock in derselben Transaktion beendet; schlägt das Speichern fehl, läuft er weiter.
- **AK-3:** Gegeben der Notizblock, wenn ich „Beenden ohne Ergebnis“ wähle, dann fragt die App mit der Zahl der Runden nach und verwirft den Notizblock nach Bestätigung ohne Ergebnis.

#### US-NB-05 Runden im Ergebnis · S
Als Nutzer möchte ich die Runden eines gespeicherten Ergebnisses nachlesen und korrigieren, damit Fehler im Notizblock auch später behebbar sind.
Bezug: FA-NB-08, FA-NB-09, FA-ER-04, E-53

- **AK-1:** Gegeben ein Ergebnis mit Runden, dann zeigt die Detailansicht unter dem Ergebnis eine Karte „Runden“ mit der Zahl der Runden und dem Ziel; aufgeklappt zeigt sie den Notizblock zum Lesen.
- **AK-2:** Gegeben ich bearbeite ein Ergebnis mit Runden, dann steht statt der Punktfelder der Notizblock im Formular; ändere ich eine Zahl oder lösche eine Runde, folgen Punkte, Plätze und Sieger. Die letzte Runde lässt sich nicht löschen.
- **AK-3:** Gegeben ich schalte beim Bearbeiten auf „Sieger oder Rangfolge“, dann warnt die App, dass die Runden verloren gehen und das Ergebnis ohne Punkte nicht in Ø Punkte und Bestwerte eingeht; nach Bestätigung werden die Runden beim Speichern verworfen.
- **AK-4:** Gegeben Runden sind gespeichert, dann gehen sie in Version 1 nicht in die Statistik ein (PP-24).

#### US-NB-06 Bildschirm bleibt an im Notizblock · C *(neu in 0.49)*
Als bedienende Person möchte ich, dass der Bildschirm während des Notizblocks nicht ausgeht, damit ich das Gerät zwischen den Runden nicht jedes Mal entsperren muss.
Bezug: FA-NB-10, E-98

- **AK-1:** Gegeben die Einstellungen, dann gibt es den Schalter „Bildschirm beim Notizblock an“; Standard ist aus. *(Name geändert in 0.51)* Die Einstellung bleibt gespeichert.
- **AK-2:** Gegeben der Schalter ist an und ein Notizblock läuft, solange die App im Vordergrund ist, dann geht der Bildschirm nicht aus, auf jeder Seite der App; nach der Rückkehr in den Vordergrund gilt das wieder.
- **AK-3:** Gegeben der Notizblock endet (Ergebnis gespeichert oder „Beenden ohne Ergebnis“) oder der Schalter wird ausgeschaltet, dann gilt wieder die Bildschirmsperre des Geräts. Bei einer Catan-Partie bleibt sie immer.
- **AK-4:** Gegeben das Gerät oder der Browser kann den Bildschirm nicht anlassen, dann sagt die App das beim Schalter.

### 4.17 Rückmeldung (RM) *(neu in 0.54)*

#### US-RM-01 Feedback geben · C
Als Nutzer möchte ich dem Entwickler ohne Aufwand schreiben können, damit er weiß, dass ich die App nutze, und von Fehlern und Ideen erfährt.
Bezug: FA-RM-01, FA-RM-02, E-116

- **AK-1:** Gegeben die Einstellungen, dann steht zwischen Version und „Diagnose“ die Zeile „Feedback“; sie öffnet ein Blatt, das den Entwickler nennt und sagt, dass er sich über eine kurze Nachricht freut.
- **AK-2:** Gegeben das Blatt, wenn ich „Ich nutze die App“ wähle, dann öffnet sich mein Mailprogramm mit der Adresse und dem Betreff „Ich nutze BoardBrain ‹Version›“; die App sendet selbst nichts, und die Mail enthält außer der Versionsnummer nichts aus der App.
- **AK-3:** Gegeben das Blatt, wenn ich „Fehler oder Idee“ wähle, dann gilt dasselbe mit dem Betreff „Feedback zu BoardBrain ‹Version›“.
- **AK-4:** Gegeben das Blatt, dann steht dort die Adresse, und ein Tipp darauf kopiert sie; ohne Zugriff auf die Zwischenablage wird sie markiert.
- **AK-5:** Gegeben „Was ist neu?“ (US-UP-03), dann steht dort am Ende dieselbe Zeile „Feedback“; das Blatt öffnet sich darüber, und nach dem Schließen ist „Was ist neu?“ noch da.

---

## 5. Nicht-funktionale Anforderungen: Prüfkriterien

| ID | Prüfkriterium | Prüfart | Prio |
|---|---|---|---|
| NFA-ZF-01 | Alle Zufallswerte im Produktivcode stammen aus dem kryptografisch sicheren Generator der Laufzeitumgebung, auch dekorative; `Math.random` ist per Lint-Regel verboten; deterministische Quellen gibt es nur im Testcode | Code-Review, automatisierte Prüfung | M |
| NFA-ZF-02 | Die Umrechnung in Auswahlentscheidungen ist verzerrungsfrei, nachgewiesen durch vollständiges Durchzählen aller Eingabewerte; Chi-Quadrat-Tests über mindestens 100.000 Ziehungen bestehen für Personenlos, Reihenfolge, Kreuzungen, Kanten und Rohstoffe bei α = 0,001 je Test; ein einzelner Fehlschlag wird einmal wiederholt, erst ein zweiter gilt als Fehler | Automatisierter Test | M |
| NFA-ZF-03 | Die Zufallsquelle ist über eine Schnittstelle austauschbar; Tests laufen mit einer deterministischen Quelle reproduzierbar | Code-Review, automatisierter Test | M |
| NFA-PL-01 | Abnahme auf Android (Brave), iPhone und iPad (Safari, installiert) und Windows (Brave, installiert); Chrome als Vergleichsbrowser | Manueller Test | M |
| NFA-PL-02 | Eine gemeinsame Codebasis für alle Plattformen | Code-Review | M |
| NFA-PL-03 | Alle Funktionen außer Updates arbeiten im Flugmodus | Manueller Test | M |
| NFA-PL-04 | Alle Ansichten sind auf Smartphones im Hochformat und auf Tablets in Hoch- und Querformat ohne abgeschnittene Inhalte nutzbar; ein Smartphone im Querformat zeigt nur den Hinweis, das Gerät zu drehen *(geändert in 0.9, E-29)* | Manueller Test, automatisierter Test | M |
| NFA-DH-01 bis -03 | Keine Netzwerkzugriffe außer für Updates; keine Konten, keine Anmeldung, kein Tracking; eine Content-Security-Policy erlaubt nur die eigene Herkunft; Ende-zu-Ende-Tests schlagen bei Anfragen an fremde Adressen fehl | Code-Review, Netzwerkmitschnitt, automatisierter Test | M |
| NFA-DH-04 | Jeder Export enthält eine Formatversion; Import älterer Versionen ist durch Tests abgedeckt | Automatisierter Test | M |
| NFA-DH-05 | Jeder Datensatz hat eine zufällige, weltweit eindeutige Kennung | Code-Review | M |
| NFA-GB-01 | Eigenständiges, modernes Erscheinungsbild | Abnahme durch Product Owner | S |
| NFA-GB-02 | Dunkelmodus mit mitteldunklen Tönen, kein reines Schwarz | Abnahme durch Product Owner | M |
| NFA-GB-04 | Mikroanimationen bei Hover bzw. Berührung | Manueller Test | C |
| NFA-GB-05 | Alle Farben stammen aus zentralen Design-Tokens; keine Farbwerte im übrigen Code | Code-Review | M |
| NFA-GB-06 | Keine Original-Grafiken des Spiels | Abnahme durch Product Owner | M |
| NFA-I18N-01, -02 | Alle sichtbaren Texte stammen aus ausgelagerten Sprachdateien; keine festen Texte im Code | Code-Review, automatisierte Prüfung | M |
| NFA-EW-01 bis -06 | Spiele als Module, Regeln als Bausteine, Brettmodell mit optionalem Feldinhalt, Datenmodell ohne Hindernis für Synchronisation | Architektur-Review | M |
| NFA-EW-07 | Spiellogik und Zufall durch automatisierte Tests abgesichert, einschließlich aller Abnahmekriterien zu LS, PL und SR | Automatisierter Test | M |
| NFA-EW-08 | Die Behandlung von Sackgassen ist ein austauschbarer Baustein; die Sackgassenquote bei 4 Personen wird ohne Zufall exakt nachgewiesen (1/4096), in Tests gemessen und dokumentiert *(ergänzt in 0.47)* | Automatisierter Test | S |

Barrierefreiheit ist kein Ziel von Version 1 (E-24) und wird nicht geprüft. *(ergänzt in 0.5)*

---

## 6. Rückverfolgbarkeit

| Anforderung | User Stories |
|---|---|
| FA-SP-01 | US-SP-01 |
| FA-SP-02 | US-SP-02 |
| FA-SP-03 | US-SP-03 |
| FA-SP-04 | US-SP-04 |
| FA-SP-05 | US-SP-02, US-PG-03 |
| FA-SP-06 | US-SP-05, US-VW-02 |
| FA-SP-07 | US-SP-02, US-VW-07, US-ER-02 |
| FA-PG-01 | US-PG-01 |
| FA-PG-02 bis FA-PG-04 | US-PG-02; FA-PG-04 auch US-PG-03, US-VW-02 |
| FA-PG-05 | US-PG-03 |
| FA-PG-06 | US-PG-04 |
| FA-PG-07, FA-PG-08 | US-PG-03 |
| FA-PG-09 | US-PG-01, US-PG-02, US-VW-01, US-VW-02, US-VW-06 |
| FA-PG-10 | US-PG-02, US-AB-01 |
| FA-VW-01 | US-VW-01, US-VW-06 |
| FA-VW-02 | US-VW-02 |
| FA-VW-03 | US-VW-03 |
| FA-VW-04 | US-VW-04, US-VW-07 |
| FA-VW-05 | US-VW-01, US-VW-03, US-VW-04 |
| FA-VW-06 | US-VW-05 |
| FA-VW-07 | US-VW-08 |
| FA-VW-08 | US-VW-09 |
| FA-AB-01 | US-SP-01, US-AB-01 |
| FA-AB-02 | US-SP-04, US-AB-01 |
| FA-AB-03 | US-AB-02 |
| FA-AB-04 | US-AB-03 |
| FA-AB-05, FA-AB-10 | US-AB-04 |
| FA-AB-06 | US-AB-06 |
| FA-AB-07 | US-AB-05 |
| FA-AB-08 | US-AB-06 |
| FA-AB-09 | US-VW-02, US-VW-03, US-VW-04, US-EI-03, US-DS-02 |
| FA-AB-11 | US-AB-07 |
| FA-LS-01, FA-LS-03, FA-LS-04 | US-LS-02 |
| FA-LS-02 | US-LS-03 |
| FA-LS-07 | US-AB-01, US-LS-03, US-PL-05, US-SR-01 |
| FA-LS-05, FA-LS-06 | US-LS-01 |
| FA-PL-01 | US-PL-02, US-PL-03 |
| FA-PL-02 bis FA-PL-04 | US-PL-02 |
| FA-PL-05, FA-PL-06 | US-PL-04 |
| FA-PL-07, FA-PL-08 | US-PL-01 |
| FA-PL-09 | US-PL-05 |
| FA-SR-01 bis FA-SR-05 | US-SR-01 |
| FA-IN-01, FA-IN-08 | US-IN-02 |
| FA-IN-02 | US-IN-01 |
| FA-IN-03 bis FA-IN-05 | US-IN-03 (nach Version 1) |
| FA-IN-06 | US-IN-04 |
| FA-IN-07 | US-IN-03 (nach Version 1) |
| FA-ER-01, FA-ER-02, FA-ER-07 | US-SP-01, US-ER-01 |
| FA-ER-03 | US-ER-01, US-ER-02 |
| FA-ER-04 | US-ER-05 |
| FA-ER-05 | Abgrenzung, keine Story |
| FA-ER-06 | US-ER-02 |
| FA-ER-08 | US-ER-04 |
| FA-ER-09 | US-ER-03 |
| FA-ER-10 | US-ER-01, US-AB-06, US-AB-07 |
| FA-ER-11 | US-ER-02 |
| FA-ER-12 | US-ER-06 |
| FA-ER-13 | US-ER-04 |
| FA-NB-01 | US-NB-01 |
| FA-NB-02 | US-NB-01, US-NB-04 |
| FA-NB-03, FA-NB-04 | US-NB-02 |
| FA-NB-05, FA-NB-06 | US-NB-03 |
| FA-NB-07 | US-NB-04 |
| FA-NB-08, FA-NB-09 | US-NB-05 |
| FA-NB-10 | US-NB-06 |
| FA-RM-01, FA-RM-02 | US-RM-01 |
| FA-ST-01, FA-ST-02, FA-ST-05 | US-ST-01 |
| FA-ST-03 | US-ST-02 |
| FA-ST-04 | US-ST-04 |
| FA-ST-06, FA-ST-07, FA-ST-10 | US-ST-03 |
| FA-ST-08 | US-ST-05 |
| FA-ST-09 | US-ST-06 |
| FA-ST-11 | US-ST-07 |
| FA-EI-01 | US-EI-01, US-EI-03 |
| FA-EI-02 | US-EI-02 |
| FA-EI-03 | US-EI-04 |
| FA-EI-04 | US-EI-06 |
| FA-EI-05 | US-EI-07 |
| FA-EI-06 | US-EI-05 |
| FA-EI-07 | US-EI-03 |
| FA-EI-08 | US-EI-02 |
| FA-EI-09 | US-EI-01, US-EI-02 |
| FA-EI-10 | US-EI-03 |
| FA-EI-11 | US-EI-04 |
| FA-EI-12 | US-EI-01, US-EI-03 |
| FA-EI-13 | US-EI-03 |
| FA-DS-01 | US-DS-01, US-DS-02 |
| FA-DS-02 | US-DS-01, US-EI-03, US-EI-06 |
| FA-DS-03 | US-DS-04 |
| FA-DS-04, FA-DS-05 | US-DS-01, US-DS-02, US-UP-02, US-VW-07 |
| FA-DS-06 | US-DS-03 |
| FA-DS-07 | US-DS-01, US-DS-02 |
| FA-DS-08 | US-DS-02 |
| FA-UP-01, FA-UP-02 | US-UP-01 |
| FA-UP-03 | US-UP-02 |
| FA-UP-04 | US-UP-03 |
| FA-IS-01 | US-IS-01 |
| FA-IS-02 | US-IS-02 |
| FA-IS-03 | US-IS-03 |
| NFA-GB-03 | US-GB-01 |
| Übrige NFA | Kapitel 5 |

---

## 7. Bestätigte Annahmen

Die folgenden Punkte wurden in der Klärung nicht ausdrücklich entschieden, in dieser Spezifikation festgelegt und vom Product Owner am 05.10.2026 bestätigt (A-02 in geänderter Fassung).

| ID | Annahme |
|---|---|
| A-01 | Die Palette der Gruppenfarben umfasst 12 Farben; eine Gruppe hat daher höchstens 12 Mitglieder. |
| A-02 | Personen-, Gruppen- und Spielnamen sind app-weit eindeutig. *(geändert in 0.2 und 0.11)* |
| A-03 | Der Export eines Spiels umfasst alle Partien dieses Spiels über alle Gruppen. |
| A-04 | Schritte können wiederholt werden, solange die Partie läuft, also auch nach Abschluss der Generierung. |
| A-05 | Die Wiederholung von LS-02 verwirft die Platzierung, nicht aber bereits gezogene Startrohstoffe. |
| A-06 | Während einer Partie wird kein Update angewendet; der Hinweis sagt, dass sie zuerst beendet werden muss. *(geändert in 0.35)* |
| A-07 | Die Catan-Farben einer Partie werden im Ergebnis gespeichert, gehen aber nicht in die Statistik ein. |
| A-08 | Bei Catan ist „Basisspiel“ vorausgewählt; die zuletzt gewählten Optionen werden nicht gemerkt. |
| A-09 | LS-02 ist immer aktiv, weil die Platzierung zum Kern gehört; ohne Platzierung bestimmt LS-02 weiterhin die Startperson und die Reihenfolge der Startrohstoffe. |
| A-10 | Eine Sammelentscheidung für gleichartige Importkonflikte wird nicht angeboten (geparkt als PP-18). |

---

## 8. Ergebnis der Architekturphase und der Setup-Planung

Die in Version 0.3 an die Architekturphase übergebenen Punkte sind gelöst. Die technische Ausgestaltung beschreibt BoardBrain_Architektur.md (v0.1).

| Thema | Lösung | Bezug |
|---|---|---|
| Technologiewahl | PWA mit TypeScript, React, Motion und Vite; Fachlogik framework-frei; Speicher IndexedDB mit Dexie | ADR-001 bis ADR-007 |
| Exportformat | Versioniertes JSON mit Migrationskette; Teilen-Menü bzw. Download; kein QR-Code | ADR-012, 3.9 |
| Speicherpersistenz unter iOS | Nutzung nur als installierte App; persistenter Speicher wird angefordert und überwacht | ADR-016, 3.13, US-IS-01, US-IS-03 |
| Unsichtbare Sackgassen | Verdeckte Vorausberechnung aller verbleibenden Gebäude als austauschbare Strategie | ADR-010, 3.2 |
| Persistenz der laufenden Partie | Schrittergebnis wird vor der Animation gespeichert; unterbrochene Animation wird wiederholt | ADR-014, 3.5, US-AB-05 |
| Kennungen und Zuordnungen | UUID Version 4; Zuordnungen nur im Speicher während eines Imports | ADR-011, 3.9 |
| Sicherungspunkte | Im Exportformat in derselben Datenbank; Wiederherstellung in einer Transaktion | ADR-013, 3.10 |
| Ton | Web Audio mit Audio-Session „ambient“; nach Version 1 (E-38) | ADR-017, US-IN-03 |
| Update-Mechanismus | Kontrollierte Umschaltung über versionierte Caches; Sicherungsdialog | ADR-015, 3.12, US-UP-01, US-UP-02 |

Ergebnisse der Setup-Planung *(ergänzt in 0.5)*:

| Thema | Lösung | Bezug |
|---|---|---|
| Dauerhafte Adresse | `https://boardbrain.github.io/` über die Organisation `boardbrain` | OP-12, E-21, ADR-022 |
| Arbeitsweise | Story-Bündel in Arbeitsbranches; Claude Code eröffnet Pull Requests, der Product Owner nimmt ab und mergt; Haltepunkte | EP-10 bis EP-12, E-22, ADR-023 |
| Erste Veröffentlichung | Platzhalter-Release 0.1.0 ohne Service Worker | EP-02, E-25 |
| Vorabversionen | 0.x nach abgeschlossenen Inkrementen unter der echten Adresse, Daten ohne Versprechen, erste 0.2.0 nach I2 | EP-02, E-40, OP-13 geklärt |
| Arbeitsregeln | Entwicklungsrichtlinien und `CLAUDE.md` im Repository | EP-12 |

OP-13 (Vorabversionen) ist seit 0.18 geklärt (E-40).
