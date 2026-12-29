# BoardBrain – Abnahme-Checkliste

| Feld | Inhalt |
|---|---|
| Projekt | BoardBrain |
| Dokumenttyp | Manuelle Abnahme auf echten Geräten vor jedem Release |
| Version | 0.18 |
| Status | Angelegt mit Bündel I1-D; die Punkte späterer Inkremente gelten ab dem genannten Inkrement |
| Stand | 29.12.2026 |
| Grundlage | BoardBrain_Architektur.md (12.1, 13.1, 13.6, 14.6), BoardBrain_Spezifikation.md (2.5, Kapitel 5), Entwicklungsrichtlinien.md (3.8) |
| Sprache | Deutsch |

## Änderungshistorie

| Version | Datum | Änderung |
|---|---|---|
| 0.1 | 27.10.2026 | Erstfassung mit I1-D: Geräte, Vorbereitung, Installation, Start im Flugmodus, Brett; Punkte der Inkremente I2 bis I5 vorgemerkt |
| 0.2 | 28.10.2026 | K-15 mit K-3: eingefahrene Kartenhand auf dem Smartphone, Antippen und langes Drücken; auf Tablet und PC bleibt die Hand aufgefächert |
| 0.3 | 28.10.2026 | K-16 mit K-4: Druckzustand, kein Browsermenü, keine Linkvorschau und kein Markieren beim langen Drücken; Grenze der automatischen Tests bei der Linkvorschau (5) |
| 0.4 | 29.10.2026 | Zuschnitt von I2 (Spezifikation 0.12): K-13 (Ton) gilt ab I2, K-14 (Installationshinweis) ab I4 |
| 0.5 | 09.11.2026 | I2-D: `#/brett` entfällt, K-4 und K-5 prüfen das Brett in der Platzierung; K-8 mit aufgedeckten Startrohstoffen |
| 0.6 | 11.11.2026 | D-2: K-13 (Ton) zurückgestellt, Klänge nach Version 1 (Anforderungsdokumentation E-38) |
| 0.7 | 12.11.2026 | OP-13: lokale Abnahme-App auf Port 4174 mit `npm run build:acceptance` und `npm run preview:acceptance` als „BoardBrain Dev“ mit lila Symbol (V-1, Anforderungsdokumentation E-40) |
| 0.8 | 02.12.2026 | Zuschnitt von I4 (Anforderungsdokumentation E-63): im Safari-Tab mit gespeicherten Daten zusätzlich „Daten sichern“ (K-12); K-13: Kopfzeile „Grundlage“ ohne veraltete Versionsnummern |
| 0.9 | 04.12.2026 | I4-C: K-11 nennt den Ort des Speicherstatus (Erklärblatt ⓘ, Warnung oben); K-17 neu: Hinweis zum Datenverlust auf dem Gerät |
| 0.10 | 05.12.2026 | I4-D: V-4 neu (Update in der Abnahme-App), K-10 mit dem neuen Ablauf (Hinweis „Neue Version“, während der Partie ohne Knopf, Blatt, Sperre, Bestätigung); Übergang von 0.3.x unter Safari (5) |
| 0.11 | 06.12.2026 | K-37: K-10 und K-17 mit dem Tipp auf den ganzen Hinweis („Neue Version ›“, „Warum ein Backup?“) statt „Aktualisieren“ und „Lesen“; laufende Partie am Stapel „Partie“ |
| 0.12 | 10.12.2026 | I4-G: K-12 mit „Backup speichern“ statt „Daten sichern“ (Spezifikation 0.42); die Sperre zeigt nur die Abnahme-App oder die veröffentlichte App |
| 0.13 | 22.12.2026 | I6-B2: K-18 „Bildschirm beim Notizblock an“ und K-19 „Was ist neu?“ neu; K-10 endet mit „Was ist neu?“ statt der kurzen Meldung |
| 0.14 | 23.12.2026 | I6-D: K-20 „Hover am PC und Seitenwechsel“ neu (NFA-GB-04) |
| 0.15 | 25.12.2026 | I6-D2: K-21 „Kopf beim Hochscrollen“ neu (E-115) |
| 0.16 | 26.12.2026 | K-55: K-15 nennt den sanften Bogen der ausgefahrenen Kartenhand und die gehobene gewählte Karte |
| 0.17 | 27.12.2026 | K-43: K-22 „Spieler-Logos“ neu |
| 0.18 | 29.12.2026 | K-59: K-23 „Feedback“ neu (US-RM-01) |

## 1. Zweck

Automatische Tests laufen in nachgebildeten Browsern. Ob die App auf echten Geräten installiert werden kann, im Flugmodus startet und gut aussieht, zeigt nur ein Test von Hand (Architektur 14.6, NFA-PL-01). Vor jedem Release arbeitet der Product Owner diese Liste auf allen Geräten ab und vermerkt das Ergebnis im Pull Request nach `main` (Entwicklungsrichtlinien 3.8). Vor Release 1.0 dient sie auch der Abnahme einzelner Bündel; dann genügen die Punkte, die das Bündel im Umsetzungsplan nennt.

Ein Punkt gilt erst ab dem Inkrement in der Spalte „ab“. Ein Punkt, der scheitert, wird als Issue erfasst und vor dem Release behoben.

## 2. Geräte (NFA-PL-01)

| Kürzel | Gerät | Browser | Nutzung |
|---|---|---|---|
| A | Galaxy S26 | Brave, Chrome zum Vergleich | im Browser-Tab und installiert |
| I | iPad | Safari | installiert; im Tab nur die Installationsanleitung (ab I4, US-IS-01) |
| P | iPhone | Safari | installiert; es gibt kein eigenes Gerät, ein geliehenes genügt; nur mit der veröffentlichten App, weil fremde Geräte das lokale Zertifikat nie bekommen (Architektur 16.6) |
| W | Windows 11 | Brave | im Browser-Tab und installiert |

## 3. Vorbereitung

| Nr. | Schritt |
|---|---|
| V-1 | Vor 1.0: auf dem PC `npm run build:acceptance` und `npm run preview:acceptance`; die Geräte öffnen `https://192.168.178.20:4174/` und installieren „BoardBrain Dev“ mit lila Symbol (Architektur 16.6). Ab 1.0: `https://boardbrain.github.io/`. Der Entwicklungsserver (Port 5173) hat keinen Service Worker und eignet sich nicht für diese Liste (Architektur 11.4). |
| V-2 | Auf jedem Gerät `#/diagnose` öffnen: Alle Prüfwerte sind „vorhanden“, die Version stimmt. |
| V-3 | War BoardBrain unter derselben Adresse schon installiert, die alte App vorher entfernen, damit kein älterer Stand im Cache liegt. |
| V-4 | Für K-10 (ab I4): nach der Installation ein zweites Mal `npm run build:acceptance`; der laufende `preview:acceptance` liefert den neuen Build sofort aus. Beide Builds tragen dieselbe Versionsnummer, darum nennt der Titel des Blatts zusätzlich den Zeitpunkt des Builds (Architektur 11.4). |

## 4. Prüfpunkte

| Nr. | ab | Prüfung | Erwartung | A | I | P | W |
|---|---|---|---|---|---|---|---|
| K-1 | I1 | Installieren: Android „Zum Startbildschirm hinzufügen“ bzw. „App installieren“, iOS „Teilen“ → „Zum Home-Bildschirm“, Windows Symbol „App installieren“ in der Adressleiste | Symbol D8 (zwei Karten) und Name „BoardBrain“ erscheinen; unter Android rund zugeschnitten ohne abgeschnittene Karten | ☐ | ☐ | ☐ | ☐ |
| K-2 | I1 | Installierte App starten | Eigenes Fenster ohne Adressleiste; unter Android kurz das Startbild mit dem Symbol auf dunklem Grund; in der Diagnose „Als App installiert: ja“ | ☐ | ☐ | ☐ | ☐ |
| K-3 | I1 | Statusleiste und Ränder (iOS, Android) | Dunkle Statusleiste, kein Inhalt unter Uhrzeit, Kamera oder Gestenleiste verdeckt | ☐ | ☐ | ☐ | – |
| K-4 | I1 | App einmal öffnen, in der Diagnose „Offline bereit: ja“ abwarten (ggf. einmal neu laden), App schließen, Flugmodus an, App starten (NFA-PL-03) | Die App startet; Start, Verwaltung, Diagnose und „Neue Partie“ sind erreichbar, gespeicherte Daten sind da | ☐ | ☐ | ☐ | ☐ |
| K-5 | I1 | Brett in der Platzierung einer Partie, leeres Brett vor dem ersten Gebäude (seit I2-D; bis dahin `#/brett`); Smartphone hochkant, Tablet hochkant und quer (US-PL-01, NFA-PL-04) | 19 Holzfelder mit Spitze oben in Reihen 3, 4, 5, 4, 3, vollständig sichtbar, ohne Scrollen, wie in `docs/design/i1d-board-final-preview.html` | ☐ | ☐ | ☐ | ☐ |
| K-6 | I1 | Smartphone ins Querformat drehen (E-29) | Nur der Hinweis, das Gerät zu drehen | ☐ | – | ☐ | – |
| K-7 | I2 | Vollständige Generierung mit 4 Personen in beiden Spielversionen | Alle Schritte laufen durch; Gebäude und Straßen in den Catan-Farben, Siedlung und Stadt an der Form unterscheidbar | ☐ | ☐ | ☐ | ☐ |
| K-8 | I2 | Neustart mitten in der Generierung (App schließen, wieder öffnen; US-AB-05) | Die Partie läuft beim zuletzt gespeicherten Schritt weiter; ein noch nicht geloster Schritt erscheint ohne Ergebnis, aufgedeckte Startrohstoffe bleiben aufgedeckt (I2-D) | ☐ | ☐ | ☐ | ☐ |
| K-9 | I4 | Vollsicherung über das Teilen-Menü (US-EI-01) und Import auf einem zweiten Gerät (US-EI-03) | Datei lässt sich teilen; nach dem Import sind die Daten auf dem zweiten Gerät vollständig | ☐ | ☐ | ☐ | ☐ |
| K-10 | I4 | Update (US-UP-01, US-UP-02; V-4): Partie starten, App schließen und wieder öffnen; Partie beenden; auf „Neue Version“ tippen, im Blatt einmal „Abbrechen“, dann „Mit Backup aktualisieren“ | Während der Partie steht oben „Neue Version“ ohne Pfeil mit „Zum Aktualisieren Partie beenden“ und lässt sich nicht antippen, die alte Version bleibt auch nach dem Neustart; nach dem Ende zeigt der Hinweis „Neue Version ›“ und öffnet beim Tipp das Blatt; „Abbrechen“ ändert nichts; das Backup lässt sich teilen bzw. speichern, dann lädt die App neu und zeigt bei neuer Versionsnummer „Was ist neu?“ mit „Aktualisiert auf …“ (K-19), bei gleicher nur kurz „Aktualisiert auf …“; Daten vollständig, unter Sicherung der Sicherungspunkt „Vor Update“; die Diagnose nennt unter „Builds“ den neuen Build, wie in `docs/design/i4d-updates-final-preview.html` | ☐ | ☐ | ☐ | ☐ |
| K-11 | I4 | Persistenter Speicher (US-IS-03) | In der installierten App zeigt das Erklärblatt (ⓘ) im Reiter „Sicherung“ „Geschützt“ und keine Warnung; im Browser-Tab ohne Schutz steht oben die Warnung mit Ursachen | ☐ | ☐ | ☐ | ☐ |
| K-12 | I4 | iOS: Seite im Safari-Tab öffnen (US-IS-01) | Ausschließlich die bebilderte Installationsanleitung; liegen im Tab schon Daten, zusätzlich „Schon Daten hier?“ mit „Backup speichern“ (US-IS-01 AK-4); nicht im Entwicklungsserver, nur in der Abnahme-App oder der veröffentlichten App | – | ☐ | ☐ | – |
| K-13 | nach Version 1 | Ton mit und ohne Stummschaltung, während Musik läuft (US-IN-03, FA-IN-07); zurückgestellt in 0.6, E-38 | Stummschalter wird respektiert; laufende Musik wird nicht unterbrochen | – | – | – | – |
| K-14 | I4 | Installationshinweis im Browser-Tab (US-IS-02) | Erscheint unter Android und Windows, lässt sich wegklicken und kommt nicht wieder | ☐ | – | – | ☐ |
| K-15 | I1 | Smartphone: auf einer Unterseite (z. B. Personen) kurz auf das kleine „Start“ tippen; zurück, dann lange auf eine kleine Karte drücken und daneben tippen. Tablet und PC: eine Unterseite öffnen (Architektur 13.1, K-3) | Smartphone: Tippen führt sofort zum Start, dort ist die Hand auf einem sanften Bogen aufgefächert, „Start“ und „Einstellungen“ ragen nicht über die mittlere Karte; langes Drücken fächert die Hand mit Namen über abgedunkeltem Inhalt auf, ohne Browsermenü, ohne blaue Markierung und ohne Seitenwechsel; Tipp daneben fährt sie wieder ein; wie in `docs/design/k3-card-hand-final-preview.html`. Tablet und PC: Die Hand bleibt aufgefächert, die Karten liegen auf einem sanften Bogen, nur die gewählte steht etwas höher, alle Namen sind ganz zu lesen | ☐ | ☐ | ☐ | ☐ |
| K-16 | I1 | Personen mit einigen Karten öffnen: Karten, Pillen, „Speichern“ und „Zurück“ kurz antippen; eine Personenkarte, einen Knopf und eine Überschrift lange drücken, auch lange drücken und dabei wegziehen; lange ins Namensfeld drücken; am PC Rechtsklick auf eine Karte (K-4) | Keine blaue Tipp-Markierung, kein Browsermenü, keine Linkvorschau, nichts markiert; Knöpfe schimmern kurz in ihrer Textfarbe, Karten heben sich weich und werden dunkler und gehen nach dem Loslassen oder Wegziehen zurück, wie in `docs/design/k4-touch-final-preview.html`; Antippen einer Karte öffnet sofort die Person; im Namensfeld erscheint das Menü mit „Einfügen“; am PC erscheint das Kontextmenü | ☐ | ☐ | ☐ | ☐ |
| K-17 | I4 | Erste Daten anlegen und zum Start (US-DS-04) | Der Hinweis „Warum ein Backup?“ steht auf dem Start über dem Logo und verschiebt nichts, bis er gelesen ist; ein Tipp darauf öffnet ihn als eigene Seite; der Kasten oben passt zum Gerät (installiert oder Tab, Browser); erst nach 15 s lässt er sich schließen, danach kommen Banner und Hinweis nicht wieder | ☐ | ☐ | ☐ | ☐ |
| K-18 | I6 | Bildschirmsperre des Geräts auf die kürzeste Zeit stellen; in den Einstellungen „Bildschirm beim Notizblock an“ einschalten, einen Notizblock starten und das Gerät länger als diese Zeit liegen lassen, auch auf einer anderen Seite der App; kurz zu einer anderen App wechseln und zurück, wieder warten; dann den Notizblock beenden und warten (US-NB-06) | Solange der Notizblock läuft, bleibt der Bildschirm an, auch nach der Rückkehr in die App; nach dem Ende geht er wieder aus. Kann es ein Gerät nicht, ist der Schalter ausgegraut und sagt das | ☐ | ☐ | ☐ | ☐ |
| K-19 | I6 | Nach einem Update auf eine neue Versionsnummer (K-10; Builds zwischen zwei Releases tragen dieselbe) „Was ist neu?“ lesen, „Frühere Versionen“ auf- und zuklappen, „Verstanden“; App schließen und wieder öffnen; Einstellungen, Zeile „Version“ antippen (US-UP-03) | Das Blatt öffnet sich nach dem Update genau einmal von selbst und zeigt nur die neueste Version; nach einem Build mit derselben Nummer erscheint nur kurz „Aktualisiert auf …“; frühere klappen darunter auf; über „Version“ lässt es sich jederzeit wieder öffnen | ☐ | ☐ | ☐ | ☐ |
| K-20 | I6 | Am PC mit der Maus über Karten, Knöpfe, Reiter, Zeilen und die Karten der Kartenhand fahren, auch über ein ausgegrautes „Speichern“; auf Handy und Tablet dieselben Stellen antippen; auf dem Start eine Karte der Kartenhand gedrückt halten; einige Seiten öffnen und zurückgehen (NFA-GB-04) | Am PC heben sich Karten leicht und werden etwas heller, Knöpfe, Reiter und Zeilen schimmern schwach, der Zeiger ist die Hand; Ausgegrautes bleibt ruhig mit Pfeil. Auf Handy und Tablet bleibt nach dem Antippen nichts angehoben. Die gedrückte Karte der Hand hebt sich, ohne dass unten eine Kante erscheint. Die alte Seite geht weich in die neue über, ohne dass der Bildschirm dazwischen leer wird oder flackert; die neue reagiert sofort | ☐ | ☐ | ☐ | ☐ |
| K-21 | I6 | Einen Tisch mit vielen Ergebnissen öffnen, Reiter „Ergebnisse“: langsam und schnell nach unten und wieder hoch wischen, mit dem Finger auf halbem Weg anhalten und loslassen, unten und oben über den Rand hinaus ziehen; Tablet quer und PC: weit unten den Reiter wechseln. Danach weit unten auf „Personen“ Suche und Plus antippen, in der Spielliste umsortieren, bei den Ergebnissen filtern (E-115) | Der Kopf mit Filter verschwindet beim Lesen und folgt beim Hochscrollen dem Finger ohne Zittern; erst nach dem Loslassen rastet er ein. Das Nachfedern am Rand holt ihn nicht hervor. Der Inhalt darunter schimmert nur verschwommen durch, die Uhrzeit bleibt lesbar. Tablet quer und PC: Name, Reiter und Plus in einer Zeile, der neue Reiter beginnt direkt darunter. Suche, Plus und Sortieren: Die Seite gleitet nach oben, ohne Sprung oder Flackern, die Bildschirmtastatur erscheint. Filter: Die neue Liste beginnt direkt darunter | ☐ | ☐ | ☐ | ☐ |
| K-22 | I6 | Eine Person mit einem Emoji am Anfang anlegen, z. B. „🦊 Fuchs“, an einen Tisch setzen; Personenkarten, Tischseite und Statistik ansehen; Tablet: die Personenliste mehrmals drehen (K-43) | Buchstaben und Emojis stehen mittig in den Kreisen, auch im Verlauf der Statistik; das Emoji ist ganz, kein Kreis ist abgeschnitten; „🦊 Fuchs“ steht in den Listen bei F; nach dem Drehen gleicher Abstand zwischen den Kartenreihen | ☐ | ☐ | ☐ | ☐ |
| K-23 | nach I6 | Einstellungen, „Feedback“: „Ich nutze die App“ antippen und eine Mail abschicken, zurück in der App „Fehler oder Idee“ antippen, dann auf die Adresse tippen und sie irgendwo einfügen; dasselbe Blatt aus „Was ist neu?“ öffnen und schließen (US-RM-01) | Das Mailprogramm öffnet sich mit Adresse und passendem Betreff samt Version, die Mail kommt an; ohne eingerichtetes Mailprogramm bleibt die App stehen und die Adresse lässt sich kopieren; nach dem Schließen ist „Was ist neu?“ noch da | ☐ | ☐ | ☐ | ☐ |

## 5. Bekannte Grenzen der automatischen Tests

- Den Start ohne Netz prüft der Ende-zu-Ende-Test nur in Chromium, weil Playwrights WebKit unter Windows jedes Neuladen im Offline-Modus abbricht (Architektur 14.5). Für Safari zählt deshalb K-4 auf iPad und iPhone.
- Den ersten Übergang von einer Version ohne Zeiger (bis 0.3.x) auf das neue Update-Verfahren übernimmt der Browser wie bisher, sobald alle Fenster geschlossen sind (Architektur 11.5, R1). Safari verwirft dabei einen Service Worker, der beim Schließen noch installiert wird; unter iPadOS und iOS kann es deshalb zweimal Schließen und Öffnen brauchen.
- WebKit unter Windows nähert Safari nur an; Installation, Startbild und Statusleiste (K-1 bis K-3) gibt es nur auf echten Geräten.
- Linkvorschau und Tipp-Markierung (`-webkit-touch-callout`, `-webkit-tap-highlight-color`) kennt Playwrights WebKit nicht; die Tipp-Markierung prüft der Ende-zu-Ende-Test nur in Chromium, die Linkvorschau nur K-16 auf dem iPad. Echtes langes Drücken stellt Playwright nicht nach; der Test schickt die Ereignisse des Browsers selbst (`tests/e2e/touch.spec.ts`).
