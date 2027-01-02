# BoardBrain – Architektur

| Feld | Inhalt |
|---|---|
| Projekt | BoardBrain |
| Dokumenttyp | Architektur und Technologieentscheidungen |
| Version | 0.107 |
| Status | Final – freigegeben für die Durchführung des Setups und die Umsetzung |
| Stand | 02.01.2027 |
| Grundlage | BoardBrain_Anforderungsdokumentation.md, BoardBrain_Spezifikation.md |
| Sprache | Deutsch |

## Änderungshistorie

| Version | Datum | Änderung |
|---|---|---|
| 0.1 | 06.10.2026 | Erstfassung nach Klärung von OP-01, OP-02, OP-09 und der Übergabepunkte aus Kapitel 8 der Spezifikation v0.3 |
| 0.2 | 06.10.2026 | Ergebnisse der Setup-Planung: ADR-022 angenommen (`https://boardbrain.github.io/`); neue ADR-023 (Branch- und Release-Modell), ADR-024 (Prettier), ADR-025 (Fehlerbehandlung); Stack um Formatierer, Prüfwerkzeuge und Node.js-Version ergänzt (3.1); Modul `core/shared` (4.3); Fehlerbehandlung (neu 4.6); Content-Security-Policy als Meta-Tag (12.4); Diagnoseansicht (13.1); CSS-Animationen verboten (13.6); Teststrategie präzisiert (14.1, 14.5, 14.6); Ordnerstruktur vervollständigt (15); Kapitel 16 neu gefasst (Werkzeuge, Befehle, Branches und Auslieferung, `CLAUDE.md`, Claude Code, lokales HTTPS); Risiken und offene Punkte aktualisiert (18); nächste Schritte (19) |
| 0.3 | 06.10.2026 | Lizenz in der Ordnerstruktur auf PolyForm Strict License 1.0.0 geändert (15; Anforderungsdokumentation E-23) (PR #1) |
| 0.4 | 07.10.2026 | Ergebnisse des Setups: Node.js 26 statt 24 (3.1, 16.1); TypeScript 6, React Compiler über `@rolldown/plugin-babel` (3.1); ESLint 10 ohne `eslint-plugin-react`, Ersatzregeln über `no-restricted-syntax` (neu ADR-026; 3.1, 13.3, 14.7, ADR-018); Markdown von Prettier ausgenommen (3.1); Ende-zu-Ende-Tests lokal über HTTPS mit ignorierten Zertifikatsfehlern (14.5); `tsconfig.node.json` (15); Berechtigungen für PowerShell und keine Hinweise auf Claude in Commits und Pull Requests (16.5); Zertifizierungsstelle nicht auf dem iPhone (16.6); Code durchgehend englisch, auch Kommentare und Testnamen (neu ADR-027; 4.5, 16.4, ADR-008) (PR #2) |
| 0.5 | 07.10.2026 | Job `e2e` im offiziellen Playwright-Container statt Browserinstallation auf dem Runner; Vorjob `playwright-version` liest den Tag aus `package-lock.json` (16.3) (PR #6) |
| 0.6 | 07.10.2026 | Nächste Schritte nach Abschluss des Setups: Umsetzung nach `docs/Umsetzungsplan.md`, Design OP-11 parallel zu I1 und OP-06 vor I5; `core/placement` als erstes Bündel von I2 (19) |
| 0.7 | 07.10.2026 | Bündel I1-A: Codeskizzen in 6.1 und 6.2 an die Umsetzung angeglichen (`type` statt `interface` nach der ESLint-Regel `consistent-type-definitions`, Dateinamen in camelCase, `pick` ohne `!`); Testquellen über `@tests/…` und Regel `production-not-to-tests` (6.1, 14.2) (PR #11) |
| 0.8 | 07.10.2026 | Bündel I1-B: Textschlüssel der Spielmodule ohne Abhängigkeit von `i18n` (5.1); Schemaversionen als Liste (Migrationsgerüst), Datenbankklasse ohne `!`, alle Stores ab Version 1 (7.3); Startansicht statt Diagnose unter `#/`, Kopfzeile mit Hauptnavigation (13.1); Abhängigkeiten der Ansichten über `AppDependenciesProvider` (13.2); globales `fake-indexeddb` für Lesehooks in Komponententests (14.1) (PR #12) |
| 0.9 | 07.10.2026 | Design D-1: OP-11 geklärt; Paletten, Farbschlüssel und wählbare Designs über `data-theme` mit Standard „Holz“ (13.4, 18.2, 19); Einstellung „Design“ in `SettingsService`, `meta.settings` und der Einstellungsansicht (4.4, 7.3, 13.1) |
| 0.10 | 08.10.2026 | Abnahme von I1-C (Anforderungsdokumentation 0.14): globale Bindung mit `excludesCatan` (4.5, 7.1, FA-PG-04, E-27); Gruppenfarben-Schlüssel und Reihenfolge der Vergabe nach E-28, Kontrastregel für Spielfarben 3 : 1 zum Hintergrund und 2,3 : 1 auf Karten (13.4) |
| 0.11 | 08.10.2026 | Design D-3: Rahmen mit Logo, Hauptnavigation als Kartenhand am unteren Rand, Startansicht ohne Scrollen, Zurück zur vorherigen Seite, Hinweis zum Drehen auf Smartphones im Querformat, Design-Referenz in `docs/design/` (13.1, NFA-PL-04, E-29); Tests ohne Smartphone im Querformat (14.5) |
| 0.12 | 09.10.2026 | Einstellung „Ich hasse Catan!“ (US-SP-05, E-30) in `SettingsService`, `meta.settings` und der Einstellungsansicht (4.4, 7.3, 13.1) |
| 0.13 | 25.10.2026 | Bündel I1-E: Detailansichten `#/verwaltung/personen/‹id›` und `#/verwaltung/gruppen/‹id›`, Kennungen aus der Adresse als `Result`, Design-Referenz `docs/design/i1e-persons-tables-final-preview.html` (13.1) |
| 0.14 | 26.10.2026 | Bündel I1-F: Bearbeiten im `MasterDataService` mit `update` in den Repositories (4.4, 7.3); Umbenennen an Ort und Stelle, Spielseite `#/verwaltung/spiele/‹id›`, Editor unter `#/verwaltung/gruppen/‹id›/bearbeiten`, Rückfrage bei ungespeicherten Änderungen über `useBlocker`, Design-Referenz `docs/design/i1f-edit-final-preview.html` (13.1); Komponententests mit Daten-Router (14.1) |
| 0.15 | 27.10.2026 | Bündel I1-D: Brettmodell mit Kennungen aus den Feldern, Küstenlinien und Zahl der Landfelder je Kreuzung (5.2); minimaler Service Worker mit Cache je Build, Registrierung in `infra/update`, eigene `tsconfig.sw.json` (11.4, 15); App-Symbol D8 aus `scripts/generate-icons.mjs`, Farben von Manifest und Statusleiste aus den Tokens (12.1, 16.2); Seite `#/brett`, „Offline bereit“ in der Diagnose und Verweis auf die Diagnose in der Verwaltung, Rahmenhöhe ohne `100dvh`, volle Höhe in der installierten App unter iPadOS, Kartenhand bis in die sichere Zone, Übergang N1 statt eines eigenen Streifens unter der Ansicht (13.1); Brett-Tokens (13.4); Design-Referenz `docs/design/i1d-board-final-preview.html` mit Gebäuden und Straßen für I2 (13.5); Offline-Test nur in Chromium (14.5) |
| 0.16 | 28.10.2026 | Aufgabe K-3: Kartenhand auf dem Handy nur auf dem Start aufgefächert, sonst eingefahren; auf Tablet und PC überall aufgefächert mit direktem Antippen und Auffächern durch langes Drücken (`HandNavigation`, `cardHand.ts`); Rahmen mit `overflow: clip`; Design-Referenz `docs/design/k3-card-hand-final-preview.html` (13.1); Motion 14 installiert, über `LazyMotion` mit `domAnimation`, `m`-Komponenten und `MotionConfig reducedMotion="user"` (3.1, 13.6) |
| 0.17 | 28.10.2026 | README ohne Verweise auf `docs/` (Ordnerstruktur in 15) |
| 0.18 | 28.10.2026 | Aufgabe K-4: Berührungsverhalten app-weit; Druckzustand über `PressableButton` und `PressableLink` mit `whileTap` auf der CSS-Variable `--press` (Knöpfe schimmern in ihrer Textfarbe, Karten heben sich), keine Tipp-Markierung, keine Linkvorschau und kein Markieren außer in Textfeldern, Browsermenü bei Berührung zentral unterdrückt (`touchMenu.ts` in `AppLayout`), Links nicht ziehbar; ESLint verbietet nackte `button`, `a`, `Link`, `NavLink`; Design-Referenz `docs/design/k4-touch-final-preview.html` (13.6) |
| 0.19 | 29.10.2026 | Zuschnitt von I2 (Anforderungsdokumentation E-32): Design der Inszenierung (OP-06) innerhalb von I2 (19); reine Doku-Änderungen ohne lokale Prüfungen (14.1, 16.4; Entwicklungsrichtlinien 3.6) |
| 0.20 | 29.10.2026 | Bündel I2-A: Was nur Catan betrifft, liegt im Catan-Modul (neu ADR-028): Brett, Platzierungsregeln, Sackgassen-Strategie, Gebäudearten, Spielversionen und Rohstoffe in `games/catan`, die Module `core/board` und `core/placement` entfallen (4.1, 4.3, 5.2 bis 5.6, 15); Farbmodell der Gruppen bleibt in `core/model`; Bezeichner für Rohstoffe und Zurücklegen (4.5); gemessene Sackgassenquote in `docs/test-reports/sackgassen.md` (14.4) (PR #27) |
| 0.21 | 29.10.2026 | Bündel I2-B: spielunabhängige Ablaufsteuerung mit allgemeinem Schritt und `GenerationDefinition` in `core/generation`, Catan-Ablauf mit Schrittarten, Optionen, verdecktem Plan und Überspringen der Platzierung in `games/catan/generation` (4.3, 5.5, 15); Farben der Partie mit Tausch in `core/model` (5.5); gespeicherte Sitzung mit `setup` statt `options` und `matchColors`, Port `SessionStore`, `SessionService` (10.2, 10.3); Sperre der Spielbindung im `MasterDataService` in derselben Transaktion (10.4); Dienst-Tests mit Speicher-Attrappe, Neustart im Datenbanktest über eine neue Verbindung (14.1) (PR #28) |
| 0.22 | 03.11.2026 | Bündel I2-C: kein Paket Zustand; laufende Partie über den Lesehook `useCurrentSession`, Vorbereitung im Zustand der Layout-Route `#/partie/neu` mit Outlet-Kontext (neu ADR-029; 3.1, 10.3, 13.2, 15); `start` lost den ersten Schritt in derselben Transaktion, `advance(shownStep)` mit `step-changed` statt `drawNextStep` und `confirmStep`, `skipPlacement` lost den nächsten Schritt (10.3); Reihenfolge abschaltbar und Fortschritt in Phasen im Catan-Modul (5.5, FA-LS-07); Adressen der Partie, Laden bei Bedarf, Startstapel, Gedrückt halten, niedrige Tablets im Querformat (13.1); Tokens für Landschaften, Rohstoffe, Karten und Illustrationen (13.4); Gebäude und Straßen auf dem Brett (13.5); schlichtes Einblenden (13.6); fester Startwert des Zufalls in Ende-zu-Ende-Tests (14.5); Design-Referenz `docs/design/i2-match-final-preview.html`; Rohstoffkarten und Landschaft der Catan-Karte als erzeugte Bilder aus SVG-Quellen (`npm run art`, neu ADR-030; 13.4, 15, 16) |
| 0.23 | 03.11.2026 | Lokal höchstens vier Ende-zu-Ende-Tests gleichzeitig, weil WebKit unter Windows bei mehr parallelen Browsern gelegentlich einfror (14.5) |
| 0.24 | 05.11.2026 | Auch auf GitHub vier Ende-zu-Ende-Tests gleichzeitig statt der Voreinstellung zwei, der Rechner hat vier Kerne (14.5) |
| 0.25 | 09.11.2026 | Bündel I2-D: Personen werden mit Karten gelost statt mit einem Glücksrad (Anforderungsdokumentation E-36; 3, 4.5, 13.6, 15, 18, 19); Losen und Bestätigen getrennt, Wiederholen ohne sofortiges Losen, Seite ohne Ergebnis abgeleitet statt gespeichert, aufgedeckte Startrohstoffe im Zustand des Catan-Moduls, Sitzung Version 2 (10.2, 10.3); Rückblick über `#/partie?schritt=N`, Band auf dem Start, Rückfrage bei neuer Partie, Sperre im Tisch-Editor, `#/brett` entfällt (13.1); Kartentisch in Pixeln aus der Referenz (13.6) |
| 0.26 | 10.11.2026 | Bündel I2-G: Rahmen ohne Kopfzeile, Logo und App-Name nur auf dem Start; alle Ansichten außer dem Start mit gemeinsamer Breite, Polsterung und Kopfhöhe aus Tokens, Kopf der Platzierung im Querformat über beiden Spalten; Entwicklungskarte auf Tablets bis 280 px (13.1); Design-Referenz `docs/design/i2g-more-room-final-preview.html` |
| 0.27 | 10.11.2026 | Bündel I2-H: Steine auf dem Brett antippen; unsichtbare Knöpfe über den Steinen, Zuordnung eines Tipps in `ui/board/pieceHit.ts`, Markierung und Scheinwerfer in der Rückfrage, Fenster weicht den Steinen aus (13.5); Rückblick in ganzen Ansichten, Messung vor dem Zeichnen (13.1); Design-Referenz `docs/design/i2h-tap-pieces-final-preview.html` |
| 0.28 | 11.11.2026 | Kleine Aufgabe K-6: Tests nach dem Losen beginnen mit einer Partie aus `seedMatch`, lokal sechs Ende-zu-Ende-Tests gleichzeitig (14.5); `ci.yml` nur bei neuen Commits, Titelprüfung im eigenen Workflow `pr-title.yml` auch bei Bearbeitungen, Ende-zu-Ende-Tests in zwei gleichzeitigen Hälften mit Sammeljob `e2e` (15, 16.3) |
| 0.29 | 11.11.2026 | Kleine Aufgabe K-5: unerwartete Fehler einer Ansicht fängt die Fehleransicht der Routen (`RouteErrorScreen` als `errorElement` des Rahmens) statt einer Error Boundary je Ansicht, auch beim Nachladen der Partie-Ansichten; der Fehlerbildschirm füllt den ganzen Bildschirm (4.6, 13.1, 13.2, 19); Design-Referenz `docs/design/k5-error-screen-final-preview.html` |
| 0.30 | 11.11.2026 | Kleine Aufgabe K-7: Ende-zu-Ende-Tests auf GitHub in drei gleichzeitigen Läufen je Geräteart (Handy, Tablet hochkant, Tablet quer) mit Chromium und WebKit statt zwei Hälften nach `--shard`, die alle Chromium-Geräte in die eine und alle langsameren WebKit-Geräte in die andere Hälfte legten (14.5, 16.3) |
| 0.31 | 11.11.2026 | Design D-2 (Anforderungsdokumentation 0.21, E-38, E-39): Aufblinken, Spannungsmodus und Tempo nach `docs/design/d2-staging-final-preview.html` (13.6); Klänge nach Version 1, 12.3 und ADR-017 zurückgestellt (4.4, 12.3, ADR-017); OP-06 geklärt (18, 19) |
| 0.32 | 12.11.2026 | Bündel I2-E: Merker `isStaged` je Schritt für FA-AB-07, `markStaged` im Kern und im `SessionService`, Sitzung Version 3 (10.2, 10.3); Bewegungen der Karten als reiner Plan mit Abspieler, „Überspringen“ an der Stelle von „Wiederholen“, „Partie beenden“ auch während einer Bewegung, Gleiten nach „Wiederholen“, weiche Wechsel von Band und Knöpfen, Zeiten in `stagePlan.ts` (13.6); „Bewegung reduzieren“ in den übrigen Partie-Tests, Tempo in `cardDraw.spec.ts`, lokal wieder vier Tests gleichzeitig (14.5); Design-Referenz `docs/design/i2e-card-moves-final-preview.html`; nach der Abnahme: Vorderseiten skalieren auch nach oben, kleinere Karten unten auf der Reihenfolge, Band der Startrohstoffe bleibt stehen, Fortschritt zählt den anstehenden Schritt, „Tisch anlegen“ auf dem Handy nicht mehr angeheftet (13.1, 13.6) |
| 0.33 | 12.11.2026 | Bündel I2-F: Aufblinken und Spannungsmodus umgesetzt; gültige Plätze aus `catanPlacementSpots`, Plan `planHighlight` mit Abspieler `playHighlight`, Ebenen des Bretts über den Steinen, Spannungsmodus als Zustand der Ansicht je Partie, „Bewegung reduzieren“ ohne Halt, Zeiten als Konstanten `HIGHLIGHT_MS` statt Tokens (13.6) |
| 0.34 | 12.11.2026 | Kleine Aufgabe K-9: Diagnose überarbeitet (13.1): Werte bei jedem Öffnen frisch gelesen, Gerät und Darstellung, Daten als Anzahlen, Würfeltest `runDiceTest` in `core/random`, Build-Kennung `__BUILD_COMMIT__` und `__BUILD_TIME__` aus der Bauanleitung, Bericht teilen oder kopieren; die letzten fünf unerwarteten Fehler unter `errors` in `meta` (7.3), geschrieben über `ErrorLogService` aus der Fehleransicht der Routen und den globalen Fehlerhandlern |
| 0.35 | 12.11.2026 | OP-13 geklärt (Anforderungsdokumentation E-40): Vorabversionen 0.x unter der echten Adresse, GitHub-Release als Pre-release, das Release erzeugt der Product Owner oder Claude Code nach Zustimmung (16.3); Build-Modus `acceptance` mit `npm run build:acceptance` für die lokale Abnahme-App „BoardBrain Dev“ mit lila Symbol auf Port 4174 neben der veröffentlichten App (12.1, 15, 16.2, 16.6); OP-13 in 18.2 und 19 erledigt |
| 0.36 | 15.11.2026 | Kleine Aufgabe K-8: Job `changes` in `ci.yml` erkennt reine Doku-Änderungen; `check` und `stat` überspringen dann ihre Schritte, die Läufe von `e2e` starten nicht, `e2e` besteht (16.3) |
| 0.37 | 15.11.2026 | Klärung I3-0 Daten und Statistik (Anforderungsdokumentation 0.23, E-41 bis E-44): `Match` mit `durationMinutes`, bei Catan genau ein Sieger, Plätze werden aus den Siegpunkten berechnet und nicht gespeichert, Beteiligte bleiben die Mitglieder der Gruppe (7.1); Timer der laufenden Partie als Zeitpunkte in der Sitzung (10.2); Aufgaben von `core/results` und `core/stats` ergänzt (4.3) |
| 0.38 | 15.11.2026 | Bündel I3-A: `ResultService` mit Vorbelegung, Erfassen, Speichern aus der laufenden Partie, Bearbeiten und Löschen, Port `ResultStore`, Lesehooks; Dexie-Schreibmethoden mit Dexies eigenen Promises (4.4); `Match` mit `LocalDate`/`LocalTime`, Ergebnisregeln in `core/results` mit `ResultRules` aus dem Spielmodul, Verträglichkeit in `games/registry` (7.1); Timer umgesetzt, `SESSION_SCHEMA_VERSION` 4, Port `Clock` mit `localDateTime` (10.2) |
| 0.39 | 15.11.2026 | Vorabversionen 0.x als normales GitHub-Release und damit „Latest“ statt Pre-release (16.3; Anforderungsdokumentation E-40) |
| 0.40 | 16.11.2026 | Punkte und Rangfolge bei eigenen Spielen (Anforderungsdokumentation 0.25, E-45): `CustomGame.scoring`, `Match.victoryPoints` heißt `scores`, neu `Match.places` für eine Rangfolge von Hand; `ResultRules` und `GameModule` mit `scoring`, `allowsNegativeScores` und `supportsRanking` statt `supportsVictoryPoints`; `gameCapabilities` erhält bei eigenen Spielen den Datensatz; Plätze nach Richtung, `suggestedWinners`, `winnersOfRanking`; `MasterDataService.changeCustomGameScoring` mit Lesezugriff auf Partien (4.3, 4.5, 5.1, 7.1) |
| 0.41 | 18.11.2026 | Bündel I3-B: Adressen für Spielliste, Ergebnisformular, „Neues Spiel“ und „Spiel bearbeiten“; kleine Entwicklungskarten maßstäblich über Größen-Container; Meldung nach dem Speichern als schwebende Karte; Uhr der laufenden Partie mit Korrektur; Design-Referenz `docs/design/i3b-result-entry-final-preview.html` (13.1); `ResultService` liest flach, Test auf der echten Datenbank (4.4, C-T-1); Uhr der laufenden Partie nach der Abnahme mit einzeln gespeicherten Pausen, `SESSION_SCHEMA_VERSION` 5, Datenbankversion 2 wandelt um, Blatt mit Verlauf (10.2, 13.1, ADR-031); kleine Bewegungen mit `Unfold` und `Swap` (13.6) |
| 0.42 | 22.11.2026 | Übersicht der laufenden Partie: Zurück führt immer in den Rückblick, Doppeltipp-Sperre für „Ergebnis eintragen“ (13.1); Knöpfe ohne eigene Fläche leuchten beim Drücken nur in ihrer sichtbaren Form, die Tippfläche vergrößert ein unsichtbares `::before` (13.6) |
| 0.43 | 22.11.2026 | Personenfarben nach E-50: neues Lila, Pink und Rosa, einfache Farbnamen; Schlüssel unverändert, daher ohne Datenmigration; bisherige Werte als Sicherung; Design-Referenz `docs/design/e50-person-colors-final-preview.html` (13.4); Personenkarten im Aufbau K3 mit Größen nach der Kartenbreite, Design-Referenz `docs/design/i1e-person-cards-final-preview.html` (13.1) |
| 0.44 | 23.11.2026 | Uhr der laufenden Partie bleibt bei zwei- und dreistelligen Stunden neben „Partie beenden ohne Ergebnis“: Zeile ohne Umbruch, engere Maße schon unter 420 px, darunter der Knopftext notfalls zweizeilig (13.1) |
| 0.45 | 23.11.2026 | Bündel I3-C: Tischseite mit Reitern „Am Tisch \| Ergebnisse \| Statistik“, Ergebnisliste, Detailseite, Bearbeiten und Löschen, Ergebnis vom Tisch; Adressen `…/ergebnis`, `…/ergebnisse/‹ergebnis›`, `…/bearbeiten`, `?reiter=`, `?von=tisch`; Meldung auf dem Start führt zum Ergebnis; gemeinsame Reiter-Komponente `Tabs` auch für die Übersicht der laufenden Partie (C-G-10); Modus der Übersicht aus der Partie (C-G-9); Design-Referenz `docs/design/i3c-result-list-final-preview.html` (13.1); `ResultService.draftOf` (4.4); Tokens für Platz 2 und 3 in Silber und Bronze (13.4); Diagnose zählt Ergebnisse (C-W-4) |
| 0.46 | 24.11.2026 | Bündel I3-C2 Notizblock (Anforderungsdokumentation 0.28, FA-NB-*): neues Modul `core/scorepad` (4.3) und Dienst `ScorePadService` (4.4); `Match` mit `rounds` und `target` (7.1); neuer Store `scorePad`, Datenbankversion 3 (7.3); laufender Notizblock neben der Sitzung, Sperren (10.4, neu 10.5); Adressen `#/notizblock…` (13.1); Farben des Papiers und mitgelieferte Handschrift (13.4, neu ADR-032); ausgegraute Speichern-Knöpfe zeigen in allen Formularen, was fehlt (13.6, Abnahme) |
| 0.47 | 25.11.2026 | Aufgabe K-20 Feinschliff Start und Kartenhand: Logo auf dem Start als zwei Karten wie das App-Symbol (`Logo`), das Gehirn allein als `BrainMark` für die Kartenrückseite; Browser-Tab mit dem App-Symbol als Kachel, `favicon.svg` je Build aus `npm run icons` (12.1, 13.1); Start auf dem Handy und quer mit kleinerer Lücke über der Kartenhand; Kartenhand mit einem gleitenden Symbol je Karte und weicherer Feder (13.1); Design-Referenz `docs/design/k20-start-polish-final-preview.html` |
| 0.48 | 25.11.2026 | Empfehlungen zu den Claude-Modellen entfernt: Hinweis in 16.5 gestrichen, Gegenmaßnahme beim Risiko „Nutzungsgrenzen des Claude-Plans“ ohne Modellwahl |
| 0.49 | 26.11.2026 | Bündel I3-D Statistik (Anforderungsdokumentation 0.30, E-56 bis E-59): Schnittstelle von `core/stats` mit Zeitraum, Auswahl, Kennzahlen, Rangliste und Rekorden, Spielwissen über `StatsGame` (4.3); Adressen `#/statistik` und `#/statistik/‹tisch›`, dritte Karte „Statistik“ in der Kartenhand, Filter in der Adresse, Lesehook `useMatchesByGroup` (13.1); Tokens für „Letzter“, Rekorde, Podest und Statistik-Flächen (13.4); hochzählende Zahlen, wachsende Balken, gleitende Umsortierung und Segmentwahl in `StatsMotion` (13.6); Design-Referenz `docs/design/i3d-statistics-final-preview.html` |
| 0.50 | 29.11.2026 | Aufgabe K-22: Seiten und Blätter nie breiter als der Bildschirm, lange Titel brechen um (13.1); Kartenhand mit zwei Motion-Werten je Karte, aus denen Karte und Symbol berechnet werden (13.1); Taste der Bildschirmtastatur mit `fieldChain` (13.6); Rangfolge bei vielen Personen als seitlich wischbarer Kasten (13.1) |
| 0.51 | 29.11.2026 | Aufgabe K-23: „Letzte Partien“ als vierte Karte der Verwaltung und Seite `#/verwaltung/partien` mit allen Partien aller Tische, Lesehook `useAllMatches`, `ResultDays` mit Tisch, Zeilen unter dem Titel einer Spielkarte höchstens zweizeilig (13.1) |
| 0.52 | 30.11.2026 | Aufgabe K-24: Statusleiste unter iOS und iPadOS `default` statt `black-translucent`, dazu ein unsichtbarer fester Streifen am oberen Rand, nach dem das System die Statusleiste färbt; ohne ihn legt iPadOS 26 eine Unschärfe über den oberen Rand (13.1); stumme Fehler fremder Skripte zeigen keine Fehlerseite (4.6) |
| 0.53 | 30.11.2026 | Bündel I3-E Diagramme (Anforderungsdokumentation 0.32, E-60): nur noch der Verlauf der Siege, `core/stats/progression.ts` (4.3), Komponente `WinsChart` (13.1, 13.7); ADR-021 mit einem Diagramm und ohne Hilfspaket (3.1, 16) |
| 0.54 | 30.11.2026 | Bündel I3-E2: Personenseite mit den Reitern „Tische | Ergebnisse“ im selben Aufbau wie die Tischseite (`TabbedPage.module.css`), Rang nach Siegen je Tisch über `defaultStatisticsOf` (dieselbe Rechnung wie die Tischkarten der Statistik), Partien der Person mit `ResultDays` und `outcomeOf` (13.1) |
| 0.55 | 30.11.2026 | K-10: `startingPerson` in `core/draws` und das Feld `startingPersonId` der Catan-Übersicht entfallen, weil niemand sie las; die Karte von Platz 1 zeigt „Start“ (5) |
| 0.56 | 30.11.2026 | K-25: Eine Version der Datenbank ist erst mit dem Release festgeschrieben, Umbau-Schritte für nie veröffentlichte Formate entfallen davor (7.3); Version 2 der Datenbank wandelt keine Sitzung mehr um, `clockFromVersion4` entfällt (10.2, ADR-031); `SessionService.current` entfällt (10.4; K-12) |
| 0.57 | 30.11.2026 | Release 0.3.0: Ab 0.3.0 verliert kein Update gespeicherte Daten; jedes Release legt seine Datenbank in `tests/fixtures/databases` ab, ein Test öffnet sie mit der aktuellen App (7.3; Anforderungsdokumentation E-40) |
| 0.58 | 01.12.2026 | K-28: Das Blatt „So rechnet die Statistik“ ordnet seine Abschnitte nach Relevanz und Aufbau der Seite, Podest zuerst, erklärt knapp nur, was man nicht sieht, und zeigt den Gleichstand als nummerierte Liste (13) |
| 0.59 | 01.12.2026 | K-29: Der Inhalt von Knöpfen und Links nimmt keine Zeiger an, ein Tipp trifft immer das Element selbst; verschwindet Inhalt unter dem Finger (Überblendung einer Beschriftung), ging der Klick sonst verloren (13.6) |
| 0.60 | 02.12.2026 | K-30: In WebKit wartet eine Erwartung der Ende-zu-Ende-Tests 10 statt 5 s, weil der Browser unter Linux gelegentlich einige Sekunden nichts zeichnet (14.5) |
| 0.61 | 02.12.2026 | K-32: „Weiter“ springt bei den Punkten im Ergebnis zum obersten leeren Feld auf dem Bildschirm statt in Sitzreihenfolge (`emptyFieldChain`, 13.6); K-33: Spielversionen der Statistik in der Reihenfolge des Spielmoduls, Reihenfolge der Spiele beschrieben (4.3) |
| 0.62 | 02.12.2026 | Zuschnitt von I4 (Anforderungsdokumentation 0.36, E-63): Unter iOS und iPadOS bietet die Installationsanleitung im Browser-Tab „Daten sichern“ an, wenn dort schon Daten liegen (12.1, 13.1, ADR-016); Versionsanzeige bis I6 in der Diagnose (11.4); K-13: Kopfzeile „Grundlage“ ohne veraltete Versionsnummern, Annahme zur App-Version einer Sitzung gilt erst ab I4 (10.3), einheitlich `MAX_PLAN_ATTEMPTS` (5.4) |
| 0.63 | 03.12.2026 | I4-A Exportformat und Sicherungspunkte: Valibot 1.5.0 installiert (3.1); Repositories einheitlich mit Dexies eigenen Promises, abgesichert durch ESLint (C-W-3, 7.3); Zustandsdaten als `AppState` (7.4); Umsetzung von Dateiformat, Prüfung und Umfängen (8.1, 8.2): Datensätze streng, Einstellungen und Erinnerungsstand tolerant, Bezüge geprüft, Fehler als `Result`; „Täglich“ auch bei einer Änderung im Moment des letzten Sicherungspunkts, weil „Vor …“ den Stand davor hält (9.2, Entscheidung des Product Owners 03.12.2026); Umsetzung der Sicherungspunkte und „Vor Löschen“ beim Ergebnis (9.5); die Diagnose nennt Exportformat, Sicherungspunkte und letzte Vollsicherung (13.1) |
| 0.64 | 03.12.2026 | I4-B Bereich „Daten“: Dateiname englisch mit Ortszeit (8.1, ADR-027); Weitergabe über den Port `FileDelivery` mit Teilen oder Speichern, am PC nur Speichern, Ersatz durch Speichern bei einem Fehler des Teilen-Menüs (8.3, Anforderungsdokumentation E-65); Seite „Daten“ mit Reitern, Teilexport, Regel „Zuletzt eingetragen“ in `core/results` und Markieren durch Gedrückthalten und Ziehen (13.1); Kartenhand unter 360 px schmal (13.1); Exportdateien enden auf `.json.txt` und werden als `text/plain` weitergegeben, weil Chromium `.json` nicht teilen lässt; der Import nimmt `.json.txt`, `.txt` und `.json` (neu ADR-033, 8.1, 8.3); in der installierten App auf iPhone und iPad speichert das Teilen-Menü (neu ADR-034, 8.3); „heute“ und „gerade eben“ bleiben nach Mitternacht und nach einer Minute nicht stehen (`useToday`, `useNow`; ADR-003); fälliges Backup als Warnung auf der Seite, Regel `backupDue` (13.1) |
| 0.65 | 04.12.2026 | K-35: Rahmen nur in der installierten App auf iPhone und iPad `100lvh` hoch, erkannt an `navigator.standalone`; in Brave unter Android sank die Kartenhand nach dem Neuladen unter den Bildschirmrand (13.1) |
| 0.66 | 04.12.2026 | K-36 (E-67): `core/stats/rounding.ts` rundet Durchschnitte auf Hundertstel und Quoten auf ganze Prozent aus den ganzen Zahlen; `computeStatistics` liefert nur noch die angezeigten Werte (`averagePlace`, `averageScore`, `winPercent` statt `winRate`), damit Rangliste, Podest, Balken und Paradespiel vergleichen, was die Seite zeigt (4.3) |
| 0.68 | 04.12.2026 | Oberfläche von I4-C (Spezifikation 0.34, Referenz `docs/design/i4c-backup-area-final-preview.html`): Reiter „Sicherung“ mit Liste, Blatt der Folgen und Sperre (13.1, 9.6); Speicherstatus im Erklärblatt, oben nur die Warnung (12.2); Hinweis zum Datenverlust über ein Banner auf dem Start als eigene Seite mit Rat je Gerät über `AppDependencies.platform` (12.1, 13.1); neues Aussehen für Nebenaktionen `OptionalButton` (13.4); vorübergehende Meldungen schweben oben über dem Inhalt und lassen sich wegwischen (`FloatingBanner`, `useSwipeAway`, auch die Karte „Ergebnis gespeichert“, 13.6); Sicherungspunkt „Vor Bearbeiten“ (9.2, 9.5; Anforderungsdokumentation E-71) |
| 0.67 | 04.12.2026 | I4-C Sicherung und Speicherschutz (Anforderungsdokumentation 0.39, E-68 bis E-70): Aufbewahrung nach Zeitstaffel mit Tagen nach der Ortszeit des Geräts (9.3); Speicherbedarf neu geschätzt (7.6); Folgen vor dem Wiederherstellen mit `compareUserData`, „Rückgängig“ über den zurückgegebenen Sicherungspunkt (9.4, 9.6); Hinweis zum Datenverlust als eigenes Feld statt `hints` (7.4); persistenter Speicher über `infra/platform/storage.ts`, „Täglich“ beim Start und bei Rückkehr in den Vordergrund verdrahtet (9.2, 12.2) |
| 0.69 | 05.12.2026 | I4-D Kontrollierte Updates (Anforderungsdokumentation 0.40, E-72 bis E-74; Spezifikation 0.35; Referenz `docs/design/i4d-updates-final-preview.html`): Service Worker mit Zeiger `{ active, previous, confirmed }`, vollständig geprüften Builds, `build-info.json`, Protokoll Version 1 und `cache: 'reload'` für Dateien ohne Prüfsumme (C-G-2) (11.2); Ablauf mit Hinweis (während Partie oder Notizblock ohne Knopf), Blatt, Sicherungspunkt, Umschalten und Bestätigung, Wege nach einem Fehler (11.3); Diagnose nennt die Builds (11.4); Regeln R1 bis R9 (neu 11.5); Tests mit echten Builds (neu 11.6); neue ADR-035 (Rückweg und Wege nach einem Fehler); Sperre beim Update in derselben Transaktion wie der Sicherungspunkt (10.4); alle schwebenden Meldungen mit Symbol im Kreis (13.6); Lesehook der Partie nennt auch bei unbekannter Version den Tisch (C-W-5, 13.2); Diagnose mit laufendem Notizblock (K-26, 13.1) |
| 0.70 | 06.12.2026 | K-37 Hinweise auf dem Start (Anforderungsdokumentation 0.41, E-75; Spezifikation 0.36; Referenz `docs/design/k37-start-hints-final-preview.html`): Logo in festem Platz, Hinweise als Stapel darüber (`HintStack`, `hintOrder.ts`), laufende Partie am Stapel „Partie“ statt Band oben, vorübergehende Meldungen über dem Platz der Hinweise, ganzer Hinweis als Knopf mit „›“ (H2), Blatt vor dem Update und Seite zum Datenverlust außerhalb des Stapels (11.3, 13.1, 13.6) |
| 0.71 | 06.12.2026 | I4-E Import: Fachlogik und Dienst (Anforderungsdokumentation 0.42, FA-EI-13, E-76 bis E-80; Spezifikation 0.37): Größenlimit 10 MB und vollständige Prüfung des Inhalts mit `integrityProblems` und `checkStoredResult` (8.2); Auswahl vor den Fragen, Vergleich mit Listen in ihrer Reihenfolge und Siegern als Menge, Eintragszeitpunkt zählt nicht, Umsetzung in `core/exchange` und `ImportService` mit `UserDataRepository.putAll` (8.4); neue ADR-036 (neue Kennung für neue Tische mit zugeordneten Personen) |
| 0.72 | 06.12.2026 | Nach der Planung von I4-E (Anforderungsdokumentation 0.43, E-81 bis E-83; Spezifikation 0.38): Beim Umkehren der Wertung folgen die gespeicherten Sieger den Punkten (`withWinnersFromScores` in `core/results`), vorher „Vor Bearbeiten“, wenn sich ein Sieger ändert; die Transaktion des `MasterDataService` umfasst dafür Sicherungspunkte (7.1, 9.2, 9.5); Version 4 der Datenbank korrigiert widersprüchliche Sieger aus 0.3.x mit eingefrorener Logik (7.3, K-38); beim Import wird ein geändertes eigenes Spiel je Einstellung entschieden, nach den Regeln von „Spiel bearbeiten“, nichts wird weggelassen, geänderte Spiele vor unbekannten, Zählung „neu bestimmt“ statt „nicht passend“ (8.4); geplanter Verlauf der letzten drei Importe im Sicherungspunkt „Vor Import“ (8.4) |
| 0.73 | 07.12.2026 | K-40: `StartDataProvider` hält die Daten des Starts über alle Seiten geladen, der Start ist im ersten Bild vollständig; beim Öffnen der App bleibt das Logo verborgen, bis die Hinweise feststehen (13.1) |
| 0.74 | 08.12.2026 | I4-F Import: Oberfläche (Anforderungsdokumentation 0.44, E-84 bis E-90; Spezifikation 0.39): Seiten des Imports in der Adresse, Antworten und Entwürfe nur im Arbeitsspeicher, Fragen in Schritten mit „Neu gefragt“ nach geänderten Antworten, Vorschau „Das passiert“ mit derselben Rechnung wie die Übernahme, Punkte übernehmen (E-84), jede eigene Partie nur einmal als Dublette (E-87); Verlauf der Importe in einem eigenen Eintrag statt im Sicherungspunkt (E-86, geplant); ein geändertes eigenes Spiel als anderes Spiel (`split`, E-88); Farben am Tisch zählen nicht, meine bleiben (E-89) (8.4); Hinweise als Vorschlagsrahmen, Catan-Farben als Münzen (`colorSeats`), Frage bei Dubletten mit „deine bleibt“ (`keptParts`), Dubletten über Mitternacht und kein Vorschlag bei Gleichstand (E-90), i-Symbole auf Großbuchstabenhöhe |
| 0.75 | 09.12.2026 | I4-F Etappe 3, Verlauf der Importe (US-EI-06, E-83, E-86): Eintrag `imports` in `meta` mit den letzten drei Importen und den wirksamen (7.3, 8.4), jeder Sicherungspunkt merkt sich die wirksamen Importe (`effectiveImports`), eine Wiederherstellung übernimmt sie (9.1, 9.4); Liste „Letzte Importe“ im Reiter „Import“ und Seite eines Imports `#/daten/importe/:snapshotId` mit „Rückgängig“, Personen, Tische und Spiele einzeln (`ImportDetails`, E-91) (8.4) |
| 0.76 | 09.12.2026 | Aufgaben K-41 und K-34: ein gemeinsames Kartenraster `CardGrid` für alle Kartenlisten (Tische, Personen, Spiele, Spielliste, Spielwahl des Notizblocks, Tischwahl) im Format 5 : 7,4, große Karten 2 / 4 / 6 und Personen 3 / 5 / 7 Spalten nach der Breite der Liste; Namen höchstens zwei Zeilen, Zusatzzeilen eine (13) |
| 0.77 | 09.12.2026 | Aufgabe K-42: Der Kopf jeder Seite bleibt mit langen Titeln 52 px hoch; gemeinsamer Baustein `PageTitle` für `Page` und die eigenen Köpfe der Abläufe, ein zu langer Titel bekommt eine kleinere Schrift und höchstens zwei Zeilen mit „…“ (13.6) |
| 0.78 | 09.12.2026 | Aufgabe K-39: Der Filter der Statistik steht als gemeinsamer Baustein `MatchFilter` auch über den Ergebnissen eines Tisches; der Wechsel der Reiter behält ihn in der Adresse; haftende Leisten als `StickyBar` mit Hintergrund nur beim Scrollen; Platzhalter der Spielkarten beim Öffnen des Starts (Anforderungsdokumentation 0.45, E-92; 13) |
| 0.79 | 10.12.2026 | Bündel I4-G: Installationsanleitung statt der App im Browser-Tab auf iPhone und iPad (nicht im Entwicklungsserver), Installationshinweis mit dem Installationsdialog des Browsers (`beforeinstallprompt`), Export-Erinnerung und Installationshinweis im Stapel des Starts, Zustand `installHintDismissedAt`; die Ende-zu-Ende-Tests laufen als installierte App (12.1) |
| 0.80 | 14.12.2026 | Aufgabe K-45: Die wirksamen Importe eines Sicherungspunkts (`effectiveImports`) und die Einzelheiten eines Imports (`details`) sind Pflichtfelder; die Ausweichwege für Stände aus der Entwicklung von I4-F entfallen, kein Release hat solche Stände geschrieben (8.4, 9.1); in 9.1 fehlte der Anlass `before-edit` (seit 0.68) |
| 0.81 | 14.12.2026 | Bündel I5-A: `MasterDataService` archiviert, belebt wieder und löscht Personen, Tische und eigene Spiele mit Sperren, „Vor Löschen“ und `not-found` für Verschwundenes; ein Tisch nimmt seine Partien mit; neuer Tisch und neue Bindung lehnen Archiviertes ab; Ports `delete`, `countByGame`, `deleteByGroup` (4.4, 4.5, 9.5, 10.4); „Letzte Importe“ nennt ein inzwischen gelöschtes gebundenes Spiel mit dem Namen aus dem Import (8.4) |
| 0.82 | 15.12.2026 | Bündel I5-B (Spezifikation 0.44): Archivieren, Wiederbeleben und Löschen auf Personen-, Tisch- und Spielseite mit Fragen, Sperre und „Stattdessen archivieren“ (`useArchiveFlow`); Aktionen als Text mit Symbol statt Pillen; Streifen „Archiviert“ unter den Reitern; Archiviertes zugeklappt am Ende jeder Liste (`ArchiveFold`); Hinweis bei einem Namen, den ein Archivierter trägt; Löschen liefert den Sicherungspunkt, die Meldung öffnet ihn (13.1, 4.4); gemeinsame Stelle für Meldungen über Seitenwechsel `MessageHost` und `useRestoreSnapshot` (13.6) |
| 0.83 | 15.12.2026 | Bündel I5-C (Spezifikation 0.45): Bestätigungen nach Löschen und Ändern über `useChangeMessages`, „Wiederherstellen“ öffnet den Sicherungspunkt des Vorgangs (`RestoreFromMessage`, bisher `RestoreAfterDelete`); `ResultService.delete`, `ResultService.edit` und `MasterDataService.changeCustomGameScoring` liefern ihren Sicherungspunkt; Dauern der Meldungen an einer Stelle (13.6) |
| 0.84 | 15.12.2026 | Kleine Aufgabe K-46: Diagnose geordnet (13.1): letzte Fehler unter der Zusammenfassung, Werte in aufklappbaren Gruppen mit Kurzwert im Kopf (`diagnosticsGroups`), eigene Gruppe „Speicher und Backup“ mit dem belegten Speicher im Kopf, Datenformate bei der App, Daten in Unterabschnitten, Würfeltest als Werkzeug am Ende mit sanft aufklappendem Ergebnis, sichere Zonen und Schriftgröße nur im Bericht; Design-Referenz `docs/design/k46-diagnostics-final-preview.html` |
| 0.85 | 16.12.2026 | Kleine Aufgabe K-47: Ein Tippen auf den Verlauf misst den kürzesten Abstand zur ganzen Linie, auch zu den Schrägen zwischen zwei Partien und zum Start; bisher zählte nur der Wert am nächsten Punkt einer Partie (13.7) |
| 0.86 | 16.12.2026 | Kleine Aufgabe K-48: Ein lokaler Lauf der Ende-zu-Ende-Tests endet spätestens nach 45 Minuten mit Bericht (`globalTimeout`); der Entwicklungsserver beobachtet nicht, was Prüfungen und Builds schreiben, und sucht Abhängigkeiten nur ab `index.html` (14.5) |
| 0.87 | 17.12.2026 | Kleine Aufgabe K-49: Die Seite zum Datenverlust endet nur mit „Verstanden“ über die ganze Breite; „Zum Backup“ daneben sah aus wie „Später erinnern“ und entfällt (13.1) |
| 0.88 | 17.12.2026 | Kleine Aufgabe K-14 (Anforderungsdokumentation 0.47, E-95): Fairness der Platzierung berichtigt, innerhalb eines Durchlaufs gleichverteilt, Sackgassenquote genau 1/4096, Verschiebung der gezeigten Ziehungen bei 4 Personen (5.4, ADR-010); seltener unmöglicher Leuchtplatz beim Aufblinken (13.6); was nur der exakte Nachweis findet, exakter Test der Sackgassen aus K-15 (14.3); Trennschärfe der statistischen Suite, Grenzen und Umgang mit Wiederholungen, Grenzen der Sackgassen-Messung, ganze Generierungen aus K-16 (14.1, 14.4, 14.7) |
| 0.89 | 17.12.2026 | Kleine Aufgabe K-50: Lokal laufen höchstens drei WebKit-Browser gleichzeitig, einer je WebKit-Gerät, der vierte Worker nimmt solange Chromium; WebKit unter Windows verpasst unter Last gelegentlich ein Aufwachen und zeichnet nichts, bis die nächste Nachricht von Playwright kommt; ein Test, der in seine Zeitgrenze läuft, fragt die Seite ab und hängt das Ergebnis an den Bericht (`freezeProbe`) (14.5) |
| 0.90 | 18.12.2026 | Beratung I6-0 (Anforderungsdokumentation 0.49, E-98 bis E-100): `SettingsService` und `meta.settings` mit „Bildschirm anlassen im Notizblock“ und „Freundliche Statistik“ (4.4, 7.3); „Was ist neu?“ knüpft an die Bestätigung nach einem Update an (11.4); Bildschirm anlassen mit Screen Wake Lock in `infra/platform` (neu 12.5) |
| 0.91 | 18.12.2026 | I6-A umgesetzt (Anforderungsdokumentation 0.50, E-102 bis E-105): Modul `core/settings` (4.3); Umsetzung `SettingsService` und die Regeln von „Ich hasse Catan!“ im Catan-Modul und in den Diensten (4.4); Bezeichner der Einstellungen (4.5); `meta.settings` ohne neue Datenbankversion (7.3); alle Einstellungen in der Vollsicherung (8.1); die Frage beim Import nur bei abweichenden Einstellungen (8.4); Sperre beim Einschalten während einer Catan-Partie (10.4) |
| 0.92 | 18.12.2026 | I6-B umgesetzt (Anforderungsdokumentation 0.51, E-106, E-107): fünfte Karte „Einstellungen“ unter `#/einstellungen`, aktiv auch auf `#/diagnose`; Diagnose über die Zeile „Diagnose“ der Einstellungen statt des Verweises in der Verwaltung, Abschnitt „Einstellungen“ in „App und Update“ (13.1); wo „Ich hasse Catan!“ Catan ausblendet, Hinweis mit Aufleuchten des Schalters, alte Adressen (13.1); Frage nach den Einstellungen in „Das passiert“ (8.4); Kartenhand: ausgefahren 6° je Karte ohne echten Bogen, kleine Karten (70 × 85 px) in denselben Proportionen und derselben Form, Symbol und Name mittig verkleinert, aktive Karte nicht mehr herausgezogen (13.1) |
| 0.93 | 22.12.2026 | I6-B2 umgesetzt (Anforderungsdokumentation 0.52, E-108 bis E-110): „Was ist neu?“ als Blatt nach dem Update auf eine neue Versionsnummer und bei der Version, Texte je Version in `releaseNews.ts` (11.3, 11.4); Port `ScreenKeeper` mit Screen Wake Lock (12.5); freundliche Statistik mit `allPlaceCounts` (13.1) |
| 0.94 | 23.12.2026 | I6-C umgesetzt (Anforderungsdokumentation 0.53, E-111 bis E-114): Designs und Akzentfarben je Design umschaltbar mit `LookHost`, `createLookFlow` und `createLookPainter`, Flächen als `-box` und `-solid`, Karten auf dem Logo mit `LogoPile`, Design und Akzentfarbe in der Diagnose samt „Joker zurücklegen“, `npm run patterns` (13.1, 13.4, 16.2); Einstellung `hasGlass` (4.4, 4.5, 7.3, 8); Design vor dem ersten Bild mit `public/look.js` und Kopie in `localStorage` (neu ADR-037; 12.4, 13.2) |
| 0.95 | 23.12.2026 | K-52: Die Linie einer vorübergehenden Meldung bewegt der Browser selbst (`transform` statt `scaleX`), und beim Finden und Zurücklegen von „Glas“ beginnt ihre Zeit erst nach dem Wechsel des Designs (`holdMs`) (13.6) |
| 0.96 | 23.12.2026 | I6-D umgesetzt: Hover am PC über die CSS-Variable `--hover` und eine Regel für den Mauszeiger, Druck auch in der aufgefächerten Kartenhand, die alte Seite blendet in die neue über (`usePageDissolve`), Lesehooks über `useRead` (13.2, 13.6) |
| 0.97 | 24.12.2026 | Fund bei #132: Der Hinweis „ResizeObserver loop …“ des Browsers öffnet nicht mehr den Fehlerbildschirm (4.6). Aufklappende Bereiche lassen sich nicht mehr im Inneren verschieben (13.6). Ende-zu-Ende-Tests auf GitHub mit zwei statt vier Browsern je Rechner, Chromium und WebKit getrennt; WebKit zeichnet dort ohne OpenGL, Ursache seiner Zeichenpausen gefunden (14.5, 16.3) |
| 0.98 | 25.12.2026 | K-53: `takeSnapshot` bekommt den Zeitpunkt vom Dienst, derselbe wie der seiner Änderung; „Täglich“ entsteht damit auch nach Import, Bearbeiten und Umkehren der Wertung. Test mit laufender Uhr für jeden Weg (9.5) |
| 0.99 | 25.12.2026 | I6-D2 umgesetzt (E-115): Der Kopf jeder Seite ist der Baustein `PageHead` und kommt beim Hochscrollen zurück, mit Filter (`StickyBar`) und auf breiten Bildschirmen mit den Reitern (`Tabs`); Regeln in `returningHead.ts`, Lage je Bild ohne React in `useReturningHead`; der Hintergrund haftender Leisten aus 0.78 entfällt (13.1, 13.6) |
| 0.100 | 26.12.2026 | K-55: Ausgefahrene Kartenhand auf jedem Gerät auf einem sanften Bogen statt gleich tief, die aktive Karte 6 px höher (13.1) |
| 0.101 | 27.12.2026 | K-43: Zeichen einer Person im Baustein `Initial`, mittig mit jeder Systemschrift und mit ganzen Emojis; feste Reihenhöhen im Kartenraster; Namen sortiert nach dem ersten Buchstaben (13.1) |
| 0.102 | 27.12.2026 | K-56: `isSessionActive` im `SessionService` entfernt, die Dienste lesen die Sperre in ihrer eigenen Transaktion (10.3, 10.4); `CatanHiddenHint` heißt `SettingHint` (13.1) |
| 0.103 | 28.12.2026 | Release 0.6.0: „Verstanden“ in „Was ist neu?“ bleibt immer im Bild, auch wenn das Blatt scrollt (11.4) |
| 0.104 | 28.12.2026 | K-57, K-58: Die Seite fährt beim Zuklappen ruhig mit, statt zu springen; das Gleiten zu Aufgeklapptem, Fehlendem und Hervorgehobenem macht die App selbst (`glideIntoView`), eine Berührung hält es sofort an (13.6) |
| 0.105 | 29.12.2026 | K-59: Blatt „Feedback“ mit Mail-Links ohne Netzwerkzugriff der App (11.4, 12.4, 13.1); Kopieren in die Zwischenablage für alle Stellen in `useCopy` (13.1) |
| 0.106 | 02.01.2027 | Volle Suiten laufen lokal nur, wenn sie sinnvoll sind (14.1; Entwicklungsrichtlinien 0.30, 3.6) (#146) |
| 0.107 | 02.01.2027 | Ob ein Text beim Import gekürzt ist, erkennt `useIsClamped` daran, ob sein letztes Zeichen zu sehen ist; neuere Versionen von WebKit rechnen gekürzte Zeilen nicht mehr in `scrollHeight` ein (#142); `PlayingCardSpace` ist auch in niedrigen, breiten Fenstern so hoch wie die Karte |

## Inhaltsverzeichnis

1. Einleitung
2. Systemkontext und Rahmen
3. Technologie-Stack
4. Gesamtarchitektur und Modulschnitt
5. Spielmodule, Regeln und Generierung
6. Zufall
7. Datenmodell und Speicher
8. Exportformat, Vollsicherung und Import
9. Sicherungspunkte
10. Persistenz der laufenden Partie
11. Update-Mechanismus
12. Plattformdienste
13. Oberfläche
14. Teststrategie
15. Projekt- und Ordnerstruktur
16. Entwicklung, Build und Auslieferung
17. Architekturentscheidungen (ADR)
18. Risiken und offene Punkte
19. Nächste Schritte

---

## 1. Einleitung

### 1.1 Zweck

Dieses Dokument beschreibt, *wie* BoardBrain technisch umgesetzt wird. Die Anforderungsdokumentation legt fest, *was* die App leisten muss, die Spezifikation, *woran* die Erfüllung erkannt wird. Bei Widersprüchen gehen Anforderungen und Spezifikation vor; Widersprüche werden in allen betroffenen Dokumenten bereinigt.

Codebeispiele sind Skizzen zur Veranschaulichung, kein Produktivcode.

### 1.2 Architekturtreiber

Die folgenden Anforderungen prägen die Architektur am stärksten:

| Treiber | Herkunft | Architekturfolge |
|---|---|---|
| Fairness des Zufalls | NFA-ZF-01 bis -03, Z-02 | Eine einzige, austauschbare Zufallsquelle; verzerrungsfreie Umrechnung mit exaktem Nachweis (Kapitel 6) |
| Keine Kosten, kein Server, offline | RB-01, RB-02, NFA-PL-03 | PWA mit statischen Dateien; alle Daten lokal (Kapitel 3, 7) |
| Datensicherheit ohne Server | FA-DS-*, FA-EI-*, NFA-DH-04 | Versioniertes Exportformat, Sicherungspunkte im selben Format, Transaktionen (Kapitel 8, 9) |
| Laufende Partie übersteht alles | FA-AB-07, US-AB-05 | Schrittergebnis wird vor der Animation gespeichert (Kapitel 10) |
| Update nur auf Wunsch | FA-UP-02, FA-UP-03 | Eigene, kontrollierte Umschaltung im Service Worker (Kapitel 11) |
| Erweiterbarkeit | NFA-EW-01 bis -08 | Spiele als Module, Regeln als Bausteine, framework-freie Fachlogik (Kapitel 4, 5) |
| Wartbarkeit durch den Product Owner | RB-04 | Klare Schichten, strenge Typen, Lint-Regeln für Projektregeln, wenige Abhängigkeiten |
| Inszenierung | Z-03, FA-IN-* | Animationen getrennt von der Ergebnisermittlung (Kapitel 13) |

### 1.3 Begriffe

Fachbegriffe folgen dem Glossar der Anforderungsdokumentation. Bezeichner im Code sind englisch (ADR-008); die Zuordnung steht in Kapitel 4.5.

---

## 2. Systemkontext und Rahmen

### 2.1 Systemkontext

```
                 ┌───────────────────────────── Gerät der Nutzer ─────────────────────────────┐
                 │                                                                            │
 Bedienende  ───►│  BoardBrain (installierte PWA im Browser)                                   │
 Person          │   ├─ App-Code aus dem Cache des Service Workers                             │
                 │   ├─ IndexedDB: Nutzerdaten, Sicherungspunkte, laufende Partie              │
                 │   └─ Zufallsgenerator des Browsers (crypto.getRandomValues)                │
                 │                                                                            │
                 └──────▲───────────────────────────────────────────────┬─────────────────────┘
                        │ nur App-Dateien (Installation, Updates)        │ Exportdatei (JSON)
                        │                                                ▼
              ┌─────────┴──────────┐                          Teilen-Menü / Download
              │ GitHub Pages       │                          (Messenger, Mail, AirDrop, Dateien)
              │ statische Dateien  │                                   │
              └────────────────────┘                                   ▼
                                                              anderes Gerät: Import
```

Es gibt genau zwei Wege, auf denen Daten das Gerät berühren: App-Dateien kommen von GitHub Pages herein, Nutzerdaten gehen nur als vom Nutzer ausgelöste Exportdatei hinaus (NFA-DH-01, NFA-DH-02).

### 2.2 Rahmenbedingungen mit Architekturfolgen

| Rahmen | Folge |
|---|---|
| RB-01, RB-02: keine Kosten, kein Server | Auslieferung als statische Dateien über GitHub Pages; keine Laufzeitdienste Dritter |
| RB-03: Entwicklung unter Windows | Werkzeuge laufen unter Windows (Node.js, npm, Vite, Playwright, mkcert) |
| RB-04: Code überwiegend von Claude, Pflege durch den Product Owner | Strenge Typisierung, kleine Module, Lint-Regeln statt Konventionen, `CLAUDE.md` mit Projektregeln |
| E-06: öffentlicher Quellcode | Keine Geheimnisse im Repository; es gibt auch keine |
| NFA-PL-01: Android, iOS, iPadOS, Windows | Abnahme mit Brave (Android, Windows) und Safari (iOS, iPadOS) |

### 2.3 Plattformbesonderheiten

| Plattform | Besonderheit | Umgang |
|---|---|---|
| iOS, iPadOS | Installierte Web-App und Safari-Tab haben getrennte Speicher; Entfernen des Symbols löscht die Daten | Nutzung nur installiert (ADR-016) |
| iOS, iPadOS | Installation nur über Safari („Teilen“ → „Zum Home-Bildschirm“); Brave für iOS kann keine Web-Apps installieren | Installationsanleitung in der App |
| iOS, iPadOS | Ton erfordert eine Nutzeraktion; Stummschalter wirkt je nach Audio-Session | Audio-Session „ambient“, Freischaltung beim Start der Generierung (ADR-017) |
| Android (Brave) | Installation als Verknüpfung statt als vollwertige Web-App | In der Abnahme prüfen: Vollbild, persistenter Speicher |
| Brave allgemein | Option „Websitedaten beim Schließen löschen“ würde alle Daten löschen | Prüfung des persistenten Speichers, Warnung mit Abhilfe (US-IS-03) |
| Alle | Service Worker, `crypto.randomUUID()` und persistenter Speicher erfordern einen sicheren Kontext (HTTPS) | Lokale Entwicklung über HTTPS mit mkcert (EP-06) |

---

## 3. Technologie-Stack

### 3.1 Übersicht

| Bereich | Wahl | Zweck | ADR |
|---|---|---|---|
| Auslieferungsform | Progressive Web App ohne nativen Wrapper | Eine Codebasis, installierbar, offline, kostenlos | ADR-001 |
| Sprache | TypeScript im strikten Modus, Version 6 (Version 7 erst, wenn typescript-eslint sie unterstützt) | Typen machen Code überprüfbar und lesbar | ADR-002 |
| UI-Framework | React 19 mit React Compiler | Darstellung und Interaktion | ADR-003 |
| Animationen | Motion (`motion/react`), Version 14, installiert seit K-3 | Karten ziehen, Aufblinken, Übergänge, Mikroanimationen | ADR-004 |
| Build-Werkzeug | Vite mit `@vitejs/plugin-react`; React Compiler über `@rolldown/plugin-babel` mit `babel-plugin-react-compiler` | Entwicklungsserver, Bündeln, Plugins | ADR-005 |
| PWA | `vite-plugin-pwa` mit eigenem Service Worker (`injectManifest`) | Manifest, Precache-Liste, kontrollierte Updates | ADR-015 |
| Speicher | IndexedDB mit Dexie, `dexie-react-hooks` | Lokale Datenbank mit Transaktionen und Migrationen | ADR-007 |
| Schemaprüfung | Valibot, Version 1, installiert seit I4-A | Prüfung importierter Dateien und Sicherungspunkte | ADR-012 |
| Navigation | React Router mit Hash-Routing | Ansichten, Zurück-Taste unter Android | ADR-019 |
| Sitzungszustand | Kein eigenes Paket: laufende Partie über einen Lesehook, Vorbereitung im Zustand einer Layout-Route *(geändert in 0.22)* | Laufende Partie und Vorbereitung in der Oberfläche | ADR-019, ADR-029 |
| Texte | Eigene typisierte Lösung, `Intl` für Datum und Zahlen | Ausgelagerte Texte (NFA-I18N) | ADR-018 |
| Gestaltung | CSS Modules, Design-Tokens als CSS-Variablen | Gekapseltes CSS, zentrale Farben (NFA-GB-05) | ADR-018 |
| Diagramme | Eigene SVG-Komponente | Verlauf der Siege (US-ST-04) | ADR-021 |
| Ton | Web Audio API | Soundeffekte | ADR-017 |
| Kennungen | `crypto.randomUUID()` (UUID v4) | Weltweit eindeutige Kennungen | ADR-011 |
| Unit- und Komponententests | Vitest mit Abdeckungsmessung (`@vitest/coverage-v8`), React Testing Library, fast-check, `fake-indexeddb` | Fachlogik, Komponenten, Invarianten, Datenbank | ADR-020 |
| Ende-zu-Ende-Tests | Playwright (Chromium, WebKit) | Abläufe im Browser, offline, Neustart, Update | ADR-020 |
| Statische Prüfungen | ESLint (typescript-eslint mit Typinformationen, react-hooks einschließlich der Regeln des React Compilers, jsdoc, check-file, testing-library, vitest; Projektregeln über `no-restricted-syntax`, ADR-026), Stylelint, dependency-cruiser | Projektregeln automatisch durchsetzen (Entwicklungsrichtlinien, Kapitel 13) | – |
| Formatierung | Prettier mit `eslint-config-prettier` | Einheitliche Form von Code, CSS, JSON und YAML; Markdown (`docs/` und Dateien im Wurzelordner) ausgenommen | ADR-024 |
| Commit-Konvention | commitlint (Conventional Commits) | Prüfung des Titels jedes Pull Requests | ADR-023 |
| Laufzeit der Werkzeuge | Node.js 26, npm; Version in `.nvmrc`. Entscheidung des Product Owners im Setup, obwohl Node.js 26 erst Ende Oktober 2026 als LTS eingestuft wird | Nur Entwicklung, nicht Teil der App | – |
| Lokales HTTPS | mkcert | Test auf Mobilgeräten im WLAN | – |
| Hosting | GitHub Pages unter `https://boardbrain.github.io/`, Deployment per GitHub Actions bei Release-Tags | Statische Auslieferung | ADR-022, ADR-023 |

Konkrete Versionen werden in der Setup-Phase auf den dann aktuellen stabilen Stand festgelegt und in `package.json` exakt fixiert (`save-exact` in `.npmrc`); `package-lock.json` liegt im Repository, und auf GitHub wird mit `npm ci` genau dieser Stand installiert. Aktualisierungen von Abhängigkeiten erfolgen über Dependabot oder bewusst in eigenen `deps/`-Branches (Entwicklungsrichtlinien, Kapitel 10). Abweichend von der Planung (Node.js 24) läuft das Projekt seit dem Setup auf Node.js 26; ein späterer Wechsel der Hauptversion erfolgt als eigener `deps/`-Branch.

### 3.2 Begründung in Kürze

- **PWA:** einzige kostenlose Möglichkeit, iOS, Android und Windows mit einer Codebasis zu erreichen. Native Hüllen würden für iOS ein kostenpflichtiges Entwicklerkonto erfordern.
- **TypeScript und React:** größte Verbreitung und höchste Routine bei der Codeerzeugung; React-Kenntnisse sind über das Projekt hinaus wertvoll. Der React Compiler übernimmt Optimierungen automatisch; die Hooks-Lint-Regeln fangen typische Fehler ab.
- **Motion:** liefert Animationen auf dem Niveau eingebauter Lösungen anderer Frameworks und animiert am React-Rendering vorbei, sodass auch ältere Geräte flüssig bleiben.
- **Dexie:** macht IndexedDB lesbar, bringt Schema-Migrationen mit und aktualisiert Ansichten automatisch (`useLiveQuery`).
- **Wenige Abhängigkeiten:** Jede Bibliothek muss einen klaren, nicht trivial selbst lösbaren Zweck erfüllen. Diagramme, Texte und Zufall sind bewusst eigene Lösungen.

---

## 4. Gesamtarchitektur und Modulschnitt

### 4.1 Schichten

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ ui        React-Komponenten, Ansichten, Animationen, Texte, Design-Tokens     │
├──────────────────────────────────────────────────────────────────────────────┤
│ app       Anwendungsdienste: Abläufe wie „Ergebnis speichern“, „Import         │
│           übernehmen“, „Schritt wiederholen“; Transaktionsgrenzen; Sperren     │
├──────────────────────────────────────────────────────────────────────────────┤
│ games     Spielmodule (Catan, eigene Spiele) auf Basis der Fachlogik           │
├──────────────────────────────────────────────────────────────────────────────┤
│ core      Fachlogik in reinem TypeScript: Modell, Zufall, Losbausteine,        │
│           Generierung, Statistik, Exportformat, Importanalyse, Sicherung       │
└──────────────────────────────────────────────────────────────────────────────┘
          ▲ implementiert Schnittstellen aus core und app
┌──────────────────────────────────────────────────────────────────────────────┐
│ infra     Dexie-Datenbank, Plattformdienste (Installation, Speicher, Teilen), │
│           Audio, Brücke zum Service Worker, Zufallsquelle des Browsers         │
└──────────────────────────────────────────────────────────────────────────────┘
          sw   Service Worker: eigenständig, ohne App-Logik (Kapitel 11)
```

### 4.2 Abhängigkeitsregeln

| Schicht | Darf verwenden | Darf nicht verwenden |
|---|---|---|
| `core` | nur `core` | React, Dexie, Browser-APIs (`window`, `document`, `indexedDB`, `crypto`), alle anderen Schichten |
| `games` | `core` | `app`, `infra`, `ui` |
| `app` | `core`, `games`, Schnittstellen (`app/ports`) | `ui`; `infra` nur über Schnittstellen |
| `infra` | `core`, `app/ports`, Browser-APIs, Dexie | `ui` |
| `ui` | alle Schichten außer `sw`; Zugriff auf Daten nur über `app` bzw. Lesehooks aus `infra/db` | – |
| `sw` | nichts aus der App | alles andere |

Die Regeln prüft `dependency-cruiser` bei jedem `npm run check`. Die Zusammensetzung (welche Implementierung hinter welcher Schnittstelle steckt) erfolgt an einer einzigen Stelle, `src/main.tsx`.

**Folge:** Die gesamte Fachlogik ist ohne Browser in Vitest testbar. Ein späterer Wechsel des UI-Frameworks oder der Datenbank berührt `core` und `games` nicht.

### 4.3 Module der Fachlogik (`core`)

| Modul | Aufgabe | Anforderungen |
|---|---|---|
| `core/random` | Schnittstelle `RandomSource`, verzerrungsfreie Ganzzahl, Auswahl aus Listen | NFA-ZF-01 bis -03 |
| `core/model` | Entitäten, Kennungstypen, Invarianten (Gruppengröße, eindeutige Namen, Verträglichkeit) | FA-PG-*, FA-VW-*, 3.4 |
| `core/draws` | Person losen, Reihenfolge losen | FA-LS-* |
| `core/generation` | Schritte, Ablaufsteuerung, Wiederholung mit Abhängigkeiten, Sitzungsmodell | FA-AB-*, 3.1, 3.5 |
| `core/results` | Ergebnisregeln, Plausibilitätswarnungen, Plätze aus Punkten oder einer Rangfolge, Siegervorschlag, Sortierung von Partien | FA-ER-*, 3.6, 3.7 |
| `core/scorepad` | Notizblock: Runden, Stände, Plätze, Ziel, Selbstrechnen, Korrektur *(neu in 0.46)* | FA-NB-*, 3.5, 3.6 |
| `core/stats` | Kennzahlen, Siegesserien, Durststrecke, Durchschnittswerte, Rangliste, Rekorde, Diagrammdaten, Filter | FA-ST-*, 3.8 |
| `core/exchange` | Exportformat, Schema, Migrationskette, Teilumfang, Importanalyse (K1 bis K4), Prüfung von Optionen | FA-EI-*, 3.9 |
| `core/backup` | Aufbewahrung (15, geschützte Importpunkte), Auslöser „Täglich“, Erinnerungslogik | FA-DS-*, FA-EI-05, 3.10, 3.11 |

Brett, Platzierung und Startrohstoffe betreffen nur Catan und liegen deshalb seit I2-A im Catan-Modul: `games/catan/board` (Brettgeometrie, FA-PL-07, NFA-EW-03 bis -05), `games/catan/placement` (Regeln, Sackgassen-Strategie, Straße, Schlangenreihenfolge, Spielversionen; FA-PL-01 bis -04, NFA-EW-02, NFA-EW-08) und `games/catan/startingResources.ts` (FA-SR-*). In `core` liegt nur, was auch Personen, Gruppen oder andere Spiele betrifft (ADR-028). *(neu in 0.20)* Seit I2-B kommt `games/catan/generation` hinzu: Schrittarten, Optionen, Ablauf und Übersicht einer Catan-Partie (5.5). *(ergänzt in 0.21)*
| `core/settings` | Einstellungen mit Standardwerten, tolerantes Lesen, abweichende Einstellungen einer Datei *(neu in 0.91)* | US-GB-01, US-SP-05, US-NB-06, US-ST-07, FA-EI-10 |
| `core/shared` | Gemeinsame Bausteine ohne Fachbezug: Ergebnistyp `Result`, `assert` für Invarianten, Hilfstypen (Kapitel 4.6) | – |

**Umsetzung `core/stats` (I3-D):** Die Statistik kennt kein Spiel; was ein Spiel zählt, reicht die Oberfläche als Funktion `gameOf(gameId) → StatsGame` herein (`scoring`, `tracksDuration`, `recordsBestScore`; ADR-028). `period.ts`: `StatsPeriod` ist „alle“, ein Jahr, die letzten 3 oder 12 Monate oder ein eigener Bereich; `lastMonthsStart` beginnt am Tag nach demselben Tag vor 3 bzw. 12 Monaten (am Monatsende gekürzt), `periodRangeError` meldet unvollständig, Beginn nach Ende oder Ende in der Zukunft (FA-ST-10). `selection.ts`: `selectMatches(matches, { gameId, edition, period }, today)` filtert und nennt, was zur Wahl steht: Jahre mit Partien für die Schnellwahl (laufendes und zwei vorige Jahre, `QUICK_YEAR_COUNT`), gespielte Spiele (wählbar erst ab zwei; die meistgespielten des Zeitraums zuerst, bei Gleichstand das zuerst gespielte) und Spielversionen (erst ab zwei). Die Oberfläche zeigt die Spielversionen in der Reihenfolge des Spielmoduls, das Basisspiel zuerst (`editionOrder` in `ui/views/statistics/statsView.ts`, K-33); `selectMatches` liefert sie in der Reihenfolge, in der sie zuerst gespielt wurden, weil `core` das Spielmodul nicht kennt. `statistics.ts`: `computeStatistics(matches, participants, gameId, gameOf)` rechnet je Person Siege, Unentschieden, Siegquote, längste Serie, Durststrecke, Form der letzten fünf Partien, Ø Platz, Ø Punkte, Plätze ohne den letzten und „Letzter“ getrennt (keine Doppelzählung), Paradespiel ab fünf Partien; für den Tisch Anzahl, erste Partie, Ø Dauer, die aktuelle Serie ab zwei Siegen in Folge und die Rekorde (Ewige Serie, längste Durststrecke, längste und kürzeste Partie, Bestwert). `ranking.ts`: Kriterien Siege, Ø Platz, Ø Punkte, längste Serie (die aktuelle Serie ist kein Kriterium, E-57); `rankPersons` löst Gleichstände über Siege, Unentschieden, Platz und Punkte und vergibt gleiche Ränge bei völligem Gleichstand; `podiumOf` macht daraus das Podest (Ränge 1 bis 3, geteilte Ränge auf einer Stufe, niemand mit 0); `winsPodiumOf` ist das Podest nach Siegen, wie die Seite eines Tisches es zuerst zeigt, und `leadersOf` dessen erste Stufe; so zeigen Tischkarte und Seite nie Verschiedenes. Rekorde nennen alle Inhaber des Rekordwerts (Serien ab `RECORD_RUN_MIN`), das Paradespiel bei gleicher Quote und Partienzahl alle Spiele. `StatsSelection.isCurrent` sagt, ob der Filter bis zur neuesten Partie reicht; sonst gibt es keine aktuelle Serie und nichts „läuft noch“. *(neu in 0.49, ergänzt in 0.61)* `rounding.ts` (K-36, E-67): Was angezeigt wird, entscheidet. `roundedAverage(sum, count)` rundet aus den ganzen Zahlen auf Hundertstel (Summe · 100 ÷ Anzahl, halbe weg von der Null, nie −0), denn als Kommazahl liegt 409 ÷ 200 knapp unter 2,045 und ergäbe 2,04; `roundedPercent(part, whole)` ebenso auf ganze Prozent. `computeStatistics` liefert Ø Platz, Ø Punkte und die Siegquote (`winPercent`, auch im Paradespiel) nur gerundet; gleich gerundete Werte sind dieselbe Zahl und damit Gleichstand. Die Oberfläche formatiert sie nur noch (`averageText` mit `AVERAGE_DECIMALS` = 2, `percentText`) und rundet nicht selbst. *(neu in 0.66)* `progression.ts` (I3-E): `winProgression(matches, participants)` liefert je Person den Siegstand vor der ersten und nach jeder Partie in der Reihenfolge aus 3.7 (nur ein alleiniger Sieger steigt, ein Unentschieden ist kein Sieg) sowie je Partie die Sieger; `PROGRESSION_MIN_MATCHES` = 3 (US-ST-04 AK-4). *(neu in 0.53)*

### 4.4 Anwendungsdienste (`app`)

Anwendungsdienste setzen Fachlogik und Speicher zu vollständigen Abläufen zusammen. Jeder Dienst definiert die Transaktionsgrenze eines Ablaufs und prüft Sperren (FA-AB-09).

| Dienst | Abläufe |
|---|---|
| `MasterDataService` | Personen, Gruppen, eigene Spiele anlegen, bearbeiten, archivieren, löschen (mit Sicherungspunkt „Vor Löschen“) |
| `ResultService` | Ergebnis erfassen, bearbeiten, löschen; Ergebnis aus laufender Partie speichern und Sitzung beenden |
| `SessionService` | Partie vorbereiten, Generierung starten, Schritt ausführen, bestätigen, wiederholen, Partie beenden |
| `ScorePadService` | Notizblock starten, Runde speichern, ändern, löschen, Einstellungen ändern, ohne Ergebnis beenden (10.5) *(neu in 0.46)* |
| `ExportService` | Vollsicherung und Teilexporte erzeugen, weitergeben, Zeitpunkt der Vollsicherung festhalten |
| `ImportService` | Datei lesen, analysieren, Entscheidungen sammeln, übernehmen |
| `BackupService` | Sicherungspunkte anlegen, aufbewahren, wiederherstellen; tägliche Prüfung |
| `UpdateService` | Update-Status abfragen, Sicherungsdialog, Umschaltung auslösen |
| `PlatformService` | Installationsstatus, persistenter Speicher, Plattformerkennung |
| `SettingsService` | Design, Akzentfarbe, ob „Glas“ gefunden ist (seit 0.94), „Ich hasse Catan!“ (US-SP-05), Bildschirm anlassen im Notizblock (US-NB-06), freundliche Statistik (US-ST-07), Hinweisstand; Ton erst nach Version 1 (Anforderungsdokumentation E-38) *(ergänzt in 0.90)* |

**Umsetzung `ResultService` (I3-A):** `draft(groupId, gameId)` liefert die Startwerte eines neuen Ergebnisses (heutiges Datum, Standardmodus, Catan-Farben der Gruppe), `draftFromSession()` die Vorbelegung aus der laufenden Partie (Spiel, Gruppe, Spielversion, Modus, Farben der Partie, Datum und Uhrzeit des Timer-Beginns, gemessene Dauer; US-AB-06 AK-2). Beide nennen dazu die Beteiligten und die `ResultRules` des Spiels für das Formular. `record` erfasst ein Ergebnis, `recordFromSession` speichert es und löscht die Sitzung in derselben Transaktion (FA-AB-08), `edit` ändert es bei fester Gruppe und festem Spiel (Entscheidung des Product Owners 15.11.2026; auch bei inzwischen archivierter Gruppe), `delete` löscht es, vorerst ohne Sicherungspunkt (Umsetzungsplan Kapitel 9). Erwartbare Fehler sind die von `core/results` sowie `group-not-eligible`, `game-not-eligible` (archiviertes oder fehlendes eigenes Spiel), `session-not-running` und `match-not-found`. Plausibilitätswarnungen und die Warnung vor dem Bearbeiten fragt die Oberfläche vor dem Speichern; der Dienst lehnt nur Ungültiges ab. Der Port `ResultStore` öffnet eine Transaktion über `matches`, `meta`, `groups`, `games` und `session`. Damit nach einem Schreibzugriff in derselben Transaktion weitere folgen können, geben die Schreibmethoden in `infra/db` Dexies eigene Promises zurück (auch `recordUserDataChange`); eine native `async`-Funktion dazwischen ließe die Transaktion zu früh enden. Aus demselben Grund liest jede Transaktion des Dienstes zuerst direkt, was sie braucht (Tische, eigene Spiele, Sitzung), und entscheidet dann mit einfachen Funktionen: Eine `async`-Hilfsfunktion, die eine weitere aufruft, verlor die Transaktion, und der folgende Schreibzugriff endete mit `PrematureCommitError`. Das fand der Test des Dienstes auf der echten Datenbank (`tests/integration/resultService.dexie.test.ts`, C-T-1). *(ergänzt in 0.41)* Lesehooks: `useMatchesOfGroup` (älteste zuerst nach 3.7) und `useMatch`. *(neu in 0.38)* `draftOf(matchId)` liefert die gespeicherten Werte eines Ergebnisses als Startwerte zum Bearbeiten, mit Gruppe und Spiel und den aktuellen Regeln des Spiels, auch bei inzwischen archivierter Gruppe (US-ER-05 AK-4). *(neu in 0.45)*

**Umsetzung Archivieren, Wiederbeleben und Löschen (I5-A):** Der `MasterDataService` hat je Person, Tisch und eigenes Spiel `archive…`, `revive…` und `delete…`. Archivieren und Wiederbeleben setzen nur `archived` und `updatedAt` (`withArchived` in `core/model`); ein Datensatz, der schon so ist, bleibt ohne Schreiben. Sperren prüft der Dienst in der Transaktion der Änderung (10.4): einen Tisch archivieren oder löschen mit `group-in-session`, solange er eine Partie spielt oder einen Notizblock schreibt (US-VW-03 AK-5), ein eigenes Spiel archivieren oder löschen mit `game-in-score-pad`, solange ein Notizblock dafür läuft (US-VW-04 AK-7, E-94). Wiederbeleben ist nie gesperrt, weil ein archivierter Tisch und ein archiviertes Spiel nichts starten können; ein Tisch, dessen Spiel archiviert ist, lässt sich wiederbeleben und spielt wieder, sobald auch das Spiel wiederbelebt ist (Entscheidung des Product Owners 14.12.2026). Eine Person zu archivieren ist nie gesperrt, denn ob ein Tisch spielen kann, hängt nur am Tisch, nicht an seinen Mitgliedern. Das Löschen verhindern `person-in-groups` (die Person sitzt an einem Tisch, auch einem archivierten; `tablesOfPerson`), `game-has-results` und `game-bound` (ein Tisch ist an das Spiel gebunden, auch ein archivierter; `tablesOfGame`, E-93). Die Oberfläche nennt die Tische mit denselben Funktionen aus `core/model`; der Dienst liefert nur den Code. Jedes Löschen legt in derselben Transaktion „Vor Löschen“ an (9.2); ein Tisch nimmt seine Partien mit (`matches.deleteByGroup` über den Index `groupId`, den es seit Version 1 gibt) und meldet ihre Zahl. Ein Datensatz, den es nicht mehr gibt, etwa nach einem zweiten Tippen auf „Löschen“ oder einer Löschung in einem anderen Fenster, ergibt `not-found` statt eines Fehlers; Catan und andere unterstützte Spiele sind ein Programmierfehler (US-VW-04 AK-5). `createGroup` lehnt archivierte Personen (`person-archived`) und die Bindung an ein archiviertes Spiel (`game-archived`) ab, `editGroup` nur eine neue Bindung an ein archiviertes Spiel; ein Tisch, dessen Spiel inzwischen archiviert ist, bleibt bearbeitbar. Seit I5-B nennt der Tisch-Editor beide Fälle mit eigenem Text. Jedes Löschen liefert neben der Zahl der Partien die Kennung von „Vor Löschen“ (`Deletion`), damit die Meldung danach genau diesen Sicherungspunkt öffnen kann (I5-B). Tests: je Abnahmekriterium im Dienst; ein Eigenschaftstest mit fast-check, nach dem beliebige Folgen die Daten gültig lassen (`integrityProblems` leer), ein Backup danach sich immer einlesen lässt, Abgelehntes nichts ändert und die Sperren halten; auf der echten Datenbank jeder Schreibweg, ein Abbruch mitten im Löschen und das Wiederherstellen von „Vor Löschen“, dazu die Release-Datenbanken (`tests/integration`). *(neu in 0.81)*

**Umsetzung `SettingsService` (I6-A):** `core/settings` kennt die sechs Einstellungen `AppSettings` (`theme`, `accent`, `hasGlass` seit 0.94, `hidesCatan`, `keepsScreenOn`, `friendlyStatistics`) und `DEFAULT_SETTINGS` („Holz“, Akzent des Designs, alle Schalter aus). `knownSettings` liest gespeicherte und importierte Einstellungen tolerant: Unbekannte Felder und ungültige Werte, etwa ein Design einer neueren Version, bleiben weg, dafür gilt der Standard. `withSettingsChanges` behält beim Schreiben die Felder einer neueren Version (ADR-035, „Vorige Version starten“). Dass Designs und Akzentfarben zu den Blöcken in `tokens.css` passen, prüft `src/ui/styles/tokens.test.ts`. `SettingsService.change(changes)` schreibt nur, was sich ändert, und setzt in derselben Transaktion `lastSettingsChangeAt` (7.4); das Einschalten von „Ich hasse Catan!“ lehnt es während einer Catan-Partie mit `session-active` ab (10.4, E-102). Die Regeln von „Ich hasse Catan!“ liegen im Catan-Modul (ADR-028): `isGameHidden` in `games/registry`, `admitsCatan` und `isBindingAllowedWhileCatanHidden` in `games/catan/hiddenCatan.ts`. Die Dienste lesen die Einstellungen in ihrer Transaktion (`settings` in ihren Repositories) und lehnen mit `catan-hidden` ab: `SessionService.prepare` und `start` eine Catan-Partie (US-SP-05 AK-3, AK-5), `ResultService.draft` und `record` ein neues Catan-Ergebnis (AK-6), `MasterDataService.createGroup` und `editGroup` eine Bindung, die Catan neu zulässt (AK-4); die gespeicherte Bindung eines Tischs darf bleiben (AK-7). Bisherige Catan-Ergebnisse lassen sich weiter bearbeiten und löschen. Die Oberfläche liest die Einstellungen mit `useSettings`; die Seite folgt mit I6-B. Tests: je Abnahmekriterium im Dienst; ein Eigenschaftstest mit fast-check (`settings.properties.test.ts`), nach dem beliebiges Ein- und Ausschalten mit neuen und geänderten Tischen nie einen Tisch neu zu Catan zulässt und das Umschalten keinen Tisch ändert; auf der echten Datenbank Speichern, Sperre, ausgeblendetes Catan in den Diensten, Import mit Fehler und Wiederherstellen (`tests/integration/settings.dexie.test.ts`), dazu die Release-Datenbanken. *(neu in 0.91)*

### 4.5 Bezeichner im Code

Code ist durchgehend englisch, auch Kommentare und Testnamen; Texte der Oberfläche und Dokumentation sind deutsch (ADR-008, ADR-027). Verbindliche Zuordnung:

| Fachbegriff | Bezeichner |
|---|---|
| Person, Gruppe, Mitglied | `Person`, `Group`, `GroupMember` |
| Globale / spielgebundene Gruppe | `binding: { kind: 'global' }` / `{ kind: 'game', gameId }` |
| Catan ausschließen (globale Gruppe) | `binding: { kind: 'global', excludesCatan: true }` |
| Spiel, eigenes Spiel, unterstütztes Spiel | `Game`, `CustomGame`, `GameModule` |
| Spielversion (Basisspiel, Städte & Ritter) | `edition` (`'base'`, `'cities-and-knights'`) |
| Modus | `mode` (`'standard'`) |
| Partie (mit Ergebnis) | `Match` |
| Sieger, Siegpunkte bzw. Punkte, Rangfolge, Notizen | `winnerIds`, `scores`, `places`, `notes` |
| Punkte-Einstellung, meiste bzw. wenigste Punkte gewinnen | `scoring`, `ScoringDirection` (`'highest-wins'`, `'lowest-wins'`) |
| Gruppenfarbe, Catan-Farbe | `groupColor`, `catanColor` |
| Archiviert | `archived` |
| Archivieren, Wiederbeleben, Löschen | `archive…`, `revive…`, `delete…` (`archivePerson`, `reviveGroup`, `deleteCustomGame`); nicht `restore`, das ist das Wiederherstellen eines Sicherungspunkts *(neu in 0.81)* |
| Laufende Partie, Vorbereitung | `Session`, `Preparation` |
| Generierung, Schritt, Phase | `generation`, `Step`, `Phase` |
| Losschritt (LS-01, LS-03, LS-04), Platzierungsreihenfolge (LS-02) | `PersonDraw`, `PlacementOrder` |
| Feld, Kreuzung, Kante, Inlandkreuzung | `Hex`, `Vertex`, `Edge`, `inlandVertices` |
| Siedlung, Stadt, Straße | `Settlement`, `City`, `Road` |
| Sackgasse | `DeadEnd` |
| Startrohstoffe | `startingResources` |
| Holz, Lehm, Wolle, Getreide, Erz | `'lumber'`, `'brick'`, `'wool'`, `'grain'`, `'ore'` (`CatanResource`) |
| Mit / ohne Zurücklegen | `replacement: 'with'` / `'without'` |
| Karten ziehen, Aufblinken | `CardDraw`, `Flash` |
| Kennung | `id` |
| Sicherungspunkt, Vollsicherung | `Snapshot`, `FullBackup` |
| Einstellungen: Design, Akzentfarbe, „Glas“ gefunden, „Ich hasse Catan!“, Bildschirm anlassen, freundliche Statistik | `AppSettings`: `theme`, `accent`, `hasGlass`, `hidesCatan`, `keepsScreenOn`, `friendlyStatistics` *(neu in 0.91)* |
| Zuordnung (beim Import) | `Mapping` |
| Zufallsquelle | `RandomSource` |

### 4.6 Fehlerbehandlung (ADR-025)

| Art | Beispiele | Behandlung |
|---|---|---|
| Erwartbare Fehler | Ungültige Eingabe, volle Gruppe, doppelter Name, kaputte Importdatei, gesperrte Aktion während einer Partie | Rückgabe als `Result<T, E>` mit typisiertem Fehlercode; die Oberfläche übersetzt den Code über die Sprachdatei in eine Meldung |
| Unerwartete Fehler | Programmierfehler, verletzte Invariante, Datenbank antwortet nicht | Werfen (`Error`); Auffangen in den Anwendungsdiensten (Transaktion wird vollständig zurückgerollt), in der Fehleransicht der Routen (`RouteErrorScreen` als `errorElement` des Rahmens, seit K-5) und global (`error`, `unhandledrejection`; ein stummer „Script error.“ ohne Fehlerobjekt, Datei und Zeile stammt aus einem fremden Skript, etwa dem Teilen-Menü von Safari, und wird übergangen, seit K-24; ebenso der Hinweis „ResizeObserver loop …“, mit dem der Browser nur sagt, dass er eine Größenänderung ein Bild später meldet, seit 0.97) |

```ts
// core/shared/result.ts (Skizze)
export type Result<T, E extends string> = { ok: true; value: T } | { ok: false; error: E };
export const ok = <T>(value: T) => ({ ok: true, value }) as const;
export const err = <E extends string>(error: E) => ({ ok: false, error }) as const;
```

Fehlerdetails werden nicht übertragen (NFA-DH-01); der Fehlerbildschirm bietet sie zum Kopieren an, damit sie in ein Issue übernommen werden können. Daten von außen (Importdateien, gelesene Sicherungspunkte) werden mit Valibot geprüft, bevor sie verwendet werden.

---

## 5. Spielmodule, Regeln und Generierung

### 5.1 Spielmodule

Jedes unterstützte Spiel ist ein Modul, das eine gemeinsame Schnittstelle erfüllt (NFA-EW-01). Neue Spiele kommen als neues Modul hinzu und werden in `games/registry.ts` eingetragen, ohne bestehende Module zu ändern.

```ts
// games/types.ts (Skizze)
export type GameModule = {
  id: GameId;                       // feste Kennung, z. B. CATAN_GAME_ID
  nameKey: string;                  // Textschlüssel, z. B. 'spiele.namen.catan'
  playerCount: { min: number; max: number };
  editions: EditionDef[];           // leer, wenn das Spiel keine Versionen kennt (ab US-SP-04)
  modes: ModeDef[];                 // ab US-SP-04
  playerColors: readonly CatanColorKey[] | null;   // Catan: Rot, Blau, Weiß, Orange (FA-SP-05)
  scoring: ScoringDirection | null;  // Catan: 'highest-wins' (FA-SP-05)
  allowsNegativeScores: boolean;     // Catan: false (FA-ER-06)
  supportsRanking: boolean;          // Rangfolge von Hand; Catan: false (E-42, FA-ER-12)
  generation: GenerationDefinition | null;   // null: nur Ergebniserfassung (ab I2)
};
```

`games` darf nur `core` verwenden und kennt daher den Typ der Textschlüssel aus `src/i18n` nicht. `nameKey` ist deshalb in der Schnittstelle ein einfacher String; `SUPPORTED_GAMES` wird mit `as const satisfies` angelegt und behält so den genauen Schlüssel. Die Oberfläche ruft `t(game.nameKey)` auf, und der Compiler prüft den Schlüssel dort. Die Namen der unterstützten Spiele erhält der `MasterDataService` in `src/main.tsx`, damit eigene Spiele nicht „Catan“ heißen können (US-SP-02 AK-2).

Eigene Spiele sind keine Module, sondern Datensätze (`CustomGame`). Sie haben keine Versionen, Modi, Spielfarben oder Generierung. Ob sie Punkte zählen, ist ihre eigene Einstellung (`scoring`, FA-SP-07); negative Punkte und eine Rangfolge von Hand sind bei ihnen immer möglich. Die Oberfläche fragt Fähigkeiten immer über eine gemeinsame Funktion ab (`gameCapabilities(gameId, customGame?)`), damit sie nicht zwischen „Modul“ und „eigenem Spiel“ unterscheiden muss; für ein eigenes Spiel gibt sie den Datensatz mit, sonst zählt es keine Punkte. *(geändert in 0.40)*

Catan hat die fest eingebaute Kennung

```ts
export const CATAN_GAME_ID = 'c47a0000-0000-4000-8000-000000000001' as GameId;
```

Sie ist auf allen Geräten gleich und wird beim Import immer automatisch erkannt (US-EI-05 AK-5).

### 5.2 Brettmodell

Das Brett wird aus einer Liste von Feldkoordinaten berechnet, nicht fest einprogrammiert. Dadurch sind andere Brettformen später möglich (NFA-EW-05).

- **Felder:** axiale Koordinaten `(q, r)` mit nach oben zeigender Spitze; das Standardbrett sind alle Felder mit Abstand höchstens 2 vom Mittelfeld. Das ergibt die Reihen 3, 4, 5, 4, 3 und einen oben und unten geraden, links und rechts spitzen Umriss (FA-PL-07).
- **Kreuzungen:** Jede Kreuzung wird durch die drei Felder identifiziert, die an ihr zusammentreffen, wobei Felder außerhalb des Bretts als Wasser mitgezählt werden. Eine Kreuzung ist eine **Inlandkreuzung**, wenn alle drei Felder auf dem Brett liegen.
- **Kanten:** Paare benachbarter Kreuzungen.
- **Feldinhalt:** Jedes Feld hat ein optionales Feld `content` (Landschaft, Zahl), das in Version 1 leer bleibt (NFA-EW-03, FA-PL-08).

Ein Test sichert die Eckdaten aus Anforderung 6.1 ab: 19 Felder, 54 Kreuzungen, 72 Kanten, 24 Inlandkreuzungen, und jede Inlandkreuzung hat genau 3 angrenzende Kanten. Die Darstellung (Kapitel 13.5) berechnet ihre Koordinaten aus demselben Modell.

**Umsetzung (I1-D):** `createBoard(coords)` berechnet aus beliebigen Feldkoordinaten die Kreuzungen (`VertexId` aus den drei Feldern, auf jedem Gerät gleich), die Kanten (`EdgeId` aus den beiden Kreuzungen), Nachbarschaften, Inlandkreuzungen und die Küstenlinien als geschlossene Folgen von Kreuzungen; `STANDARD_BOARD` ist das Brett mit Radius 2. Jede Kreuzung und Kante kennt die Zahl ihrer Landfelder; ein späterer Modus mit Küstenkreuzungen (PP-01) ist damit nur eine weitere Regel (5.3). `hexCenter`, `hexCorners` und `vertexPoint` liefern Punkte in Brett-Einheiten für die Darstellung. Ein Eigenschaftstest prüft die Eckdaten für Bretter mit Radius 0 bis 5. *(neu in 0.15)* Seit I2-A liegt das Brettmodell im Catan-Modul unter `games/catan/board`, das Brett mit Radius 2 heißt `CATAN_BOARD` (ADR-028). *(ergänzt in 0.20)*

### 5.3 Platzierungsregeln als Bausteine

Eine Regel entscheidet für eine Kreuzung, ob dort im aktuellen Zustand gebaut werden darf. Ein Modus ist eine Liste von Regeln (NFA-EW-02).

```ts
// games/catan/placement/rules.ts (Skizze; Ort seit 0.20, ADR-028)
export interface VertexRule {
  allows(vertex: VertexId, state: PlacementState): boolean;
}

export const inlandOnly: VertexRule = {
  allows: (v, s) => s.board.isInland(v),                       // Regel 6.2.1
};

export const distanceRule: VertexRule = {
  allows: (v, s) =>
    !s.occupied.has(v) &&
    s.board.neighbors(v).every((n) => !s.occupied.has(n)),      // Regel 6.2.2
};

export const catanStandardRules: VertexRule[] = [inlandOnly, distanceRule];
```

Spätere Modi wie Küstenkreuzungen (PP-01) oder inhaltsabhängige Regeln (PP-04) ergänzen oder ersetzen Bausteine, ohne die bestehenden zu ändern.

**Umsetzung (I2-A):** `VertexRule` ist ein Typ mit der Funktion `allows`; `inlandOnly` prüft die Zahl der Landfelder der Kreuzung (5.2), `CATAN_STANDARD_RULES` ist die Liste beider Regeln. `validVertices(board, rules, occupied)` liefert die gültigen Kreuzungen immer in der festen Reihenfolge des Bretts, damit derselbe Zufallswert stets dieselbe Kreuzung wählt; `drawBuilding` lost daraus mit `pick` und liefert bei einer Sackgasse `undefined`, ohne einen Zufallswert zu verbrauchen. *(neu in 0.20)*

### 5.4 Sackgassen: verdeckte Vorausberechnung

Die Behandlung von Sackgassen ist eine austauschbare Strategie (NFA-EW-08). Version 1 nutzt Variante B (E-09): Zu Beginn der Platzierung bzw. ab einem wiederholten Gebäude werden alle verbleibenden Gebäude verdeckt gelost. Endet ein Durchlauf in einer Sackgasse, wird er verworfen und neu gelost. Angezeigt wird erst danach, Schritt für Schritt.

```ts
// games/catan/placement/planner.ts (Skizze; Ort seit 0.20, ADR-028)
export interface BuildingPlanner {
  /** Lost die Positionen der Gebäude fixed.length + 1 … total. */
  plan(input: PlanInput, rng: RandomSource): PlanResult;
}

export class RetryOnDeadEnd implements BuildingPlanner {
  plan({ board, rules, fixed, total }: PlanInput, rng: RandomSource): PlanResult {
    for (let attempt = 1; attempt <= MAX_PLAN_ATTEMPTS; attempt++) {
      const occupied = [...fixed];
      let deadEnd = false;
      while (occupied.length < total) {
        const valid = board.vertices.filter((v) =>
          rules.every((r) => r.allows(v, { board, occupied: new Set(occupied) })));
        if (valid.length === 0) { deadEnd = true; break; }
        occupied.push(pick(valid, rng));                  // gleichverteilt innerhalb des Durchlaufs
      }
      if (!deadEnd) return { buildings: occupied.slice(fixed.length), attempts: attempt };
    }
    throw new PlacementError('no-plan-found');            // praktisch unerreichbar, siehe unten
  }
}
```

Eigenschaften:

- **Fairness je Ziehung:** Innerhalb eines Durchlaufs ist jede Ziehung gleichverteilt über die zu diesem Zeitpunkt gültigen Kreuzungen (AK-3 von US-PL-02). Gezeigt wird nur ein Durchlauf ohne Sackgasse. Bei 2 und 3 Personen gibt es keine Sackgasse, die gezeigten Ziehungen sind exakt gleichverteilt. Bei 4 Personen sind sie geringfügig verschoben, und zwar desto stärker, je mehr Gebäude schon auf den sechs Kreuzungen der einzigen Sackgassen-Stellung stehen, aber desto seltener (exakte Rechnung, `docs/test-reports/sackgassen.md`): *(berichtigt in 0.88)*

  | Gebäude | Anteil der Platzierungen, in denen die gezeigte Ziehung nicht exakt gleichverteilt ist | größte Abweichung einer Kreuzung vom gleichen Anteil |
  |---|---|---|
  | 1 | 100 % | −0,073 % bis +0,024 % |
  | 2 | 25 % | −0,29 % bis +0,10 % |
  | 3 | 6,2 % | −1,2 % bis +0,39 % |
  | 4 | 1,5 % | −4,8 % bis +1,6 % |
  | 5 | 0,37 % | −20 % bis +6,7 % |
  | 6 | 0,073 % (1 von 1.365) | −100 % bis +33 % |
  | 7, 8 | 0 % | exakt gleichverteilt |

  Das wird bewusst in Kauf genommen (Anforderungsdokumentation 6.2.6, E-95).
- **Unsichtbarkeit:** Weil erst nach einem vollständigen, gültigen Durchlauf angezeigt wird, sieht niemand eine Sackgasse, und kein bestätigtes Gebäude wird zurückgenommen (AK-4).
- **Terminierung:** Zu Beginn der Platzierung existiert immer eine vollständige Lösung. Bei der Wiederholung von Gebäude k ist die bisherige Fortsetzung ab k eine gültige Lösung; ein Durchlauf gelingt also stets mit positiver Wahrscheinlichkeit. `MAX_PLAN_ATTEMPTS` (10.000) dient nur als Schutz vor Programmierfehlern.
- **Messung:** Die Anzahl der Versuche wird in der statistischen Testsuite für 4 Personen gemessen und dokumentiert (NFA-EW-08).
- **Persistenz:** Der verdeckte Plan ist Teil der gespeicherten Sitzung (Kapitel 10).
- **Erweiterung:** Variante A (PP-14) wird als zweite Implementierung von `BuildingPlanner` ergänzt.

Straßen hängen nicht von anderen Straßen oder fremden Gebäuden ab (Regel 6.3). Sie werden deshalb nicht vorausberechnet, sondern im jeweiligen Straßenschritt gleichverteilt aus den angrenzenden Kanten gelost.

**Umsetzung (I2-A):** `BuildingPlanner` ist ein Typ, `RetryOnDeadEnd` eine Klasse mit der Obergrenze `MAX_PLAN_ATTEMPTS` = 10.000. Wird sie erreicht, wirft der Planer einen `InvariantError` statt eines eigenen `PlacementError`, weil das nur bei einem Programmierfehler geschehen kann (ADR-025). Ein Neuversuch beginnt immer beim ersten offenen Gebäude; feste Gebäude bleiben unverändert. Die Straße lost `drawRoad(board, building, rng)`. Die Schlangenreihenfolge liefert `placementSchedule(order, rounds)`, die Gebäudeart je Runde `catanPlacementRounds(edition)` (`CatanBuildingType`). Gemessen wurde bei 4 Personen eine Sackgasse in rund 0,02 % der Durchläufe, nie mehr als zwei Durchläufe je Platzierung (`docs/test-reports/sackgassen.md`). *(neu in 0.20)* Exakt gerechnet endet ein Durchlauf mit 4 Personen mit der Wahrscheinlichkeit 1/4096 in einer Sackgasse; die einzige Sackgassen-Stellung sind die sechs Kreuzungen aus Anforderungsdokumentation 6.2.4 (ergänzt in 0.88).

### 5.5 Generierung als Folge von Schritten

Die Generierung ist eine Liste von Schritten im Sinne von Spezifikation 3.1. Jeder Schritt hat eine Art, ein Ergebnis und einen Bestätigungsstatus.

```ts
// core/generation/types.ts (Skizze)
export type Step =
  | { kind: 'person-draw'; draw: 'landscapes' | 'harbors' | 'numbers'; result: PersonId }
  | { kind: 'order-spin'; position: number; candidates: PersonId[]; result: PersonId }
  | { kind: 'building'; index: number; personId: PersonId; type: 'settlement' | 'city'; result: VertexId }
  | { kind: 'road'; index: number; personId: PersonId; result: EdgeId }
  | { kind: 'starting-resources'; personId: PersonId; result: Resource[] };

export interface StepRecord { step: Step; status: 'revealed' | 'confirmed'; }
```

Das Catan-Modul liefert eine `GenerationDefinition` mit drei Funktionen:

| Funktion | Aufgabe |
|---|---|
| `nextStep(session, rng)` | Ermittelt anhand der bisherigen Ergebnisse den nächsten Schritt und lost sein Ergebnis, z. B. die nächste Straße an das zuletzt gesetzte Gebäude |
| `invalidatedBy(session, index)` | Liefert die Schritte, die bei Wiederholung von Schritt `index` verworfen werden (Tabelle in Spezifikation 3.1) |
| `summary(session)` | Erzeugt die Übersicht der laufenden Partie (US-AB-04) |

Die Ablaufsteuerung in `core/generation` ist spielunabhängig: Sie ruft `nextStep` auf, verwaltet Bestätigung und Wiederholung und kennt kein Catan-Detail. Der Baustein „Person losen“ (`core/draws/drawPerson`) ist unabhängig von Catan nutzbar (FA-LS-05).

**Hinweis zu ADR-028 (0.20):** Die Skizze von `Step` oben zählt Catan-Schrittarten in `core` auf. Nach ADR-028 kennt `core/generation` nur einen allgemeinen Schritt mit Art, Ergebnis und Status; die Catan-Schrittarten (Gebäude und Straße mit `VertexId` und `EdgeId`, Startrohstoffe mit `CatanResource`) legt I2-B im Catan-Modul an.

**Umsetzung (I2-B):** `core/generation` kennt `StepRecord<S>` (Schritt mit Status `revealed` oder `confirmed`), `Generation<S, G>` (Zustand `generation` oder `running`, Schritte in der Reihenfolge des Ablaufs, Zustand des Spielmoduls `G`) und `GenerationDefinition<C, S, G>` mit der Einrichtung einer Partie `C`. Die Definition hat vier Funktionen: `nextStep` lost den ersten fehlenden Schritt des Ablaufs und nennt die Stelle, an der er eingefügt wird; `isComplete` prüft, ohne zu losen, ob ein Schritt fehlt; `invalidatedBy` liefert die abhängigen Schritte; `gameStateAfterRepeat` passt den Zustand des Spielmoduls an. `summary` gehört nicht zur Steuerung, weil nur die Oberfläche die Übersicht braucht; Catan liefert sie als `catanSummary`. Die reinen Funktionen `drawNextStep`, `confirmStep`, `repeatStep` und `stepsDiscardedBy` bilden die Steuerung. **Wiederholen** verwirft den Schritt und seine abhängigen Schritte und lost dann den ersten fehlenden Schritt des Ablaufs; das ist genau der wiederholte. Andere Schritte behalten Ergebnis und Stelle (US-AB-03 AK-3), verworfene werden danach wieder einzeln durchlaufen. Solange ein Schritt auf „Weiter“ wartet, wird nichts anderes gelost oder wiederholt (`step-pending`). Der Zustand `running` ergibt sich, sobald kein Schritt fehlt und keiner wartet; eine Wiederholung in der Übersicht (AK-6) führt zurück nach `generation`.

Im Catan-Modul (`games/catan/generation`) liegen `CatanStep` (Losschritt, Dreh, Gebäude, Straße, Startrohstoffe; Drehs, Gebäude und Straßen zählen ab 0), `CatanOptions` (Spielversion, Modus `standard`, LS-01/03/04 einzeln, Startrohstoffe oder `null`), `CatanSetup` (Beteiligte in der Reihenfolge der Gruppe, Optionen, Farben der Partie) und `CATAN_GENERATION`. Der Ablauf ergibt sich aus den Optionen und den bisherigen Ergebnissen: Platzierung und Startrohstoffe folgen erst, wenn die Reihenfolge vollständig ist. Beim ersten Gebäude und nach einem wiederholten Gebäude lost `RetryOnDeadEnd` alle restlichen Gebäude verdeckt; `CatanGameState.hiddenPlan` hält die noch nicht gezeigten, jedes Gebäude nimmt das nächste daraus. Wiederholte Gebäude und Drehs verwerfen den Plan. `skipCatanPlacement` überspringt die Platzierung, solange die Reihenfolge bestätigt und noch kein Gebäude gelost ist (US-PL-05). Wird danach ein Dreh der Reihenfolge wiederholt, beginnt die Platzierung wieder und kann erneut übersprungen werden (Entscheidung des Product Owners in I2-B). Startrohstoffe bleiben bei einer neuen Reihenfolge als Schritte unverändert; die Übersicht zeigt sie in der neuen Platzierungsreihenfolge. `canPlayCatan` prüft, ob eine Gruppe eine Partie beginnen kann (US-AB-01 AK-1). Die Farben einer Partie (`MatchColor`, `matchColorsOf`, `setMatchColor` mit Tausch nach US-PG-04) liegen beim Farbmodell in `core/model` (ADR-028). *(neu in 0.21)*

**Umsetzung (I2-C):** `CatanOptions.order` ist `{ mode: 'draw' }` (Standard), `{ mode: 'manual', order }` (selbst festgelegt, eine vollständige Reihenfolge der Beteiligten) oder `{ mode: 'none' }` („Ohne Platzierung“, FA-LS-07). Ohne gelostes Los entfallen die Drehs; „Selbst festlegen“ platziert in der festgelegten Reihenfolge, „Ohne Platzierung“ hat keine Gebäude und Straßen, und die Startrohstoffe folgen dann der Sitzreihenfolge der Gruppe. `catanPlacementOrder` liefert die gestellte Reihenfolge, ohne Reihenfolge `undefined`; Überspringen (US-PL-05) gibt es nur beim gelosten Los. `catanProgress(setup, generation, stepIndex)` fasst die Schritte für den Fortschritt in die Phasen Losen, Reihenfolge, Platzierung und Rohstoffe mit Gesamtzahl, erledigten Schritten und der aktuellen Phase; Phasen ohne Schritte fehlen, abgeschaltete Platzierung und Startrohstoffe erscheinen als „aus“. *(neu in 0.22)*

### 5.6 Losschritte und Startrohstoffe

| Ziehung | Verfahren | Anforderung |
|---|---|---|
| Person losen (LS-01, LS-03, LS-04) | `pick(participants)`; drei unabhängige Ziehungen | FA-LS-05, FA-LS-06 |
| Platzierungsreihenfolge (LS-02) | n−1 Ziehungen `pick(verbleibende)`; der letzte Platz ergibt sich; alle n! Reihenfolgen gleich wahrscheinlich | FA-LS-02, US-LS-03 |
| Startrohstoffe mit Zurücklegen | k Ziehungen `pick(alleFünf)` | FA-SR-03 |
| Startrohstoffe ohne Zurücklegen | k Ziehungen `pick(nochNichtGezogene)` | FA-SR-03 |

**Umsetzung (I2-A):** Weil jeder Dreh der Reihenfolge ein eigener Schritt ist (Spezifikation 3.1), gibt es in `core/draws` die Einzelteile `drawOrderSpin(persons, drawn, rng)` und `completeOrder(persons, drawn)`; `drawPlacementOrder` für die ganze Reihenfolge entfiel in 0.56, weil nur Tests sie brauchten, die statistische Suite setzt sie in `tests/support/placementOrder.ts` aus denselben Teilen zusammen. Platz 1 der Reihenfolge ist die Startperson; eine eigene Funktion dafür entfiel in 0.55 (K-10), weil die Oberfläche Platz 1 direkt kennzeichnet. Die Reihenfolge betrifft Personen und bleibt deshalb in `core`. Die Startrohstoffe betreffen nur Catan: `drawCatanStartingResources({ count, replacement }, rng)` mit `CATAN_RESOURCES` und der Anzahl 1 bis 5 liegt im Catan-Modul (ADR-028). *(neu in 0.20)*

---

## 6. Zufall

### 6.1 Zufallsquelle

Alle Zufallswerte stammen aus einer einzigen Schnittstelle (NFA-ZF-03). Im Produktivcode gibt es genau eine Implementierung, die den kryptografisch sicheren Generator des Browsers nutzt (NFA-ZF-01).

```ts
// core/random/randomSource.ts
export type RandomSource = {
  /** Gleichverteilte Ganzzahl 0 … 2^32 − 1 */
  nextUint32(): number;
};

// infra/random/cryptoRandomSource.ts (gekürzt)
export class CryptoRandomSource implements RandomSource {
  private readonly buffer = new Uint32Array(256);
  private index = 256;
  nextUint32(): number {
    if (this.index >= 256) {
      crypto.getRandomValues(this.buffer);   // CSPRNG des Betriebssystems
      this.index = 0;
    }
    const value = this.buffer[this.index];
    assert(value !== undefined, '…');        // noUncheckedIndexedAccess, kein `!`
    this.index += 1;
    return value;
  }
}
```

Regeln:

- `Math.random` ist im gesamten Produktivcode per ESLint verboten, auch für dekorative Zwecke wie das Aufblinken.
- Deterministische Quellen (mit Startwert) liegen ausschließlich unter `tests/support`. Tests in `src` importieren sie über den Kurznamen `@tests/…` (nur in der Vitest-Konfiguration); die Regel `production-not-to-tests` in dependency-cruiser verbietet Importe aus `tests/` im Produktivcode.
- Die Oberfläche bestimmt kein Ergebnis. Animationen erhalten das bereits feststehende Ergebnis und stellen es dar (US-IN-01 AK-2).

### 6.2 Verzerrungsfreie Umrechnung

Aus einer 32-Bit-Zufallszahl eine Zahl von 0 bis n−1 zu machen, ist mit `x % n` verzerrt, sobald 2³² kein Vielfaches von n ist. BoardBrain nutzt deshalb das Verwerfungsverfahren: Werte oberhalb des größten Vielfachen von n werden verworfen und neu gezogen (NFA-ZF-02).

```ts
// core/random/uniform.ts
/** Interne, wortbreitenunabhängige Fassung; erlaubt den exakten Nachweis im Test. */
export function uniformIntFromWords(n: number, nextWord: () => number, bits: number): number {
  const range = 2 ** bits;
  if (!Number.isInteger(n) || n < 1 || n > range) throw new RangeError(`n = ${n}`);
  const limit = range - (range % n);           // größtes Vielfaches von n, das ≤ range ist
  let x: number;
  do { x = nextWord(); } while (x >= limit);   // Verwerfen statt Modulo-Verzerrung
  return x % n;
}

export function uniformInt(n: number, rng: RandomSource): number {
  return uniformIntFromWords(n, () => rng.nextUint32(), 32);
}

export function pick<T>(items: readonly T[], rng: RandomSource): T {
  const index = uniformInt(items.length, rng);    // leere Liste: uniformInt wirft RangeError
  for (const [position, item] of items.entries()) {
    if (position === index) return item;          // ohne `!`, `undefined` bleibt ein gültiges Element
  }
  throw new InvariantError('picked index lies within the list');
}
```

Weil die Produktivfunktion nur eine Einstellung der allgemeinen Fassung ist, lässt sich deren Korrektheit exakt nachweisen (Kapitel 14.3).

---

## 7. Datenmodell und Speicher

### 7.1 Entitäten

```ts
// core/model/entities.ts (Skizze; Kennungstypen sind „gebrandete“ Strings)
export interface Person {
  id: PersonId; name: string; archived: boolean;
  createdAt: IsoTimestamp; updatedAt: IsoTimestamp;
}

export interface Group {
  id: GroupId; name: string; archived: boolean;
  binding:
    | { kind: 'global'; excludesCatan?: boolean } // FA-PG-04, E-27; fehlt = false
    | { kind: 'game'; gameId: GameId };
  members: GroupMember[];                    // 2 bis 12, nach Anlage unveränderlich
  createdAt: IsoTimestamp; updatedAt: IsoTimestamp;
}

export interface GroupMember {
  personId: PersonId;
  groupColor: GroupColorKey;                 // z. B. 'petrol'; Schlüssel in die Palette, kein Farbwert
  catanColor?: CatanColorKey;                // 'red' | 'blue' | 'white' | 'orange'; nur wo Catan möglich (3.3)
}

export interface CustomGame {
  id: GameId; name: string; archived: boolean;
  scoring?: 'highest-wins' | 'lowest-wins';  // fehlt: keine Punkte (FA-SP-07)
  createdAt: IsoTimestamp; updatedAt: IsoTimestamp;
}

export interface Match {
  id: MatchId; groupId: GroupId; gameId: GameId;
  date: LocalDate;                           // 'YYYY-MM-DD', Kalendertag am Ort der Erfassung
  time?: LocalTime;                          // 'HH:mm'
  recordedAt: IsoTimestamp;                  // Erfassungszeitpunkt, für Sortierung (3.7) und Erinnerung
  edition?: Edition; mode?: Mode;            // nur Catan
  winnerIds: PersonId[];                     // ≥ 1; mehrere = Unentschieden; bei Catan genau 1 (E-42)
  scores?: Record<PersonId, number>;         // Punkte bzw. Siegpunkte; für alle Beteiligten oder fehlt
  places?: Record<PersonId, number>;         // Rangfolge von Hand, nur eigene Spiele, nie mit scores (FA-ER-12)
  rounds?: Record<PersonId, number>[];       // Punkte je Runde aus dem Notizblock; scores = Summen (FA-NB-07)
  target?: { kind: 'points' | 'rounds'; value: number }; // Ziel des Notizblocks, nur mit rounds
  catanColors?: Record<PersonId, CatanColorKey>;
  durationMinutes?: number;                  // nur Catan; ganze Minuten ≥ 1 (FA-ER-10)
  notes?: string;
  updatedAt: IsoTimestamp;
}
```

Grundsätze:

- **Farben als Schlüssel:** Gespeichert werden Palettenschlüssel, nie Farbwerte. Die Werte stehen ausschließlich in den Design-Tokens (NFA-GB-05, OP-11).
- **Datum und Uhrzeit:** Datum und Uhrzeit werden als lokale Werte ohne Zeitzone gespeichert, wie sie am Tisch gemeint sind. Zeitstempel für Erfassung und Änderung sind UTC.
- **Archivstatus und Änderungszeit** gehören nicht zum Inhalt im Sinne der Konfliktprüfung (3.9, Regel 7).
- **Beteiligte und Plätze** *(neu in 0.37)*: Ein `Match` speichert keine eigene Liste der Beteiligten; beteiligt sind stets alle Mitglieder der Gruppe, die nach dem Anlegen unveränderlich sind (E-41). Plätze aus Punkten (FA-ER-11) werden nicht gespeichert, sondern in `core/results` aus `scores`, `winnerIds` und der Richtung des Spiels berechnet; so können sie nie den Punkten widersprechen, ein Wechsel der Richtung (FA-SP-07) wirkt sofort, und eine spätere Änderung der Regel braucht keine Migration. Gespeichert sind dagegen die Sieger; beim Wechsel der Richtung bestimmt sie `withWinnersFromScores` aus `core/results` neu: Sieger, die alle unter den Besten sind, bleiben, sonst gewinnen alle mit der besten Punktzahl. So kommen beim Zurückstellen die alten Sieger wieder, und nur eine Wahl von Hand bei Gleichstand geht verloren (E-81). *(ergänzt in 0.72)* Nur eine Rangfolge von Hand (FA-ER-12) wird als `places` gespeichert, weil es dann keine Punkte gibt, aus denen sie folgt. *(ergänzt in 0.40)* Die Platzierungsreihenfolge der Generierung wird nicht übernommen (PP-23).
- **Invarianten** prüft `core/model` zentral: 2 bis 12 Mitglieder, eindeutige Namen innerhalb einer Gruppe, Verträglichkeit von Gruppe und Spiel (3.4), eindeutige Farben je Farbart. Dieselben Prüfungen nutzen Formulare, Import und Wiederherstellung.

**Umsetzung (I3-A):** `Match` liegt in `core/model/match.ts`, mit `MatchId` und den gebrandeten Typen `LocalDate` (`YYYY-MM-DD`, nur echte Kalendertage) und `LocalTime` (`HH:mm`) samt `parseLocalDate` und `parseLocalTime`. `edition` und `mode` sind Schlüssel des Spielmoduls (`string`), denn `core` kennt Catan nicht (ADR-028). Die Regeln eines Ergebnisses liegen in `core/results` (`resultErrors` liefert alle erwartbaren Fehler in der Reihenfolge des Formulars, `checkResult` den ersten oder den gespeicherten Inhalt); was ein Spiel erlaubt, erhalten sie als `ResultRules`: Spielversionen, Modi, genau ein Sieger, Siegpunkte, Spielfarben, Spieldauer. Diese Angaben stehen im `GameModule` und kommen über `gameCapabilities` aus `games/registry`; eigene Spiele haben keine davon. Eingaben, die das Formular nicht erzeugen kann (ein Sieger, der nicht Mitglied ist, Siegpunkte bei einem eigenen Spiel), sind Programmierfehler und werfen. Die Verträglichkeit von Gruppe und Spiel (3.4) prüft `canGroupPlay` in `games/registry`, weil sie für Catan die Regeln des Catan-Moduls braucht (`canPlayCatan`). Dazu kommen `plausibilityWarnings`, `placesOf` (FA-ER-11), `compareMatches`/`sortMatches` (3.7) und `durationMinutesOf` (auf ganze Minuten gerundet, mindestens 1). *(neu in 0.38)*

**Umsetzung Punkte und Rangfolge (vor I3-B):** `victoryPoints` heißt allgemein `scores`; die Oberfläche nennt sie bei Catan weiter „Siegpunkte“. Der Umbau kam, bevor eine veröffentlichte Version Ergebnisse speicherte, und braucht deshalb keine Migration. `ResultRules` enthält statt `supportsVictoryPoints` die Richtung `scoring` (`null` ohne Punkte), `allowsNegativeScores` und `supportsRanking`; `resultErrors` kennt dazu `scores-incomplete`, `scores-invalid`, `places-incomplete` und `places-invalid` (Plätze müssen eine Rangfolge wie 1, 2, 2, 4 bilden). Punkte und Rangfolge zusammen sowie Sieger, die bei einer vollständigen Rangfolge nicht genau auf Platz 1 stehen, sind Programmierfehler, weil das Formular die Sieger aus der Rangfolge setzt. `placesOf` und `plausibilityWarnings` erhalten die Richtung; ~~neu sind `suggestedWinners` (beste Punktzahl, bei Spielen mit genau einem Sieger nur ohne Gleichstand) und `winnersOfRanking`~~ *(entfallen in 0.56: das Formular bestimmt die Sieger mit `bestScorers` in `resultEntry.ts`)*. Der `ResultService` liest für ein eigenes Spiel dessen Datensatz, damit die Regeln die aktuelle Einstellung kennen, auch beim Bearbeiten. Der `MasterDataService` legt eigene Spiele mit Richtung an (`createCustomGame(name, scoring?)`) und ändert sie mit `changeCustomGameScoring`; „Keine“ lehnt er mit `scoring-in-use` ab, solange eine Partie des Spiels Punkte hat. Dafür lesen Stammdaten-Transaktionen die Partien (`MasterDataRepositories.matches.hasScores`). *(neu in 0.40)*

**Runden aus dem Notizblock (I3-C2):** Ein Ergebnis aus dem Notizblock speichert die Punkte jeder Runde als `rounds`, je Runde ein Eintrag für jede beteiligte Person, und das Ziel als `target` (`ScoreTarget` in `core/model`). Gespeichert werden immer die Punkte der Runde, auch wenn am Tisch selbst gerechnet wurde (FA-NB-05); Stände und Plätze je Runde berechnet `core/scorepad`. `scores` bleibt das Feld, aus dem Plätze, Sieger und Statistik rechnen, und ist genau die Summe der Runden: `checkResult` prüft das als Invariante (ein Widerspruch ist ein Programmierfehler, weil das Formular die Punkte aus den Runden setzt), dazu ganze Zahlen im Betrag bis 99 999 je Runde (`rounds-invalid`). Runden ohne Punkte, Runden mit einer Rangfolge und ein Ziel ohne Runden kann das Formular nicht erzeugen. Die Felder sind optional; ältere Partien brauchen deshalb keine Migration, und das Exportformat (Kapitel 8) übernimmt sie mit dem `Match`. *(neu in 0.46)*

### 7.2 Kennungen

Jeder Datensatz erhält bei der Anlage eine UUID Version 4 aus `crypto.randomUUID()` (NFA-DH-05). Die Funktion nutzt denselben kryptografischen Generator wie das Losen; 122 Zufallsbits machen Kollisionen praktisch ausgeschlossen. Es gibt keine fortlaufenden Nummern, damit Datensätze von verschiedenen Geräten nie kollidieren und eine spätere Synchronisation nicht verbaut ist (NFA-EW-06).

### 7.3 Datenbank

Eine IndexedDB-Datenbank `boardbrain` mit folgenden Stores (ADR-007):

| Store | Schlüssel | Indizes | Inhalt |
|---|---|---|---|
| `persons` | `id` | `name` | Personen |
| `groups` | `id` | – | Gruppen mit Mitgliedern und Farben |
| `games` | `id` | – | Eigene Spiele (Catan ist im Code) |
| `matches` | `id` | `groupId`, `gameId`, `[groupId+date]` | Partien mit Ergebnis |
| `snapshots` | `id` | `createdAt`, `reason` | Sicherungspunkte (Kapitel 9) |
| `session` | `id` | – | Genau ein Eintrag `current` oder leer (Kapitel 10) |
| `scorePad` | `id` | – | Laufender Notizblock: genau ein Eintrag `current` oder leer (10.5); seit Version 3 der Datenbank *(neu in 0.46)* |
| `meta` | `key` | – | `settings` (Design, Akzentfarbe, ob „Glas“ gefunden ist, „Ich hasse Catan!“, Bildschirm anlassen im Notizblock, freundliche Statistik, nach Version 1 Ton; ohne Eintrag gelten die Standardwerte, deshalb ohne neue Datenbankversion; *ergänzt in 0.90, 0.91 und 0.94*), `state` (Zeitstempel, Hinweise, Erinnerung), `errors` (die letzten fünf unerwarteten Fehler für die Diagnose, keine Nutzerdaten im Sinne von 7.4; seit K-9) und `imports` (Verlauf der letzten drei Importe, 8.4; seit I4-F, *ergänzt in 0.75*) |

```ts
// infra/db/database.ts (Skizze)
export const SCHEMA_VERSIONS: readonly SchemaVersion[] = [
  {
    version: 1,
    stores: {
      persons: 'id, name',
      groups: 'id',
      games: 'id',
      matches: 'id, groupId, gameId, [groupId+date]',
      snapshots: 'id, createdAt, reason',
      session: 'id',
      meta: 'key',
    },
  },
  // Version 2: { version: 2, stores: { … nur geänderte Stores … }, upgrade: async (tx) => { … } }
];

export class BoardBrainDb extends Dexie {
  readonly persons: Table<Person, PersonId>;
  readonly games: Table<CustomGame, GameId>;
  readonly meta: Table<MetaEntry, MetaEntry['key']>;
  // groups, matches, snapshots, session: Typen folgen mit ihren Bündeln

  constructor(name = 'boardbrain', options: Pick<DexieOptions, 'indexedDB' | 'IDBKeyRange'> = {}) {
    super(name, { ...options, chromeTransactionDurability: 'strict' });
    for (const schema of SCHEMA_VERSIONS) {
      const version = this.version(schema.version).stores(schema.stores);
      if (schema.upgrade !== undefined) version.upgrade(schema.upgrade);
    }
    this.persons = this.table('persons');
    // …
  }
}
```

`chromeTransactionDurability: 'strict'` sorgt dafür, dass Chromium-Browser wie Brave eine Transaktion erst als abgeschlossen melden, wenn sie dauerhaft geschrieben ist. Das ist für die laufende Partie wichtig.

**Migrationsgerüst:** Die Schemaversionen stehen als Liste in `SCHEMA_VERSIONS`. Eine Schemaänderung hängt eine neue Version mit den geänderten Stores und, falls Daten umgewandelt werden müssen, einer `upgrade`-Funktion an; bestehende Einträge werden nie geändert, damit jede ältere Datenbank Schritt für Schritt aktualisiert werden kann. Festgeschrieben ist eine Version erst mit dem Release, das sie enthält: Bis dahin darf sie noch geändert werden, und Umbau-Schritte für Formate, die nur während der Entwicklung bestanden, entfallen vor dem Release (Entwicklungsrichtlinien 3.8). So wandelt Version 2 keine Sitzung um, weil das Format 4 der Sitzung nie veröffentlicht war; eine Sitzung eines älteren Formats gilt als unbekannt (10.3). *(ergänzt in 0.56)*

**Keine Daten durch Updates verlieren (seit Release 0.3.0):** Ab 0.3.0 verliert kein Update gespeicherte Personen, Tische, eigene Spiele oder Ergebnisse (Anforderungsdokumentation E-40). Jede Änderung an gespeicherten Daten bekommt deshalb eine neue Version in `SCHEMA_VERSIONS` mit Umbau-Schritt, sobald alte Einträge nicht mehr passen. Jedes Release legt seine Datenbank eingefroren in `tests/fixtures/databases/‹version›.json` ab: das Schema und je Store Einträge genau so, wie dieses Release sie schreibt. `tests/integration/releasedDatabases.test.ts` schreibt jede dieser Datenbanken mit Dexie im Stand ihres Releases, öffnet sie mit der aktuellen App und prüft, dass jeder Eintrag erhalten ist und die App Personen, Tische, Spiele und Ergebnisse lesen kann. Eine abgelegte Datenbank wird nie geändert. Die laufende Partie und den laufenden Notizblock über ein Update zu retten, folgt erst mit der Sperre von Updates in I4 (FA-UP-02); bis dahin gilt eine Sitzung oder ein Notizblock eines älteren Formats als unbekannt und lässt sich nur beenden (10.3, 10.5). Verbindlich zugesagt wird das erst ab 1.0. *(neu in 0.57)*

**Version 4 (K-38, E-81):** Bis 0.3.x blieben die Sieger beim Umkehren der Wertung stehen; ein Sieger konnte so die schlechteste Punktzahl haben, und ein Backup danach ließ sich nicht einspielen. Version 4 legt keinen Store an und bestimmt im Umbau-Schritt die Sieger jedes Ergebnisses eines eigenen Spiels mit Punkten nach der Regel von E-81 neu. Die Logik steht als eingefrorene Kopie in `infra/db/schema.ts`, damit eine spätere Änderung in `core/results` den Schritt nie verändert; `updatedAt` bleibt, weil der Nutzer nichts geändert hat. Ergebnisse, deren Sieger schon passen, bleiben unberührt; die Release-Datenbank 0.3.0 ändert sich deshalb nicht. *(neu in 0.72)*

Version 1 enthält bereits alle Stores der Version 1 der App, damit spätere Bündel für ihre Stores keine Migration brauchen. Die Tabellen werden ohne Definite-Assignment-Behauptung (`!`) mit `this.table(…)` belegt; Tests übergeben eine eigene IndexedDB aus `fake-indexeddb`. `src/main.tsx` öffnet die Datenbank, bevor die App bedienbar wird (11.3, Schritt 7); scheitert das Öffnen, erscheint der Fehlerbildschirm.

**Schnittstellen:** `app/ports.ts` definiert `MasterDataStore` mit `transaction(work)` und den Repositories, dazu `IdGenerator` und `Clock`. `infra/db` implementiert den Speicher (`createDexieMasterDataStore`), `infra/random/uuidGenerator.ts` die Kennungen und `infra/platform/systemClock.ts` die Uhr.

**Eine Bauweise der Repositories (C-W-3, I4-A):** Alle Repositories in `infra/db` geben Dexies eigene Promises zurück und verketten sie mit `then`, nie über native `async`-Funktionen. Dexie hält seine Transaktion nur über eine Ebene nativer `async`-Funktionen; wartet ein Dienst auf ein natives Promise, das selbst auf Dexie gewartet hat, kann die Transaktion vorzeitig enden, und ein weiteres Schreiben scheitert (`PrematureCommitError`). Sicherungspunkt und Änderung in einer Transaktion brauchen deshalb diese Bauweise; eine ESLint-Regel für `infra/db/*Store.ts`, `*Repositories.ts` und `userDataChange.ts` sichert sie ab (Entwicklungsrichtlinien 13). Auch der gemeinsame Baustein `takeSnapshot` in `app/services/snapshots.ts` verkettet nur die Promises der Repositories. *(neu in 0.63)*

Wahrheitswerte wie `archived` sind in IndexedDB nicht indizierbar. Gefiltert wird im Speicher; bei der erwarteten Datenmenge ist das unkritisch.

### 7.4 Zustandsdaten (`meta.state`)

| Feld | Zweck |
|---|---|
| `lastUserDataChangeAt` | Letzte Änderung an Personen, Gruppen, Spielen oder Partien (Sicherungspunkt „Täglich“) |
| `lastSettingsChangeAt` | Letzte Änderung der Einstellungen |
| `lastFullBackupAt` | Zeitpunkt der letzten Vollsicherung (Erinnerung, Sicherungsdialog) |
| `firstDataAt` | Erste Datenanlage (Erinnerung ohne bisherige Vollsicherung) |
| `lastSnapshotAt`, `lastDailyCheckDate` | Steuerung des Sicherungspunkts „Täglich“ |
| `reminderSnoozedUntil` | „Später“ bei der Export-Erinnerung |
| `dataLossNoticeSeenAt` | Hinweis zum Schutz vor Datenverlust geschlossen (US-DS-04 AK-2) *(geändert in 0.67, vorher `hints`)* |

Alle schreibenden Zugriffe auf Nutzerdaten laufen über Repository-Funktionen in `infra/db`, die `lastUserDataChangeAt` in derselben Transaktion setzen. So kann keine Änderung „vergessen“ werden. „Änderungen seit der letzten Vollsicherung“ bedeutet: `max(lastUserDataChangeAt, lastSettingsChangeAt) > lastFullBackupAt`.

**Umsetzung (I4-A):** Der Typ der Zustandsdaten heißt `AppState` und liegt in `core/backup`; alle Felder sind optional, deshalb braucht ein neues Feld keine neue Datenbankversion. Gelesen und geschrieben werden sie über `AppStateRepository`; `lastUserDataChangeAt` und `firstDataAt` setzen weiter nur die Repositories beim Schreiben von Nutzerdaten. `lastFullBackupAt` ist der Zeitpunkt des Exports der zuletzt weitergegebenen Vollsicherung: Was danach geändert wurde, zählt als Änderung seither. `hints` folgt mit dem ersten Hinweis (I4-C). *(neu in 0.63)* Seit I4-C hat jeder einmalige Hinweis ein eigenes optionales Feld statt eines gemeinsamen Objekts `hints`: `update` führt flach zusammen, ein Hinweis kann so nie einen anderen überschreiben. Der Hinweis zum Datenverlust ist fällig, sobald Nutzerdaten gespeichert sind und `dataLossNoticeSeenAt` fehlt (`isDataLossNoticeDue`, E-70); er hängt bewusst nicht an `firstDataAt`, das Versionen vor I4-A nie gesetzt haben. *(ergänzt in 0.67)*

### 7.5 Drei Versionsnummern

| Nummer | Bedeutung | Wo |
|---|---|---|
| App-Version | Semantic Versioning, z. B. 1.0.0 (EP-05) | `package.json`, Einstellungen, Exportdatei |
| Datenbankschema | Dexie-Version; bei Änderung mit Migrationsfunktion | `infra/db/database.ts` |
| Formatversion | Ganzzahl des Exportformats; ältere werden migriert | `core/exchange/format.ts` |

Die Nummern sind unabhängig: Nicht jedes App-Update ändert Schema oder Format.

### 7.6 Speicherbedarf

Eine Partie belegt als JSON etwa 0,3 bis 0,5 KB, im Sicherungspunkt mit Personen und Tischen rund 0,6 KB. Bei einem Spieleabend pro Woche mit einigen Partien und typisch etwa 13 Sicherungspunkten sind das nach einem Jahr zusammen rund 2 MB; selbst 2.000 Partien in 29 Sicherungspunkten (9.3) ergeben etwa 35 MB. Die Browser gewähren einem Ursprung ein Vielfaches davon. Der Bereich „Sicherung“ zeigt die Belegung aus `navigator.storage.estimate()`, aber nicht die Quote: Brave meldet eine erfundene (K-9). *(geändert in 0.67)*

---

## 8. Exportformat, Vollsicherung und Import

### 8.1 Dateiformat

JSON in UTF-8, eingerückt und damit lesbar. Dateiname: `boardbrain_‹Datum›_‹Uhrzeit›_‹Umfang›.json` mit Datum und Uhrzeit des Exports am Ort des Geräts, englisch wie das Format (ADR-027), z. B. `boardbrain_2026-12-03_1830_backup.json.txt`. Die Endung ist `.json.txt` (ADR-033): Der Inhalt ist JSON, aber Chromium (Chrome, Brave, Edge) teilt nur Dateien mit bestimmten Endungen wie `.txt`, nie `.json`. Der Umfang: `backup`; ein Tisch `table-‹name›`, mehrere `‹n›-tables`; ein Spiel `game-‹name›`, mehrere `‹n›-games`; ausgewählte Partien `matches-‹tisch›`. Namen werden klein geschrieben, Umlaute umschrieben (`ä` → `ae`, `ß` → `ss`), andere Akzente weggelassen, alles andere außer Buchstaben und Ziffern wird zu `-`, gekürzt auf 40 Zeichen; bleibt nichts übrig, steht nur die Art (`table`, `game`, `matches`). Umsetzung: `exportFileName` in `core/exchange`, der Name kommt aus den Daten der Datei selbst. *(geändert in 0.64)*

```json
{
  "format": "boardbrain-export",
  "formatVersion": 1,
  "appVersion": "1.0.0",
  "exportedAt": "2026-10-06T20:15:00Z",
  "scope": { "type": "full" },
  "data": {
    "persons": [ { "id": "7c1e…", "name": "Anna", "archived": false, "createdAt": "…", "updatedAt": "…" } ],
    "groups":  [ { "id": "a93f…", "name": "Anna, Ben & Clara", "binding": { "kind": "global" }, "members": [ … ] } ],
    "games":   [],
    "matches": [ { "id": "f01b…", "groupId": "a93f…", "gameId": "c47a0000-0000-4000-8000-000000000001", "date": "2026-10-03", … } ]
  },
  "settings": { "theme": "felt", "accent": "sage-gold", "hasGlass": false, "hidesCatan": false, "keepsScreenOn": true, "friendlyStatistics": false },
  "appState": { "lastFullBackupAt": "…", "hints": { … }, "reminderSnoozedUntil": null }
}
```

| `scope.type` | Inhalt von `data` | `settings`, `appState` |
|---|---|---|
| `full` (Vollsicherung) | alle Nutzerdaten | ja |
| `groups` (`ids`) | Gruppen mit allen ihren Partien, benötigte Personen und eigene Spiele | nein |
| `games` (`ids`) | alle Partien dieser Spiele über alle Gruppen, benötigte Gruppen und Personen | nein |
| `matches` (`groupId`, `ids`) | ausgewählte Partien einer Gruppe, die Gruppe, ihre Personen, benötigte Spiele | nein |
| `snapshot` | alle Nutzerdaten (nur intern für Sicherungspunkte) | nein |

Die Vollsicherung enthält weder Sicherungspunkte noch eine laufende Partie (FA-EI-09). Catan wird nie exportiert, weil es im Code steht; Partien verweisen über die feste Kennung darauf.

**Umsetzung (I4-A):** `core/exchange` stellt die Dateien zusammen: `buildFullBackup`, `buildSnapshotContent` und `buildPartialExport`. Ein Teilumfang nimmt die Personen seiner Tische mit, die eigenen Spiele seiner Partien und das Spiel, an das ein Tisch gebunden ist, auch ohne Partie; ein gewähltes Spiel kommt auch ohne Partien mit. Gibt es einen gewählten Datensatz nicht mehr oder gehört eine gewählte Partie zu einem anderen Tisch, lautet das Ergebnis `scope-not-found`. Personen, Tische und Spiele stehen nach Namen, Partien in der Reihenfolge, in der sie gespielt wurden. `settings` war bis I6 leer; seit I6-A enthält die Vollsicherung alle fünf Einstellungen (E-104). Leser übernehmen nur bekannte Felder mit gültigen Werten (`knownSettings`): Version 0.5.0 liest eine neuere Datei vollständig und lässt die Einstellungen weg (einmal mit dem Code von 0.5.0 geprüft), und eine ältere Datei ohne Einstellungen löst keine Frage aus. *(ergänzt in 0.91)* `appState` enthält `lastFullBackupAt` und `reminderSnoozedUntil`, wenn sie gesetzt sind. Den Dateinamen ergänzt I4-B (8.1). Die Beispieldatei des Formats 1 liegt in `tests/fixtures/exports/format-1.json`. *(neu in 0.63)*

### 8.2 Versionierung und Migration

```ts
// core/exchange/format.ts (Skizze)
export const CURRENT_FORMAT_VERSION = 1;

const migrations: Record<number, (file: unknown) => unknown> = {
  // 1: migrateV1toV2,   ← wird bei der ersten Formatänderung ergänzt
};

export function readExportFile(raw: unknown): ExportFile {
  const version = readFormatVersion(raw);               // prüft "format" und "formatVersion"
  if (version > CURRENT_FORMAT_VERSION) throw new NewerFormatError(version);
  let file = raw;
  for (let ver = version; ver < CURRENT_FORMAT_VERSION; ver++) file = migrations[ver](file);
  return v.parse(ExportFileSchema, file);               // Valibot (import * as v): vollständige Prüfung
}
```

- Ältere Formate laufen schrittweise durch die Migrationskette (NFA-DH-04).
- Neuere Formate werden mit dem Hinweis abgelehnt, die App zu aktualisieren.
- Eine Datei, die die Schemaprüfung nicht besteht, wird vollständig abgelehnt (3.9, Regel 6).
- Für jede Formatversion bleibt eine Beispieldatei dauerhaft unter `tests/fixtures/exports/`; ein Test importiert alle (NFA-DH-04).
- Sicherungspunkte nutzen dasselbe Format und dieselbe Kette (Kapitel 9). Ein vor einem Update angelegter Sicherungspunkt bleibt damit auch nach Formatänderungen wiederherstellbar.

**Umsetzung (I4-A):** `readExportFile(raw, { builtInGameIds })` gibt nach ADR-025 ein `Result` zurück statt zu werfen: `not-an-export` (kein Kennzeichen `boardbrain-export`), `format-newer` (Hinweis, die App zu aktualisieren) und `file-invalid` (vollständig abgelehnt). Geprüft werden:

- **Datensätze streng:** Ein unbekanntes Feld bei Person, Tisch, Spiel, Partie oder in der Hülle lehnt die Datei ab, damit nie still Daten verloren gehen. Jede Änderung an den Datensätzen bekommt deshalb eine neue Formatversion mit Umbau-Schritt.
- **Einstellungen und Erinnerungsstand tolerant:** Unbekannte Felder werden dort ignoriert, damit I6 Einstellungen ergänzen kann, ohne dass ältere Apps die Datei ablehnen.
- **Bezüge:** Kennungen sind je Art eindeutig, jedes Mitglied hat seine Person, jede Spielbindung und jede Partie ihr Spiel (eigenes in der Datei oder eingebautes), jede Partie ihren Tisch, und Sieger, Punkte, Plätze, Runden und Spielfarben nennen nur Mitglieder. Die Regeln eines Ergebnisses (`core/results`) prüft der Import in I4-E, weil sie die Spielmodule brauchen.

Jedes Schema erfüllt per `satisfies` den Typ seines Datensatzes, und ein Typtest prüft gleiche Felder; Kennungen und lokale Datumswerte laufen über die Prüffunktionen aus `core/model`, ohne `as`. Die Kette ist ein Parameter (`FORMAT_CHAIN`), damit Tests sie mit einer gedachten Version 2 prüfen; ein fehlender Schritt oder ein Schritt, der die Formatversion nicht setzt, ist ein Programmierfehler. Das Größenlimit für Importdateien (Entwicklungsrichtlinien 9) kommt mit dem Lesen der Datei in I4-E. *(neu in 0.63)* *Umgesetzt in I4-E: höchstens 10 MB, danach die Prüfung des ganzen Inhalts auf die Regeln der App (8.4).* *(ergänzt in 0.71)*

### 8.3 Weitergabe

```ts
// app/ports.ts
export type FileDelivery = {
  canShareFiles(): boolean;                                   // Teilen anbieten?
  savesThroughShareMenu(): boolean;                           // nur ein Knopf (ADR-034)?
  deliver(document: ExportDocument, mode: 'share' | 'save'): Promise<'shared' | 'saved' | 'cancelled'>;
};
```

`infra/platform/fileDelivery.ts` setzt den Port um *(geändert in 0.64)*:

- **Dateiart:** Jede Datei geht als `text/plain` mit der Endung `.json.txt` hinaus (ADR-033). Chromium lehnt `application/json` und die Endung `.json` beim Teilen mit `NotAllowedError: Permission denied` ab, obwohl `navigator.canShare` vorher zustimmt; die App hätte dann still gespeichert statt geteilt. *(neu in 0.64)*
- **Teilen anbieten** nur, wenn `navigator.canShare({ files })` eine JSON-Datei annimmt und das Gerät keine Maus hat (`(pointer: fine)` trifft nicht zu). Am PC ist das Teilen-Menü umständlich und gibt je nach Browser keine Dateien weiter; dort gibt es nur „Speichern“ (Anforderungsdokumentation E-65).
- **Teilen:** `navigator.share({ files })`. Ein Abbruch (`AbortError`) ergibt `cancelled`; jeder andere Fehler wird in der Konsole vermerkt, und die Datei wird stattdessen gespeichert.
- **Speichern:** Blob-URL und `<a download>`; die URL wird nach 60 s freigegeben, damit langsame Browser die Datei noch lesen. Ob ein Dialog des Browsers abgebrochen wurde, erfährt die Seite nicht; das Backup gilt dann trotzdem als gemacht (Entscheidung des Product Owners 04.12.2026: vorerst so).
- **Installierte App auf iPhone und iPad (ADR-034):** Dort speichert iOS Downloads nicht, sondern zeigt nur eine Vorschau. Ist `navigator.standalone` wahr und kann das Gerät Dateien teilen, öffnet auch „Speichern“ das Teilen-Menü (mit „In Dateien sichern“) und meldet bei Erfolg `saved`, bei Abbruch `cancelled`; die Seite zeigt nur den großen Knopf mit dem Teilen-Symbol (`savesThroughShareMenu`). Eine Maus oder ein Trackpad am iPad ändert daran nichts. Im Safari-Tab bleibt der Download. *(neu in 0.64)*
- **Dienst:** `ExportService.deliverFullBackup(mode)` und `deliverPartialExport(scope, mode)` stellen die Datei zusammen, benennen sie (8.1) und geben sie weiter; Tests nutzen `RecordingDelivery` aus `tests/support/deliveryFakes.ts`, der Ende-zu-Ende-Test ersetzt das Teilen-Menü durch eine Attrappe.

Importiert wird über `<input type="file" accept=".json,.txt,application/json,text/plain">`: Die Dateiauswahl nimmt `.json.txt`, `.txt` und `.json` an, auch wenn jemand die Endung `.txt` entfernt hat; ob eine Datei taugt, entscheidet allein die Prüfung des Inhalts (8.2, ADR-033). Einen QR-Code gibt es nicht (FA-EI-12). *(geändert in 0.64)*

Eine Vollsicherung gilt als erstellt, sobald die Datei geteilt oder gespeichert wurde; bricht der Nutzer das Teilen-Menü ab, ändert sich `lastFullBackupAt` nicht. Ob ein gespeicherter Download wirklich ankam, kann der Browser nicht melden; er gilt als erstellt.

### 8.4 Ablauf des Imports

Der Import läuft in vier Phasen. Erst die letzte schreibt etwas.

| Phase | Was passiert | Schreibt? |
|---|---|---|
| 1. Lesen und prüfen | Datei lesen (höchstens 10 MB), Formatversion prüfen, migrieren, Schema und Regeln prüfen; Sperre bei laufender Partie oder laufendem Notizblock prüfen | nein |
| 2. Analysieren | Gewählten Teil der Datei bestimmen (FA-EI-13); jeden Datensatz einordnen: neu, K1, K2, K3, K4; benötigte Entscheidungen ermitteln | nein |
| 3. Entscheiden | Nutzer entscheidet jeden Fall einzeln; Zuordnungen nur im Arbeitsspeicher; unzulässige Optionen deaktiviert | nein |
| 4. Übernehmen | Eine Transaktion: Sperre und unveränderten Bestand prüfen, Sicherungspunkt „Vor Import“ anlegen, alle Entscheidungen anwenden, Aufbewahrung anwenden, Zeitstempel setzen; ändert der Import nichts, schreibt er nichts (E-80) | ja |

Bricht der Nutzer in Phase 1 bis 3 ab, ist nichts geändert, und es entsteht kein Sicherungspunkt (3.9, Regeln 5 und 11).

**Reihenfolge der Entscheidungen in Phase 3:** eigene Spiele (geänderte vor unbekannten, damit eine Zuordnung schon die gewählten Einstellungen kennt; *ergänzt in 0.72*), dann Gruppen (mit Zuordnung der Personen), dann Personen außerhalb von Gruppenzuordnungen, zuletzt Partien. Jede Entscheidung kann die folgenden beeinflussen; die Fragen eines Schritts erscheinen deshalb erst, wenn alle Fragen der Schritte davor eine gültige Antwort haben, und die Analyse der Partien läuft erst, wenn alle Zuordnungen feststehen. *(ergänzt in 0.71)*

**Erkennung der Konfliktfälle:**

| Fall | Erkennung |
|---|---|
| K1 | Kennung vorhanden und Inhalt nach Anwendung der Zuordnungen gleich (ohne `archived`, `createdAt`, `updatedAt`, bei Partien ohne `recordedAt`) |
| K2 | Kennung vorhanden, Inhalt verschieden; Unterschiede werden feldweise angezeigt |
| K3 | Kennung unbekannt bei Gruppe, Person oder eigenem Spiel |
| K4 | Kennung der Partie unbekannt, aber zugeordnete Gruppe, Spiel, Datum und Menge der Sieger stimmen mit einer vorhandenen Partie überein |

Der Inhaltsvergleich nutzt eine kanonische Darstellung (sortierte Schlüssel), damit die Reihenfolge von Feldern keine Rolle spielt. Listen behalten ihre Reihenfolge, weil die Reihenfolge der Runden und der Mitglieder etwas bedeutet; nur die Sieger zählen als Menge. *(geändert in 0.71)*

**Zulässigkeit von Optionen (3.9, Regel 9):** Für jede Option prüft `core/exchange` die Regeln, die sie verletzen könnte: Namen je Art eindeutig (E-31), Partien passend zu den Regeln des Spiels (`checkStoredResult`), Personen nur einmal zugeordnet und am Zieltisch (E-77). Verletzt sie eine, wird die Option mit dem Grund deaktiviert. Ein geändertes eigenes Spiel wird je Einstellung entschieden (Name, Punkte; E-82), mit den Regeln von „Spiel bearbeiten“: „Keine Punkte“ ist gesperrt, solange Partien hier (`local-matches-do-not-fit`) oder aus der Datei (`matches-do-not-fit`) Punkte hätten; bei anderer Richtung folgen die Sieger den Punkten (E-81), und jede Option nennt, wie viele Ergebnisse neu bestimmt werden. Je Einstellung bleibt eine Option zulässig, weil eingeschaltete Punkte keiner Partie ohne Punkte schaden; „Meine behalten“ bei Gruppen und Personen bzw. „Neu anlegen“ sind stets zulässig, weil sie den lokalen Bestand nicht verändern bzw. eine in sich gültige importierte Struktur übernehmen. Keine importierte Partie wird weggelassen. *(geändert in 0.71 und 0.72)*

**Einstellungen:** Weichen die Einstellungen einer Vollsicherung von meinen ab, fragt die App am Ende von Phase 3 einmal, ob sie übernommen werden sollen (FA-EI-10, E-105); gleiche Einstellungen, ein Teilexport oder eine Datei ohne Einstellungen lösen keine Frage aus. `ImportService.open` liefert dafür `differingSettings`. `commit(…, shouldAdoptSettings)` vergleicht in der Transaktion noch einmal mit den Einstellungen dieses Augenblicks und schreibt nur die abweichenden; ohne geänderte Daten schreibt es nur sie, ohne Sicherungspunkt und Verlaufseintrag, denn Einstellungen sind keine Nutzerdaten (FA-DS-07). „Import rückgängig“ lässt sie deshalb unverändert. Catan-Ergebnisse der Datei kommen auch bei „Ich hasse Catan!“ mit (E-103). Die Frage steht in „Das passiert“ als Kasten „Einstellungen der Datei“ mit den abweichenden Werten und „Meine behalten | Übernehmen“; vorausgewählt ist bei leeren Daten „Übernehmen“, sonst „Meine behalten“ (E-107). „Import fertig“ nennt das Ergebnis; sind nur Einstellungen anders, ist „Importieren“ trotzdem möglich. *(geändert in 0.92)* Ist der Datenbestand leer, entfallen alle Konfliktfragen; eine vollständig übernommene Vollsicherung setzt dann `lastFullBackupAt` auf ihren Zeitpunkt, höchstens jetzt. Den Stand von Hinweisen übernimmt der Import nie (E-79). *(ergänzt in 0.71 und 0.91)*

**Zusammenfassung:** Vor Phase 4 zeigt „Das passiert“, nach Phase 4 „Import fertig“ die Anzahl neuer, aktualisierter, zugeordneter und übersprungener Datensätze (US-EI-03 AK-6, AK-13). Beide rechnen mit `planImport`; die Vorschau schreibt nichts. *(ergänzt in 0.74)*

**Verlauf der Importe (I4-F, E-83, E-86):** *(neu in 0.72, geändert in 0.74 und 0.75)* Der Verlauf liegt in einem eigenen Eintrag `imports` im Store `meta`, nicht im Sicherungspunkt „Vor Import“: Den Reiter zu öffnen hieße sonst, Sicherungspunkte von bis zu einigen Megabyte zu lesen, und er würde wie in K-40 aufblinken. Je Import stehen dort die Kennung seines Sicherungspunkts, die Kennungen neuer und geänderter Partien, die Zahl neuer und geänderter Personen, Tische und Spiele und die Einzelheiten (E-91); er kommt in kein Backup (US-EI-06 AK-3, AK-4). Welche Importe noch wirken, folgt genau dem Stand der Daten: Jeder Sicherungspunkt merkt sich die Menge der zu seinem Zeitpunkt wirksamen Importe, und wer einen Sicherungspunkt wiederherstellt, übernimmt diese Menge (US-EI-06 AK-5). Die Oberfläche öffnet die Partien über die Ergebnisliste; gelöschte Partien zeigt sie nicht.

- **Daten (`core/backup/importHistory.ts`):** `ImportHistory` mit `records` (neueste zuerst, höchstens `IMPORT_HISTORY_SIZE` = 3, so viele wie die Aufbewahrung Sicherungspunkte „Vor Import“ schützt) und `effective` (Kennungen der Sicherungspunkte wirksamer Importe). Ein `ImportRecord` hält Kennung des Sicherungspunkts, Zeitpunkt, Dateiname, die Kennungen neuer und geänderter Partien (geändert zählt auch neu bestimmte Sieger, K-38) und die Zahl neuer und geänderter Personen, Tische und Spiele; die geänderten zählen mit, damit ein Import, der nur ein Spiel ändert, nicht leer aussieht. Dazu kommen die Einzelheiten `details` (`ImportDetails` aus `core/exchange/importDetails.ts`, E-91): je Person, Tisch und Spiel Kennung, Name nach dem Import und Art der Änderung (`new`, `changed`, `mapped`), bei geänderten der Name vorher und die geänderten Felder, bei Spielen die Wertung und bei Tischen die Bindung nach dem Import, bei zugeordneten der Name in der Datei, falls er abweicht; je geänderter Partie die geänderten Felder. Die Werte gelten für den Zeitpunkt des Imports. `importDetails` vergleicht die geschriebenen Datensätze mit den Daten davor; die Zuordnungen liefert `ImportPlan.mapped`. Neue und geänderte Datensätze zählen aus den geschriebenen Datensätzen, so auch ein eigenes Spiel, das Punkte übernimmt (E-84). `recordImport` stellt einen Import vorn an und macht ihn wirksam, `adoptEffective` übernimmt die Menge eines Sicherungspunkts. *(neu in 0.75, geändert in 0.80)*
- **Speicher:** Der Eintrag `imports` in `meta` (`ImportHistoryRepository`, gehört zu `SnapshotRepositories`, weil jeder Sicherungspunkt ihn liest). Ein fehlender Eintrag ist der leere Verlauf; das braucht keine neue Datenbankversion (7.3). Jeder Sicherungspunkt hat `effectiveImports` und jeder Import `details`: 0.3.x legte weder Sicherungspunkte noch Importe an, ab 0.4.0 sind beide Felder immer geschrieben (K-45). Kein Export liest `meta`, daher steht der Verlauf in keinem Backup (US-EI-06 AK-4). *(neu in 0.75, geändert in 0.80)*
- **Schreiben:** `ImportService.commit` vermerkt den Import in derselben Transaktion wie „Vor Import“ und die Datensätze; ein Import ohne Änderung erscheint nicht (F5). `takeSnapshot` legt die wirksamen Importe in den Sicherungspunkt (`effectiveImports`), `BackupService.restore` übernimmt sie nach dem Ersetzen der Daten. Damit gilt nach „Rückgängig“ (Wiederherstellen von „Vor Import“) der Import als nicht mehr wirksam, nach dem Rückgängigmachen davon (Wiederherstellen von „Vor Wiederherstellung“) wieder, und nach dem Wiederherstellen irgendeines älteren Sicherungspunkts gelten genau die Importe, die damals wirkten. *(neu in 0.75)*
- **Oberfläche:** Im Reiter „Import“ unter „Datei wählen“ die Liste „Letzte Importe“ (nur wenn es welche gibt): Tag und Uhrzeit als Titel, darunter das Erste, was übernommen wurde („5 Partien neu · 2 geändert“) oder „Wirkt nicht mehr“, und der Dateiname, der umbricht statt gekürzt zu werden. Eine Zeile öffnet `#/daten/importe/:snapshotId` (`ImportRecordView`): „Import von ‹Zeitpunkt›“, die Box „Übernommen“ mit Datei und den Zahlen je Art, dann je Art „Personen“, „Tische“, „Spiele“ eine Liste mit Name und darunter, was neu, geändert („Vorher ‚Ben‘ · Meiste Punkte gewinnen“) oder zugeordnet ist (E-91), dann „Neue Partien“ und „Geänderte Partien“ als Ergebnisliste wie „Letzte Partien“ (`ResultDays`, bei geänderten eine Zeile wie „Sieger, Punkte geändert“), jede öffnet ihr Ergebnis mit „Bearbeiten“. Die kurzen Listen stehen vor den Partien, die Hunderte sein können. Unten „Rückgängig“; es öffnet das Blatt der Wiederherstellung (`RestoreSheet`) mit eigenen Worten: „Import rückgängig machen?“, „Alles seit dem Import geht verloren“ fett in der Fehlerfarbe, die genauen Folgen und ein roter Knopf „Rückgängig“. Danach schwebt oben „Import rückgängig gemacht“ mit „Rückgängig“ wie nach einer Wiederherstellung (9.6). Ein nicht mehr wirksamer Import zeigt oben „Wirkt nicht mehr“ mit dem Grund, keine Partien und kein „Rückgängig“. Die Frage nach „Beenden“ einer laufenden Partie oder eines Notizblocks ist für Sicherung, Import und diese Seite derselbe Baustein `EndLockDialog`. *(neu in 0.75)* Ist das Spiel, an das ein Tisch des Imports gebunden war, inzwischen gelöscht, nennt die Zeile es mit dem Namen aus dem Import oder gar nicht (`detailSections`). *(ergänzt in 0.81)*

**Umsetzung (I4-E):** *(neu in 0.71)*

- **Lesen (`core/exchange/importFile.ts`):** `parseImportText` lehnt mehr als 10 MB ab (`MAX_IMPORT_BYTES`, Entwicklungsrichtlinien 9; der Dienst prüft die Größe schon vor dem Lesen), duldet eine Byte-Reihenfolge-Markierung am Anfang, liest JSON und ruft `readExportFile` (8.2). Danach prüft `integrityProblems` (`integrity.ts`) den ganzen Inhalt auf die Regeln der App: Namen bereinigt und je Art eindeutig, kein eigenes Spiel mit dem Namen eines eingebauten, Mitgliederzahl, Farben und Bindung je Tisch, Spielerzahl eingebauter Spiele und die Regeln jedes Ergebnisses über `checkStoredResult` aus `core/results` (wirft nicht, anders als die Prüfung des Formulars). Eine unbekannte Edition oder ein unbekannter Modus stammt von einer neueren App und ergibt `format-newer`, jede andere Verletzung `file-invalid`. Spiele kennt `core` nicht (ADR-028): Der Dienst übergibt einen `GameCatalog` mit Namen, Regeln und Spielerzahl der eingebauten Spiele und den Regeln eigener Spiele.
- **Auswahl (`importSelection.ts`, FA-EI-13):** `selectImportData` nimmt alles oder die gewählten Tische, Spiele und Partien mit derselben Regel für Benötigtes wie der Teilexport (`withRequired`).
- **Fragen (`importAnalysis.ts`):** `analyzeImport(input, decisions)` gibt die Fragen in ihrer Reihenfolge mit Schlüssel (`game:‹id›`, `group:‹id›`, `person:‹id›`, `match:‹id›`), Unterschieden, Zielen und Gründen gesperrter Optionen (`BlockReason`) zurück. Die Frage zu einem geänderten Spiel nennt die abweichenden Einstellungen (`GameSetting`) mit je „Meine behalten“ und „Importierte übernehmen“ (`SettingChoice`) und der Zahl neu bestimmter Ergebnisse; die Antwort ist `{ kind: 'settings', name?, scoring? }`, eine fehlende Einstellung ergibt `choice-missing`. Ziele unbekannter Spiele und der Vergleich der Partien nutzen die Spiele, wie sie nach den Entscheidungen sein werden, und die eigenen Partien danach (`localAfter`). *(ergänzt in 0.72)* Die Entscheidungen sind eine `ReadonlyMap` im Arbeitsspeicher der Oberfläche; eine ungültige Antwort wird nicht übernommen und nennt ihr Problem (`answerProblem`). Ohne mögliches Ziel und mit freiem Namen sowie in leere Daten legt die Analyse ohne Frage neu an (US-EI-03 AK-9). `checkImportConflicts` lehnt eine Datei mit einem Tisch ab, den es hier mit gleicher Kennung und anderen Personen gibt (ADR-036).
- **Plan (`importPlan.ts`):** `planImport` liefert die zu schreibenden Datensätze und die Zusammenfassung (neu, aktualisiert, übersprungen, zugeordnet; bei Partien zusätzlich neu bestimmt, *geändert in 0.72*). Eigene Partien, deren Sieger nach einer übernommenen Richtung neu bestimmt werden, schreibt er mit dem Zeitpunkt des Imports mit. Neue Datensätze behalten Anlage- und Eintragszeitpunkt aus der Datei, höchstens jetzt; „Importierte übernehmen“ behält Archivstatus, Anlage und Eintrag von hier; geändert ist alles zum Zeitpunkt des Imports (E-78). Zum Schluss prüft er den künftigen Bestand mit `integrityProblems`: Eine Verletzung, die es vorher nicht gab, ist ein Programmierfehler (`InvariantError`), und nichts wird geschrieben.
- **Dienst (`app/services/importService.ts`):** `open` (Phase 1 mit Sperre und dem Bestand dieses Moments), `analyze` (rein) und `commit`. `commit` prüft in einer Transaktion die Sperre erneut und ob der Bestand seit `open` gleich ist (sonst `data-changed`, etwa nach einer Änderung in einem anderen Fenster), plant, schreibt ohne Änderung nichts, sonst „Vor Import“ mit dem Dateinamen als Beschriftung (9.1) und alle Datensätze über `UserDataRepository.putAll`: Es fügt hinzu oder ersetzt, löscht nie und vermerkt die Änderung einmal (7.4). Ein voller Speicher (`QuotaExceededError`, erkannt in `infra/db/storageFull.ts`) ergibt `storage-full` statt des Fehlerbildschirms; die Transaktion hat dann nichts geschrieben.
- **Tests:** Beispiele je Abnahmekriterium; Eigenschaftstests mit fast-check über zufällige Dateien und Antworten (nie löschen, alle Regeln halten, jede Zählung stimmt, dieselbe Datei mit derselben Zuordnung ergibt K1); auf der echten Datenbank: ein Fehler mitten im Schreiben ändert nichts, Wiederherstellen von „Vor Import“ bringt jeden Datensatz feldgenau zurück, die Formatdatei 1 und die Release-Datenbank 0.3.0 importieren vollständig, 5000 Partien und 5000 Fragen nach Dubletten in wenigen Sekunden.

**Umsetzung (I4-F, Oberfläche):** *(neu in 0.74)*

- **Fachlogik dazu (`core/exchange`):** Ein eigenes Spiel ohne Punkte, dessen einziges Hindernis die Punkte der Datei sind, ist als Ziel `adoptable`; die Antwort `{ kind: 'map', to, adoptScoring }` lässt es ab jetzt in der Richtung der Datei zählen, die Vorschau nennt es unter `adopted` (E-84). Bei K4 ist die Antwort `{ kind: 'skip', with: ‹meine Partie› }`; eine meiner Partien, die schon für eine andere Partie der Datei gewählt ist, ist gesperrt (`match-taken` mit `takenBy`), gleich in welcher Reihenfolge geantwortet wurde (E-87). `suggestedDuplicate` (`importDuplicates.ts`) schlägt höchstens eine freie Partie ohne Widerspruch vor, `duplicateHint` nennt Abstand der Uhrzeit und Vergleich der Punkte. `importAnswers.ts` hält die Antworten mit einem Fingerabdruck jeder Frage beim Antworten: Ändert eine frühere Antwort eine spätere Frage, fällt deren Antwort weg, und die Frage ist „Neu gefragt“ (3.9 Regel 15). Der Dienst bietet `preview` mit derselben Rechnung wie `commit`; ein Test prüft, dass beide dieselbe Zusammenfassung ergeben.
- **Seiten in der Adresse:** `#/daten?reiter=import&schritt=‹seite›` mit den Seiten `datei`, `auswahl`, `spiele`, `tische`, `personen`, `partien`, `vorschau`, `fertig` und `nichts` (`importSession.ts`). Jede Seite ist ein Eintrag im Verlauf des Browsers, die Zurück-Geste geht eine Seite zurück; ein Weg, der den Import mit Antworten verlässt, fragt über `useBlocker` (3.9 Regel 16). Nach dem Neuladen ist nichts mehr da, der Reiter „Import“ öffnet wieder (3.9 Regel 3).
- **Zustand nur im Arbeitsspeicher:** `ImportSession` (Datei, Auswahl, Antworten, Ergebnis) hält `DataView`; `FlowAnswers` (`importFlow.ts`) ergänzt die Antworten um Entwürfe, die noch keine gültige Entscheidung sind: ein Tisch, dessen Personen noch nicht alle zugeordnet sind (`drafts`), und die Einstellungen eines geänderten Spiels, solange nicht jede gewählt ist (`settings`). Die Fragen werden bei jedem Bild aus `analyze` neu berechnet, nie aufbewahrt; `settleFlow` wirft Entwürfe weg, deren Frage sich geändert hat.
- **Schritte:** `askedSteps` und `stepStates` leiten die Schrittleiste aus der Analyse ab; ein Schritt ohne Fragen entfällt, und weil die Analyse spätere Schritte erst nach den früheren fragt (Reihenfolge oben), erscheint z. B. der Tisch erst, wenn die Spiele beantwortet sind. Die Personen eines Tischs werden auf der Seite des Tischs unter „Wer ist wer?“ gefragt.
- **Bausteine (`ui/views/data`):** `ImportPanel` (Reiter mit Dateiwahl und Sperre), `ImportFlowView` (Seiten), `ImportCards` (je Frage eine Karte mit Vorschlag und „Andere …“), `ImportSheets` (Auswahl aus meinen Daten mit Suche, „Neu anlegen“ und gleichem Namen vorn, Namensblatt, Rückfrage bei Spiel-Änderungen), `importLookup.ts` (Namen und Farben hier und in der Datei), `importTexts.ts` (Texte der Hinweise und der Zusammenfassung).
- **Vergleich bei K2:** Die Wahlkästen „Meine behalten“ und „Übernehmen“ zeigen die abweichenden Werte, bei einer Partie z. B. beide Notizen. Jeder Text darin endet nach zwei Zeilen mit „…“, damit eine Notiz mit 1000 Zeichen oder ein langer Name die Karte nicht sprengt. Ist auf einer Seite etwas gekürzt (`useIsClamped`, gemessen mit `ResizeObserver`), erscheint „Vergleichen“; gekürzt ist ein Text, wenn sein letztes Zeichen nicht zu sehen ist. `scrollHeight` reicht dafür nicht, weil neuere Versionen von WebKit gekürzte Zeilen nicht mehr einrechnen. Die Messung liest nur: Die Kürzung dafür kurz aufzuheben, ließe den Browser die ganze Seite neu berechnen, in WebKit bei 50 Karten rund eine halbe Sekunde je Mal *(präzisiert in 0.107)*; das Blatt zeigt beide Fassungen Feld für Feld vollständig (`comparisonOf` in `importTexts.ts`). Es gilt für alle Vergleiche: Spiel, Tisch, Person und Partie. *(ergänzt in 0.74)*
- **Nach der Abnahme durch den Product Owner (08.12.2026):** Jeder Schritt beginnt oben wie eine eigene Seite (`pageOf` in `usePageScroll.ts` zählt den Parameter `schritt` mit). Die Untertitel nennen statt des langen Dateinamens Art und Zeitpunkt der Datei („Backup vom …“). „Import fertig“ zeigt einen großen Haken mit „Übernommen“ und der Liste, der Sicherungspunkt steht nur als Hinweis darunter. Übernehme ich die Punkte der Datei für mein Spiel, fragt das Blatt `ScoringSheet` vorher (US-EI-04 AK-6). Unter „Wer ist wer?“ führt „Neue Person? Tisch neu anlegen“ zum Namen des neuen Tisches, weil die Plätze eines zugeordneten Tisches feststehen. Die Auswahl markiert durch Halten und Ziehen wie der Export (Design I4-B Z1); weil ein Tisch alle seine Partien markiert, rechnet `marksAfterRowDrag` vom Stand beim Beginn des Ziehens. *(ergänzt in 0.74)*
- **Anderes Spiel (E-88):** Die Frage `game-changed` hat wie `game-unknown` Ziele (`targets`) und `isNameTaken` und nimmt neben `settings` auch `map` und `create`. Dann ist das Ergebnis des Spiels `split`: Mein Spiel bleibt unverändert, `walk.split` merkt sich die Kennung. Partien der Datei, die es hier schon gibt, bleiben bei ihrem Spiel hier und werden nach dessen Regeln verglichen; passt eine nicht, ist „Übernehmen“ gesperrt (`matches-do-not-fit`). Die übrigen gehen zum gewählten oder neuen Spiel; bei einem neuen Spiel entfällt die Suche nach Dubletten, weil es hier noch keine Partien hat. Das neue Spiel bekommt eine neue Kennung über `PlanContext.newGameId`, weil die Kennung der Datei hier schon mein Spiel trägt. Die Karte zeigt unter den Einstellungen „Anderes Spiel? Eigenes Spiel wählen“; das Blatt bietet „Wie dein „…““ zurück zu den Einstellungen.
- **Farben am Tisch (E-89):** Der Vergleich eines Tischs lässt `members` aus; die Personen können bei gleicher Kennung ohnehin nicht abweichen (E-77), es bleiben also nur die Farben. Übernehme ich eine andere Änderung eines Tischs, setzt `planImport` meine Farben wieder ein und passt sie mit `normalizeColors` an die neue Spielbindung an (z. B. ohne Catan-Farben bei einem Tisch nur für Kniffel). Ein neu angelegter Tisch behält die Farben der Datei.
- **Nach der zweiten Abnahmerunde (08.12.2026):** Ein Schritt, in dem nur Feststehendes steht (z. B. ein Tisch, der ohne Frage neu angelegt wird), bleibt in der Schrittleiste sichtbar (`askedSteps`). Unter „Personen“ stehen alle Personen eines Tischs der Datei, auch die schon bekannten als Karte „schon bei dir“ oder „steht fest“ mit der Person hier (`assignedHere`). Ändert eine Antwort den Ablauf, kürzt `ImportFlowView` den Verlauf der Seiten (`trail`) hinter der aktuellen Seite; „Vorwärts“ im Browser führt dann zurück zur geänderten Seite statt zu einem veralteten Schritt. „Bei dir anders“ nennt Werte statt nur Feldnamen, bei Tischen z. B. „Was gespielt wird: Alle Spiele / Nur Kniffel“, bei Catan Farben, Ausgabe, Runden und Ziel lesbar (`groupValuesText`, `matchFieldValue`); „Das passiert“ und „Import fertig“ nennen geänderte Datensätze mit altem und neuem Wert (`changedLine`) und jede Änderung der Punkte eines Spiels mit Hinweis (`ruleChanges`). Die Karten von „Das passiert“ und „Import fertig“ tragen `tone`: grün neu, blau (`--color-status-info`) eine Änderung meiner Daten, die vor Neuem zählt, grau nur, was bleibt. Unterscheidet sich ein Tisch nur in der Spielbindung, bestimmt `openerSide` die Wahl, die mehr Spiele zulässt (alle, alle außer Catan, ein Spiel); `TwoWayRow` zeichnet nur sie wie einen Vorschlag gold gestrichelt, die andere wie „Andere …“ mit normalem Rahmen (Vorschau Runde 6, H5). Gold gestrichelt lädt im Import ein (Vorschlag, „Neu anlegen“, „Neu · steht fest“), eine Karte, die ohne Frage feststeht, ist grau gestrichelt; deshalb nie grau gestrichelt für eine Antwort. Die Mode-Zeile „Modus: Standard“ schneidet ihre Texte mit `text-box: trim-both cap alphabetic` auf Großbuchstabenhöhe zu, damit das i auf jeder Systemschrift mittig sitzt. Im Blatt einer möglichen Dublette umrandet `.best` die passendste Partie genauso, solange nichts gewählt ist; der Grund steht nur für Bildschirmleser da, nichts verschiebt sich. Catan-Farben liefert `colorSeats` in meiner Reihenfolge (Personen nur aus der Datei zuletzt): in der Karte als kleine Münzen nach „Farben:“ (`matchValueParts`, K1), in „Vergleichen“ als Münzen mit Namen (`ComparedField.seats`, F1). Die Münzen in der Karte sind kleine SVG-Bilder statt Kästchen mit Buchstabe: Safari zählt beim Kürzen auf zwei Zeilen (`line-clamp`) die Zeile in einem Kästchen mit und schnitt die Werte sonst nach den Münzen ab; deshalb steht in gekürztem Text nie ein Kästchen mit eigenem Text. In Listen von Feldern steht der Name zuerst. Mögliche Dubletten findet `walkMatches` über Tisch, Spiel und Sieger (`duplicateKey`) und prüft den Tag mit `isPossibleDuplicate`: derselbe Tag oder über Mitternacht der Nachbartag, beide mit Uhrzeit höchstens `MIDNIGHT_MINUTES` (120) auseinander oder die spätere ohne Uhrzeit (E-90); `duplicateHint` zählt Tage und Minuten über Mitternacht (`localDayNumber`), `suggestedDuplicate` schlägt bei Gleichstand nichts vor. Ein anderer Tag steht im Hinweis vorn in Warnfarbe (`keptParts`). Die Karte einer möglichen Dublette fragt statt des Pfeils „Dieselbe Partie bei dir?“; meine Partien heißen dort und im Blatt „Deine von …“, `keptParts` hängt an den Hinweis „deine bleibt“ (Vorschau Runde 7, M1 und W1). Die i-Symbole neben Überschriften (Daten, Rangliste) stehen mit ihrer Unterkante auf der Grundlinie der Überschrift und rücken um die halbe Großbuchstabenhöhe der Überschrift (`cap`) nach oben; so sitzen sie auf jeder Systemschrift mittig, und die Zeile bleibt so hoch wie die Überschrift.

---

## 9. Sicherungspunkte

### 9.1 Aufbau

```ts
export interface Snapshot {
  id: string;
  createdAt: IsoTimestamp;
  reason: 'before-import' | 'before-restore' | 'before-delete' | 'before-edit' | 'before-update' | 'daily' | 'manual';
  label?: string;              // z. B. Dateiname des Imports
  effectiveImports: string[];  // wirksame Importe in diesem Moment (8.4, E-86)
  sizeBytes: number;
  payload: ExportFile;         // scope.type = 'snapshot', ohne settings und appState
}
```

Sicherungspunkte liegen in derselben Datenbank wie die Nutzerdaten (ADR-013). Dadurch kann eine einzige Transaktion einen Sicherungspunkt anlegen und zugleich Daten ändern oder ersetzen. Ein Absturz mittendrin hinterlässt nie einen halben Stand.

### 9.2 Auslöser

| Anlass | Ausgelöst durch | Zeitpunkt |
|---|---|---|
| Vor Import | `ImportService` | In der Übernahme-Transaktion, vor dem Schreiben |
| Vor Wiederherstellung | `BackupService` | In der Wiederherstellungs-Transaktion |
| Vor Löschen | `MasterDataService`, `ResultService` | In der Lösch-Transaktion |
| Vor Bearbeiten | `ResultService.edit`, `MasterDataService.changeCustomGameScoring` | In der Bearbeiten-Transaktion, nur wenn sich das Ergebnis ändert (E-71) *(neu in 0.68)*, beim Umkehren der Wertung nur, wenn sich ein Sieger ändert (E-81) *(ergänzt in 0.72)* |
| Vor Update | `UpdateService` | Vor der Umschaltung, noch in der alten Version (Kapitel 11) |
| Täglich | `BackupService.checkDaily()` | Beim Start und bei `visibilitychange` → sichtbar, wenn sich der Kalendertag seit `lastDailyCheckDate` geändert hat und `lastUserDataChangeAt ≥ lastSnapshotAt` *(geändert in 0.63)* |
| Manuell | Nutzer | Sofort |

### 9.3 Aufbewahrung

Nach jedem neuen Sicherungspunkt bleiben erhalten *(geändert in 0.67, E-68)*: die 10 neuesten, von jedem der letzten 14 Kalendertage und von jeder der letzten 4 Wochen (Montag bis Sonntag) der älteste und die drei jüngsten „Vor Import“; alle übrigen werden entfernt. Die Liste „letzte 3 Importe“ (US-EI-06) sind genau diese drei. Die Regel liegt als reine Funktion `snapshotsToRemove` in `core/backup/retention.ts`:

- **Höchstens 29:** 10 + 14 + 3 und 2 Wochen, denn das Fenster von 14 Tagen deckt die laufende und die vorige Woche immer ganz ab (`SNAPSHOT_LIMIT`).
- **Tage nach der Ortszeit:** Den Kalendertag eines Zeitpunkts liefert der Dienst über `Clock.localDateTime` (`RetentionContext.dayOf`); `core` bleibt ohne Zeitzone.
- **Zurückgestellte Uhr:** Ein Sicherungspunkt mit Zeitpunkt nach `now` zählt als jetzt entstanden, aber hinter dem gerade angelegten. Der neue wird so nie entfernt.
- **Stabil:** Ohne neuen Sicherungspunkt entfernt ein zweiter Aufruf nichts mehr.

Beispieltests und Eigenschaftstests mit fast-check prüfen Obergrenze, die 10 neuesten, die Importe, den ältesten jedes Tages und die Stabilität für beliebige Zeitpunkte.

### 9.4 Wiederherstellung

1. Sperre prüfen: keine Partie in Generierung oder laufend und kein laufender Notizblock (FA-AB-09, FA-NB-02).
2. Payload lesen und über die Migrationskette auf das aktuelle Format bringen.
3. In einer Transaktion: Sicherungspunkt „Vor Wiederherstellung“ aus dem aktuellen Stand anlegen, die Stores `persons`, `groups`, `games`, `matches` leeren und mit dem Payload füllen, `lastUserDataChangeAt` setzen, Aufbewahrung anwenden.
4. Einstellungen bleiben unverändert (FA-DS-07).

„Import rückgängig machen“ ist dieselbe Wiederherstellung mit dem Sicherungspunkt „Vor Import“ (US-EI-06). Jede Wiederherstellung übernimmt in derselben Transaktion die wirksamen Importe des Sicherungspunkts (8.4, E-86). *(ergänzt in 0.75)* Ebenso „Rückgängig“ direkt nach einer Wiederherstellung mit dem Sicherungspunkt „Vor Wiederherstellung“ (US-DS-02 AK-6). *(ergänzt in 0.67)*

Vorher zeigt die Oberfläche die Folgen (US-DS-02 AK-2, FA-DS-08): `compareUserData` in `core/backup/compare.ts` ordnet die Datensätze je Art über ihre Kennung zu und liefert `lost` (seitdem neu, fehlen danach), `back` (seitdem gelöscht, wieder da) und `reset` (seitdem geändert, in der Fassung des Sicherungspunkts). Geändert heißt: irgendein Feld weicht ab, unabhängig von der Reihenfolge der Schlüssel. *(neu in 0.67)*

### 9.5 Umsetzung (I4-A) *(neu in 0.63)*

- **„Täglich“ mit „≥“:** Ein Sicherungspunkt „Vor …“ hält den Stand vor seiner Änderung und trägt denselben Zeitpunkt wie sie. Mit „>“ entstünde nach einer Löschung am nächsten Tag kein „Täglich“, und der Stand nach der Löschung wäre erst nach einer weiteren Änderung gesichert. Deshalb zählt eine Änderung im Moment des letzten Sicherungspunkts als noch nicht gesichert (Entscheidung des Product Owners 03.12.2026). `checkDaily` prüft und notiert den Tag in einer Transaktion; zwei Fenster legen deshalb nie zwei Sicherungspunkte an.
- **Ein Zeitpunkt für beide (K-53):** Der Dienst liest die Uhr einmal und gibt den Zeitpunkt an `takeSnapshot` (`SnapshotOccasion.at`, Pflichtangabe) und an seine Änderung weiter; `takeSnapshot` liest die Uhr nicht selbst. Bis 0.5.0 tat es das: Bei Import, Bearbeiten und Umkehren der Wertung war der Sicherungspunkt dadurch meist Millisekunden jünger als die Änderung, sie galt als gesichert, und „Täglich“ fehlte. Eine stehende Uhr im Test zeigt das nicht; `tests/integration/dailySnapshot.dexie.test.ts` prüft deshalb jeden Weg mit eigenem Sicherungspunkt mit `TickingClock`, die bei jedem Lesen eine Millisekunde weiterläuft. Ein neuer Weg kommt dort dazu. *(neu in 0.98)*
- **Anlegen:** `takeSnapshot` in `app/services/snapshots.ts` liest alle Nutzerdaten, baut den Inhalt mit `buildSnapshotContent`, speichert ihn, wendet die Aufbewahrung an und setzt `lastSnapshotAt`, alles in der Transaktion des aufrufenden Dienstes. Der Inhalt wird als reine JSON-Daten gespeichert, genau wie eine Exportdatei; `Snapshot.payload` ist deshalb `unknown` und wird beim Wiederherstellen mit `readExportFile` gelesen. `sizeBytes` ist die Größe als JSON in UTF-8.
- **Aufbewahrung ohne Inhalte:** `SnapshotRepository.keys()` liest Zeitpunkt und Anlass über die Indizes `createdAt` und `reason`, ohne die Inhalte der Sicherungspunkte zu laden (7.6; bis I4-B höchstens 15, seit I4-C höchstens 29).
- **Vor Löschen:** Der `ResultService` legt ihn beim Löschen eines Ergebnisses in derselben Transaktion an (US-ER-05 AK-2); deshalb umfasst die Ergebnis-Transaktion seit I4-A auch Personen und Sicherungspunkte. Seit I5-A legt ihn auch der `MasterDataService` beim Löschen einer Person, eines Tischs oder eines eigenen Spiels in derselben Transaktion an (4.4). *(ergänzt in 0.81)*
- **Vor Bearbeiten:** `ResultService.edit` legt ihn in derselben Transaktion vor dem Schreiben an, wenn sich das Ergebnis ändert (US-ER-05 AK-5, E-71). Ob es sich ändert, entscheidet `isSameRecord` aus `core/backup`, derselbe Vergleich wie bei den Folgen des Wiederherstellen, mit dem Bearbeitungszeitpunkt beider Seiten gleichgesetzt. *(neu in 0.68)*
- **Vor Bearbeiten beim Umkehren der Wertung:** `MasterDataService.changeCustomGameScoring` liest die Ergebnisse des Spiels (`MatchFacts.listByGame`) mit ihren Tischen, bestimmt die Sieger neu (7.1) und legt den Sicherungspunkt nur an, wenn sich einer ändert; danach schreibt er das Spiel und die geänderten Ergebnisse (`MatchRepository.update`) mit dem Zeitpunkt der Änderung. Die Transaktion des `MasterDataService` umfasst dafür auch Sicherungspunkte und `meta`, seine Abhängigkeiten die App-Version (E-81). *(neu in 0.72)*
- **Wiederherstellen:** `BackupService.restore` prüft die Sperre über Sitzung und Notizblock (`session-active`), liest den Inhalt (`snapshot-not-found`, `snapshot-unreadable`), legt „Vor Wiederherstellung“ an und ersetzt dann alle Nutzerdaten (`UserDataRepository.replaceAll`). Ist der wiederhergestellte Sicherungspunkt nur als einer der 10 neuesten erhalten, kann ihn die Aufbewahrung danach entfernen; sein Stand ist dann der aktuelle, und „Vor Wiederherstellung“ führt zurück.
- **Speicher:** `BackupStore` (`createDexieBackupStore`) dient `BackupService` und `ExportService`; eine Transaktion umfasst alle Nutzerdaten, Sicherungspunkte, `meta`, Sitzung und Notizblock. Die Dienste stehen seit I4-A in `AppDependencies`; ihre Oberflächen folgen mit I4-B und I4-C.

### 9.6 Umsetzung (I4-C) *(neu in 0.67)*

- **Vorschau:** `BackupService.previewRestore(id)` liest den Sicherungspunkt und die aktuellen Daten und liefert `RestorePreview` mit den Folgen (`UserDataChanges`) und den Tischen und eigenen Spielen beider Seiten, die Fassung des Sicherungspunkts zuerst, damit die Oberfläche auch Partien benennen kann, deren Tisch oder Spiel nur auf einer Seite existiert. Sie schreibt nichts und ist deshalb auch während einer Partie erlaubt; die Sperre prüft erst `restore`.
- **Rückgängig:** `restore` gibt den Sicherungspunkt „Vor Wiederherstellung“ zurück; „Rückgängig“ ist `restore` mit dessen Kennung. Dabei entsteht wieder ein „Vor Wiederherstellung“, verloren geht in keiner Richtung etwas.
- **Hinweis:** `dismissDataLossNotice()` setzt `dataLossNoticeSeenAt` (7.4).
- **Oberfläche:** `ui/views/data/SnapshotsPanel.tsx` liest die Liste über `useSnapshotKeys` (nur die Schlüssel, nie den Inhalt) und teilt sie mit `snapshotSections` in „Heute“, „Letzte 2 Wochen“ und „Älter“. Ein Tipp öffnet `RestoreSheet`: Es ruft beim Öffnen einmal `previewRestore` auf und zeigt die Folgen in der Reihenfolge „Geht verloren“, „Kommt zurück“, „Wird zurückgesetzt“, je Art die Anzahl und bis zu drei Einträge mit Namen (`consequenceParts`); ob es überhaupt etwas zu tun gibt, entscheidet `hasChanges` aus `core/backup`. Die Sperre leitet die Oberfläche wie der Dienst ab: Gibt es eine Sitzung oder einen Notizblock, auch einer unbekannten Version, zeigt sie „Partie läuft“ bzw. „Notizblock läuft“ mit „Beenden“. Meldet `restore` trotzdem `session-active` (eine Partie in einem anderen Fenster), erscheint die Sperre von selbst; „nicht mehr da“ und „nicht lesbar“ stehen im Blatt. *(neu in 0.68)*
- **Absicherung:** Auf der echten Datenbank (`fake-indexeddb`) prüfen Tests, dass ein Fehler mitten im Ersetzen nichts ändert, auch keine Sicherungspunkte; dass Wiederherstellen und Rückgängig jeden Datensatz feldgenau zurückbringen, auch für beliebige Änderungen (fast-check); und dass die Datenbank von Release 0.3.0 nach Sichern, Leeren und Wiederherstellen feldgenau gleich ist (`tests/integration/releasedDatabases.test.ts`).
- **„Täglich“:** `src/main.tsx` ruft `checkDaily()` nach dem Öffnen der Datenbank und bei jeder Rückkehr in den Vordergrund (`infra/platform/foreground.ts`, `visibilitychange` → sichtbar); Fehler landen im Fehlerprotokoll (K-9).

---

## 10. Persistenz der laufenden Partie

### 10.1 Grundsatz: erst speichern, dann zeigen

Das Ergebnis eines Schritts wird gelost und dauerhaft gespeichert, bevor seine Animation beginnt. Ein Neustart kann deshalb nie ein anderes Ergebnis erzeugen (ADR-014).

```
SessionService                       IndexedDB (session)                 Oberfläche
     │  nextStep(): Ergebnis losen         │                                 │
     │────────────────────────────────────►│ Sitzung mit neuem Schritt       │
     │                                     │ (status 'revealed') speichern   │
     │◄──────── Transaktion abgeschlossen ─│                                 │
     │────────────────────────────────────────────────────────────────────►│ Animation zum
     │                                                                      │ feststehenden Ergebnis
     │◄──────────────────────────────────────────────── „Weiter“ getippt ──│
     │────────────────────────────────────►│ status 'confirmed' speichern    │
```

### 10.2 Gespeicherte Sitzung

```ts
export interface StoredSession {
  id: 'current';
  schemaVersion: number;
  state: 'generation' | 'running';            // Vorbereitung wird nicht gespeichert (3.5)
  gameId: GameId; groupId: GroupId;
  options: GenerationOptions;                 // Version, Modus, Losschritte, Startrohstoffe
  matchColors: Record<PersonId, CatanColorKey>; // Farben dieser Partie (US-PG-04)
  steps: StepRecord[];
  hiddenPlan?: { buildings: VertexId[]; fromIndex: number }; // verdeckte Vorausberechnung
  startedAt: IsoTimestamp;
}
```

**Umsetzung (I2-B):** Die gespeicherte Sitzung ist `Session<C, S, G>` aus `core/generation`, in `app/ports` als `StoredSession` für Catan festgelegt. Statt `options`, `matchColors` und `hiddenPlan` enthält sie die Einrichtung `setup` (Beteiligte, Optionen, Farben der Partie als Liste in der Reihenfolge der Gruppe) und die Generierung `generation` mit Zustand, Schritten und Zustand des Spielmoduls (verdeckter Plan, übersprungene Platzierung). So bleibt `core` frei von Catan (ADR-028). `SESSION_SCHEMA_VERSION` ist 1. Der Port `SessionStore` öffnet eine Transaktion über `session` und lesend über `groups`; das Schreiben der Sitzung zählt nicht als Änderung der Nutzerdaten (7.4). *(neu in 0.21)*
**Timer (FA-AB-11):** Mit dem Übergang in `running` erhält die Sitzung den Timer als Zeitpunkte, etwa `clock: { startedAt: IsoTimestamp; pausedAt?: IsoTimestamp; pausedMs: number }`. Die Dauer wird daraus berechnet (`jetzt` bzw. `pausedAt` minus `startedAt` minus `pausedMs`); gespeichert wird nur beim Anhalten und Fortsetzen, nie im Takt der Anzeige. Die Zeit liest der Dienst über den vorhandenen Port `Clock`, damit Tests ohne echte Zeit auskommen. Der Timer ist spielunabhängig und gehört deshalb zur Sitzung in `core/generation`. Beim Speichern des Ergebnisses werden `startedAt` (lokales Datum und Uhrzeit) und die Dauer als Vorbelegung übernommen. Die Änderung erhöht `SESSION_SCHEMA_VERSION`. *(neu in 0.37)*
**Umsetzung des Timers (I3-A):** Die Sitzung hat das optionale Feld `clock` (`SessionClock` in `core/generation` mit `startClock`, `pauseClock`, `resumeClock` und `elapsedMilliseconds`); `SESSION_SCHEMA_VERSION` ist jetzt 4, eine Sitzung der Version 3 meldet sich als unbekannt und lässt sich beenden. Der `SessionService` setzt den Timer an einer einzigen Stelle: Ist die Generierung nach einer Änderung (oder schon beim Start, wenn die Partie keinen Schritt hat) laufend und hat noch keinen Timer, beginnt er jetzt. Wiederholt jemand danach einen Schritt in der Übersicht, läuft der Timer weiter und beginnt nicht neu; die Dauer lässt sich im Formular korrigieren (Entscheidung des Product Owners 15.11.2026). `pauseClock` und `resumeClock` speichern in je einer Transaktion; erwartbare Fehler sind `clock-not-started`, `clock-paused` und `clock-running`. Der Port `Clock` rechnet mit `localDateTime(at)` einen Zeitpunkt in Datum und Uhrzeit des Geräts um; so bleibt die Zeitzone aus `core`, und Tests rechnen mit fester Uhr in UTC. *(neu in 0.38)*

**Pausen als Liste (I3-B, ADR-031):** Nach der Abnahme von I3-B speichert die Uhr statt der Summe jede Pause: `SessionClock = { startedAt; pauses: { from; to? }[] }`; angehalten ist sie, solange die letzte Pause kein Ende hat. Die Dauer ist die Zeit seit dem Beginn ohne die Pausen. `core/generation` prüft eine bearbeitete Uhr als Ganzes (`checkClock`: Pausen aufsteigend, ohne Überschneidung, nach dem Beginn, nicht in der Zukunft, nur die letzte offen) und bietet die Schritte des Blatts als reine Funktionen (`setClockStart`, `setPauseTimes`, `removePause`, `addPauseInStretch`, `clockStretches`). `SessionService.replaceClock(expected, clock)` speichert die bearbeitete Uhr bei „Fertig“ nur, wenn die gespeicherte noch `expected` ist, sonst `clock-changed`; `correctClock` entfällt. `SESSION_SCHEMA_VERSION` ist 5. *(neu in 0.41; der Umbau einer Sitzung der Version 4 durch Version 2 der Datenbank entfiel in 0.56, weil Version 4 nie veröffentlicht war)*
**Umsetzung (I2-E):** Jeder Schritt trägt den Merker `isStaged`: Seine Bewegung ist abgelaufen oder wurde übersprungen. Ein neu geloster Schritt beginnt mit `false`; die Oberfläche setzt ihn über `markStaged`, sobald die Bewegung endet. Deshalb ist `SESSION_SCHEMA_VERSION` jetzt 3; eine Sitzung der Version 2 meldet sich als unbekannt und lässt sich beenden. *(neu in 0.32)*

### 10.3 Verhalten

| Situation | Verhalten |
|---|---|
| App wird während einer Animation beendet | Nach dem Neustart wird die Animation des letzten Schritts (status `revealed`) mit demselben Ergebnis erneut abgespielt; danach wartet die App auf „Weiter“ (US-AB-05 AK-3) |
| App wird nach einer Bestätigung beendet | Nach dem Neustart erscheint der nächste, noch nicht geloste Schritt ohne Ergebnis (US-AB-02 AK-3) |
| Schritt wiederholen | `invalidatedBy` liefert die zu verwerfenden Schritte; neuer Stand wird gespeichert, dann wird neu gelost (wieder erst speichern, dann zeigen) |
| Ergebnis speichern | Eine Transaktion legt die Partie an und löscht die Sitzung (FA-AB-08) |
| Beenden ohne Ergebnis | Die Sitzung wird gelöscht |
| Vorbereitung | Liegt nur im Arbeitsspeicher (Zustand der Layout-Route `#/partie/neu`, ADR-029); geht bei einem Neustart verloren |

Weil Updates während einer Partie gesperrt sind (FA-UP-02), wechselt eine Sitzung ab I4 nie die App-Version; bis dahin konnte ein Update eine laufende Partie in eine unbekannte Version bringen (Umsetzungsplan, Hinweise zu Kapitel 9). *(ergänzt in 0.62, K-13)* `schemaVersion` dient dennoch als Schutz: Eine unbekannte Version führt zu einer verständlichen Meldung statt zu einem Absturz.

**Umsetzung (I2-B):** Der `SessionService` bietet `prepare` (Startwerte zu einer Gruppe: alle Mitglieder, Standardoptionen, Catan-Farben der Gruppe), `start`, `drawNextStep`, `confirmStep`, `repeatStep`, `skipPlacement` und `endWithoutResult`. Jede Änderung liest, ändert und speichert die Sitzung in einer Transaktion; erst danach erhält die Oberfläche das Ergebnis. `start` speichert die Sitzung ohne Schritt, den ersten Schritt lost erst `drawNextStep`. Erwartbare Fehler sind `no-session`, `session-unsupported` (unbekannte `schemaVersion`), `session-active`, `group-not-eligible`, `step-pending`, `no-step-revealed`, `generation-complete` und `placement-not-skippable`. Eine Sitzung unbekannter Version zählt für die Sperren als laufend und lässt sich mit `endWithoutResult` beenden. Die Warnung vor dem Wiederholen erhält ihre Liste aus `stepsDiscardedBy`. In `src/main.tsx` wird der Dienst zusammen mit der Oberfläche in I2-C eingebunden. *(neu in 0.21)*

**Umsetzung (I2-C):** Ein Tipp ist genau eine Transaktion. `start` lost den ersten Schritt in derselben Transaktion; hat die Partie keinen Schritt (alle Losschritte aus, „Ohne Platzierung“, keine Startrohstoffe), ist sie sofort laufend. `drawNextStep` und `confirmStep` des Dienstes ersetzt `advance(shownStep)` für „Losen“ und „Zur Übersicht“: Die Oberfläche übergibt den Index des angezeigten Schritts (`null`, wenn keiner wartet). Weicht er vom wartenden Schritt ab, etwa nach einem doppelten Tipp, antwortet der Dienst mit `step-changed` und ändert nichts; sonst bestätigt er den Schritt und lost den nächsten, nach dem letzten ist die Partie laufend (`generation-complete`, wenn nichts mehr zu tun ist). `skipPlacement` bestätigt den letzten Dreh, überspringt die Platzierung und lost den nächsten Schritt. `step-pending` und `no-step-revealed` entfallen für den Dienst. `src/main.tsx` setzt den Dienst mit `CryptoRandomSource` zusammen. *(neu in 0.22)*

**Umsetzung (I2-D):** `advance` ist aufgeteilt in `draw(shownStep)` für „Losen“ (bestätigt einen wartenden Schritt und lost den nächsten in einer Transaktion) und `confirm(shownStep)` für „Weiter“ und „Zur Übersicht“ (bestätigt nur; `nothing-to-confirm`, wenn nichts wartet). `start` lost nichts mehr, und `repeatStep` in `core/generation` verwirft nur noch den Schritt und seine Folgeschritte, ohne `RandomSource`: Der wiederholte Schritt ist danach der erste fehlende. Wartet beim Wiederholen ein anderer Schritt, bestätigt der Dienst ihn zuerst, denn er wurde schon gesehen (Rückblick). `skipPlacement` lost ebenfalls nicht. Ob ein Schritt ohne Ergebnis gezeigt wird, wird nicht gespeichert, sondern abgeleitet: Es wartet kein Schritt, und `catanNextSlot` nennt den ersten fehlenden Platz des Ablaufs samt seiner Stelle unter den Schritten (E-35). Die aufgedeckten Startrohstoffe (FA-SR-05) liegen als `openedResources` im Zustand des Catan-Moduls; `openResources(personId, cards)` speichert sie ohne zu losen, ein wiederholter Startrohstoff-Schritt liegt wieder verdeckt. Deshalb ist `SESSION_SCHEMA_VERSION` jetzt 2; eine Sitzung der Version 1 meldet sich als unbekannt und lässt sich beenden. Dass eine schon abgeschlossene Animation nach einem Neustart nicht noch einmal abläuft (FA-AB-07), braucht erst die längeren Bewegungen aus I2-E; das schlichte Einblenden in I2-D läuft nach einem Neustart erneut. Die Definition hat dafür eine optionale fünfte Funktion `arrangeSteps`: Nach jedem gelosten Schritt bringt sie die Schritte in die Reihenfolge des Ablaufs, wo diese von einem Ergebnis abhängt. Catan nutzt sie, damit schon geloste Startrohstoffe nach einer neu gelosten Reihenfolge deren Reihenfolge folgen (US-SR-01 AK-1); ihre Ergebnisse bleiben (US-AB-03 AK-3). *(neu in 0.25)*
**Umsetzung (I2-E):** `markStaged(index)` in `core/generation` setzt den Merker eines Schritts (`no-such-step`, wenn es ihn nicht mehr gibt, etwa nach einem Wiederholen in der Zwischenzeit); der `SessionService` bietet es in einer eigenen Transaktion an. `unstagedStepIndex` nennt den Schritt, dessen Bewegung noch aussteht; nur der zuletzt geloste kann es sein. Nach einem Neustart spielt die Oberfläche diese Bewegung mit demselben Ergebnis erneut ab, eine abgelaufene nicht (FA-AB-07, US-AB-05 AK-3). Die Platzierung setzt den Merker sofort, ihr Aufblinken folgt mit I2-F. *(neu in 0.32)*

### 10.4 Sperren

`ImportService`, `BackupService.restore`, `MasterDataService` (Archivieren, Löschen, Bindung der beteiligten Gruppe) und `UpdateService` prüfen diese Sperre selbst, nicht nur die Oberfläche (FA-AB-09, E-20). Jeder liest dafür die gespeicherte Sitzung und den Notizblock in derselben Transaktion wie seine Änderung, damit dazwischen in einem anderen Fenster keine Partie beginnen kann; eine eigene Abfrage im `SessionService` gibt es nicht. *(geändert in 0.102)*

**Umsetzung (I2-B):** Der `MasterDataService` liest die Sitzung in derselben Transaktion wie die Gruppe (`MasterDataRepositories.session`), damit Prüfung und Änderung nicht auseinanderfallen. `editGroup` lehnt eine geänderte Spielbindung der beteiligten Gruppe mit `group-in-session` ab; Name und Farben bleiben änderbar, weil die Partie ihre Farben beim Start übernommen hat (US-VW-02 AK-5). *(neu in 0.21)* Archivieren und Löschen prüfen seit I5-A dieselbe Sperre in derselben Transaktion (4.4). *(ergänzt in 0.81)* Seit I2-D nennt der Tisch-Editor die Sperre direkt bei „Was wird gespielt?“ und bietet „Partie beenden“ an; Auswahl und Schalter sind bis dahin gesperrt (Spezifikation 3.5, Design S1). *(ergänzt in 0.25)*

**Einstellungen (I6-A):** `SettingsService.change` liest die Sitzung in derselben Transaktion (`SettingsRepositories.session`) und lehnt das Einschalten von „Ich hasse Catan!“ mit `session-active` ab, auch bei einer Sitzung unbekannter Version (US-SP-05 AK-8, E-102). Ausschalten und andere Einstellungen bleiben frei. Ein Notizblock sperrt nicht, weil er nie zu Catan gehört. Die Oberfläche bietet dann „Partie beenden“ an (I6-B). *(neu in 0.91)*

**Update (I4-D):** `UpdateService.apply` liest Sitzung und Notizblock in derselben Transaktion, in der es den Sicherungspunkt „Vor Update“ anlegt, und lehnt mit `session-active` ab (R9); auch eine Partie oder ein Notizblock unbekannter Version sperrt. Das Blatt vor dem Update zeigt dann die Sperre mit „Beenden“. *(neu in 0.69)*

**Notizblock (I3-C2):** Ein laufender Notizblock zählt für die Sperren wie eine laufende Partie (FA-NB-02). `MasterDataRepositories.scorePad` liest ihn in derselben Transaktion: `editGroup` lehnt eine geänderte Spielbindung seines Tischs mit `group-in-session` ab, `changeCustomGameScoring` „Keine“ bei seinem Spiel mit `scoring-in-use`. Seit I5-A lehnen `archiveGroup` und `deleteGroup` seinen Tisch mit `group-in-session` ab, `archiveCustomGame` und `deleteCustomGame` sein Spiel mit `game-in-score-pad` (E-94). *(ergänzt in 0.81)* *(neu in 0.46)*

### 10.5 Laufender Notizblock *(neu in 0.46)*

Der Notizblock (FA-NB-*) ist eine laufende Partie ohne Generierung. Er liegt nicht in `session`, sondern im eigenen Store `scorePad`: So bleiben `StoredSession` und alle Ansichten der Catan-Partie unverändert, und eine Sitzung unbekannter Version stört den Notizblock nicht. „Höchstens eine laufende Partie“ (FA-AB-07, E-51) prüfen beide Dienste in ihrer Transaktion über beide Stores: `SessionService.start` lehnt mit `session-active` ab, wenn ein Notizblock läuft, `ScorePadService.start` ebenso, wenn eine Partie oder ein Notizblock läuft.

```ts
// core/scorepad (Skizze)
export type ScorePad = {
  id: 'current'; schemaVersion: 1;
  gameId: GameId; groupId: GroupId;
  participants: PersonId[];                  // Mitglieder des Tischs beim Start, in seiner Reihenfolge
  startedAt: IsoTimestamp;                   // Datum und Uhrzeit im Ergebnis (FA-NB-07)
  settings: { target: ScoreTarget | null; calculation: 'app' | 'self' };
  rounds: Record<PersonId, number>[];        // nur vollständige Runden, als Punkte der Runde
  isTargetNoticed: boolean;                  // „Ziel erreicht“ wurde für das jetzige Ziel gezeigt
};
```

- **Fachlogik in `core/scorepad`:** Stände je Runde (`standingsOf`), Plätze nach dem letzten Stand über `placesOf` aus `core/results` (geteilte Plätze), `isTargetReached`, das Umrechnen eines eingetippten Werts in Punkte der Runde (beim Selbstrechnen die Differenz zum vorigen Stand), die Korrektur eines Stands, bei der die folgende Runde ausgleicht, damit die späteren Stände bleiben, und das Löschen einer Runde. Grenzen wie im Ergebnis: ganze Zahlen im Betrag bis 99 999 für Runde und Stand.
- **Dienst:** `ScorePadService` liest, ändert und speichert den Notizblock je Tipp in einer Transaktion (`start`, `addRound`, `changeEntry`, `deleteRound`, `changeSettings`, `endWithoutResult`). Damit ein doppelter Tipp keine Runde zweimal speichert, übergibt die Oberfläche die Zahl der Runden, die sie sah (`round-changed` sonst). Wird durch eine Änderung das Ziel erstmals erreicht, setzt der Dienst `isTargetNoticed` und meldet es mit; die Oberfläche zeigt dann einmal „Ziel erreicht“. Ein geändertes Ziel setzt den Merker zurück.
- **Nicht gespeichert:** die Wahl von Spiel und Tisch vor „Starten“ und eine angefangene Runde (Zustand der Ansicht). Erst ganze Runden sind Daten.
- **Ergebnis:** `ResultService.draftFromScorePad` belegt das Formular vor (Summen der Runden, Sieger daraus, Datum und Uhrzeit von `startedAt`, Runden und Ziel); `recordFromScorePad` legt die Partie an und löscht den Notizblock in einer Transaktion (FA-AB-08). `ResultRepositories.scorePad` liest und löscht ihn dafür.
- **Unbekannte Version:** Wie bei der Sitzung (10.3) meldet ein Notizblock mit anderer `schemaVersion` `score-pad-unsupported`; die Ansicht bietet dann nur „Beenden ohne Ergebnis“.
- **Datenbank:** Version 3 legt den Store `scorePad` an; es gibt nichts umzuwandeln.

---

## 11. Update-Mechanismus

### 11.1 Problem

Beim üblichen Verfahren für PWAs wartet eine neue Version zwar auf eine Bestätigung, wird aber vom Browser automatisch aktiv, sobald die App einmal vollständig geschlossen war. Das widerspricht FA-UP-02: Eine neue Version darf nur nach ausdrücklicher Bestätigung und nie während einer Partie aktiv werden.

### 11.2 Lösung: versionierte Caches mit Zeiger

Der Service Worker legt jede App-Version (jeden Build) in einem eigenen Cache ab und liefert immer die Version aus, auf die ein gespeicherter **Zeiger** verweist. Der Zeiger ändert sich nur auf Befehl der App (ADR-015). Seit I4-D merkt er sich außerdem den vorigen Build, bis der neue die Daten geöffnet hat (ADR-035). *(geändert in 0.69)*

```
Cache Storage
 ├─ boardbrain-build-3f9a2c   ← Zeiger „active“: wird ausgeliefert
 ├─ boardbrain-build-81d07e   ← neuester Build, wartet auf Bestätigung
 ├─ boardbrain-build-07bb15   ← Zeiger „previous“: Rückweg bis zur Bestätigung
 └─ boardbrain-control        ← Zeiger { active, previous, confirmed }
```

Jeder Build bringt `build-info.json` mit (Kennung, Versionsnummer, Commit, Zeitpunkt, Datenbankversion), und seine `index.html` nennt die Kennung im Meta-Element `boardbrain-build`.

| Ereignis | Verhalten des Service Workers |
|---|---|
| Neuer Build wird gefunden (Browser lädt geänderte `sw.js`) | Dateien des Builds in den eigenen Cache laden, Dateien ohne Prüfsumme im Namen mit `cache: 'reload'` am HTTP-Cache vorbei (C-G-2); der Cache gilt nur als vollständig, wenn alle Dateien da sind und `build-info.json` und `index.html` diesen Build nennen (R2), sonst scheitert die Installation. Gibt es einen Zeiger, sofort aktiv werden (`skipWaiting`), aber weiter den Build hinter dem Zeiger ausliefern; ohne Zeiger warten wie bisher (R1) |
| Aktivierung | Zeiger prüfen (fehlt sein Build, gilt der eigene, R4), überflüssige Caches entfernen, alle Fenster benachrichtigen |
| Anfrage der App | Aus dem Cache des Zeiger-Builds beantworten (offline-first); scheitert der Cache, antwortet das Netz (R4) |
| Nachricht `status` | Meldet `active`, `latest` (der eigene, immer neueste Build) und `rollback` (der vorige, solange nicht bestätigt) |
| Nachricht `switch` | Zeiger auf den eigenen Build umsetzen, der bisherige wird `previous`; nur auf den eigenen, vollständigen Build |
| Nachricht `confirm` | Der Build hinter dem Zeiger hat die Daten geöffnet; der Rückweg schließt sich |
| Nachricht `rollback` | Zurück auf `previous`, solange nicht bestätigt (ADR-035) |

Aufgeräumt wird beim Umschalten und bei der Aktivierung: Es bleiben der Build hinter dem Zeiger, der vorige und der neueste. Ein neuerer oder leerer Cache bleibt ebenfalls, weil gerade ein anderer Service Worker ihn füllen kann. Je Build belegt der Cache rund 2,4 MB.

Weil stets der neueste Service Worker auch ältere Builds ausliefert, gelten für den Service Worker strenge Regeln (11.5):

- Er enthält keine App-Logik, nur Laden, Ausliefern und Umschalten (`src/sw/control.ts`, die Ereignisse in `src/sw/sw.ts`).
- Sein Nachrichtenprotokoll mit der App ist versioniert (Version 1) und bleibt abwärtskompatibel; `tests/fixtures/sw-protocol/v1.json` hält es als Vertrag fest.
- Änderungen am Service Worker erfordern die Ende-zu-Ende-Tests zum Update-Ablauf (11.6).

### 11.3 Ablauf aus Sicht der App

1. Beim Start und bei Rückkehr in den Vordergrund fragt die App mit `registration.update()` nach einer neuen Version. Ohne Internet passiert nichts.
2. `UpdateService.offer()` liefert den wartenden Build, wenn diese Seite den ausgelieferten Build zeigt und der wartende eine mindestens gleich hohe Datenbankversion hat (R8). Läuft keine Partie (auch keine Vorbereitung) und kein Notizblock, zeigt der Start oben den Hinweis „Neue Version ›“, der als Ganzes ein Knopf ist (US-UP-01, Design I4-D B1, K-37 H2); sonst ist er kein Knopf, ohne Pfeil, mit der zweiten Zeile „Zum Aktualisieren Partie beenden“ bzw. „… Notizblock beenden“ (AK-2, Wahl H2 des Product Owners), damit auch ein vergessener Notizblock nicht unbemerkt jedes Update aufhält. Er fragt beim Öffnen, bei jeder Meldung des Service Workers und bei Rückkehr in den Vordergrund. *(geändert in 0.70)*
3. Ein Tipp auf den Hinweis öffnet immer das Blatt vor dem Update (US-UP-02, Design D1): „Update 0.3.1 → 0.4.0“, bei gleicher Nummer mit dem Zeitpunkt des Builds; `lastFullBackupAt` und die Ergebnisse mit `recordedAt` danach (`useSinceFullBackup`); „Mit Backup aktualisieren“, „Ohne Backup aktualisieren“, „Abbrechen“.
4. Bei „Mit Backup aktualisieren“ erstellt die App zuerst die Vollsicherung und gibt sie weiter. Wird sie nicht erstellt, etwa weil das Teilen-Menü zuging, gibt es kein Update; das Blatt sagt es über den Knöpfen (A1, E-74).
5. `UpdateService.apply()` prüft in einer Transaktion die Sperre (R9) und legt den Sicherungspunkt „Vor Update“ an, noch in der alten Version und im alten Format. Scheitert der Sicherungspunkt, bietet das Blatt „Trotzdem aktualisieren“ (R3). Während des Updates steht an Stelle der Knöpfe ein Ladekreis in gleicher Höhe, der Griff bleibt unsichtbar stehen, und nichts schließt das Blatt (`BottomSheet` mit `isClosable`).
6. Die App sendet `switch`, hinterlegt die Bestätigung mit alter und neuer Versionsnummer in `sessionStorage` (`infra/update/notes.ts`) und lädt sich neu.
7. Die neue Version öffnet die Datenbank; Dexie führt nötige Schemamigrationen aus. Danach sendet sie `confirm`, und „Was ist neu?“ öffnet sich mit „Aktualisiert auf 0.4.0“ (11.4), nur wenn wirklich dieser Build läuft; bei gleicher Versionsnummer oder ohne Texte zu dieser Version schwebt die Bestätigung 4 s oben (N1, S1). *(geändert in 0.93)*
8. Andere Fenster der App laden auf die Meldung des Service Workers und bei Rückkehr in den Vordergrund neu, sobald er einen anderen Build ausliefert (R6); ein Fenster mit älterem Build lädt auch neu, wenn ein anderes die Datenbank umbaut.

**Wege nach einem Fehler (ADR-035, E-72):** Öffnet die neue Version die Datenbank nicht, zeigt sie „Update fehlgeschlagen“ mit „Vorige Version starten“ (`rollback`); danach bestätigt „Vorige Version 0.3.1 · Daten unverändert“ den Rückweg, und der Hinweis bietet die neue Version wieder an. Stammen die Daten von einem neueren Build (die Datenbankversion ist höher als die der App, `storedSchemaVersion`), schließt die App die Datenbank sofort und bietet „Neueste Version starten“ an, ohne Sicherungspunkt, oder ohne Internet „Neu laden“. Die Fehlerseite nach einem unerwarteten Fehler (K-5) bietet eine bereitliegende neue Version als ersten Weg an (Design E1) und versucht vorher einen Sicherungspunkt. Diese Bildschirme kommen ohne Datenbank aus (`UpdateRescueScreen`, `ErrorScreen`).

### 11.4 Weitere Festlegungen

- **Versionsanzeige:** App-Version und Build-Kennung stehen in den Einstellungen (US-UP-01 AK-5). Die Einstellungen kommen mit I6; bis dahin zeigt die Diagnose beide (K-9), und AK-5 wird in I6 nachgewiesen (Entscheidung des Product Owners beim Zuschnitt von I4). Seit I4-D nennt die Diagnose auch die Builds des Service Workers: aktiv, neuester und Rückweg, je Versionsnummer und Commit (`UpdateService.builds()`). *(ergänzt in 0.62 und 0.69)*
- **Was ist neu (US-UP-03, E-100, E-108):** Nach Schritt 7 öffnet `AppLayout` einmal das Blatt `NewsSheet` (`ui/views/news`, Aussehen I6-B2 N1, L1, E1). Es knüpft an die Bestätigung aus Schritt 6 an, die nur nach einem Update entsteht, nie nach der ersten Installation; nach dem Rückweg bleibt es bei der schwebenden Meldung, ebenso nach einem Build mit derselben Versionsnummer wie zuvor (`newsAfterReload`, E-110). Builds bis 0.5.0 hinterlegen die alte Nummer nicht; dann öffnet sich das Blatt. Welche Version was brachte, steht in `releaseNews.ts` (Symbol und Textschlüssel, neueste zuerst, höchstens fünf Versionen), die Texte in `de.ts` unter `neues`; beides schreibt der Release-PR (Entwicklungsrichtlinien 3.8), und ein Unit-Test schlägt fehl, solange die Version der App nicht oben steht. Von selbst erscheint nur die laufende Version, auch nach einem Sprung; die Einträge darunter in der Liste sind „Frühere Versionen“, Nummern werden nicht verglichen. Gespeichert wird dafür nichts: Fehlt die Bestätigung (etwa ohne `sessionStorage`), öffnet sich das Blatt nur über die Zeile „Version“ der Einstellungen. „Verstanden“ bleibt immer im Bild, unabhängig von Schrift, Länge der Texte und Höhe des Bildschirms: Scrollt das Blatt, haftet der Knopf unten und der Inhalt blendet darüber aus, wie der Speichern-Knopf eines Ergebnisses *(ergänzt in 0.103)*. Am Ende steht die Zeile „Feedback“ (US-RM-01 AK-5); ihr Blatt öffnet sich darüber, und solange es offen ist, schließt nichts „Was ist neu?“ (`isClosable`), auch nicht Escape *(ergänzt in 0.105)*. *(neu in 0.90, festgelegt in 0.93)*
- **Versionsnummern werden nur gezeigt, nie der Höhe nach verglichen** (R8, E-73); nur ob die Nummer nach einem Update dieselbe ist, entscheidet über „Was ist neu?“ (E-110). *(ergänzt in 0.93)*
- **Entwicklung:** Im Entwicklungsserver ist der Service Worker abgeschaltet. Die lokale Abnahme-App (16.6) nutzt das Verfahren vollständig; jeder Build hat eine eigene Kennung und gilt als neue Version. Update-Abläufe werden in Playwright mit echten Builds getestet (11.6).
- **Umsetzung:** `vite-plugin-pwa` im Modus `injectManifest` erzeugt die Liste der Dateien mit Prüfsummen; der Service Worker selbst ist eigener Code in `src/sw/`. `vite.config.ts` schreibt `build-info.json` und das Meta-Element; `infra/update/channel.ts` spricht mit dem Service Worker (Port `UpdateChannel`), immer mit `registration.active`, und antwortet ohne Service Worker mit `null`.
- **Bis 0.3.x (I1-D):** Der Service Worker speicherte jeden Build in einem eigenen Cache und wurde wie im Standardverfahren erst aktiv, wenn alle Fenster der App geschlossen waren. Der Übergang auf den Service Worker mit Zeiger geschieht deshalb einmal auf diese Weise (R1); unter WebKit kann das zweimal Schließen brauchen. *(geändert in 0.69)*

### 11.5 Regeln, die Updates für immer möglich halten *(neu in 0.69)*

Ein Fehler, der Updates sperrt, ließe sich nur mit einem Update beheben (ADR-035). Deshalb gilt:

| Nr. | Regel |
|---|---|
| R1 | Ohne Zeiger, also beim Übergang von 0.3.x, wartet ein neuer Service Worker wie bisher, bis alle Fenster geschlossen sind; nie zeigt ein Zeiger auf einen alten Build, den die App nicht bestätigt hat. |
| R2 | Ein Build gilt nur als vollständig, wenn alle Dateien da sind und `build-info.json` und `index.html` ihn nennen; eine veraltete `index.html` von GitHub Pages (`max-age=600`) bricht die Installation ab, die nächste Suche versucht es wieder. |
| R3 | Nur eine laufende Partie oder ein Notizblock darf ein Update aufhalten. Scheitert der Sicherungspunkt, geht es nach Rückfrage weiter; die Fehlerseite bietet eine bereitliegende neue Version an. |
| R4 | Ausliefern bleibt minimal: Fehlt der Cache des Zeigers, liefert der Service Worker den neuesten vollständigen Build; scheitert der Cache, antwortet das Netz. |
| R5 | Eine Seite ohne Service Worker (z. B. nach Strg+F5) fragt ihn kurz und lädt neu, wenn er einen anderen Build ausliefert. Daten eines neueren Builds fasst die App nicht an. |
| R6 | Fenster mit einem anderen Build als dem ausgelieferten bieten nichts an und laden neu, sobald sie es merken. |
| R7 | Die Adresse bleibt `/sw.js`, das Protokoll bleibt abwärtskompatibel (Vertrag `tests/fixtures/sw-protocol/v1.json`), jeder Build bringt `build-info.json` mit. |
| R8 | Angeboten wird nur ein Build mit mindestens gleicher Datenbankversion (`latestSchemaVersion()` in `infra/db/schema.ts`), nie nach Versionsnummer oder Datum (E-73). Ein Test stellt sicher, dass die App nie unter der Datenbankversion eines Releases liegt; der Release-PR prüft, dass die Versionsnummer genau einen Schritt über dem letzten Release liegt (`scripts/check-release-version.mjs`). |
| R9 | Der Dienst prüft die Sperre direkt vor dem Umschalten noch einmal, in derselben Transaktion wie den Sicherungspunkt (10.4). |

### 11.6 Tests *(neu in 0.69)*

- **Unit-Tests:** `src/sw/control.test.ts` prüft Installation, Zeiger, Aufräumen und Protokoll mit nachgebildeten Caches; `src/app/services/updateService.test.ts` den Dienst mit `FakeChannel` und `FakeNotes` (`tests/support/updateFakes.ts`); die Oberfläche hat Komponententests.
- **Ende-zu-Ende mit echten Builds:** Die Projekte `chromium-update` und `webkit-update` bauen vorher (`update-builds`) die Test-Builds `a`, `b`, `c`, einen mit gelingendem und einen mit scheiterndem Datenbank-Umbau (`BOARDBRAIN_TEST_SCHEMA`, nie in einem veröffentlichten Build); `a` trägt eine ältere Versionsnummer (`BOARDBRAIN_TEST_VERSION`), die anderen die der App. Ein kleiner Server in `tests/e2e/update/harness.ts` verhält sich wie GitHub Pages und liefert einen Build nach dem anderen aus; dazu das eingefrorene Release 0.3.1 aus `tests/fixtures/builds/0.3.1`. `serviceWorker.spec.ts` prüft den Service Worker über das Protokoll, `updateViews.spec.ts` den Weg über die Oberfläche, auch den Hinweis nach der Rückkehr in den Vordergrund ohne Neuladen, die Wege nach einem Fehler und die Grenzen auf 320 px.

---

## 12. Plattformdienste

### 12.1 Installation (ADR-016)

```ts
// infra/platform/install.ts (Skizze)
export const isStandalone = () =>
  matchMedia('(display-mode: standalone)').matches ||
  (navigator as { standalone?: boolean }).standalone === true;      // iOS

export const isAppleMobile = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);  // iPadOS
```

| Plattform | Nicht installiert | Installiert |
|---|---|---|
| iOS, iPadOS | Nur Installationsanleitung (US-IS-01); in Nicht-Safari-Browsern der Hinweis auf Safari; sind im Tab schon Daten gespeichert, zusätzlich „Daten sichern“ (US-IS-01 AK-4, E-63, *ergänzt in 0.62*) | Volle Nutzung |
| Android, Windows | Volle Nutzung, wegklickbarer Installationshinweis (US-IS-02) | Volle Nutzung |

**Rat je Gerät (I4-C):** `readPlatform()` in `infra/platform/platform.ts` liest einmal beim Start Browser und System ohne Versionsnummer (über `describeUserAgent` der Diagnose) und ob die App installiert läuft, und steht als `AppDependencies.platform` bereit. Es wählt nur die Worte eines Rats, etwa im Hinweis zum Datenverlust; die App verhält sich überall gleich (NFA-PL-02). *(neu in 0.68)*

Die Erkennung anderer Browser unter iOS ist nur näherungsweise möglich, weil manche die Kennung von Safari verwenden. Die Anleitung ist deshalb so formuliert, dass sie in jedem Fall zum Ziel führt („Öffne diese Seite in Safari und tippe auf ‚Teilen‘ …“).

**Umsetzung (I4-G):** *(neu in 0.79)*
- **Sperre unter iOS und iPadOS:** `installGateOf()` (`ui/views/install/installModel.ts`) entscheidet aus `readPlatform()`: im Browser-Tab auf iPhone und iPad `safari` oder `other-browser`, sonst nichts. `src/main.tsx` zeigt dann nach dem Öffnen der Datenbank statt des Routers nur `InstallGuideView`: drei bebilderte Schritte („Teilen“, „Zum Home-Bildschirm“, „Hinzufügen“ und öffnen), in anderen Browsern zuerst die Adresse zum Öffnen in Safari, mit gespeicherten Daten (`useHasUserData`) das Backup wie unter „Daten“ (`DeliverButtons`). Keine Adresse führt an der Anleitung vorbei. Der Entwicklungsserver (`import.meta.env.DEV`) zeigt die Sperre nicht, damit sich die App in Safari auf dem iPad weiter ausprobieren lässt; die Abnahme-App und die veröffentlichte App haben sie (Entscheidung des Product Owners 10.12.2026).
- **Installationshinweis unter Android und am Computer:** `isInstallHintDue()` gilt im Browser-Tab, bis der Hinweis weggelegt ist (`installHintDismissedAt` in `meta.state`, optional, deshalb ohne neue Datenbankversion; nicht Teil des Backups, weil er nur das Gerät betrifft). Er liegt als Hinweis „App installieren“ im Stapel des Starts (K-37) und öffnet ein Blatt. Bieten Chrome, Edge oder Brave ihren Installationsdialog an (`beforeinstallprompt`), zeigt das Blatt „Installieren“; `infra/platform/installPrompt.ts` (`createInstallPrompt`, in `AppDependencies.installPrompt`) fängt das Ereignis schon vor dem ersten Rendern ab, unterdrückt damit die kleine Leiste von Chrome unter Android und öffnet den Dialog auf Wunsch einmal. Sonst steht dort der Weg über das Menü dieses Browsers (`installWayOf`); wo ein anderer Browser besser ist oder nötig wird, sagt es das und dass die Daten über ein Backup mitkommen (B1). „Nicht mehr zeigen“ und eine angenommene Installation legen den Hinweis weg.
- **Export-Erinnerung:** `exportReminderOf()` in `core/backup` liefert die fällige Erinnerung mit Grund; `StartDataProvider` liest dafür `useHintState` (Zustand und Erfassungszeitpunkte) und schaut stündlich nach der Zeit. Der Hinweis „Backup fällig“ mit dem Grund öffnet ein Blatt mit dem letzten Backup wie vor einem Update, „Backup speichern“ und „Später“ (`BackupService.snoozeExportReminder`). Ein gespeichertes Backup beendet die Erinnerung.
- **Reihenfolge im Stapel (K-37 R2):** Datenverlust, Export-Erinnerung, neue Version, Installationshinweis: Was die Daten schützt, liegt vorn; Installieren kann am längsten warten.
- **Tests:** Die Projekte `webkit-*` tragen die Kennung von iPhone und iPad. Die Ende-zu-Ende-Tests laufen deshalb als installierte App: die Vorrichtung `isInstalledApp` in `tests/e2e/fixtures.ts` lässt `(display-mode: standalone)` zutreffen, ohne `navigator.standalone` zu setzen, sodass das Layout das des Tabs bleibt. Tests des Browser-Tabs setzen `isInstalledApp: false` (`installAndReminder.spec.ts`, `boundaries.spec.ts`).

**Symbole und Manifest (I1-D):** App-Symbol D8 „Zwei Karten“ aus der Design-Referenz `docs/design/i1d-board-final-preview.html`. `npm run icons` (`scripts/generate-icons.mjs`) zeichnet es aus dem Logo und den Farben in `tokens.css` und rendert es mit Playwright als PNG nach `public/icons/`: `icon-192.png` und `icon-512.png` (Zweck `any`), `icon-maskable-512.png` (Karten in der sicheren Mitte, für den runden Zuschnitt unter Android) und `apple-touch-icon.png` (180 px, iOS und iPadOS). Das Manifest (`vite.config.ts`) nimmt Name und Beschreibung aus `de.ts` und Hintergrund- und Themenfarbe aus `--color-surface` des Designs „Holz“; es legt keine Ausrichtung fest (13.1, E-29). Für iOS kommen `apple-touch-icon`, `apple-mobile-web-app-title` und die Statusleiste `default` hinzu (bis K-24 `black-translucent`, siehe „Statusleiste unter iOS und iPadOS“ in 13.1); der Rahmen hält mit `env(safe-area-inset-*)` Abstand. Der Browser-Tab zeigt seit K-20 dasselbe Symbol als abgerundete Kachel mit Rand (T2): `npm run icons` schreibt `favicon.svg` mit festen Farben aus den Tokens nach `public/icons/` und `public-acceptance/icons/`, `vite.config.ts` verlinkt das des jeweiligen Builds, sodass die Abnahme-App auch im Tab lila ist. *(neu in 0.15, geändert in 0.47 und 0.52)*

**Symbole der lokalen Abnahme-App (E-40):** `npm run icons` zeichnet dasselbe Symbol zusätzlich in Lila (Tokens `--color-acceptance-icon-*`) nach `public-acceptance/icons/`, mit denselben Dateinamen. Nur der Build-Modus `acceptance` (16.6) liefert sie unter `/icons-acceptance/` aus und verweist im Manifest und in `apple-touch-icon` darauf; der Build für GitHub enthält sie nicht. *(neu in 0.35)*

### 12.2 Persistenter Speicher

Beim Start ruft die App `navigator.storage.persisted()` und, falls nötig, `navigator.storage.persist()` auf. Der Status und die Belegung aus `navigator.storage.estimate()` stehen im Erklärblatt (ⓘ) des Reiters „Sicherung“. Ist der Speicher nicht geschützt, steht oben im Reiter eine Warnung mit Ursachen und Abhilfen und „Zum Backup“ (US-IS-03, Design V1), etwa die Ausnahme für BoardBrain in Braves Einstellung „Websitedaten beim Schließen löschen“; geschützt zeigt der Reiter nichts dazu. `useStorageStatus` liest den Zustand beim Öffnen und bei jeder Rückkehr in den Vordergrund neu. *(geändert in 0.68)*

**Umsetzung (I4-C):** `infra/platform/storage.ts` mit `createStorageProtection(navigator.storage)` in `AppDependencies.storage`. `request()` fragt höchstens einmal je Start und nur, wenn der Speicher noch nicht geschützt ist; ein Fehler zählt als abgelehnt. `read()` wartet eine laufende Anfrage ab, damit die Seite nicht kurz grundlos warnt, und liefert `isPersisted` und die Belegung ohne Quote (7.6). Chrome und Brave gewähren den Schutz ohne Rückfrage nach eigenen Regeln, im Browser-Tab oft erst für die installierte App; Firefox fragt den Nutzer. Die Warnung nennt deshalb zuerst „App installieren“. Die Diagnose liest dieselben Werte mit denselben Funktionen, fragt aber nie an. *(neu in 0.67)*

### 12.3 Ton (ADR-017)

*Zurückgestellt in 0.31: Klänge sind nicht Teil von Version 1 (Anforderungsdokumentation E-38, PP-20). Der folgende Plan gilt, wenn sie nach dem ersten Release kommen.*

- Web Audio API; Klänge als kurze MP3-Dateien im App-Paket, beim Start in `AudioBuffer` dekodiert.
- Der `AudioContext` wird mit dem Tipp auf „Generierung starten“ freigeschaltet (iOS verlangt eine Nutzeraktion).
- Wo verfügbar, wird `navigator.audioSession.type = 'ambient'` gesetzt: Der Stummschalter wird respektiert, und laufende Musik anderer Apps wird nicht unterbrochen (FA-IN-07).
- Der Tonschalter der App (US-IN-03) schaltet zusätzlich alles ab.
- Klänge stammen aus CC0-Quellen oder werden selbst erzeugt; die Herkunft steht in `public/sounds/LICENSES.md`.
- Vibration wird nirgends verwendet (FA-IN-04).

### 12.4 Netzwerk und Datenschutz

- Eine Content-Security-Policy im HTML erlaubt nur die eigene Herkunft, zum Beispiel: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'self'`. Weil GitHub Pages keine eigenen HTTP-Header erlaubt, wird die Richtlinie als `<meta http-equiv="Content-Security-Policy">` im Build ausgeliefert; Direktiven, die nur als Header wirken (z. B. `frame-ancestors`), entfallen. Die Fassung wird mit dem Platzhalter-Release 0.1.0 nachgewiesen, und ein Ende-zu-Ende-Test prüft das Tag. Der Entwicklungsserver läuft ohne Richtlinie, weil Vite dort Skripte und Stile einschleust.
- **Design vor dem ersten Bild (I6-C, ADR-037):** `index.html` lädt im Kopf `public/look.js`, das vor dem ersten Bild die Kopie des Designs aus `localStorage` auf das Wurzelelement setzt. Es ist eine eigene Datei, weil die Richtlinie Skripte in der Seite verbietet. *(neu in 0.94)*
- Schriften werden als WOFF2-Dateien mitgeliefert, nicht von Google Fonts geladen.
- Es gibt keine Analyse-, Fehler- oder Telemetriedienste (NFA-DH-03).
- Die einzigen Netzwerkzugriffe sind die des Service Workers auf GitHub Pages bei Installation und Update.
- **Feedback (K-59, US-RM-01, FA-RM-02):** Die App verschickt keine E-Mail. `feedbackMailLink` (`ui/views/feedback/feedbackMail.ts`) baut nur einen `mailto:`-Link mit Adresse und Betreff samt Versionsnummer; das Mailprogramm des Geräts öffnet ihn, und der Nutzer sendet selbst. Die Adresse steht nur dort und ist ein eigener Alias nur für die Apps. *(neu in 0.105)*

### 12.5 Bildschirm anlassen *(neu in 0.90)*

Für US-NB-06 hält die App den Bildschirm mit der Browser-Schnittstelle Screen Wake Lock (`navigator.wakeLock.request('screen')`) an, ohne neues Paket und ohne Netzwerk. Wie die übrigen Plattformdienste liegt sie in `infra/platform` hinter einem Port aus `app/ports.ts`; die Oberfläche fordert sie an, solange ein Notizblock läuft und die Einstellung an ist, und gibt sie danach frei. Der Browser gibt die Sperre selbst frei, sobald die App in den Hintergrund geht; bei der Rückkehr in den Vordergrund fordert die App sie neu an. Fehlt die Schnittstelle oder lehnt der Browser ab, sagt die Einstellung das (AK-4). Automatisch prüfen lässt sich nur der Port mit einer Nachbildung; ob der Bildschirm wirklich anbleibt, prüft der Product Owner auf den Abnahmegeräten (`docs/Abnahme-Checkliste.md`).

Der Port heißt `ScreenKeeper`, die Umsetzung `infra/platform/screenKeeper.ts`. `useScreenDuringScorePad` im Rahmen der App (`AppLayout`) hält den Bildschirm auf jeder Seite, solange ein Notizblock läuft und der Schalter an ist. Fehlt die Schnittstelle (`isSupported`), ist der Schalter ausgegraut mit „Geht auf diesem Gerät nicht“; lehnt der Browser gerade ab oder nimmt er die Sperre im Vordergrund zurück, etwa bei schwachem Akku (`isRefused`), steht dort „Gerät lehnt es gerade ab“, und der Schalter bleibt bedienbar. Beim nächsten Wechsel in den Vordergrund fragt die App wieder. *(ergänzt in 0.93)*

---

## 13. Oberfläche

### 13.1 Ansichten und Navigation

Navigation über React Router mit Hash-Routing (`#/gruppen/…`). Damit funktionieren direkte Aufrufe und die Zurück-Taste unter Android ohne Serverkonfiguration auf GitHub Pages (ADR-019).

Ein Rahmen (`AppLayout`) füllt den Bildschirm: die Ansicht (nur sie scrollt) und unten die Hauptnavigation als Kartenhand – jeder Bereich ist eine Spielkarte, die aktive ist hervorgehoben (seit I6-B im ausgefahrenen Fächer nur durch Farbe und Lage obenauf, nicht mehr herausgezogen). Die Kartenhand nennt nur Bereiche, die es schon gibt (seit I1-B „Start“ und „Verwaltung“); auf den Unterseiten der Verwaltung ist „Verwaltung“ aktiv. Adressen sind deutsch, z. B. `#/verwaltung/personen`; unbekannte Adressen führen zur Startansicht `#/`. Jede Ansicht ist von einer eigenen Error Boundary umschlossen. Aussehen, Maße und die Plätze späterer Funktionen legt die Design-Referenz `docs/design/d3-start-navigation-final-preview.html` fest. *(geändert in 0.11, Design D-3)*

- **Startansicht:** Personen, Tische und Spiele als Fächer aus Spielkarten mit der Anzahl in den Ecken, direkt über der Kartenhand; die Ansicht scrollt nie, die Karten passen ihre Größe dem Platz an. Darüber liegt seit I2-C der Stapel „Partie“ als Nachziehstapel: ohne Sitzung führt er zu `#/partie/neu`, sonst zur Partie; läuft eine, trägt er wie die Zeile „Notizblock“ den Rahmen in der Akzentfarbe und darunter mit Punkt „Catan · ‹Tisch›“ (US-AB-04 AK-2, K-37 P2; lange Namen enden mit „…“). Die dauerhaften Hinweise (Datenverlust, neue Version) verschieben nie etwas (K-37, E-75): Das Logo steht in einem Platz fester Höhe (`.place`), `HintStack` legt den vorderen Hinweis in normaler Größe mittig darüber, das Logo darf am Rand durchscheinen. Mehrere bilden einen Stapel: Dahinter liegt der nächste Hinweis etwas schmaler und tiefer, sichtbar, aber nicht bedienbar (`inert`, `aria-hidden`); darunter steht der Zähler „1/2“ (Knopf „Nächster Hinweis, 1 von 2“), der beim Blättern stehen bleibt. Ein Tipp auf den Zähler oder seitliches Wischen über 60 px irgendwo auf dem Stapel, auch auf Knöpfen, zeigt den nächsten; ein einzelner gibt beim Wischen nur nach und springt zurück. Der vordere Hinweis ist als Ganzes ein Knopf mit „›“ (K-37 H2); ein Wischen gilt nie als Tipp. Beim Blättern kommt der nächste sofort nach vorn, der alte gleitet obendrüber hinaus und lässt Tipps durch; die Höhe gleitet dabei von der des alten zur eigenen (ein- und zweizeilig). Seitliches Wischen meldet der Stapel dem Browser als erledigt (`touchmove` mit `preventDefault`), sonst nähme Chrome den nächsten Tipp nur zum Anhalten eines Schwungs. Blatt vor dem Update und Seite zum Datenverlust liegen außerhalb des Stapels in `StartView`: `position: fixed` richtet sich in einem verschobenen Vorfahren nach diesem, sie wären sonst so schmal wie der Hinweis. Die Reihenfolge ist fest, Datenhinweis vor Update; ein Hinweis, der erscheint, während der Start offen ist, liegt einmal vorn (`hintOrder.ts`, R3). Die Daten des Starts (Karten, Partie, Notizblock, Hinweise) liest `StartDataProvider` einmal für die ganze App, zusammengesetzt in `src/main.tsx` um den Router; die Lesehooks bleiben auf allen Seiten aktiv, der Start ist bei jeder Rückkehr im ersten Bild vollständig (K-40; vorher stand das Logo einige Bilder frei, bevor sich der Hinweis darüberlegte). *Beim Öffnen der App, solange die Daten noch gelesen werden, halten unsichtbare Platzhalter (`PlayingCardSpace`) den Platz der Spielkarten; vorher war der Fächer leer, und der ganze Start sprang nach etwa 0,1 s um 125 px nach oben (gefunden beim E2E-Lauf von K-39, 10.12.2026).* *(ergänzt in 0.78)* Der Platzhalter trägt Symbol und Titel der Karte als leere Zeilen: Ab etwa 600 px Breite und unter 670 px Höhe sind die Karten durch diesen Inhalt höher als 5:7, und der Start rückte sonst beim Laden um bis zu 4 px nach *(ergänzt in 0.107)*. Nur beim Öffnen der App laden sie noch; dann zeigt der Platz weder Logo noch Hinweis (`visibility: hidden`, Höhe bleibt). *(geändert in 0.70 und 0.73)* Sobald es Daten gibt, bietet ein Hinweis im Stapel den Hinweis zum Datenverlust an, bis er gelesen ist („ⓘ Warum ein Backup? ›“, ohne Schließen, Design C1, K-37 H2); ein Tipp darauf öffnet ihn als eigene Seite über dem Start und der Kartenhand (`DataLossNotice`, US-DS-04, Design H2): oben ein Kasten mit dem Rat für dieses Gerät (`deviceAdvice` aus Plattform und Speicherstatus) in drei Stufen: grün installiert und geschützt, gelb im Browser-Tab mit geschütztem Speicher (die installierte App ist sicherer, Design G1), rosa nicht geschützt; darunter kurze Abschnitte bis „Keine Haftung“. Einziger Knopf ist „Verstanden“ über die ganze Breite; er öffnet erst nach 15 s und füllt sich dabei von links; bis dahin hält `useBlocker` jede Navigation an, auch die Zurück-Taste. *(ergänzt in 0.68, geändert in 0.87: „Zum Backup“ daneben sah aus wie „Später erinnern“, K-49)* Die Lücke zwischen Kartenfächer und Kartenhand ist 9 % der Höhe; auf dem Handy (unter 600 px Breite) und im Querformat nur 3 %, damit der Inhalt dort nicht zu hoch beginnt (K-20 S2, Größen unverändert). *(geändert in 0.22 und 0.47)*
- **Verwaltung:** dieselben Spielkarten als Raster mit den ersten Namen jedes Bereichs, dahinter die Karte „Letzte Partien“ (siehe unten). Die Zeile unter dem Titel einer Spielkarte ist höchstens zwei Zeilen lang und endet sonst mit „…“; lange Namen ohne Leerzeichen brechen um, damit nichts über den Rand der Karte läuft (K-23). *(geändert in 0.51)*
- **Letzte Partien (K-23, US-VW-08, FA-VW-07, Referenz `docs/design/k23-recent-matches-final-preview.html`):** Die vierte Karte der Verwaltung (nur dort, nicht im Fächer des Starts) zeigt mit dem Symbol „zuletzt“ die Anzahl aller Partien und darunter Spiel und Tag der letzten („Uno · heute“, `recentCardNote`). Sie öffnet `#/verwaltung/partien`: alle Ergebnisse aller Tische aus dem Lesehook `useAllMatches`, die neueste zuerst mit einer Überschrift je Tag, gezeichnet von `ResultDays` wie die Ergebnisliste eines Tisches; mit `hasTable` steht der Tisch nach der Uhrzeit („19:30 · Spieleabend“), damit ein langer Tischname nie die Uhrzeit verdeckt. Die Lupe sucht wie überall über `findByName` in Spiel, Tisch und Personen des Tisches (`findMatches`); ohne Partien fehlt sie, und die Seite zeigt den Hinweis der Tischliste. Eine Zeile öffnet die Detailansicht am Tisch, „Zurück“ führt zur Liste. *(neu in 0.51)*
- **Personen und Tische im Überblick (US-VW-05, FA-VW-06):** Die Personenliste zeigt jede Person als Spielkarte mit ihren Tischen; jede Karte öffnet `#/verwaltung/personen/‹id›`, jeder Tisch im Spielraum und auf der Personenseite `#/verwaltung/gruppen/‹id›`, jeder Platz und jedes Mitglied auf der Tischseite wieder die Person. Die Kennung aus der Adresse liest `parsePersonId` bzw. `parseGroupId` als `Result` (ADR-025); eine unbekannte oder ungültige Kennung zeigt einen Hinweis statt eines Fehlers. Die Lesehooks `usePerson` und `useGroup` liefern `null` für „nicht vorhanden“. Catan-Farben erscheinen nur im Editor. Aussehen und Maße legt `docs/design/i1e-persons-tables-final-preview.html` fest; dort ist auch zu sehen, wo Bearbeiten (I1-F), Ergebnisse und Statistik (I3) sowie Archivieren (I5) andocken. Die Personenkarten selbst (Format seit 0.76 wie alle Kartenlisten, siehe „Kartenraster“) folgen seit 0.43 dem Aufbau K3 aus `docs/design/i1e-person-cards-final-preview.html`: großer Buchstabe und Name in der Mitte, Farbpunkte und Tische unten, Größen wachsen über Container-Einheiten (`cqi`, Listeneintrag als Größen-Container) mit der Karte, damit sie auch auf dem iPad gefüllt ist; jede Karte reserviert Punktezeile und zwei Zeilen für Tische, sodass Buchstaben und Namen einer Reihe fluchten. *(neu in 0.13, ergänzt in 0.43)*
- **Partien einer Person (I3-E2, US-VW-09, FA-VW-08, E-61, Referenz `docs/design/i3e2-person-page-final-preview.html`):** Die Personenseite hat die Reiter „Tische | Ergebnisse“, der Reiter steht als `?reiter=ergebnisse` in der Adresse. Aufbau wie die Tischseite: Die Seitenspalte (Karte, Zahlen, „Umbenennen“) gehört zu „Tische“, auf dem Handy stehen die Reiter oben, ab 1000 px bleibt die Seitenspalte links; beide Seiten teilen `TabbedPage.module.css`. Jede Tischzeile nennt rechts Rang und Siege der Person (`tableStanding`): `defaultStatisticsOf` in `ui/views/statistics/statsView.ts` rechnet die Statistik des Tisches so, wie ihre Seite sie ohne Filter zeigt, und dient auch den Tischkarten der Karte „Statistik“, damit Rang, Podest und Tischkarte nie auseinanderlaufen; `rankPersons` nach Siegen liefert den Rang. „Ergebnisse“ filtert `useAllMatches` auf die Tische der Person (`matchesOfPerson`) und zeichnet sie mit `ResultDays` wie „Letzte Partien“; `outcomeOf` setzt ihr Ergebnis vor die Zeile (`outcomeText`: „Sieg“, „Unentschieden“, sonst der Platz aus `placesOf`). Die Lupe sucht wie in „Letzte Partien“ (`findMatches`) und steht nur im Reiter „Ergebnisse“. Werte über mehrere Tische werden nicht zusammengerechnet (FA-ST-01). *(neu in 0.54)*
- **Bearbeiten (US-VW-06, US-VW-02, US-VW-07, FA-VW-01, FA-VW-02, FA-VW-04):** Auf Personen-, Tisch- und Spielseite sitzen die Aktionen unter den Angaben, seit I5-B als Text mit Symbol in der Akzentfarbe statt als Pillen, damit sie nicht wie eine weitere Angabe wirken („✎ Umbenennen“ bzw. „✎ Bearbeiten“ und „Archivieren“, darunter rot „… löschen“; Design I5-B Q1, siehe unten). Die Ergebnisseite nutzt denselben Block (`ManageActions`) mit „✎ Bearbeiten“ und „Ergebnis löschen“, ohne „Archivieren“. Person und eigenes Spiel werden an Ort und Stelle umbenannt: Feld und „Abbrechen | Speichern“ ersetzen das Profil neben der Karte, Meldungen erscheinen darunter. Personen-, Tisch- und Spielnamen sind app-weit eindeutig, archivierte eingeschlossen (FA-PG-09, E-31). Die Oberfläche prüft schon beim Tippen, beim Anlegen wie beim Bearbeiten: Ein leerer oder vergebener Name zeigt sofort einen Fehler und sperrt „Speichern“; der Dienst prüft in der Transaktion noch einmal (`name-duplicate`). Eigene Spiele haben eine Seite `#/verwaltung/spiele/‹id›` mit den Tischen, die nur dieses Spiel spielen; Catan hat keine (Lesehook `useCustomGame`, Kennung über `parseGameId`). „Bearbeiten“ am Tisch öffnet unter `#/verwaltung/gruppen/‹id›/bearbeiten` denselben Editor wie „Neuer Tisch“, ohne Bank, weil die Mitglieder fest sind; die eigene Adresse lässt die Zurück-Taste unter Android den Editor schließen. Ungespeicherte Änderungen fragen beim Verlassen „Änderungen verwerfen?“ (`UnsavedChangesGuard` mit `useBlocker`); „Abbrechen“ verwirft ohne Rückfrage. Der Router kann nur Navigationen aufhalten, die er selbst angelegt hat; nach einer von Hand eingetippten Adresse führt Zurück ohne Rückfrage weiter. Der Knopf zum Anlegen und Speichern steht im Tisch-Editor auf allen Geräten am Ende der Angaben; auf dem Handy ist er nicht mehr am unteren Rand angeheftet, damit man beim Herunterscrollen an allen Optionen vorbeikommt (Product Owner 12.11.2026). Aussehen legt `docs/design/i1f-edit-final-preview.html` fest. *(neu in 0.14)*
- **Archivieren und Löschen (I5-B, US-VW-01, US-VW-03, US-VW-04, FA-VW-01 bis FA-VW-05):** `ManageActions` (`ui/views/management/ArchiveControls.tsx`) zeigt „Bearbeiten“ bzw. „Umbenennen“ und „Archivieren“, darunter rot „Person löschen“, „Tisch löschen“ oder „Spiel löschen“; auf einer archivierten Seite entfällt „Archivieren“, Bearbeiten bleibt, damit man etwa den Namen freimachen kann. Den Ablauf liefert `useArchiveFlow` (`ArchiveFlow.tsx`), die Texte der Fragen `archiveModel.ts` aus denselben Funktionen in `core/model` wie der Dienst. Archivieren fragt mit `MatchDialog` und nennt, was bleibt (D1); Löschen nennt zuerst, was mit verloren geht, fett in der Farbe für Verlust wie „Geht verloren“ im Blatt eines Sicherungspunkts („Auch 6 Partien gehen verloren“, `loss` in `MatchDialog`), dann „Personen bleiben“ und „Zurückholbar über Sicherungspunkt „Vor Löschen““ (W1, T2); der Knopf heißt kurz „Tisch löschen“, damit er auch auf schmalen Handys einzeilig bleibt. Geht Löschen nicht, nennt der Dialog die Gründe mit antippbaren Tischen und bietet „Stattdessen archivieren“ an, das ohne zweite Frage archiviert. Eine Sperre durch Partie oder Notizblock zeigt der Dialog mit „Beenden“ wie beim Wiederherstellen (`RestoreLock`). Nach Archivieren und Wiederbeleben bleibt man auf der Seite, die Meldung bietet „Rückgängig“; nach dem Löschen geht es zur vorherigen Seite (sonst zur Liste), und die Meldung bietet „Wiederherstellen“, das das Blatt dieses Sicherungspunkts öffnet (`RestoreAfterDelete`, Entscheidung V des Product Owners statt eines eigenen Rückgängig). Während die Seite verlassen wird, zeigt sie nicht kurz „gibt es nicht“. Eine archivierte Seite zeigt unter den Reitern, beim Spiel unter dem Kopf, den Streifen „Archiviert“ mit „Wiederbeleben“ (S1, Symbol Aktenschrank `ArchiveIcon`; die Kiste bleibt bei „Daten“); die Reiter stehen so auf jeder Seite gleich hoch. Ein Tisch, dessen Spiel archiviert ist, zeigt statt „+“ einen Hinweis mit „Ansehen“. Ein Datum im Streifen entfällt, weil die Datensätze keinen Zeitpunkt des Archivierens speichern. *(neu in 0.82)*
- **Archiviertes in Listen (I5-B, Design C und K6):** Personen, Tische und Spiele der Verwaltung, die Tischwahl der Statistik sowie die Tische einer Person und die Tische eines Spiels zeigen oben nur Aktive; Archivierte liegen zugeklappt am Ende unter „Archiviert · n“ (`ArchiveFold`) und erscheinen aufgeklappt blasser. Eine Suche klappt den Abschnitt auf, damit sie auch Archivierte findet. Die Zahlen auf den Karten der Verwaltung zählen nur Aktive. Ist ein Name an einen Archivierten vergeben, nennt der Fehler beim Tippen das mit „Ansehen“ (N1). Einen eigenen Bereich „Archiv“ gibt es nicht (Spezifikation 0.44, US-VW-03 AK-1). Ausnahme sind die Mitglieder unter „Am Tisch“: Sie stehen immer alle in ihrer Sitzordnung, auch archivierte, weil die Mitglieder fest sind (E-12) und eine archivierte Person an ihren Tischen weiterspielt (US-VW-01 AK-4; Product Owner bei der Abnahme). *(neu in 0.82)*
- **Zurück:** Unterseiten haben links neben dem Titel einen Zurück-Knopf. Er führt wie die Zurück-Taste unter Android zur vorherigen Seite (`navigate(-1)`); wurde die Seite direkt aufgerufen, zur Verwaltung. Jede neue Seite beginnt oben, denn der Ansichtsbereich des Rahmens scrollt für alle Seiten gemeinsam; Zurück führt an die Stelle, an der man die Seite verlassen hat, auch wenn ihr Inhalt noch lädt. Ein Wechsel von Reiter oder Filter auf derselben Seite behält die Stelle (`usePageScroll`, Product Owner 27.11.2026).
- **Fehlerbildschirm (K-5, ADR-025):** Ein unerwarteter Fehler beim Zeichnen einer Ansicht, im Rahmen oder beim Nachladen einer Ansicht (etwa wenn nach einem Update die alten Dateien fehlen) landet in der Fehleransicht des Rahmens (`errorElement` in `src/main.tsx`, `RouteErrorScreen`). Sie ersetzt den ganzen Rahmen samt Kartenhand, weil der Rahmen selbst kaputt sein kann: eine Karte in der Mitte mit Warnzeichen, Überschrift (╯°□°)╯︵ ┻━┻ (vorgelesen „Etwas ist schiefgelaufen“), „Neu laden“ (aktuelle Adresse), „Zum Start“ (lädt die App unter `#/` neu, damit kein kaputter Zustand bleibt) und aufklappbaren Details mit „Details kopieren“ (Fehlertext, Adresse, Version, Gerät; nur in die Zwischenablage). Denselben Bildschirm zeigen die globalen Fehlerhandler und ein Fehler beim Öffnen der Datenbank. Referenz `docs/design/k5-error-screen-final-preview.html`.
- **Smartphone im Querformat (NFA-PL-04, E-29):** Ein Fenster im Querformat, das niedriger als 500 px ist, gilt als Smartphone; der Rahmen zeigt dann per Media Query nur den Hinweis, das Gerät zu drehen. Das wirkt auf Android und iOS gleich; eine Sperre im Manifest entfällt, weil iOS sie nicht kennt und sie unter Android auch Tablets sperren würde.
- **Kartenhand:** Die Bereiche stehen als Liste in `AppLayout`; ein weiterer Bereich ist ein Eintrag. `HandNavigation` zeigt sie, Drehung, Größe und Lage berechnet `cardHand.ts` (ab sechs Karten kleiner). *(geändert in 0.16)* Unter 360 px Breite sind die Karten immer kleiner (`useIsNarrowScreen`). Seit I6-B hat die Hand fünf Karten: Start, Verwaltung, Statistik, Daten und Einstellungen. Ausgefahren ist jede Karte 6° gegen die nächste gedreht (früher 9°, schmal 6°; ein Kompromiss zwischen dem alten Fächer und der eingeklappten Hand mit 3°). Auf jedem Gerät liegen die Karten dabei auf einem sanften Bogen: Jede sinkt um 450 · (1 − cos Winkel) px tiefer, die mittlere liegt 10 px tief. Vorher lagen alle gleich tief (16 px), und die inneren Ecken der äußeren ragten gut 4 px über die mittlere. Der Bogen ändert nur die Tiefe der Karten, nie ihre Größe oder den Platz von Symbol und Name *(K-55, ergänzt in 0.100)*. Kleine Karten sind die normalen in kleiner: 70 × 85 statt 86 × 104 px (`COMPACT_CARD_HEIGHT`, Klasse `compactCards` in `AppLayout` setzt `--card-height`), Symbol und Name im selben Verhältnis verkleinert (`contentScale`) und wie auf jeder Karte mittig, nie zum Bildrand hin verschoben; sie sinken anteilig weniger tief in den Rahmen, eingeklappt zeigen sie wie alle 25 und 30 px. Sie behalten die Form des Fächers; die äußeren Karten dürfen über den Bildschirmrand ragen, solange ihr Symbol zu sehen ist, auch wenn ihr Name dann abgeschnitten ist. Im ausgefahrenen Fächer steht die aktive Karte 6 px höher, so weit wie eine Karte unter dem Mauszeiger *(ergänzt in 0.92, geändert in 0.100: vor I6-B waren es 12 px, seit I6-B lag sie so tief wie die anderen)*. Eingeklappt (K-3) zeigt die Hand von ihr mehr.
- **„Ich hasse Catan!“ in der Oberfläche (I6-B, E-106):** Die Ansichten lesen die Einstellung über `useHidesCatan` und warten, bis sie geladen ist. Wo etwas Neues beginnt, fehlt Catan: Spielliste, Spieleverwaltung samt Zahl der Karte „Spiele“, Tisch-Editor (neuer Tisch mit „Catan ausschließen“ fest an, „Nur Catan“ gesperrt, keine Catan-Farben; gespeicherte Tische behalten Bindung und Farben). Tische „Nur Catan“ sind in der Liste ausgegraut, ihre Seite hat kein „+“. Spielliste, Spieleverwaltung und Tischseite nennen den Grund mit `SettingHint` („Catan ausgeblendet · Einstellungen“), dessen Verweis den Schalter aufleuchten lässt. Alte Adressen führen zurück statt zu einem Fehler: die Schritte einer Catan-Partie zur Spielliste (`PreparationLayout`), ein neues Catan-Ergebnis zur Spielliste (`ResultTableView`), ein neues Ergebnis an einem Tisch „Nur Catan“ zu seiner Seite. Statistik, Ergebnisse, Personenseite und Teilexport zeigen Catan weiter. *(ergänzt in 0.64)* Seit K-22 bewegen sich je Karte nur zwei Motion-Werte: wie weit sie eingefahren ist (`fold`) und wie weit sie die aktive Karte ist (`active`), beide mit der Feder der Hand. Drehung und Lage der Karte (`cardPoseAt`) sowie Lage und Größe ihres Symbols (`iconPoseAt`) werden in jedem Bild aus diesen beiden Werten berechnet (`useTransform`); vorher liefen Karte und Symbol mit eigenen Federn und konnten auf langsamen Handys auseinanderlaufen, sodass Symbole über ihren Karten standen. Das Anheben beim Drücken ist ein dritter Wert. *(ergänzt in 0.50)*
- **Kartenraster (K-41, K-34):** Alle Kartenlisten haben ein Format: Tische und Personen der Verwaltung, die Spiele unter „Spiele“, in der Spielliste der Partie und in der Spielwahl des Notizblocks sowie die Tischwahl der Partie und des Ergebnisses. `CardGrid` (`ui/components`) legt das Raster fest, `CardItem` den Platz einer Karte und `cardParts` die gemeinsamen Teile: Rahmen, „Neu“-Karte, Zahlen in den Ecken, Name, Zeile mit „…“. Jede Karte hat das Format 5 : 7,4 der Entwicklungskarte von Catan; ihre Größe hängt nur von der Spaltenzahl ab, nie von einem Namen (`overflow: hidden` als Sicherung, der Grenzfall-Test prüft, dass nichts abgeschnitten wird). Zwei Größen: `large` für Spiele und Tische mit 2 Spalten, ab 36 rem Breite der Liste 4 und ab 60 rem 6; `small` für Personen, von denen es immer mehr gibt, mit 3, 5 und 7 Spalten. Die Spalten richten sich nach der Breite der Liste (Container-Abfrage), nicht nach dem Bildschirm. Namen haben höchstens zwei Zeilen und immer zwei Zeilen Platz, damit Bild, Name und Zusatzzeilen aller Karten einer Reihe fluchten; Zusatzzeilen („Alle Spiele · 12“, „Nur ‹Spiel› · 3“, Suchtreffer, „zuletzt …“, Wertung) haben eine Zeile mit „…“. Tisch- und Spielkarten zeigen in den Ecken die Zahl der Partien (`useMatchesByGroup` bzw. gespielte Spiele), darunter der Hinweis „Zahl in der Ecke: Partien“; die Tischwahl nicht, dort steht oben links „nur ‹Spiel›“. Wörter brechen an Leerzeichen, ein Wort länger als die Karte an beliebiger Stelle; keine automatische Silbentrennung, weil sie Wörter trennt, die in die nächste Zeile passen. Schriften, Anfangsbuchstaben und Tischbilder messen in `cqi` der Karte (der Listenplatz ist ein Größen-Container) und wachsen mit ihr; `MiniTable` nimmt dafür auch eine CSS-Länge als Durchmesser. Der volle Name steht auf der Seite des Tisches, der Person oder des Spiels und in der Beschriftung für Bildschirmleser. Die Karte oben auf diesen Seiten, die Karten von Start und Verwaltung und die Karten des Imports gehören nicht zum Raster. *(neu in 0.76)* Die Höhe einer Reihe rechnet das Raster aus der Spaltenzahl aus (`grid-auto-rows` mit `cqi`), statt sie den Karten zu überlassen: Safari behielt nach dem Drehen des iPads die Höhe der alten Spaltenzahl, unter der ersten Reihe blieb eine Lücke *(K-43)*.
- **Zeichen einer Person (K-43):** In Münzen, Sitzen und Farbfeldern steht der erste Buchstabe des Namens. Ihn zeichnet überall `Initial` (`ui/components`); Form, Größe und Farbe gibt das Element darum. `firstLetter` nimmt das erste Zeichen, wie ein Mensch es sieht (`Intl.Segmenter`), auch für eigene Spiele: Ein Emoji bleibt ganz, `charAt(0)` würde es zerschneiden. Die Zeile des Buchstabens ist auf Großbuchstabenhöhe und Grundlinie zugeschnitten (`text-box: trim-both cap alphabetic`), damit seine Mitte die Mitte der Form ist; sonst hängt die Lage von der Systemschrift ab, mit Segoe UI unter Windows bis 1,75 px zu tief. Browser ohne `text-box` zeigen ihn wie vorher. Ausnahme sind die kleinen Münzen in gekürzten Texten des Imports: Sie sind Bilder (SVG), weil Safari den Buchstaben sonst als Zeile zählt (I4-F). `personSigns.spec.ts` misst die Lage auf den Seiten mit Zeichen. Die 20 px großen Münzen (Verlauf der Statistik, Eingabeleiste des Notizblocks) haben 8,5 px Schrift: Großbuchstaben sind damit 6 px hoch, darüber und darunter bleiben je 7 px. Mit 8 px rundeten die Browser das Zeichen bis 0,5 px aus der Mitte, Chrome nach unten, Safari nach oben.
- **Reihenfolge von Namen (K-43):** Alle Listen nach Namen nutzen `sortByName` bzw. `compareNames` (`core/model`), nie ein eigenes `localeCompare`. Es zählt der erste Buchstabe oder die erste Ziffer: „🦊 Fuchs“ steht bei F (Wunsch des Product Owners 27.12.2026). Namen nur aus Emojis stehen vorn; unterscheiden sich zwei Namen nur im Emoji, bleibt ihre Reihenfolge fest.
- **Schmale Bildschirme (K-22):** Die Seite (`Page`) und Raster mit Inhalten beliebiger Breite haben eine Spalte `minmax(0, 1fr)`, damit eine lange Reihe (etwa die wischbare Bank) oder ein langer Name sie nicht verbreitert; Seitentitel brechen auch ohne Leerzeichen um (`overflow-wrap: anywhere`, Silbentrennung), Namen auf den Knöpfen der Bank werden gekürzt. Geprüft mit dem Grenzfall-Test (Richtlinien 8.3). Die Rangfolge im Ergebnisformular („Sieger oder Rangfolge“, `PlaceRows`) bleibt wie in I3-B; passen Name (mindestens 4em) und alle Plätze nicht in die Zeile, wischt der ganze Kasten seitlich, alle Zeilen gemeinsam (ein Scrollbereich `overflow-x: auto`, Zeilen `width: max-content`, der Name trägt mit `contain: inline-size` nichts zur Breite bei, damit die Plätze in Spalten stehen). Links bleibt nur der Kreis der Person stehen (`position: sticky`); ein weicher Rand rechts zeigt, dass es weitergeht, ein Schatten am Kreis, dass gewischt ist (Product Owner 29.11.2026, Referenz `docs/design/k22-ranking-final-preview.html`). *(neu in 0.50)*
- **Eingefahrene Kartenhand (K-3):** Nur auf dem Handy, also unter 600 px Breite (`useIsPhone`; kleine Tablets wie iPad mini oder Galaxy Tab im Hochformat liegen darüber, anders als bei der Grenze 48rem von `useIsWideScreen`), wird die Hand eingefahren; auf Tablet und PC ist genug Platz, dort bleibt sie überall aufgefächert (Entscheidung des Product Owners). Auf dem Handy ist sie nur auf dem Start aufgefächert. Auf allen anderen Seiten, auch in der Verwaltung, fährt sie in einen flachen Bogen ein (3° je Karte): Die aktive Karte zeigt 30 px, die übrigen 25 px, jeweils nur ihr Symbol; die Ansicht hält unten nur noch 46 px statt 104 px frei, der Verlauf ist 32 px lang. Ein Tipp auf eine Karte führt direkt in ihren Bereich; jede Karte hat über ein Pseudo-Element eine Tippfläche von mindestens 44 px Höhe und der Breite ihres Platzes. Jede Karte hat **ein** Symbol: Beim Ein- und Ausfahren gleitet es mit der Karte an seinen Platz und schrumpft von 22 auf 16 px (oben in der Mitte des sichtbaren Teils, `iconPoseAt` in `cardHand.ts`), statt dass ein großes und ein kleines Symbol an verschiedenen Stellen ineinander blenden; nur der Name blendet aus und beim Ausfahren etwas später wieder ein. Karten und Symbol folgen einer weichen Feder ohne Nachschwingen (Steifigkeit 200, Dämpfung 26, etwa 0,4 s; vorher 420/32), auch auf Tablet und PC (K-20 F2). Langes Drücken (450 ms) fächert die Hand mit Namen über einem abgedunkelten Hintergrund auf; ein Tipp auf den Hintergrund, Escape oder ein Seitenwechsel faltet sie wieder. Der Zustand „aufgefächert“ gilt nur für die Adresse, auf der er entstand, deshalb braucht der Seitenwechsel keinen Effekt. Das Browsermenü beim langen Drücken auf einen Link unterdrücken `onContextMenu` (Android) und `-webkit-touch-callout` (iOS). Die Karten heißen für Bildschirmleser weiter wie ihr Bereich. Weil die eingefahrenen Karten unter den Rahmen ragen, schneidet `.layout` mit `overflow: clip` statt `hidden`: Sonst scrollte der Browser den Rahmen, um eine fokussierte Karte zu zeigen, und die Kopfzeile verrutschte. Ob die Hand auch in der Verwaltung groß bleiben oder überall klein sein soll, ist als Einstellung erwogen und für I6 offen (Umsetzungsplan, Kapitel 7). Aussehen und Maße legt `docs/design/k3-card-hand-final-preview.html` fest, die Bewegung `docs/design/k20-start-polish-final-preview.html`; für den Start gilt weiter D-3. *(neu in 0.16, geändert in 0.47)*
- **Höhe und Ränder (I1-D):** Die Höhe des Rahmens kommt aus `html`, `body` und `#root` mit `height: 100%` und `overflow: hidden`, nicht aus `100dvh`: Brave unter Android meldete in der installierten App nach dem Herunterziehen zum Aktualisieren eine größere dynamische Höhe, und die ganze Seite ließ sich verschieben. Herunterziehen zum Aktualisieren entfällt damit (Entscheidung des Product Owners). In der installierten App auf iPhone und iPad sind `html` und `body` `100lvh` hoch, `body` fest positioniert: iPadOS und iOS machen das Dokument bei durchscheinender Statusleiste sonst um deren Höhe kürzer als den Bildschirm, und unten bliebe ein Streifen. Erkannt wird diese App an `navigator.standalone`, das es nur in Safari auf iPhone und iPad gibt; `infra/platform/iosHomeScreenApp.ts` setzt dann beim Start `data-ios-app` an `html`, und nur daran hängt die Regel in `global.css`. Bis K-35 galt sie für jede installierte App (`display-mode: standalone`); in Brave unter Android war `100lvh` nach dem Neuladen aber höher als der Bildschirm, und die Kartenhand sank unter den unteren Rand. Überall außer auf iPhone und iPad nimmt der Rahmen daher die Höhe des Dokuments. *(geändert in 0.65)* Die Kartenhand reicht bis unter den Home-Strich (`env(safe-area-inset-bottom)`), nur der Inhalt der Karten hält Abstand. **Übergang N1:** Die Hand hat keinen eigenen Streifen mehr, sondern liegt über dem unteren Rand der Ansicht; die Ansicht reicht bis zum Rand, hält mit einem Innenabstand in Höhe der Hand Ansichten mit voller Höhe (Start, Brett) über ihr und lässt lange Ansichten so weit scrollen, dass der letzte Eintrag über den Karten steht. Unterhalb der Oberkante der Hand läuft ihr Hintergrund auf 48 px von durchsichtig in `--color-surface` über, sodass der Inhalt sanft verschwindet statt hart abgeschnitten zu werden. Bewusst ein Verlauf und keine Maske auf der Ansicht: Eine Maske machte die Ansicht zu einem eigenen Stapelkontext, und Overlays wie der Tisch-Editor lägen unter der Hand. Weil die Hand in der Grundfarbe endet, geht sie nahtlos in die Fläche über, die Android hinter der Gestenleiste selbst in dieser Farbe malt. Im Design „Glas“ verdeckt der Verlauf den Farbschein am unteren Rand; das ist hingenommen. Das ersetzt den Streifen aus D-3; maßgeblich ist `docs/design/i1d-board-final-preview.html`. *(neu in 0.15)*
- **Statusleiste unter iOS und iPadOS (K-24):** Seit iOS und iPadOS 26 legt das System in einer installierten Web-App mit durchscheinender Statusleiste (`black-translucent`) eine Unschärfe über die Statusleiste und den oberen Rand der App, was immer die Seite dort zeichnet; auf dem iPad deutlich. Die App verlangt deshalb die Statusleiste `default`. Dann färbt das System die Statusleiste nach einem festen Element am oberen Rand und lässt die Unschärfe weg. WebKit sucht es 4 px unter der Mitte des oberen Rands; es muss höher als 10 px, fast so breit wie der Bildschirm, nicht von Inhalt verdeckt und mit deckender Hintergrundfarbe sein (Untersuchung des WebKit-Quellcodes, `github.com/rexdotsh/ios-pwa-top-blur`; keine Anleitung von Apple). Das leistet ein Streifen in `index.html` (`.statusBarStrip` in `global.css`): 16 px hoch, über die ganze Breite, Hintergrundfarbe `--color-surface`. Er malt nichts (`background-clip: text` ohne Text) und lässt Berührungen durch, sodass Ansichten sichtbar unter ihm scrollen und sich nichts verschiebt; die Statusleiste wird einfarbig in der Grundfarbe statt des Farbscheins darunter (Wahl des Product Owners). Mit `z-index` 9 liegt er über den Ansichten (bis 6) und der Kartenhand, unter Dialogen und Blättern (ab 10), die beim Abdunkeln so selbst die Statusleiste färben. Ein sichtbarer Streifen kam nicht in Frage, weil er beim Scrollen vor dem Inhalt lag; ein Streifen bei `black-translucent` half auf dem iPad nicht (Testseiten am iPad, 30.11.2026). iOS merkt sich die Art der Statusleiste bei der Installation: Wer die App schon installiert hat, fügt sie unter iOS und iPadOS einmal neu zum Home-Bildschirm hinzu; Android und Windows lesen die Angabe nicht. Ende-zu-Ende-Test `statusBar.spec.ts`. *(neu in 0.52)*
- **Partie (I2-C, US-AB-01, US-AB-02, US-AB-04):** Die Vorbereitung liegt unter der Layout-Route `#/partie/neu` mit der Spielwahl (Index), `tisch`, `optionen` und `farben`; die Generierung unter `#/partie`, die Übersicht unter `#/partie/uebersicht`. Die Layout-Route führt während einer Partie zu `#/partie`, auch wenn die Zurück-Taste dort landet; Optionen und Farben ohne gewählten Tisch (etwa nach einem Neuladen) führen zur Tischwahl. `#/partie` führt ohne Sitzung zum Start und bei einer laufenden Partie zur Übersicht. Die Ansichten der Partie lädt `src/main.tsx` bei Bedarf als `lazy`-Routen von React Router (über `ui/views/match/matchViews.ts`), weil die Illustrationen der Rohstoffkarten groß sind. Der Code lädt während der Navigation, die bisherige Ansicht bleibt so lange stehen; `lazy()` mit Suspense zeigte die Ansicht erst nach der Zurückhaltung von 300 ms, die React 19 für Platzhalter einhält (gemessen: erstes Öffnen nach dem Start unter Chromium 383 statt 79 ms). Während der Partie ist in der Kartenhand „Start“ aktiv (`alsoOn: ['/partie']`). Die Tischwahl zeigt die aktiven Tische, die Catan spielen können, alphabetisch wie unter „Tische“; ein Tipp führt weiter, **Gedrückt halten** (500 ms, bis 10 px Bewegung, `ui/components/useLongPress.ts`) zeigt alle Personen, der Klick danach entfällt. Ein neues Muster der App, sonst nur an der Kartenhand. Die Übersicht ist in I2-C nur zum Ansehen; Wiederholen aus der Übersicht und der Rückblick („Blättern“) folgen mit I2-D (siehe unten). **Niedrige Tablets im Querformat** (Galaxy Tab, iPad, unter 720 px Höhe der App): Karte des Losschritts und Rohstoffkarten bleiben im Raum zwischen Fortschritt und Knöpfen (eigene Größen-Container mit der Breite der Referenz als Obergrenze, `@property`), die Platzierung zeigt die Reihenfolge im Band statt als Liste, damit die Knöpfe über der Kartenhand stehen. Die Rahmen der Referenz sind höher und bleiben unverändert. Aussehen und Maße legt `docs/design/i2-match-final-preview.html` fest. *(neu in 0.22)*
- **Laufende Partie (I2-D, US-AB-02 bis US-AB-05, US-SR-01 AK-6, US-VW-02 AK-5):** `ui/views/match/matchFlow.ts` leitet aus der gespeicherten Sitzung die Seite ab: den wartenden Schritt oder den nächsten ohne Ergebnis, im Rückblick einen früheren Schritt unter `#/partie?schritt=N` (ersetzt den Verlauf, damit die Zurück-Taste nicht durch alle Schritte führt). Der Kopf hat einen Zurück-Knopf außer auf dem ersten Schritt; der Hinweis „Rückblick“ schwebt unter dem Fortschritt und nimmt nur Platz ein, wenn er etwas verdecken würde (je Seite gemessen, sonst würde er hin- und herspringen). Der Vorwärts-Knopf heißt „Losen“, „Weiter“, „Blättern“, „Alle umdrehen“ oder „Zur Übersicht“. Nach einem Wiederholen bleiben die späteren Schritte erhalten; der Ablauf zeigt eine Ansicht mit mehreren Schritten (Reihenfolge, Platzierung) dann als Ganzes, statt die behaltenen Schritte einzeln nachzuspielen, „Blättern“ geht von Ansicht zu Ansicht, und der Hinweis „Rückblick“ führt „Zur Übersicht“, wenn nichts mehr zu losen ist (`shownRange`, `lookBackTarget`). Die Übersicht wiederholt über antippbare Zeilen und Stücke und führt danach in den Ablauf; ihr Zurück-Knopf führt immer zur letzten Ansicht im Rückblick, auch wenn sie vom Start oder nach einem Neustart geöffnet wurde (Entscheidung des Product Owners 22.11.2026; vorher vom Start zurück zum Start), zum Start geht es über die Kartenhand. „Ergebnis eintragen“ nimmt in den ersten 500 ms nach dem Öffnen keine Tipps an (`useJustOpened`), weil es dort liegt, wo „Zur Übersicht“ den Ablauf beendet; sonst öffnete der zweite Tipp eines Doppeltipps das Ergebnis. Auf dem Start zeigt der Stapel „Partie“ die laufende Partie mit Spiel und Tisch (seit K-37; vorher oben das Band „‹Tisch› spielt gerade · Weiter“). Öffnet sich `#/partie/neu` während einer Partie, fragt die Spielwahl „Zur Partie“ oder „Neu beginnen“ (Q1); die späteren Seiten der Vorbereitung führen zur Partie, wie direkt nach „Generierung starten“. Die Prüfseite `#/brett` und ihr Verweis in der Diagnose sind entfallen; das Brett zeigt die Platzierung. Aussehen und Maße legt `docs/design/i2d-running-match-final-preview.html` fest. *(neu in 0.25)*
- **Rückblick in ganzen Ansichten (I2-H, US-AB-04 AK-3, AK-4):** „Zurück“ und „Blättern“ gehen von Ansicht zu Ansicht, nicht mehr Schritt für Schritt: Ein Losschritt und die Startrohstoffe einer Person sind je eine Ansicht, die Reihenfolge und die Platzierung je eine ganze. `shownRange` liefert für jeden Schritt seine Ansicht (eine fehlende Stelle trennt sie), `pageAt`, `previousPage` und `nextPage` führen auf deren ersten Schritt oder auf die aktuelle Seite, wenn die Ansicht zu ihr gehört; der Fortschritt zählt bis zum letzten gezeigten Schritt (`progressIndex`); auf einer Seite ohne Ergebnis zählen Balken und Aufschrift den anstehenden Schritt schon mit („Losen 1/3“, sobald die Seite erscheint, Product Owner 12.11.2026). Nur der gerade geloste Stein wird eingeblendet; „Wiederholen“ auf einer ganzen Ansicht wiederholt ihren letzten Schritt, jeden anderen Stein erreicht man auf dem Brett. Der Hinweis „Rückblick“ und der Kartentisch messen vor dem Zeichnen (`useLayoutEffect`), der Hinweis misst nach, wenn Teile später erscheinen (MutationObserver, nur hinzugefügte Teile). Die Übersicht erhält aus jedem Weg des Ablaufs die Herkunft, damit ihr Zurück-Knopf wieder in den Ablauf führt. Abweichend von den Referenzen aus I2-D und I2-H, die den Rückblick Schritt für Schritt zeigen (Entscheidung des Product Owners 10.11.2026). *(neu in 0.27)*
- **Spielliste und Ergebnis (I3-B, US-SP-01, US-SP-02, US-SP-03, US-ER-01, US-ER-02, US-ER-06, US-AB-06, US-AB-07):** `#/partie/neu` zeigt ohne Partie die Spielliste: alle aktiven Spiele als gemeinsames Raster (Kartenraster, siehe unten), sortiert nach „zuletzt gespielt“ oder „A–Z“ über einen runden Knopf im Kopf, dessen Symbol die aktuelle Sortierung zeigt. Eine Lupe daneben öffnet eine Suche nach dem Namen wie bei Personen und Tischen (`findByName`), ebenso unter „Spiele“ (Product Owner 20.11.2026). Catan erscheint als Entwicklungskarte (`DevCard`), eigene Spiele als Spielkarte mit Anfangsbuchstaben und Partien in den Ecken; dieselben Karten zeigt `#/verwaltung/spiele`. Kleine Entwicklungskarten sind die maßstäblich verkleinerte große: Die Karte ist ein Größen-Container, ihre Teile messen in `cqi` der Karte, Rundung in Prozent, der helle Innenring auf einem Pseudo-Element (Maße der Karte selbst in `cqi` bezögen sich auf den umgebenden Container). Ein eigenes Spiel führt zur Tischwahl `#/ergebnis/neu/‹spiel›` und weiter zum Formular `#/ergebnis/neu/‹spiel›/‹tisch›`; passt nur ein Tisch, entfällt die Tischwahl; passt keiner, sagt die Tischwahl, was fehlt. Catan fragt über der abgedunkelten Spielliste mit zwei aufgefächerten Karten „Neue Partie“ oder „Ergebnis eintragen“. Aus der Übersicht der laufenden Partie öffnet „Ergebnis eintragen“ das vorbelegte Formular `#/partie/ergebnis` (`draftFromSession`). Nach dem Speichern führt die App zum Start; die Meldung schwebt als Karte über der Seite und verdeckt das Band einer Partie, statt etwas zu verschieben; sie verschwindet nach der Lesezeit von selbst (mindestens 5 s, länger bei langen Namen). Seit I3-C ist sie ein Knopf mit Pfeil und öffnet das Ergebnis in der Liste seines Tischs (siehe unten). *(geändert in 0.45)* Personen, Tische und Spiele haben oben rechts neben der Lupe ein Plus für „Neu“, das dasselbe öffnet wie die gestrichelte Karte; die Karte „Neue Person“ klappt das Namensfeld wie das Plus auf und zu (Product Owner 20.11.2026). Die Uhr der Partie steht unten rechts neben „Partie beenden ohne Ergebnis“, darunter ganz unten „Ergebnis eintragen“; die Zeile bricht nie um, auch nicht bei zwei- oder dreistelligen Stunden: auf Handys unter 420 px Breite ist die Uhr etwas enger (Ziffern 1rem, kleinerer Knopf), unter 384 px auch der Knopf daneben (Schrift 0,8rem); reicht das nicht (320 px), steht dessen Text ausgewogen in zwei Zeilen (Product Owner 23.11.2026); auf breiten Bildschirmen im Querformat stehen alle drei in einer Zeile, damit das durch die Höhe begrenzte Brett fast so groß bleibt wie vorher (statt T4 über dem Brett; Product Owner 20.11.2026). Die Uhr zeigt Stunden und Minuten, die Sekunden klein. Antippen öffnet ein Blatt von unten mit dem Verlauf (Beginn, gespielte Strecken, Pausen, jetzt), höchstens drei Viertel des Bildschirms hoch: Kopf und „Fertig“ bleiben stehen, nur der Verlauf scrollt; nach oben gezogen (Griff oder Kopf) wächst es auf 94 %, nach unten gezogen kehrt es erst auf drei Viertel zurück und schließt beim nächsten Mal (Product Owner 21.11.2026). Das Blatt ist ein eigener Eintrag im Verlauf des Routers (`location.state`), damit die Zurück-Geste das Blatt schließt. Änderungen sind ein Entwurf: „Fertig“ speichert, jedes andere Schließen fragt über `useBlocker`; Anhalten und Fortsetzen speichern sofort und werden in den Entwurf übernommen. Nach unten ziehen folgt dem Finger über einen Motion-Wert und federt mit `animate` zurück. Aussehen: `docs/design/i3b-clock-final-preview.html`. „Neues Spiel“ und „Bearbeiten“ sind eigene Seiten `#/verwaltung/spiele/neu` und `#/verwaltung/spiele/‹id›/bearbeiten` mit Name und „Punkte“ und ersetzen das Formular auf der Spieleseite aus I1-F. Aussehen und Maße legt `docs/design/i3b-result-entry-final-preview.html` fest. *(neu in 0.41)*
- **Ergebnisse am Tisch (I3-C, US-ER-01 AK-1, US-ER-04, US-ER-05, US-ER-02 AK-5, US-ER-06 AK-5, US-ER-03 AK-2):** Die Tischseite `#/verwaltung/gruppen/‹id›` hat direkt unter dem Kopf die Reiter „Am Tisch | Ergebnisse | Statistik“; der gewählte steht in der Adresse (`?reiter=ergebnisse`, `?reiter=statistik`, ohne Angabe „Am Tisch“), Wechseln ersetzt den Eintrag im Verlauf, damit die Zurück-Taste aus einem Ergebnis in denselben Reiter führt. Der große Tisch mit Angaben und „Bearbeiten“ gehört auf dem Handy und Tablet zu „Am Tisch“; ab 1000 px steht er wie bisher links, Reiter und Inhalt rechts (Raster-Bereiche, auf schmalen Bildschirmen eine Spalte, in der der Tisch im Quelltext vor den Reitern steht und per `order` darunter rückt). Rechts im Kopf führt ein runder Plus-Knopf in jedem Reiter zu `#/verwaltung/gruppen/‹id›/ergebnis`: die Spielwahl aus I3-B (`GameChoiceView`) mit festem Tisch, nur seinen Spielen, ohne Suche und ohne Catan-Frage; passt nur ein Spiel, öffnet sie gleich das Formular. Das Formular trägt dann `?von=tisch` und führt nach dem Speichern zurück auf die Tischseite in den Reiter „Ergebnisse“; aus der Spielliste und der laufenden Partie führt es wie bisher zum Start, dessen Meldungskarte zum Ergebnis führt. Das gespeicherte Ergebnis reicht die Navigation als `location.state.highlight` weiter: Die Liste holt die Zeile ins Bild und lässt sie einmal golden aufleuchten (Motion, 2,2 s), danach ersetzt sie den Zustand, damit es beim Zurückkehren nicht erneut aufleuchtet. Die Liste (`GroupResults`) gruppiert die Ergebnisse nach Tagen, neueste zuerst (`useMatchesOfGroup` rückwärts, `daysNewestFirst`), mit Spielsymbol (`GameSymbol`: Catan-Landschaft oder Anfangsbuchstabe im Kreis), Uhrzeit und den Münzen der Sieger mit Pokal. Ein Ergebnis öffnet `#/verwaltung/gruppen/‹id›/ergebnisse/‹ergebnis›` (`ResultDetailView`): Kopf mit Spielsymbol, Spiel und Tag; Plätze aus Punkten (`placesOf`) oder von Hand, Platz 2 und 3 in Silber und Bronze (`podiumClass`, auch im Formular), bei Catan Münzen mit Farbname, Spielversion, Modus und Dauer; Notizen; „eingetragen“ und „geändert“. „Bearbeiten“ öffnet `…/bearbeiten` (`ResultEditView`, Startwerte über `draftOf`, `entriesOf`); Speichern fragt nur bei einer Änderung (`isSameInput`) „Ergebnis ändern?“ und führt zurück. „Ergebnis löschen“ fragt immer und führt zurück zur Liste. Die Reiter sind eine gemeinsame Komponente (`ui/components/Tabs`) mit `tablist`, `tab`, `tabpanel`, `aria-controls` und den Pfeiltasten, Pos1 und Ende; dieselbe zeigt „Brett | Ergebnisse“ in der Übersicht der laufenden Partie (C-G-10). Aussehen und Maße legt `docs/design/i3c-result-list-final-preview.html` fest. *(neu in 0.45)*
- **Statistik (I3-D, US-ST-01 bis US-ST-06, Referenz `docs/design/i3d-statistics-final-preview.html`):** Die Kartenhand hat als dritte Karte „Statistik“ (`#/statistik`, `StatsTablesView`): je Tisch eine Karte mit Partien, letztem Spieltag, Spitzenreiter und den ersten drei auf einem kleinen Podest, genau wie das Podest der Seite nach Siegen (bei vollständigem Gleichstand „Gleichstand“); zuletzt gespielte Tische zuerst, Tische ohne Partien gedämpft am Ende, archivierte nur mit Partien. Die Partien aller Tische liest der Lesehook `useMatchesByGroup` in einem Zug. Eine Karte öffnet `#/statistik/‹tisch›`: die Tischseite (`GroupView isStatistics`) mit dem Reiter „Statistik“ als Startreiter und Zurück zur Tischwahl; über die Verwaltung bleibt es `?reiter=statistik`. Der Reiter (`ui/views/statistics/GroupStatistics`) zeigt eine Filterleiste, die mit dem Kopf der Seite kommt und geht (Spiel nur bei mehr als einem gespielten, Zeitraum, Spielversion nur bei mehr als einer), das Podest nach dem gewählten Kriterium mit Partien, erstem Tag und Ø Dauer, die aktuelle Serie ab zwei Siegen als eigene schmale Karte, die die Person aufklappt, die Rangliste mit Form, Balken und aufklappbaren Kennzahlen je Person, Rekorde als waagerecht scrollende Leiste (ein Rekord aus einer Partie öffnet das Ergebnis; Serie und Durststrecke zeigen ihre Partien, `RunRecord.matchIds`, in einem Blatt `RecordMatchesSheet` mit derselben Liste wie der Reiter „Ergebnisse“, `ResultDays`), die Plätze mit „Letzter“ als dunkelrotem Abschnitt rechts (jeder Abschnitt zeigt seine Zahl, ein kurzer ist mindestens so breit wie sie) und die Partien je Spiel, die zugleich nach dem Spiel filtern. Filter und Kriterium stehen in der Adresse (`spiel`, `version`, `zeitraum` als `2025`, `3m`, `12m` oder `von_bis`, `nach` als `platz`, `punkte`, `serie`; ohne Angabe alle Partien und Siege), Wechsel ersetzen den Eintrag im Verlauf, damit Zurück aus einem Rekord in dieselbe Ansicht führt; ein anderes Spiel beginnt mit allen Versionen. Lesen und Schreiben der Adresse sowie alle Texte und Einheiten liegen in `statsView.ts`. *Filterleiste, Zeitraum-Blatt und der Hinweis „Keine Partien im Zeitraum“ sind seit K-39 der gemeinsame Baustein `MatchFilter` (`ui/views/statistics/MatchFilter.tsx`): Er liest den Filter aus der Adresse, wählt mit `selectMatches` die passenden Partien und reicht sie als Funktion an seinen Inhalt weiter. Die Reiter „Statistik“ und „Ergebnisse“ nutzen ihn beide; der Wechsel der Reiter ändert nur `reiter` und lässt den Filter stehen, bis man die Tischseite verlässt (E-92). `gameNameOf` liegt dafür in `management/resultList.ts`, sonst hingen Ergebnisliste und Filter im Kreis voneinander ab. Die Leiste ist der Baustein `StickyBar` (`ui/components`), auch für die Spielwahl unter „Daten“: In Ruhe hat sie keinen eigenen Hintergrund und liegt auf dem Licht der Seite (Product Owner 09.12.2026). Bis 0.98 blieb sie beim Lesen oben stehen; seit I6-D2 kommt und geht sie mit dem Kopf der Seite und liegt auf dessen Fläche (13.6, geändert in 0.99).* *(ergänzt in 0.78)* Der Zeitraum öffnet ein Blatt von unten (`PeriodSheet`) mit Schnellwahl und eigenem Bereich; Fehler erscheinen sofort, der Knopf nennt die Zahl der Partien und ist wie in allen Formularen nur ausgegraut (13.6). Ein kleines Info-Symbol rechts neben „Rangliste“ öffnet ein Blatt „So rechnet die Statistik“ (`StatsInfoSheet`, Texte unter `statistik.info`), das jede Kennzahl, Unentschieden, Plätze, Rekorde und den Zeitraum erklärt; *(geändert in 0.58)* die Abschnitte stehen nach Relevanz und Aufbau der Seite, zuerst Podest und Rangliste, zuletzt der Filter, die Texte nennen knapp nur, was man nicht sieht, und was bei Gleichstand entscheidet, steht als nummerierte Liste (K-28); das Symbol macht die Zeile nicht höher, die Tippfläche bringt ein unsichtbares `::before` auf 44 px. *(neu in 0.49)* Mit „Freundliche Statistik“ (US-ST-07) lässt die Ansicht Durststrecken und „Letzter“ weg, auch in den Erklärungen; der Platzbalken nimmt dann `allPlaceCounts` aus `core/stats`, das jede Partie bei ihrer Platzzahl zählt, und am Ende steht `SettingHint`. *(ergänzt in 0.93)*
- **Verlauf (I3-E, US-ST-04, Referenz `docs/design/i3e-charts-final-preview.html`):** Ab drei Partien im Filter steht unter der Rangliste der Abschnitt „Verlauf“ (`WinsChart`, siehe 13.7). *(neu in 0.53)*
- **Notizblock (I3-C2, US-NB-01 bis US-NB-05, Referenz `docs/design/i3c2-score-pad-final-preview.html`):** Auf dem Start steht über „Partie“ die Zeile „Notizblock“; läuft einer, zeigt sie Spiel, Tisch und Runde in der Akzentfarbe und öffnet ihn. `#/notizblock/neu` ist die Spielwahl (nur eigene Spiele mit Punkten), `#/notizblock/neu/‹spiel›` die Tischwahl (bei einem passenden Tisch direkt weiter), `#/notizblock/neu/‹spiel›/‹tisch›` der leere Block mit dem Blatt „Los geht’s“; erst „Starten“ speichert. `#/notizblock` zeigt den laufenden Notizblock, `#/notizblock/ergebnis` das vorbelegte Ergebnisformular. Der Block ist eine Tabelle mit festen Spaltenbreiten; die Namenszeile haftet beim Scrollen der Ansicht, bei mehr Personen als Platz verschiebt sich die Tabelle waagerecht, und die Spalte der Rundennummern haftet links (`position: sticky`). Eingegeben wird über ein echtes Textfeld mit `inputmode="numeric"` und `enterkeyhint`; die Leiste darüber (Personen, Name, Zahl, ±) folgt dem sichtbaren Bereich über `visualViewport`, weil die Tastatur unter Android und iOS den Rahmen nicht verkleinert. *(neu in 0.46)*
- **Daten (I4-B, US-EI-01, US-EI-02, Referenz `docs/design/i4b-data-export-final-preview.html`):** Die Kartenhand hat als vierte Karte „Daten“ mit einer Kiste (`#/daten`, `DataView`) und den Reitern „Export | Sicherung | Import“; „Import“ ist bis I4-F blass und zeigt „Kommt bald“; der Reiter steht in der Adresse (`?reiter=sicherung`). Der Export zeigt „Backup“ (die Vollsicherung, E-64) mit „Letztes Backup | Seitdem“; ist ein Backup fällig, warnt der Wert, der es fällig macht, in `--color-danger-text` (über 30 Tage: das Datum, mindestens 10 neue Ergebnisse: „Seitdem“), „noch nie“ immer, „keine Änderungen“ ist blass (Entscheidung des Product Owners 04.12.2026). Die Regel `backupDue` in `core/backup` ist dieselbe, nach der später die Erinnerung erscheint (`isExportReminderDue`, FA-EI-05), nur ohne „Später“. Darunter steht der Teilexport: „Zuletzt eingetragen“ (US-EI-02 AK-5, Regel `lastEnteredMatches` in `core/results`), „Partien einzeln wählen“ (`#/daten/partien` Tischwahl, `#/daten/partien/‹id›` Liste mit Filter nach Spiel; die Markierungen von „Zuletzt eingetragen“ kommen als Zustand des Routers mit), „Tische“ (`#/daten/tische`) und „Spiele“ (`#/daten/spiele`). Die Knöpfe (`DeliverButtons`) zeigen das Naheliegende groß und die andere Art als Symbol daneben, am PC nur „Speichern“ (8.3); danach 2 s „✓ Gespeichert“ bzw. „✓ Geteilt“. Die Fußleiste mit den Knöpfen steht am unteren Rand (`Page` mit `hasFooter`). Texte und Listen rechnet `ui/views/data/dataModel.ts`. Viele Zeilen markiert, wer eine Zeile 400 ms gedrückt hält und ohne Loslassen über weitere zieht (US-EI-02 AK-6, Design Z1): `useDragMarking` hört auf Touch-Ereignisse (Bewegung nicht passiv, damit nach dem Halten nichts scrollt) und für die Maus auf Pointer-Ereignisse, findet Zeilen über `data-mark-id` und scrollt am oberen Rand (ist der Kopf im Bild, unter ihm) und über der Fußleiste mit; welche Zeilen welchen Zustand bekommen, rechnet `dragMarking.ts`. Ein kurzes Wischen scrollt wie gewohnt, der Klick nach dem Loslassen ändert nichts. *(neu in 0.64)*
- **Sicherung (I4-C, US-DS-01 bis US-DS-03, US-IS-03, Referenz `docs/design/i4c-backup-area-final-preview.html`):** Der Reiter zeigt oben nur bei ungeschütztem Speicher die Warnung (V1), dann die Überschrift „Sicherungspunkte“ mit ⓘ, darunter über die ganze Breite „Sicherungspunkt anlegen“ (J4, Aussehen für Nebenaktionen 13.4) und danach 1,5 s „✓ Angelegt“, bei laufender Partie oder laufendem Notizblock die Sperre mit „Beenden“ und die Liste nach „Heute“ (nur die Uhrzeit), „Letzte 2 Wochen“ und „Älter“ (L2), jede Zeile mit dem Symbol ihres Anlasses. Ein Tipp öffnet das Blatt mit den Folgen und einem roten „Wiederherstellen“ (W1, T1); gleicher Stand zeigt nur „Schließen“. Nach dem Wiederherstellen schwebt oben 10 s „Stand von … wiederhergestellt · Rückgängig“, nach „Rückgängig“ 3 s „Rückgängig gemacht“ (U1, X1, 13.6). *(neu in 0.68)*
- **Logo:** ein Gehirn, dessen linke Hälfte ein Schachbrett ist (`BrainMark`, Farbe `--color-accent-text`). Allein wirkte es eher wie das Zeichen eines Schachcomputers; seit K-20 zeigt der Start deshalb wie das App-Symbol zwei aufgefächerte Karten mit dem Gehirn auf der vorderen (`Logo`, L2, 60 px hoch, Farben der Flächen aus dem aktuellen Design). Die Kartenrückseite der Partie behält das Gehirn allein im Medaillon. Die Symbole für Startbildschirm, Manifest und Browser-Tab (D8, zwei Karten mit dem Gehirn) erzeugt `npm run icons` mit festen Farbwerten, weil eine Bilddatei die Tokens nicht lesen kann (12.1). *(geändert in 0.15 und 0.47)*

| Bereich | Ansichten |
|---|---|
| Start | Startansicht, Banner (Erinnerung, Update), Rückkehr zur laufenden Partie, einmaliger Hinweis zum Datenverlust |
| Partie | Spielauswahl, Vorbereitung, Generierung, Übersicht der laufenden Partie |
| Ergebnisse | Ergebnisformular, Ergebnisliste einer Gruppe, Detailansicht |
| Statistik | Tischwahl, Statistik eines Tisches mit Podest, Rangliste, Rekorden, Plätzen und Spielen, Filter nach Spiel, Spielversion und Zeitraum (I3-D) |
| Verwaltung | Personen, Gruppen, Spiele (Archiviertes zugeklappt am Ende, I5-B), Letzte Partien (K-23) |
| Daten | Export, Import mit Entscheidungsdialogen, Sicherung mit Sicherungspunkten und Importliste |
| Einstellungen | `#/einstellungen`, fünfte Karte der Kartenhand (I6-B): Kästen ohne Zwischenüberschriften, erst die Schalter „Ich hasse Catan!“ (Warnung vor dem Einschalten, Sperre während einer Catan-Partie mit „Partie beenden“), „Bildschirm beim Notizblock an“ und „Freundliche Statistik“, dann „Design“ (klappt auf: Designs als Kacheln, „Glas“ erst nach dem Finden und mit kleiner Joker-Karte über der Ecke (`CrystalCard`), darunter die Akzentfarben des Designs mit Namen, zweifarbige mit großem und kleinem Punkt; „Holz“ und sein Bernstein mit dem Schild „Empfohlen“; `DesignChoice`, `AccentDot`, I6-C), dann Version mit Build, „Feedback“ und „Diagnose“; auf breiten Bildschirmen zweispaltig. Die Zeile „Version“ öffnet „Was ist neu?“ (11.4). „Feedback“ öffnet das Blatt `FeedbackSheet` (`ui/views/feedback`, US-RM-01): ein Satz des Entwicklers, zwei Mail-Links (12.4) und die Adresse als Knopf, der sie kopiert (`useCopy`, auch in Diagnose und Fehlerbildschirm) oder ohne Zwischenablage markiert. Ein Verweis mit `state.highlight` lässt „Ich hasse Catan!“ oder „Freundliche Statistik“ aufleuchten (`SettingHint`, `lightUp`, wie die neue Zeile der Ergebnisliste) *(geändert in 0.92, 0.93, 0.94 und 0.105)* |
| Installation | Anleitung (iOS ausschließlich diese Ansicht im Browser, mit „Backup speichern“, wenn im Tab schon Daten liegen; *ergänzt in 0.62, geändert in 0.79*) |
| Diagnose | Technische Werte für die Abnahme und für Berichte von Testenden (K-9, *geändert in 0.34*; geordnet mit K-46, *geändert in 0.84*): oben eine Zusammenfassung mit Hinweisen (fehlende Voraussetzung, aufgezeichnete Fehler, Partie oder Notizblock aus anderer Version, nicht installiert, Speicher nicht geschützt, nicht offline bereit; „offline“ nicht auf dem Entwicklungsserver) und „Bericht teilen“ (Web Share, wo vorhanden) und „Bericht kopieren“; direkt darunter die letzten Fehler mit „Liste leeren“. Darauf folgen Gruppen, die sich aufklappen lassen und anfangs zu sind; ihr Kopf nennt Titel und einen Kurzwert: „App und Update“ (Version · installiert oder im Browser; Version, Build-Kennung aus Commit und Bauzeit, installiert, „Offline bereit“; Unterabschnitt Builds des Service Workers: aktiv, neuester und Rückweg, *ergänzt in 0.69*; Unterabschnitt Datenformate mit Schemaversion und Exportformat, weil sie sich mit einem Update ändern), „Speicher und Backup“ (belegter Speicher, das am häufigsten Gesuchte; belegt aus `navigator.storage.estimate()`, Speicherschutz nur gelesen; Unterabschnitt Backup mit letztem Backup und direkt darunter der letzten Änderung, damit beide auf einen Blick vergleichbar sind; Unterabschnitt Sicherungspunkte mit dem letzten samt Anlass in einer Zeile und ihrer Anzahl, nur aus den Indizes gelesen; *ergänzt in 0.63*), „Daten“ (Personen · Ergebnisse; Unterabschnitte Inhalt mit Anzahlen ohne Namen, Gerade offen mit laufender Partie und laufendem Notizblock (K-26)), „Gerät“ (Browser · System; Browser und System aus dem User-Agent, Bildschirm, Ausrichtung, Bedienung, „Bewegung reduzieren“, Sprache, User-Agent; sichere Zonen und Schriftgröße nur im Bericht), „Voraussetzungen“ („alle 6 vorhanden“ oder die Zahl der fehlenden, dann von Anfang an offen; HTTPS, `crypto.getRandomValues`, `crypto.randomUUID`, IndexedDB, Service Worker, persistenter Speicher) und „Werkzeuge“ mit dem Würfeltest (60.000 Würfe mit der `RandomSource` der App, Chi-Quadrat gegen α = 0,1 % wie die statistische Suite; der Kopf nennt danach das Urteil; das Ergebnis klappt sanft auf, und die Seite scrollt weich dorthin). Auf Tablet quer und PC (ab 60rem Breite) stehen die Gruppen in zwei Spalten; eine offene Gruppe lässt ihre Nachbarin, wie sie ist. Der Bericht folgt der Reihenfolge der Seite, mit allen Zeilen. Aussehen und Maße legt `docs/design/k46-diagnostics-final-preview.html` fest. Die Werte des Geräts liest `infra/platform/diagnostics.ts` bei jedem Öffnen neu; Seite und Bericht entstehen aus demselben Modell (`diagnosticsModel.ts`). Ziehungen erscheinen nicht (E-02). Über `#/diagnose` und seit I6-B über die Zeile „Diagnose“ in den Einstellungen erreichbar; dort ist die Karte „Einstellungen“ aktiv, und „Zurück“ führt ohne Verlauf zu den Einstellungen. Der Verweis unten in der Verwaltung (I1-D) entfällt. „App und Update“ nennt im Unterabschnitt „Einstellungen“ jede Einstellung in der Reihenfolge der Einstellungsseite: die drei Schalter, Design und Akzentfarbe (auch, ob es der Standard des Designs ist); ein Test verlangt eine Zeile je Einstellung. Ist „Glas“ gefunden, steht darunter „Joker zurücklegen“ (US-GB-01 AK-6), im Bericht „Glas: gefunden“ *(geändert in 0.15, 0.92 und 0.94)*; entstand im Setup und war im Platzhalter-Release die Startansicht, seit I1-B ist `#/` die Startansicht |

### 13.2 Zustand in der Oberfläche

| Art | Lösung |
|---|---|
| Gespeicherte Daten | Lesehooks in `infra/db/readHooks.ts` über `useRead` (`useLiveQuery` aus `dexie-react-hooks`, dazu die Auskunft, ob eine Ansicht noch wartet, 13.6); Ansichten aktualisieren sich bei jeder Änderung automatisch (US-ER-05 AK-3) |
| Laufende Partie | Lesehook `useCurrentSession(db)` (`infra/db/readHooks.ts`) über `useLiveQuery`: `none`, `unsupported` (unbekannte `schemaVersion`, mit dem Tisch, wenn er wie bisher unter `groupId` steht, C-W-5) oder `active` mit der Sitzung; Änderungen nur über `SessionService`, jede Ansicht zeigt danach den gespeicherten Stand (ADR-014, ADR-029). So führt der Stapel „Partie“ auch zu einer Partie unbekannter Version und nennt ihren Tisch, und der Tisch-Editor zeigt ihre Sperre sofort *(geändert in 0.22 und 0.69)* |
| Vorbereitung | Zustand der Layout-Route `#/partie/neu` (`PreparationLayout`), an Spielwahl, Tisch, Optionen und Farben über den Outlet-Kontext gereicht; nur im Arbeitsspeicher (ADR-029) *(geändert in 0.22)* |
| Formulare | Lokaler Komponentenzustand; Speichern über `useTransition`, damit unerwartete Fehler die Fehleransicht der Routen erreichen |
| Wahl einer Ansicht | Kleine Vorlieben einer Ansicht auf diesem Gerät, z. B. die Sortierung der Spielliste (I3-B): `localStorage`, gelesen beim Öffnen, geschrieben beim Wechsel; ohne Speicher (privates Fenster) gilt der Standard. Keine Daten, deshalb nicht in Datenbank und Sicherung. Eine Ausnahme ist die Kopie des Designs unter `boardbrain-look`: Maßgeblich bleibt `meta.settings` (ADR-037) *(neu in 0.41, ergänzt in 0.94)* |
| Datenbank und Dienste | `AppDependenciesProvider` (`ui/AppDependencies.tsx`) reicht die in `src/main.tsx` zusammengesetzte Datenbank und die Anwendungsdienste an die Ansichten weiter; Lesehooks wie `usePersons(db)` aus `infra/db/readHooks.ts` erhalten die Datenbank als Parameter |

### 13.3 Texte (ADR-018)

- Alle Texte stehen in `src/i18n/de.ts` als verschachteltes, typisiertes Objekt. `t('statistik.siege')` ist typgeprüft; ein fehlender Schlüssel ist ein Compilerfehler.
- Platzhalter (`{name}`) und Mehrzahl über `Intl.PluralRules`; Datum und Zahlen über `Intl.DateTimeFormat` und `Intl.NumberFormat` mit `de-DE`.
- ESLint (`no-restricted-syntax`, ADR-026) verbietet feste Texte in JSX, sowohl als Kinder (Text, Zeichenketten, Template-Literale) als auch in den Attributen `title`, `placeholder`, `alt`, `aria-label` und weiteren ARIA-Textattributen (NFA-I18N-02).
- Eine weitere Sprache (PP-10) ist eine zusätzliche Datei mit demselben Typ.

### 13.4 Design-Tokens (ADR-018)

- Alle Farben, Abstände, Radien, Schatten und Dauern stehen als CSS-Variablen in `src/ui/styles/tokens.css`.
- Paletten: 4 Catan-Farben (`--color-catan-‹key›`) und 12 Gruppenfarben (`--color-group-‹key›`), in allen Designs gleich; Rot, Orange, Blau und Weiß der Gruppenfarben verweisen auf die Catan-Töne (FA-PG-07). 11 Akzentfarben (E-112, *geändert in 0.94*) mit je einem Flächenwert für weiße Schrift und einem Textwert für Symbole und Schrift auf dunklen Flächen; bei zweifarbigen sind das zwei verschiedene Töne. Jedes Design bietet davon drei oder vier an. Werte aus Design D-1 (OP-11, E-26) und I6-C (E-111, E-112).
- Farbschlüssel: Catan `red`, `blue`, `white`, `orange`; Gruppen `red`, `blue`, `yellow`, `green`, `indigo`, `orange`, `teal`, `magenta`, `brown`, `pink`, `gray`, `white` – in dieser Reihenfolge vergibt `core/model` die Farben automatisch (E-28, E-50); Namen und Werte in der Tabelle unten; Akzent `amber` (Bernstein), `moss-sand` (Moos und Sand), `plum-gold` (Pflaume und Gold), `sage-gold` (Salbei und Gold), `red-ivory` (Rot und Elfenbein), `dove-chalk` (Taubenblau und Kreide), `sage-yellow` (Salbei und Kreidegelb), `plum-ice` (Pflaume und Kreideblau), `dove-silver` (Taubenblau und Silber), dazu nur in „Glas“ `violet` und `berry` (Beere) *(geändert in 0.94)*. Ein Schlüssel steht immer für genau eine Farbe und einen Namen; welche ein Design anbietet und welche sein Standard ist, legt `accentsOf` in `core/settings` fest. Eine gespeicherte Farbe, die das Design nicht anbietet, etwa aus einer neueren Version, liest `settingsOf` als Standard des Designs. Die Reihenfolge der automatischen Vergabe legt `core/model` fest, nicht die Tokens. *(Gruppen geändert in 0.10: `lime`, `cyan`, `violet` entfallen, `magenta`, `brown`, `gray` neu)*
- Designs (NFA-GB-03): Jedes Design ist ein Satz Werte für Oberflächen, Text, Rahmen, Hintergrundbild (`--background-image`), Facetten (`--pattern`, nur bei „Glas“) und Standard-Akzent unter `[data-theme='‹key›']`. Standard ist `wood` („Holz“, auch unter `:root` ohne Merkmal); dazu `felt` („Filz“), `slate` („Schiefer“), `velvet` („Samt“) und `glass` („Glas“). Eine gewählte Akzentfarbe setzt `data-accent` am Wurzelelement und überschreibt den Standard-Akzent, weil ihre Regeln danach stehen. Ein weiteres Design ist ein weiterer Block, ein Schlüssel in `core/settings` und ein Name in `de.ts`, ohne Änderung an Komponenten.
- Designs in der App (I6-C, E-111 bis E-114): `data-theme` am Wurzelelement wählt das Design der App. An einem Element darin zeigt es diesen Teil in einem anderen Design: So entstehen die Kacheln der Auswahl, und die Karten einer Partie bleiben mit `data-theme="wood"` immer Holz. Notizblock, Buchstabenkreise eigener Spiele und die Catan-Karte in Spiellisten folgen dem Design; Brett, Catan- und Personenfarben, Plätze und alle Siegzeichen (`--color-gold`) nicht. Flächen gibt es in zwei Fassungen: `-box` für Kästen auf einer Seite, bei „Glas“ durchscheinend, und `-solid` für alles, was über anderem liegt (Blätter, Meldungen, Karten). *(neu in 0.94)*
- Umschalten (I6-C): `LookHost` (`ui/components`) liest die Einstellungen und zeigt sie über `createLookPainter` (`infra/platform/look.ts`): Merkmale `data-theme` und `data-accent` am Wurzelelement, Farbe der Statusleiste (`theme-color`) aus `--color-surface`, Kopie für den nächsten Start (ADR-037). Den Übergang spielt `createLookFlow` (`ui/components/lookFlow.ts`) mit `animateView` von Motion: Designs und Akzentfarben blenden in 0,4 s über; nur wenn „Glas“ gefunden wird, breitet es sich in 0,55 s als Kreis vom letzten Tipp aus. `animateView` nimmt die Seite als Ganzes nur mit, wenn man es mit `.new()` oder `.layout()` verlangt; ohne das springt sie um. Während des Übergangs gibt der Browser jeden Tipp dem Wurzelelement. Deshalb beendet ein Tipp den Übergang und wird an das weitergegeben, was unter dem Finger liegt. Ein neuer Wechsel löst einen laufenden ab. Bei reduzierter Bewegung und in Browsern ohne die Schnittstelle View Transitions wechselt die App sofort. *(neu in 0.94)*
- Verstecktes Design (US-GB-01 AK-5 und AK-6, E-113): `offeredThemes` in `core/settings` bietet „Glas“ erst mit `hasGlass` an; `glassFound()` ist die Änderung beim Finden, `glassPutBack()` die beim Zurücklegen; sie wechselt zu „Holz“, wenn „Glas“ gerade gewählt ist. Wer „Glas“ benutzt, hat es gefunden (`settingsOf`), und `changedByFile` lässt einen Import `hasGlass` nur einschalten, nie ausschalten. Eine neue Datenbankversion ist nicht nötig, weil ein fehlender Eintrag „nicht gefunden“ heißt. *(neu in 0.94)*
- Karten auf dem Logo (I6-C): `LogoPile` (`ui/views/start`) macht das Logo auf dem Start zum Knopf. Was ein Tipp ausspielt, wo die Karte auf ihrem Weg liegt und wann sie unter neueren verschwindet, rechnet `logoDeal.ts` ohne React; `DealtCard` bewegt mit Motion je Karte eine einzige Zahl und schreibt daraus Lage und Schatten als SVG-Attribute, weil bewegte CSS-Transformationen das Logo auf dem iPad unscharf machen (K-24). Ohne ausgespielte Karten ist das Logo unverändert. Nach 1,5 s Pause gehen die Karten zurück und das Zählen beginnt neu. Bei reduzierter Bewegung zählen die Tipps nur. Liegt ein Hinweis über dem Logo, erreicht man es erst danach (Tastatur ausgenommen). *(neu in 0.94)*
- Unterer Rand der Seite (`PageFloor`): Hinter der Kartenhand und hinter einem Speichern-Knopf darüber läuft der Inhalt in den Hintergrund der Seite aus. Der Streifen zeichnet dafür dasselbe Hintergrundbild in der Größe der Seite, an deren Unterkante ausgerichtet, statt in `--color-surface` zu enden: „Glas“ hat dort einen Farbfleck, der sonst an den Karten abgeschnitten wäre. Die Maske liegt auf dem Streifen, nicht auf der Ansicht, sonst würde diese zum eigenen Stapelkontext. Ein Ende-zu-Ende-Test vergleicht Seite mit und ohne Streifen. *(neu in 0.94)*
- Facetten von „Glas“: `npm run patterns` (`scripts/generate-patterns.mjs`) zeichnet zwei SVG-Dateien nach `src/ui/styles/patterns`, eine zarte für den Hintergrund und eine kräftigere für die Kachel der Auswahl; sie werden mit committet. Die Linien sind schwarz mit Transparenz und dunkeln den Hintergrund nur ab, der Kontrast heller Schrift sinkt dadurch nie. *(neu in 0.94)*
- Alle Designs sind dunkel (NFA-GB-02). Mindestkontrast für Text: 4,5 : 1 auf jeder Fläche jedes Designs. Catan- und Gruppenfarben: 3 : 1 zum Hintergrund (`--color-surface`) jedes Designs und 2,3 : 1 auf dessen Karten und Überlagerungen (`--color-surface-raised`, `--color-surface-overlay`); untereinander unterscheiden sich die Gruppenfarben um mindestens ΔE 25 (CIE76), Vorrang hat diese Unterscheidbarkeit (E-28). *(geändert in 0.10)* „Glas“ nutzt durchscheinende Kästen ohne Unschärfe, weil Unschärfe auf älteren Geräten Rechenleistung kostet (E-111, *geändert in 0.94*). `src/ui/styles/tokens.test.ts` prüft die Kontraste in allen Designs und Akzentfarben, auch auf den hellsten Stellen des Hintergrunds und unter durchscheinenden Kästen.
- Gruppenfarben (Personenfarben) nach E-50. Die Schlüssel sind gespeichert und bleiben, deshalb tragen manche einen älteren Namen (`indigo` ist Lila, `magenta` Pink, `pink` Rosa). Die Spalten „bisher“ sichern die vorige Palette nach E-28 (gültig bis 22.11.2026); ein Zurückwechseln ändert nur `tokens.css` und `de.ts`. Engstes Paar: Blau–Lila mit ΔE 26,8 (CIE76); Kontrast mindestens 4,5 : 1 zum Hintergrund und 3,3 : 1 auf Karten. Der Buchstabe auf den Personenmünzen ist dunkel (`--color-surface`), auf Braun nur 3,2 : 1, so vom Product Owner gewählt. Referenz: `docs/design/e50-person-colors-final-preview.html`. *(neu in 0.43)*

  | Schlüssel | Name | Wert | bisher (E-28): Name | bisher: Wert |
  |---|---|---|---|---|
  | `red` | Rot | `#ef5359` (Catan) | Rot | `#ef5359` |
  | `blue` | Blau | `#4189f5` (Catan) | Blau | `#4189f5` |
  | `yellow` | Gelb | `#e6cb72` | Gelb | `#e6cb72` |
  | `green` | Grün | `#8fb35a` | Moosgrün | `#8fb35a` |
  | `indigo` | Lila | `#9873e8` | Indigo | `#aeb0f2` |
  | `orange` | Orange | `#f5852b` (Catan) | Orange | `#f5852b` |
  | `teal` | Türkis | `#5fbfb2` | Petrol | `#5fbfb2` |
  | `magenta` | Pink | `#f77de2` | Magenta | `#d46bc4` |
  | `brown` | Braun | `#94643f` | Kaffee | `#94643f` |
  | `pink` | Rosa | `#fbb1c6` | Rosé | `#eba3bf` |
  | `gray` | Grau | `#9aa1ab` | Steingrau | `#9aa1ab` |
  | `white` | Weiß | `#f1f1f4` (Catan) | Weiß | `#f1f1f4` |

- Plätze im Kreis (Design I3-C MP2): `--color-place-silver` (`#c4cad3`) und `--color-place-bronze` (`#cf9468`) für Zahl und Rand von Platz 2 und 3, der Rand über `--color-place-silver-rim` bzw. `--color-place-bronze-rim` mit 75 % Deckkraft; in allen Designs gleich. *(neu in 0.45)*
- Notizblock (Design I3-C2 BD2, FT2): dunkles Papier `--color-pad-paper` (`#241e19`) mit Rand `--color-pad-edge`, Linien `--color-pad-line`, rotem Rand `--color-pad-margin` und Rundennummern `--color-pad-round`; Schrift `--color-pad-ink`, Punkte der Runde `--color-pad-ink-muted`, Minus `--color-pad-minus`; die führende Spalte golden über `--color-pad-lead`. Die Zahlen stehen in der Handschrift `--font-family-pad` (Patrick Hand, ADR-032). Papier, Linien, Schrift und Felder folgen seit I6-C dem Design (M2), rot und golden bleiben überall gleich. *(neu in 0.46, geändert in 0.94)*
- Statistik (Design I3-D): „Letzter“ in der Platzverteilung dunkelrot `--color-place-last` (`#8c2f2f`) mit Schrift `--color-place-last-text`, übrige Plätze ab 4 `--color-place-other`; Spuren und Ränder `--color-stats-track`, `--color-stats-edge`, leere Punkte der Form `--color-form-none`; Fläche und Schein des Podests `--gradient-stats-hero`, `--gradient-stats-glow`, die Stufen `--gradient-podium-1` bis `-3`; Schatten des gleitenden Segments und des Spitzenreiters `--shadow-stats-thumb`, `--shadow-stats-leader`; Rekorde je Art in einer Gruppenfarbe mit weicher Fläche (`--color-record-streak`, `-drought`, `-long`, `-short`, `-best`, jeweils mit `-soft`) und die Karte der aktuellen Serie `--gradient-stats-streak`. Flächen, Spuren und Ränder folgen seit I6-C dem Design; Plätze, Rekorde und „Letzter“ bleiben überall gleich. *(neu in 0.49, geändert in 0.94)*
- Gespeicherte Farbschlüssel werden über eine Zuordnung in Variablen übersetzt, z. B. `catanColor: 'white'` → `var(--color-catan-white)`.
- Brett (US-PL-01, Design I1-D): `--color-board-sea`, `-sea-deep`, `-shallow`, `-wave`, `-sand`, `-wood-top`, `-wood-bottom`, `-wood-edge`, `-highlight`; in allen Designs gleich. *(neu in 0.15)*
- Partie (Design I2-C): Landschaften, Häfen und Rohstoffe (`--color-resource-‹rohstoff›`), Karten (`--color-card-paper`, `-ribbon-…`, `-frame`, `-glow` u. a.), Schrift auf Catan-Farben (`--color-on-catan`, `-strong`), Bänder je Catan-Farbe (`--color-catan-‹key›-band-light/-dark`), Konturen der Stücke (`--color-piece-outline`) und `--color-danger`; die Illustrationen der Referenz (Landschaft, Losschritte, Symbole, Rohstoffkarten S4) nutzen eine eigene Palette `--color-art-‹familie›-‹n›`. Kleine Grafiken (Losschritte, Symbole der Optionen und Rohstoffe) liegen als Komponenten in `ui/art`, aus der Referenz übernommen; Kennungen ihrer Verläufe kommen aus `useId`. Die großen Bilder, die Rohstoffkarten und die Landschaft der Catan-Karte, sind erzeugte Bilder (ADR-030): Quellen als SVG in `scripts/art` mit Verweisen auf die Tokens, `npm run art` (`scripts/generate-art.mjs`) zeichnet sie mit Playwright und den Werten aus `tokens.css` als WebP mit Transparenz in 1200 px Breite nach `public/art/`; `ui/art/Pictures.tsx` zeigt sie als Bild mit leerem `alt`. Der Service Worker hält sie für die Offline-Nutzung vor. In allen Designs gleich. *(neu in 0.22)*
- Knöpfe (seit I4-C, Design K3, Entscheidung des Product Owners 04.12.2026): Orange gefüllt ist die Hauptaktion einer Ansicht (z. B. „Backup speichern“, „Speichern“), grau mit Rahmen die zweite daneben (z. B. „Abbrechen“). Eine Nebenaktion, die selten nötig ist, hat orange Schrift und orangen Rahmen bei durchsichtiger Fläche (`OptionalButton`, `ui/components/OptionalButton.tsx`), z. B. „Sicherungspunkt anlegen“; neue Nebenaktionen nutzen dieses Aussehen. Die Wartezeit eines Knopfs füllt ihn mit `--color-wait-fill`. *(neu in 0.68)*
- Stylelint verbietet Farbwerte außerhalb von `tokens.css`; ESLint verbietet Farbwerte in TypeScript (NFA-GB-05).
- Ein späterer Hellmodus (PP-09) ist ein zweiter Satz von Werten für dieselben Variablen.
- Komponenten nutzen CSS Modules (`*.module.css`), sodass Stile nicht über Komponenten hinweg wirken.

### 13.5 Brett

- Das Brett ist ein SVG mit festem `viewBox`, berechnet aus dem Brettmodell (Kapitel 5.2), und skaliert mit `preserveAspectRatio="xMidYMid meet"` in jede Fläche, ohne seine Ausrichtung zu ändern (US-PL-01 AK-3).
- Felder ohne Inhalt, eigenständige Grafik ohne Originalgrafiken (NFA-GB-06).
- Siedlung und Stadt unterscheiden sich durch ihre Form (US-PL-04 AK-2); alle Gebäude und Straßen haben eine Kontur, damit Weiß auf dunklem Grund erkennbar bleibt (AK-3).
- Aussehen nach `docs/design/i1d-board-final-preview.html` (Variante H1): sechseckiges Meer mit Wellenmuster und Schatten, flaches Wasser und Sandküste entlang der Küstenlinie, Holzfelder auf 92 % mit weichem Schatten und heller Oberkante, `viewBox` `-60 -53 120 106`. `ui/board/boardLayout.ts` berechnet die Formen aus dem Brettmodell, `Board.tsx` zeichnet sie; Farben nur über Tokens (13.4). Für I2 legt die Referenz Gebäude G1 (Haus, Stadt mit Turm) und Straßen R1 (abgerundeter Balken) mit dunkler Kontur fest, auch für Gebäude am Ufer (PP-01). Meer, Küste, Felder, Gebäude und Straßen bleiben getrennte Bausteine, damit weitere Stile später ein Eintrag mehr sind. *(neu in 0.15)*
- **Gebäude und Straßen (I2-C):** `Board` erhält `buildings` (Kreuzung, Art, Catan-Farbe) und `roads` (Kante, Kreuzung des Gebäudes, Farbe) und zeichnet erst die Straßen, dann die Gebäude darüber. `ui/board/pieces.ts` berechnet die Formen: Haus und Stadt mit Turm um die Kreuzung (G1), die Straße von 34 % bis 86 % der Kante, vom Gebäude weg (R1); `vertexInSvg` und `edgeInSvg` in `boardLayout.ts` liefern die Punkte. `PieceMark` zeigt dieselben Formen klein in Listen und Bändern. *(neu in 0.22)*
- **Steine antippen (I2-H, US-AB-03 AK-8):** `Board` zeichnet das SVG in einer Fläche in der Form des Bretts, so groß wie sie passt (`aspect-ratio`, Container-Einheiten); darüber liegen mit `onPieceTap` unsichtbare `PressableButton` von 44 px, je Stein einer mit Namen aus der Sprachdatei („Siedlung von Anna wiederholen“), in Prozent des `viewBox` platziert. Auf dem Bild kommt nichts hinzu. Die Knöpfe überlappen sich auf dem Handy; welcher Stein gemeint ist, entscheidet `pieceAt` in `ui/board/pieceHit.ts` aus der Stelle des Fingers: bis 4,5 Einheiten um eine Kreuzung das Gebäude, weiter außen der nächste Stein, eine Straße gemessen an ihrem gezeichneten Teil. Ein Klick ohne Zeiger (Tastatur, Bildschirmleser) meint den Stein des Knopfs. Während der Rückfrage markiert `Board` den Stein mit einem goldenen Ring (Token `--color-piece-mark`) und die mit verworfenen Steine schwächer (M1); welche das sind, liefert `stepsDiscardedBy` aus `core/generation` (`ui/views/match/boardPieces.ts`). `MatchDialog` legt mit `focus` die markierten Steine allein (`BoardSpotlight`) hell über das Dunkel, genau über das Brett, und stellt das Fenster dorthin, wo es die wenigsten verdeckt (`dialogPlace`: unten oder oben, ab 700 px Breite im Querformat links oder rechts); gemessen wird vor dem Zeichnen und bei jeder Größenänderung (ResizeObserver). Aussehen nach `docs/design/i2h-tap-pieces-final-preview.html` (R7, H1). *(neu in 0.27)*

### 13.6 Animationen (ADR-004)

- Karten ziehen, Aufblinken, Schrittübergänge und Mikroanimationen nutzen Motion. *(Karten statt Glücksrad seit 0.25, Anforderungsdokumentation E-36)*
- **Regel:** Animationen laufen über Motion-Werte, nie über React-Zustand, der pro Bild geändert wird. So bleibt die Darstellung auch auf älteren Geräten flüssig.
- Jede Animation erhält ihr Ergebnis fertig aus der Fachlogik. Beim Ziehen der Karten steht die geloste Karte vorher fest, das Mischen führt nur zu ihr hin; welche Karte beim Mischen herausgezogen wird und welche Kreuzungen vorher aufblinken, lost die Oberfläche über dieselbe `RandomSource` (dekorativ, NFA-ZF-01).
- „Animation überspringen“ springt zum Endzustand; andere Berührungen beeinflussen die Animation nicht (US-IN-04).
- Dauern und Kurven stehen als Tokens bereit; eine Einstellung für das Tempo gibt es nicht.
- **Einblenden (I2-C):** Bis zu den Bewegungen der Karten in I2-E erscheint jedes Ergebnis schlicht: `Reveal` blendet es in 0,42 s mit kurzem Anheben ein *(entfallen in 0.56, seit I2-E zeigen die Bewegungen der Karten das Ergebnis)*, das neue Stück auf dem Brett in 0,52 s. Ein neuer Schlüssel je Ergebnis startet das Einblenden, auch nach einem Neustart (US-AB-05 AK-3). Markieren und Abdunkeln legt D-2 fest. Einstellungen, die ein Schalter in den Optionen aufklappt, öffnen sich in 0,2 s (`Unfold`), danach scrollt die Seite gerade so weit, dass sie ganz über der Kartenhand stehen (Wunsch des Product Owners). *(neu in 0.22)*
- **Karten (I2-D):** Losschritt, Reihenfolge und Startrohstoffe liegen als Karten auf einem Kartentisch (`ui/views/match/cards`). Seine Größe misst `useElementSize` (ResizeObserver), die Lagen und Größen rechnet `cardLayout.ts` in Pixeln wie die Referenz, weil Karten über, neben und auf Plätzen liegen und später (I2-E) zwischen ihnen fliegen. Eine Karte hat Vorder- und Rückseite gleicher Größe (`TableCard`, Rückseite R1 als SVG `CardBack` mit Tokens `--color-card-back-*`); Umdrehen dreht sie mit Motion um die y-Achse (0,34 s), eine Karte, die schon offen oder verdeckt erscheint, zeigt sich ohne Bewegung. Die abgewandte Seite wird zur Hälfte der Drehung zusätzlich ausgeblendet, weil WebKit sie mit `backface-visibility` allein über die Vorderseite zeichnete. Vorderseiten sind für Karten von 83 px Breite gestaltet und werden als Ganzes auf die Breite der Karte skaliert, kleiner wie größer, damit Münze und Name auch auf Tablets im Verhältnis zur Karte stehen (Product Owner 12.11.2026; bis 0.32 nur verkleinert). Der Kartentisch hat keine Mindesthöhe, die Rohstoffkarten unten nehmen höchstens 40 % der freien Höhe. Die gezogene Karte und die neue Reihenfolge erscheinen mit dem schlichten Einblenden. *(neu in 0.25)*
- **Mehr Platz (I2-G):** Der Rahmen hat keine Kopfzeile mehr; jede Ansicht beginnt mit ihrer eigenen Überschrift, der Abstand zur Statusleiste kommt aus der sicheren Zone (`padding` von `body`). Logo und App-Name stehen nur auf dem Start, mittelgroß oben mittig über dem Band einer laufenden Partie (L5); der freie Raum darunter fängt sie ab, Stapel und Kartenfächer bleiben an ihrer Stelle. Alle anderen Ansichten (Verwaltung mit Unterseiten, Vorbereitung, Ablauf, Übersicht, Diagnose) teilen Breite, Polsterung und Kopfhöhe über die Tokens `--page-max-width` (80rem), `--page-padding-top` (20 px), `--page-padding-side` (16 px) und `--page-head-height` (52 px, so hoch wie ein Kopf mit Unterzeile); Knöpfe und Titel stehen darin mittig auf einer Ebene. So sitzt „Zurück“ auf jeder Seite an derselben Stelle (Ende-zu-Ende-Test `layout.spec.ts`). Die Platzierung im Querformat stellt den Kopf deshalb über beide Spalten. Die Unterscheidung schmal/breit (`Page` mit `isWide`, `.wideMain`) entfällt. Auf einem Kartentisch ab 560 px Breite ist die Entwicklungskarte bis 280 px breit (G4), die Personenkarten wachsen im gleichen Maß; sie bleibt dieselbe Karte, als Ganzes skaliert. Aussehen und Maße legt `docs/design/i2g-more-room-final-preview.html` fest; für Rahmen, Breiten und Kopf ersetzt sie die älteren Referenzen D-3, I1-E, I1-F, I2-C und I2-D. *(neu in 0.26)*
- **Lange Titel (K-42):** Der Kopf bleibt mit jedem Namen so hoch wie mit einem kurzen (`--page-head-height`). Den Titel samt Unterzeile setzt überall `PageTitle` (`ui/components`), seit I6-D2 über den gemeinsamen Kopf `PageHead`, auch in den Abläufen (Partie, Ergebnis, Notizblock). Passt der Titel in voller Größe (`--font-size-title`, 24 px) nicht in eine Zeile, bekommt er `--font-size-title-long` (18 px), mit Unterzeile 16 px, und höchstens zwei Zeilen; was nicht passt, endet mit „…“. Ob er passt, misst `useIsOverOneLine` an einer unsichtbaren Kopie in einer Zeile und voller Größe (ResizeObserver, vor dem Zeichnen), deshalb springt die Schrift nicht hin und her; die Kopie bekommt ihren Text aus CSS (`attr(data-text)`), damit Bildschirmleser und Tests den Titel nur einmal finden. Keine automatische Silbentrennung, damit die gekürzte Zeile mit einem ganzen Wort vor „…“ endet; ein Wort länger als die Zeile bricht an beliebiger Stelle (K-22). Der volle Name steht im Inhalt der Seite (Tischbild, Karte der Person oder des Spiels) und in der Überschrift für Bildschirmleser. Auf der Spielseite heißt die Liste der gebundenen Tische „Tische nur für dieses Spiel“, statt den Namen ein zweites Mal zu nennen. Der Grenzfall-Test prüft die Kopfhöhe auf allen Seiten mit langen Namen. Aussehen: `docs/design/k42-long-titles-final-preview.html`. *(neu in 0.77)*
- **Aufblinken und Spannungsmodus (D-2, für I2-F):** Aussehen, Maße und Zeiten legt `docs/design/d2-staging-final-preview.html` fest. Nach „Losen“ eines Steins ist das Ergebnis gespeichert (ADR-014); die Seite zeigt währenddessen den Schritt ohne Ergebnis, Knöpfe und Tippflächen sind gesperrt, dann wird der Stein gesetzt (Fallen von oben mit Lichtring). Standard ist ein Lauflicht in der Catan-Farbe der Person (Form der Markierung M1 aus I2-H). Der Spannungsmodus (FA-IN-08) ist reiner Zustand der Oberfläche im Ablauf, wird nicht gespeichert und ist nach jedem Start und bei jeder neuen Partie aus; sein Schalter (Trommel) steht im Kopf jeder Seite der Platzierung neben „Partie beenden“. Bei Gebäuden: Brett dunkel, alle gültigen Kreuzungen leuchten und erlöschen, bei zwei hält die Darstellung an und der Vorwärts-Knopf „Duell“ startet das Duell; bei Straßen erlöschen die Kanten nacheinander, das Haus bleibt hell darüber. Den Ablauf plant eine reine Funktion aus der Menge der gültigen Plätze und dem Ergebnis mit der `RandomSource` (dekorativ, NFA-ZF-01): Lauflicht und Duell entstehen ohne Kenntnis des Ergebnisses, erst die Landung zeigt es; Erlöschen und Gegner sind gleichverteilt (Anforderungsdokumentation E-39, US-IN-02 AK-3). Unit-Tests weisen das statistisch nach (Anteil des Ergebnisses je Station 1/n). Als gültige Plätze leuchten alle Kreuzungen nach der Abstandsregel; im seltenen Stand aus 5.4 (Gebäude 6) ist eine davon nach dem verdeckten Plan unmöglich. Das wird hingenommen (Anforderungsdokumentation E-95, ergänzt in 0.88). Ein Neustart während des Aufblinkens oder in der Pause spielt es von vorn ab (FA-AB-07); „Animation überspringen“ (I2-E) springt zum Ergebnis. Das Tempo aller übrigen Bewegungen bleibt das der Referenz aus I2-D. *(neu in 0.31)*
- **Aufblinken und Spannungsmodus umgesetzt (I2-F):** Die gültigen Plätze eines Steins liefert `catanPlacementSpots` im Catan-Modul: freie Inlandkreuzungen nach der Abstandsregel, gegeben die Gebäude davor, bzw. die Kanten am Gebäude einer Straße (US-IN-02 AK-2). `planHighlight` (`ui/views/match/placement/highlightPlan.ts`) plant daraus mit dem gelosten Ergebnis und der gemeinsamen `RandomSource` den Ablauf als Daten: Lauflicht als Irrfahrt ohne Kenntnis des Ergebnisses mit Landung, im Spannungsmodus Erlöschen in zufälliger Reihenfolge, Gegner rein zufällig, Duell mit zufälligem Beginn und zufälliger Länge; mit Duell in zwei Teilen, getrennt durch den Halt. Unit-Tests weisen mit festem Startwert per Chi-Quadrat nach, dass jede Station des Lauflichts über alle Plätze gleich verteilt ist, jede Station des Duells mit 1/2 das Ergebnis ist und jede Menge noch leuchtender Plätze gleich häufig vorkommt. `playHighlight` spielt den Plan mit Motion ab; der Halt meldet sich bei der Ansicht, „Duell“ setzt fort, „Überspringen“ beendet ihn jederzeit. `HighlightLayer` zeichnet Lichter, Ringe, dunkles Brett und den Stein des Duells; `Board` hat dafür eine Ebene über den Steinen (`overlay`), darüber angehobene Steine (`lifted`, etwa das Haus an der Straße) und eine oberste Ebene (`top`, der Lichtring beim Setzen). Während des Aufblinkens zeigt das Brett den Stein noch nicht; danach fällt er von oben (`SettleTop`), und der Lichtring wächst über seinen Radius, damit sein Rand dünn bleibt (WebKit animiert `r` nicht als Stil, Motion setzt das Attribut je Bild), außer nach „Überspringen“ und bei „Bewegung reduzieren“: Dann ist er sofort da, auch im Spannungsmodus ohne Halt. Der Spannungsmodus ist Zustand der Ansicht (`tensionMode.ts`), gebunden an den Beginn der Partie, damit eine neue Partie ihn aus hat; die Übersicht und zurück behalten ihn, ein Neustart der App setzt ihn zurück. Wie in I2-E stehen die Zeiten als Konstanten an einer Stelle (`HIGHLIGHT_MS`) statt als Tokens; das Lauflicht dauert 3,5 s bei Gebäuden und 2,5 s bei Straßen, der Spannungsmodus beim Gebäude 7,0 s (Entscheidungen des Product Owners 12.11.2026). *(neu in 0.33)*
- **Bewegungen der Karten (I2-E):** Aussehen und Zeiten legt `docs/design/i2e-card-moves-final-preview.html` fest. Eine reine Funktion je Szene plant die Bewegung als Daten (`stagePlan.ts`: `planDraw`, `planOrder`, `planResources`): Karten mit Start, Zügen, Umdrehen und Einblenden in Millisekunden. Sie ist ohne Browser testbar (`stagePlan.test.ts`); `playStage.ts` spielt sie als eine Abfolge mit `animate` von Motion ab, `StagedCards` zeichnet die Karten. Jede Bewegung ist eine einzige `transform` mit gegebenem Startwert, die Startlage wird direkt als Stil gesetzt: So übergibt Motion die Bewegung dem Browser (Web Animations), sie bleibt flüssig, auch wenn die Seite gerade rechnet, und vor dem Start wird nichts aus der Seite gelesen (auf dem Handy ruckelte das Austeilen, solange Motion `x`, `y`, `rotate` und `scale` einzeln per JavaScript setzte). Die Bewegung verrät nichts: Mischen und Austeilen sind für jedes Ergebnis gleich, die Vorderseiten erhalten die Karten erst beim Umdrehen; die dekorativen Züge lost die gemeinsame `RandomSource` (`AppDependencies.rng`, NFA-ZF-01). Motion verbindet zwei Setzungen desselben Werts zu einem langsamen Übergang über die Zeit dazwischen; Umschalter sind deshalb immer Paare `[von, bis]` mit 1 ms Dauer. `zIndex` animiert Motion gar nicht, es springt sofort auf seinen letzten Wert; die Stapelordnung setzt deshalb ein Zeitpunkt-Schritt der Abfolge, beim Überspringen gilt der späteste je Karte. Während einer Bewegung steht „Überspringen“ an der Stelle von „Wiederholen“ (US-IN-04); es springt zum Ende der Abfolge. „Zurück“ ist gesperrt, der Vorwärts-Knopf grau, „Partie beenden“ bleibt bedienbar. Nach dem Ende oder dem Überspringen setzt die Ansicht `markStaged` (10.3). Nach „Wiederholen“ im Ablauf, auch auf einer Seite des Rückblicks, nicht aber aus der Übersicht, gleiten Karten und Plätze in 0,3 s an ihre neue Lage (`glide.ts`, FLIP über `data-flip`); aufgedeckte Startrohstoffe drehen sich vorher um, verworfene Steine steigen auf und verblassen. Nach einem Wiederholen der Reihenfolge ab Platz k sammelt das nächste „Losen“ die verdeckten Karten ein und teilt neu aus (E1). Bei „Weiter“ fliegen die Startrohstoffe verkleinert in die Münze der Person im Band (W3). Das Band blendet bei einem Wechsel der Person über (0,26 s), der Ring gleitet zur nächsten Münze (0,32 s), bei der Platzierung wie bei den Startrohstoffen: Dort beginnt nur der Kartentisch je Person neu, das Band bleibt stehen; im Band der Platzierung steht der Name immer unten, darüber „Jetzt“, „Als Nächstes“ oder „Alle gesetzt“. Knöpfe werden in 0,22 s grau und wieder frei; eine neue Aufschrift blendet in 0,18 s über die alte. Auf der Reihenfolge sind die Plätze höchstens 120 px breit, die Karten unten und der Mischstapel höchstens so breit wie der Stapel der Startrohstoffe (96 px); im Flug wachsen die Karten auf die Größe der Plätze (Product Owner 12.11.2026). Ein Flug mit Bogen läuft auf einer einzigen Kurve, als 24 Punkte entlang der Beschleunigungskurve mit linearem Verlauf, weil Motion eine Beschleunigung je Abschnitt zwischen zwei Lagen anwendet und der Flug sonst über der Mitte stockte. Beim Mischen gleitet die gezogene Karte auf ihrer Ebene aus dem Stapel und kommt erst beim Zurücklegen oben auf. Dekorative Bewegungen vor dem Speichern (Steine, die bei „Wiederholen“ verblassen) warten höchstens ihre Dauer und 0,2 s ab (`atMost`), damit ein entferntes Element nichts aufhält. Nach einer sichtbaren Bewegung (über 0,3 s) nimmt „Wiederholen“ 0,5 s lang keinen Tipp an, damit ein später Tipp auf „Überspringen“ nicht die Rückfrage öffnet. Bei „Bewegung reduzieren“ springt jede Bewegung ans Ende. Abweichend vom Grundsatz oben stehen die Zeiten der Bewegungen nicht als CSS-Tokens, sondern als Konstanten an einer Stelle (`STAGE_MS` in `stagePlan.ts`, kurze Wechsel in der jeweiligen Komponente), weil Motion sie als Zahlen braucht und die Pläne in Unit-Tests ohne CSS laufen. *(neu in 0.32)*
- **Kleine Bewegungen (I3-B, Wunsch des Product Owners):** Was ein Knopf aufklappt, öffnet und schließt sich mit `Unfold` (`ui/components/Unfold.tsx`, 0,2 s Höhe und Deckkraft, bei Meldungen 0,15 s): Suchzeilen, „Neue Person“, die Catan-Farben im Ergebnisformular, „Pause nachtragen“ und Fehlermeldungen. Was sich schließt, ist für Bildschirmleser, Antippen und Tests sofort weg (`inert`, `aria-hidden`); abgeschnitten wird nur während der Bewegung, damit der Fokusrahmen offen sichtbar bleibt. Inhalt, der an seiner Stelle wechselt, blendet mit `Swap` (`ui/components/Swap.tsx`, 0,15 s) ein: Symbol von Pause und Weiter, Sortier-Symbol der Spielliste, das Datum (rutscht 8 px in Pfeilrichtung nach). Beim ersten Zeichnen bewegt sich nichts. Der Wechsel zu „Sieger oder Rangfolge“ bleibt ohne Bewegung, weil ein Einblenden der ganzen Zeilen aufblinkt (Product Owner). Wird die Spielliste umsortiert, gleitet jede Karte von ihrem alten Platz an den neuen (0,35 s); Suchen bewegt nichts. Plätze, Pokal und Reihenfolge folgen den Punkten erst, wenn ein Feld verlassen wird, nicht beim Tippen; falsche Punkte zeigt das Feld weiter sofort. Die neu sortierten Ergebniszeilen gleiten wie der Ring im Reihenfolge-Band von ihrem alten Platz an den neuen (0,25 s, ohne die Layout-Funktionen von Motion); der Pokal eines Siegers springt mit kurzem Wackeln auf 180 % und federt zurück, dazu breitet sich ein goldener Ring aus (0,9 s); ein Sieger nach Punkten beginnt erst, wenn die Zeilen geglitten sind. Im Blatt der Uhr öffnen sich neue Einträge des Verlaufs (nachgetragene Pause, Pause nach „Anhalten“, Strecke nach „Fortsetzen“); nach „Anhalten“ und „Fortsetzen“ scrollt der Verlauf bis „jetzt“, weil sich dort etwas ändert, und zwar im selben Takt wie das Aufklappen (das Ende wird in jedem Bild nach dem Schreiben der Höhen nachgeführt, `frame.postRender`); eine gelöschte Pause samt Strecke danach schließt sich, bevor sie verschwindet. „jetzt“ bleibt auch angehalten stehen: Der Punkt wird weich grau, daneben steht „Pause“ statt „läuft“. Geänderte Uhrzeiten bewegen nichts. Eine abgelehnte Uhrzeit wackelt einmal. Der runde Knopf wechselt weich von der Akzentfarbe zu Grün, die Zeit der kleinen Uhr weich zu Grau: Motion bewegt dafür eine CSS-Variable je Element (`--resume`, `--paused`), die `color-mix` zwischen zwei Tokens mischt (Stylelint erlaubt `color-mix` dort wie im Druckzustand). Bewegungen mit `animate()` fragen „Bewegung reduzieren“ selbst ab. *(neu in 0.41)* Beim Bewegen schneidet `Unfold` mit `overflow: clip` ab, nicht mit `hidden`: Ein mit `hidden` abgeschnittener Bereich lässt sich im Inneren noch verschieben (etwa vom Browser, wenn ein Feld darin den Fokus bekommt) und springt offen zurück; ein Tipp genau dazwischen ging verloren. *(neu in 0.97, #132)* Schließt sich etwas am Ende einer Seite, fährt die Seite in denselben 0,2 s mit nach oben. `Unfold` gibt Motion dafür die gemessene Höhe vor: Von `auto` aus misst Motion zuerst mit der Höhe 0, die Seite ist einen Moment lang kurz, und der Browser setzt sie sofort nach oben. „Wer ist wer?“ im Import nutzt deshalb auch `Unfold`, mit `isStill` ohne Gleiten beim Öffnen; vorher hielt der nicht abgeschnittene Inhalt die Seite unsichtbar lang, und „Weiter“ rutschte auf leeren Grund. *(neu in 0.104, K-57)*
- **Ausgegraute Speichern-Knöpfe (seit I3-B im Ergebnisformular, für alle Formulare seit I3-C2, Wunsch des Product Owners 25.11.2026):** Fehlt etwas, ist der Knopf nicht `disabled`, sondern `aria-disabled` und sieht nur ausgegraut aus; Antippen ruft `nudgeMissing` (`ui/components/nudge.ts`) auf: Es holt das erste mit `data-need` markierte Element sanft ins Bild (bei „Bewegung reduzieren“ ohne Gleiten) und lässt alle fehlenden einmal golden aufleuchten, ohne Rot und ohne Text. So arbeiten Ergebnisformular, Tisch-Editor, Spiel-Editor, „Neue Person“, Umbenennen und das Einstellungsblatt des Notizblocks. Schritt-Knöpfe der Partie („Weiter“, „Wiederholen“) bleiben gesperrt. *(neu in 0.46)*
- **Statistik (I3-D):** Die Teile steigen beim Öffnen nacheinander auf (`Rise`, 0,5 s, je Teil 0,04 s später). `StatsMotion.tsx` bündelt die übrigen Bewegungen ohne React-Zustand pro Bild: `CountUp` zählt Zahlen in 0,8 s hoch und schreibt den Text über `animate` direkt ins Element, `GrowBar` lässt Balken über `scaleX` bzw. `scaleY` wachsen, `SlidingSegments` holt das gewählte Segment ins Bild; seine Markierung gleitet mit `GlideMarker` (`ui/components`, Feder über `left` und `width`). Seit dem 27.11.2026 gleitet die Markierung so in jeder Auswahl der App: Segmente der Spieloptionen, der Spielversion im Ergebnis, der Blätter des Notizblocks, die Spielbindung eines Tisches und der Balken unter den Reitern. Der Baustein sucht die gewählte Option über `aria-pressed`, `aria-checked` oder `aria-selected` unter seinen Geschwistern und folgt Größenänderungen per `ResizeObserver`. Ändert sich die Reihenfolge (anderes Kriterium, anderer Filter), gleiten Podest, Rangliste und Plätze an ihren neuen Ort: `useGlide` misst die mit `data-flip` markierten Elemente vor und nach dem Zeichnen (`useLayoutEffect`) und animiert den Unterschied (FLIP); so braucht die App weiterhin kein `domMax` für Layout-Animationen. Bei „Bewegung reduzieren“ stehen Zahlen, Balken und Reihenfolge sofort. Die Blätter von unten (`ui/components/BottomSheet`: Zeitraum und Erklärung der Statistik, die Blätter des Notizblocks) gleiten herein und lassen sich nach unten wegwischen, am Griff oder am Inhalt, solange er oben steht; wie beim Blatt der Uhr schließen 90 px oder ein schneller Wisch ab 40 px, sonst federt das Blatt zurück, der Hintergrund blendet mit. Das Ziehen läuft über Touch- bzw. Zeigerereignisse auf einem Motion-Wert, weil Motions eigenes Ziehen `domMax` bräuchte. *(neu in 0.49)*
- **Taste der Bildschirmtastatur (K-22, Wunsch des Product Owners 29.11.2026):** Sie speichert nie, das tut der Knopf. Die Felder eines Abschnitts bilden eine Kette (`fieldChain` in `ui/components/fieldChain.ts`): `enterKeyHint` zeigt „Weiter“, die Taste springt ins nächste Feld der Kette, im letzten zeigt sie „Fertig“ und schließt die Tastatur; nicht beschreibbare Felder werden übersprungen. Die Punkte im Ergebnis füllen nur Lücken (`emptyFieldChain`, seit K-32, Meldung des Product Owners 02.12.2026): „Weiter“ springt zum obersten leeren Feld in der Reihenfolge des Bildschirms, auch über dem aktuellen, und überspringt ausgefüllte; ist kein anderes leer, zeigt die Taste „Fertig“. Leere Zeilen stehen immer unten, es geht also von oben nach unten, wie im Notizblock (US-NB-02 AK-3). Bis K-32 folgten die Punkte den Plätzen am Tisch und sprangen auf dem Bildschirm hin und her, weil die Zeilen nach Punkten umsortieren. Ketten: Punkte je Person im Ergebnis (eintragen, bearbeiten, aus der Partie und aus dem Notizblock), Spieldauer Stunden → Minuten, die Eingabeleiste des Notizblocks (seit I3-C2). Ein Feld allein schließt die Tastatur nur (`closeKeyboardOnEnter`): Name im Tisch- und Spiel-Editor, Pausenminuten der Uhr, eigener Zielwert des Notizblocks. Notizen bekommen eine neue Zeile, Datum und Uhrzeit sind Auswahlräder ohne Tastatur, Suchfelder schließen sie mit „Suchen“, und die kleinen Fenster „Neue Person“ und „Umbenennen“ speichern per Taste, weil sie nur den Namen haben. *(neu in 0.50, geändert in 0.61)*
- **Vorübergehende Meldungen (I4-C, Design U1, X1, Wunsch des Product Owners 04.12.2026):** Eine Meldung auf Zeit, etwa „Wiederhergestellt · Rückgängig“, schwebt oben über dem Inhalt und verschiebt ihn nie (`FloatingBanner`, `ui/components/FloatingBanner.tsx`). Eine Linie unten zeigt die verbleibende Zeit; Wischen nach oben oder zur Seite und ein Tipp auf den Text schließen sie, ein kurzes Ziehen springt zurück, der Knopf darin tut sein Eigenes. Der Finger bewegt Motion-Werte; `AnimatePresence` mit `mode="wait"` zeigt immer nur eine. Das Wischen liefert `useSwipeAway` (`ui/components/useSwipeAway.ts`); auch die Karte „Ergebnis gespeichert“ auf dem Start nutzt es und behält ihr Aussehen und ihre Dauer: Ein Tipp öffnet weiter das Ergebnis (NB1), ein Wischen schließt sie und gilt nie als Tipp. Dauerhafte Zustände, etwa der Hinweis zum Datenverlust, sind keine solchen Meldungen. *(neu in 0.68)* Auf dem Start schweben „Aktualisiert auf …“ (`FloatingBanner` mit `isOverStart`) und die Karte „Ergebnis gespeichert“ genau über dem Platz von Logo und Hinweisen, gleich breit, und verdecken nie „Notizblock“ (K-37 T2). *(ergänzt in 0.70)* Seit I4-D zeigen alle diese Meldungen ihr Symbol in einem Kreis von 32 px auf der Akzentfarbe, bei Warnungen auf der Warnfarbe (Design K1): Haken, Update, Rückweg, bei einer Sperre durch Partie oder Notizblock ein Schloss, sonst ein Ausrufezeichen (W2). Die Symbole (`SymbolIcon`) sind auf ihre optische Mitte gesetzt, der Inhalt steht mittig über der Zeitlinie. Die Karte „Ergebnis gespeichert“ behält ihren Pokal. *(ergänzt in 0.69)* Die Linie läuft als ganzes `transform`, das der Browser ohne den Hauptthread bewegt. Wechselt mit der Meldung das Design (US-GB-01 AK-5, AK-6), wartet ihre Zeit mit `holdMs` = `LOOK_HOLD_MS` (0,8 s) bei voller Linie, weil der Übergang die Seite kurz anhält und die Linie sonst springt. *(ergänzt in 0.95)*
- CSS-Animationen (`animation`, `transition`, `@keyframes`) verbietet Stylelint, damit es genau einen Weg für Animationen gibt; Mikroanimationen bei Hover und Berührung (NFA-GB-04) nutzen `whileHover` und `whileTap` von Motion.
- **Druckzustand (seit K-4, NFA-GB-04):** Alle Knöpfe und Links sind `PressableButton` bzw. `PressableLink` (`ui/components/Pressable.tsx`); ESLint verbietet nackte `button`, `a`, `Link` und `NavLink` außer in diesen Bausteinen, der Kartenhand (eigenes Anheben aus K-3) und dem Fehlerbildschirm. `whileTap` animiert nur die CSS-Variable `--press` von 0 auf 1; das Aussehen steht in `Pressable.module.css`, die Stärken als Tokens (`--press-lift`, `--press-darken`, `--press-shimmer`). Knöpfe, Pillen und Zeilen schimmern schnell (90 ms hin, 220 ms zurück) in ihrer eigenen Textfarbe, gefüllte Knöpfe also weiß; Karten und Plätze am Tisch (`look="card"`) heben sich weich um 3 px mit zusätzlichem Schatten und werden dunkler (180 ms hin, 300 ms zurück). Eigene CSS-Eigenschaften (`translate`, `filter`, `box-shadow` nur bei Knöpfen) kollidieren nicht mit `transform` und Schatten der Komponenten. Bei „Bewegung reduzieren“ werden Karten nur dunkler. Der Druckzustand beginnt sofort, der Seitenwechsel beim Loslassen ebenfalls. Links sind nicht ziehbar (`draggable={false}`), sonst schluckt Safari das Loslassen nach einer Bewegung. Global gilt: keine Tipp-Markierung (`-webkit-tap-highlight-color`), keine Linkvorschau (`-webkit-touch-callout`) und kein Markieren (`user-select`) außer in Textfeldern; das Browsermenü bei langem Drücken mit Finger oder Stift unterdrückt `suppressTouchContextMenu` (`ui/components/touchMenu.ts`) einmal für das ganze Dokument, der Rechtsklick mit der Maus und das Menü in Textfeldern bleiben. Referenz `docs/design/k4-touch-final-preview.html`. Knöpfe ohne eigene Fläche schimmern nur in ihrer sichtbaren Form, nie als Rechteck ihrer Tippfläche: eine Kapsel oder ein Kreis um den Inhalt, die Tippfläche bringt ein unsichtbares `::before` auf 44 px (Uhrzeit der Übersicht, „+ Pause“, Papierkorb, „Diagnose“); der Griff des Uhrfensters schimmert gar nicht, sein Balken wird heller und breiter (Product Owner 22.11.2026). Der Inhalt eines Knopfs oder Links nimmt keine Zeiger an (`:where(.card, .control) *` mit `pointer-events: none`, schwächer als jede Regel einer Komponente): Ein Tipp trifft immer das Element selbst. Verschwindet Inhalt unter dem gedrückten Finger, etwa das alte Wort einer Überblendung, verwerfen WebKit und Chromium sonst den Klick (K-29). *(neu in 0.18, ergänzt in 0.42 und 0.59)* Seit I6-D hebt sich auch eine gedrückte Karte der aufgefächerten Kartenhand (8 px, bis dahin nur in der eingefahrenen). *(ergänzt in 0.96)*
- **Hover am PC (I6-D, Design H1, NFA-GB-04, Referenz `docs/design/i6d-hover-page-change-final-preview.html`):** Unter dem Mauszeiger antworten dieselben Bausteine wie beim Drücken, nur schwächer: Karten heben sich um 2 px und werden etwas heller, Knöpfe, Pillen und Zeilen schimmern mit 7 % ihrer Textfarbe, eine Karte der Kartenhand steigt um 6 px. `whileHover` animiert nur die CSS-Variable `--hover` (0,16 s), das Aussehen steht neben dem Druckzustand in `Pressable.module.css`, die Stärken als Tokens (`--hover-lift`, `--hover-light`, `--hover-shimmer`). Beim Drücken übernimmt der Druckzustand, beide addieren sich nie. Motion übergeht dabei Finger, auf Handy und Tablet bleibt nach dem Antippen also nichts angehoben. Gesperrte und ausgegraute Knöpfe (`disabled`, `aria-disabled`) bleiben ruhig, auch wenn sie unter dem Zeiger gesperrt werden. Bei „Bewegung reduzieren“ werden Karten nur heller. Der Mauszeiger ist über allem Anklickbaren die Hand, über Gesperrtem der Pfeil; das regelt `global.css` einmal für Links, Knöpfe und Beschriftungen. *(neu in 0.96)*
- **Seitenwechsel (I6-D, Design S1):** Die alte Seite blendet in 0,14 s in die neue über (`usePageDissolve` im Rahmen); die neue ist dabei sofort bedienbar. Die erste Fassung blendete die neue Seite aus dem leeren Hintergrund ein. Dabei war der Bildschirm bei jedem Wechsel kurz fast leer, auch der Zurück-Knopf an derselben Stelle, und das wirkte wie Flackern (Rückmeldung des Product Owners, 23.12.2026). Jetzt bleibt die alte Seite stehen, bis die neue gefüllt ist: Viele Seiten zeigen zuerst nur ihren Kopf und einen Moment später ihren Inhalt aus der Datenbank. Ob eine Ansicht noch auf Daten wartet, weiß `useRead` (`infra/db`), über das alle Lesehooks lesen (`isWaitingForData`). Sind die Daten da, wartet der Rahmen noch ein Bild, in dem der Browser die Seite anordnet und an ihre Scrollposition bringt; insgesamt wartet er höchstens 1 s. So lange ist die neue Seite verdeckt. Danach verblasst die alte Seite über der neuen, zuerst schnell, damit alte und neue Schrift nur für einen Augenblick übereinanderstehen. Ein Seitenwechsel ist es, wenn React das `main` der Ansicht austauscht. Ein `MutationObserver` am Rahmen erfährt davon, bevor der Browser zeichnet, und legt den herausgenommenen Inhalt unverändert, auch an seiner alten Scrollposition, über die neue Seite, unerreichbar für Finger, Tastatur und Bildschirmleser (`inert`, `aria-hidden`). Reiter, Filter und die Schritte einer laufenden Partie wechseln innerhalb ihrer Seite und bleiben ohne Überblenden, ebenso die erste Seite nach dem Start der App. *(neu in 0.96)*
- **Kopf beim Hochscrollen (I6-D2, E-115, Design A3, F2, B2, L1, P1, Referenz `docs/design/i6d2-returning-head-final-preview.html`):** Jede Seite setzt ihren Kopf mit `PageHead` (`ui/components`): Zurück, Bild, Titel, Knöpfe. Beim Lesen nach unten verlässt er das Bild, beim Hochscrollen kommt er zurück.
  - **Teile:** Kopf, Filter (`StickyBar`) und Reiter (`Tabs`) melden sich beim `HeadPartsProvider` der Seite und bewegen sich gemeinsam. Hinter ihnen liegt eine einzige durchscheinende Fläche (`--color-sticky-glass`, `--shadow-sticky-bar`), sonst sähe man zwischen den Leisten eine Naht. Ab 1000 px Breite rücken die Reiter in 0,16 s in die Zeile des Kopfs, ein langer Titel steht dort in zwei Zeilen; darunter bleiben sie oben auf der Seite. Ob sie in die Zeile gehören, sagt allein das Stylesheet (`Tabs.module.css`).
  - **Regeln:** reine Funktionen in `returningHead.ts`: Weg, Anteil im Bild nach jeder Bewegung, Lage der drei Teile. Der Kopf folgt dem Finger 1 : 1. Ruht die Seite 140 ms und liegt kein Finger mehr auf, rastet er dort ein, wo er näher ist. Ganz oben liegt alles genau an seinem Platz auf der Seite.
  - **Nur von Hand:** Zurück kommt er nur, wenn Finger, Mausrad oder Tasten die Seite bewegen. Scrollt die App selbst oder wird eine Liste kürzer, bleibt er weg. Das Nachfedern am Rand der Seite unter iOS zählt nicht als Hochscrollen (`placeInPage`), das Ziehen zum Markieren auch nicht. Bekommt ein Teil den Tastaturfokus, kommt der Kopf ins Bild.
  - **Technik:** Die Teile sind `position: sticky`; `useReturningHead` schreibt je Scroll-Ereignis nur ihr `top`, nie über React. Gemessen wird nur zu Beginn einer Bewegung und wenn sich eine Größe ändert. Ist der Kopf im Bild, hält `scroll-padding-top` den Platz frei, damit nichts hinter ihm landet. Kopf, Filter und Reiter selbst nehmen sich davon aus (`--head-scroll-margin`), sonst schöbe der Browser die Seite bei jedem Tabulator-Schritt weiter.
  - **Tippen im zurückgekommenen Kopf (Product Owner 25.12.2026):** Die Seite springt nicht, sie gleitet in 0,4 s nach oben (`glideToTop` in `glideScroll.ts`); wer sie dabei berührt oder das Rad dreht, übernimmt. So lange steht `overflow-anchor: none` auf der Ansicht: Chromium hält den Inhalt sonst selbst an seiner Stelle, wenn darüber etwas aufklappt, und die Seite ruckte auf langsamen Geräten ein Bild lang zurück. Feld der Suche und „Neue Person“: `useFocusAtTop` statt `autoFocus`; erst beginnt das Gleiten, dann kommt der Fokus ohne Scrollen, weil WebKit sonst ein Bild lang den Seitenanfang zeigt. Ist das Feld offen, aber weit weg, führt derselbe Knopf dorthin zurück, statt es ungesehen zu schließen (`leadTo`). Alle Suchen teilen `useSearch`, `SearchButton` und `SearchRow`. Sortieren: `useGlideUpAfter` beginnt an der Stelle des Tippens, sobald die neue Reihenfolge steht; WebKit setzt die Seite beim Umsortieren sonst von selbst auf den Anfang.
  - **Gleiten der App (K-58):** Zu Aufgeklapptem (`Unfold`), Fehlendem (`nudgeMissing`) und Hervorgehobenem (`lightUp`) führt `glideIntoView` in `glideScroll.ts`, nicht `scrollIntoView` mit `behavior: 'smooth'`: Das Gleiten des Browsers läuft unter dem Finger weiter, der Tipp endet auf dem Nachbarn, und der Browser meldet keinen Klick. Das eigene Gleiten hält bei Berührung oder Mausrad sofort an, und die Seite bleibt dort stehen; nach dem Anhalten schreibt es nichts mehr, weil `stop()` von Motion die Bewegung sonst noch bis zum aktuellen Zeitpunkt vorrückt. Je Ansicht gibt es nur ein Gleiten, ein neues löst das laufende ab; nur auf dem Weg ganz nach oben hält die Seite nicht für etwas an, das dort aufklappt. Liegt beim Ende des Aufklappens schon ein Finger auf der Seite, etwa auf der Zeile, die den Inhalt wieder schließt, gleitet nichts. Bei „Bewegung reduzieren“ steht die Seite sofort am Ziel. *(neu in 0.104)*
  - **Neuer Inhalt unter Filter und Reitern:** `useContentBelow` meldet dem Kopf, was gewählt ist (`listOf` an der `StickyBar`, gewählter Reiter). Eine Liste beginnt dann direkt unter dem Filter; die Statistik bleibt an ihrer Stelle, damit man dieselbe Auswertung für ein anderes Spiel sieht.
  - **Seitenwechsel:** Eine verlassene Seite behält ihren Kopf, bis sie verblasst ist. Er gleitet dabei in 0,16 s an den Platz des Kopfs der neuen Seite, sonst stünde Zurück einen Moment doppelt da.
  - **Ausnahmen:** Ein Kopf nur mit Namen kommt nicht zurück (Verwaltung, Einstellungen, auf dem Handy „Daten“). Im Ablauf einer Partie und im laufenden Notizblock steht er fest (`isStill`).
  - **Tests:** `returningHead.test.ts`, `PageHead.test.tsx`, `SearchControls.test.tsx`, `returningHead.spec.ts` und der Grenzfall-Test. Playwrights WebKit unter Windows zeichnet keine Unschärfe (`backdrop-filter`); dort scheint der Inhalt schärfer durch als in Safari. Knöpfe im zurückgekommenen Kopf tippen Tests nach ihrer Lage an (`tapInHead`), denn `click()` verschiebt in WebKit vorher die Seite. Zwischenbilder des Gleitens verlangen sie nur in Chromium: WebKit ohne Grafikkarte braucht auf GitHub für ein einzelnes Bild mitunter länger als das ganze Gleiten (gemessen 450 von 400 ms); dort zählt, dass schon das erste Bild nicht oben steht. *(neu in 0.99)*
- **Einbindung (seit K-3):** `AppLayout` lädt Motion über `LazyMotion` mit `domAnimation` im strikten Modus; animierte Elemente sind deshalb `m.div` usw., nicht `motion.div`. Braucht eine spätere Animation Ziehen oder Layout-Animationen, wechselt die App auf `domMax`. `MotionConfig reducedMotion="user"` folgt der Systemeinstellung „Bewegung reduzieren“: Bewegungen springen dann ans Ziel, Ein- und Ausblenden bleibt. Motion vergrößert das Bündel um rund 32 kB (gzip). Eine Abfolge von Transformationen, die von der Reihenfolge von Motion abweicht, legt `transformTemplate` fest (Kartenhand: erst drehen, dann entlang der Karte verschieben wie in D-3). *(neu in 0.16)*
- **Meldungen über Seitenwechsel (I5-B):** Meldungen, die eine Navigation überleben müssen, etwa „„Freitagsrunde“ gelöscht · Wiederherstellen“ nach dem Rücksprung zur Liste, zeigt eine gemeinsame Stelle im Rahmen (`MessageHost` in `AppLayout`, `useMessages()` mit `show` und `openSheet`); sie nutzt `FloatingBanner` und öffnet Blätter wie das des Sicherungspunkts über der aktuellen Seite. Die Aktion der Meldung läuft in einem Übergang (`startTransition`), damit ein unerwarteter Fehler beim Fehlerbildschirm landet (ADR-025). Wiederherstellen mit „Rückgängig“ danach liegt in `useRestoreSnapshot` und gilt gleich im Reiter „Sicherung“ und nach dem Löschen. *(neu in 0.82)*
- **Bestätigungen nach Löschen und Ändern (I5-C, Spezifikation 3.10):** Alle Stellen, an denen gelöscht oder geändert wird, melden sich über `useChangeMessages()` (`ui/views/data/ChangeMessages.tsx`): `deleted` mit Papierkorb und „Wiederherstellen“, `changed` mit Haken, „Wiederherstellen“ nur, wenn ein Sicherungspunkt entstand. Der Knopf öffnet über `openSheet` das Blatt genau dieses Sicherungspunkts (`RestoreFromMessage`). Dafür liefern `ResultService.delete` den Sicherungspunkt „Vor Löschen“, `ResultService.edit` und `MasterDataService.changeCustomGameScoring` den Sicherungspunkt „Vor Bearbeiten“ oder `null`, wie die Löschmethoden aus I5-A. Ein Ergebnis ohne Sicherungspunkt hat sich nicht geändert und bekommt keine Meldung. Die Dauern stehen einmal in `MessageHost`: mit Knopf 10 s (`MESSAGE_MS`), ohne 3 s (`SHORT_MESSAGE_MS`). *(neu in 0.83)*

### 13.7 Diagramme (ADR-021)

~~Zwei eigene SVG-Komponenten: Liniendiagramm der kumulierten Siege und Verteilungsdiagramm der Siege mit Anteil der Unentschieden.~~ *(bis 0.52)* Eine eigene SVG-Komponente `WinsChart` (`ui/views/statistics`): das Liniendiagramm der kumulierten Siege (US-ST-04, E-60). Die Daten liefert `core/stats` (`winProgression`) bereits fertig aufbereitet; die Komponente zeichnet nur. Farben kommen aus den Gruppenfarben-Tokens, Beschriftungen aus den Sprachdateien. *(geändert in 0.53)*

- **Geometrie:** reine Funktionen in `winsChartGeometry.ts` (Achsenwerte mit höchstens fünf runden Werten, x je Partie, Pfad, Abstand der Münzen, Jahreswechsel); die Komponente misst nur ihre Breite (`ResizeObserver`, externes System). Die Höhe wächst mit der Zahl der Personen und der Breite (140 bis 260 px).
- **Bedienung:** Pointer-Ereignisse auf der Zeichenfläche mit `touch-action: pan-y`: Ein Tippen wählt die Linie mit dem kürzesten Abstand zum Finger, gemessen zur ganzen Linie mit den Schrägen zwischen zwei Partien und dem Start, bis 22 px; bei gleichem Abstand die oben gezeichnete *(geändert in 0.85, K-47)* (Hervorheben), ein seitliches Ziehen ab 8 px liest Partien ab, senkrechtes Ziehen scrollt die Seite; mit der Maus genügt das Darüberfahren. Die Fläche ist fokussierbar, Pfeiltasten wählen die Partie, Escape beendet. Zustand ändert sich nur, wenn eine andere Partie dran ist, nicht je Bild.
- **Bewegung:** Motion zeichnet die Linien über `pathLength` von links, sobald die Zeichenfläche zur Hälfte zu sehen ist (Motion `inView`), erneut wenn Daten, Filter oder Breite wechseln; danach springen die Münzen auf. Beim Hervorheben wird die Linie weich dicker, die Münzen blenden ohne Verzögerung mit ihren Linien, die Zeile oben blendet über; beim Ablesen gleiten die Münzen auf den Stand und der Punkt der Sieger leuchtet einmal auf. Bei „Bewegung reduzieren“ entfällt alles (13.6). *(ergänzt nach der Abnahme, 30.11.2026)*
- **Bewegung der ganzen Seite (Product Owner 30.11.2026):** Jede Bewegung der Statistik beginnt erst, wenn ihr Teil zu sehen ist: `whenVisible` in `StatsMotion` startet Zahlen (`CountUp`, auch die Werte der Rekorde), Balken (`GrowBar`) und den Platzbalken (`RevealBar`, deckt sich von links auf) erst bei halber Sicht und beobachtet dafür das Elternelement, weil ein auf 0 skalierter oder weggeschnittener Balken keine Fläche hat; nur Podest und Serie steigen beim Öffnen auf. Die Abschnitte darunter stehen fest; ihre Zeilen (Rangliste, Plätze, Spiele, Rekordkarten, markiert mit `data-reveal`) erscheinen einzeln, sobald sie knapp über dem unteren Rand sind (`useRowReveal`, ein `IntersectionObserver` für die ganze Seite): Sie steigen 10 px auf und blenden ein, gleichzeitig eintretende Zeilen folgen einander innerhalb von 0,4 s; Balken und Zahlen einer Zeile starten kurz nach ihr. Neue Zeilen nach einem Filterwechsel oder nach dem Laden der Partien erscheinen ebenso. Ohne `IntersectionObserver` (Tests in jsdom) beginnt alles sofort. Auf dem Podest stehen die Sockel fest in ihren Spalten, die Personen liegen als eigene Liste (`display: contents`) in derselben Zelle über ihrem Sockel und gleiten beim Wechsel des Kriteriums auf ihre neue Stufe; ihre Zahl zählt vom alten Wert um.
- **Barrierefreiheit:** Die Zeichnung ist ein Bild (`role="img"`) mit einer Beschreibung aller Stände; die Münzen sind Knöpfe mit dem Namen der Person.

---

## 14. Teststrategie

### 14.1 Überblick

| Ebene | Werkzeug | Gegenstand | Wann |
|---|---|---|---|
| Unit-Tests | Vitest | `core`, `games`, `app` (mit Speicher-Attrappen; einen Neustart bildet ein neuer Dienst auf derselben Attrappe ab); Mindestabdeckung 90 % für `core` und `games` | `npm test`, in `npm run check` mit Abdeckungsprüfung |
| Eigenschaftstests | Vitest mit fast-check | Invarianten über viele zufällige Fälle mit festem Startwert | `npm test` |
| Exakter Nachweis | Vitest | Verzerrungsfreiheit von `uniformIntFromWords` | `npm test` |
| Statistische Tests | Vitest, eigene Suite | Gleichverteilung mit dem echten Generator, auch über ganze Generierungen; Sackgassenquote | `npm run test:stat`, vor jedem Merge nach `main` |
| Datenbanktests | Vitest mit `fake-indexeddb` (je Test eine eigene `IDBFactory`); in Komponententests zusätzlich global eingebunden, weil Dexies Live-Abfragen ein globales IndexedDB voraussetzen | Repositories, Transaktionen, Migrationen, Sicherungspunkte; Neustart über eine neue Verbindung zur selben `IDBFactory` | `npm test` |

Komponententests rendern über `renderWithApp` mit einem Daten-Router (`createMemoryRouter`) wie die App, damit `useBlocker` funktioniert. *(neu in 0.14)*
| Komponententests | Vitest mit React Testing Library | Formulare, Dialoge, Entscheidungsdialoge beim Import | `npm test` |
| Ende-zu-Ende-Tests | Playwright (Chromium, WebKit; Smartphone- und Tablet-Formate) | Vollständige Abläufe im Browser | `npm run test:e2e`, vor jedem Merge |
| Manuelle Abnahme | Checkliste | Echte Geräte: Android (Brave), iPhone und iPad (Safari), Windows (Brave) | Vor jedem Release |
| Statische Prüfung | TypeScript, ESLint, Stylelint, Prettier, dependency-cruiser | Typen, Projektregeln, Form, Schichten | `npm run check` |
| Konventionen auf GitHub | commitlint, Herkunftsprüfung | Titel des Pull Requests; Pull Requests nach `main` nur aus `develop` oder `hotfix/…` | bei jedem Pull Request (16.3) |

`npm run check` bündelt Typprüfung, Lint-Regeln, Formatprüfung, Schichtprüfung und Unit-Tests mit Abdeckungsprüfung. Vor jedem Pull Request führt Claude Code `npm run check` aus und `npm run test:e2e` voll oder gezielt, soweit es für die Änderung sinnvoll ist, vor einem Pull Request nach `main` zusätzlich `npm run test:stat`; bei reinen Doku-Änderungen entfallen die lokalen Prüfungen (Entwicklungsrichtlinien 3.6). Dieselben Prüfungen laufen auf GitHub und sperren den Merge, bis sie bestanden sind (EP-06, 16.3).

### 14.2 Deterministische Tests

Für reproduzierbare Tests gibt es unter `tests/support` zwei Testquellen:

- `SeededRandomSource`: ein einfacher Generator mit Startwert (z. B. xoshiro128\*\*), für Abläufe und Eigenschaftstests.
- `ScriptedRandomSource`: liefert eine vorgegebene Folge von Werten, um gezielt Fälle herzustellen, etwa eine bestimmte Sackgasse oder eine bestimmte Reihenfolge. Ist die Folge aufgebraucht, wirft sie einen Fehler; so fällt auf, wenn der Code öfter zieht als erwartet.

Beide Testquellen haben eigene Tests in `tests/support` (Referenzwerte von xoshiro128\*\*, Prüfung der vorgegebenen Werte); das Vitest-Projekt `unit` führt sie mit aus.

Mit ihnen werden unter anderem alle Abnahmekriterien zu LS, PL und SR automatisiert geprüft (NFA-EW-07), darunter die Schlangenreihenfolge, Siedlung und Stadt bei Städte & Ritter, die Abstandsregel, die angrenzende Straße und die Wiederholungsregeln aus Spezifikation 3.1.

**Eigenschaftstests** prüfen Aussagen, die für jeden Ablauf gelten müssen, über tausende Fälle: Jedes Gebäude steht auf einer Inlandkreuzung ohne belegten Nachbarn; jede Straße grenzt an ihr Gebäude; nach jeder Wiederholung sind genau die erwarteten Schritte verworfen; bei 2 und 3 Personen braucht die Platzierung nie mehr als einen Versuch.

### 14.3 Exakter Nachweis der Verzerrungsfreiheit

Ein statistischer Test kann eine Verzerrung nur mit einer gewissen Wahrscheinlichkeit erkennen. Für die Umrechnung von Zufallswerten in Auswahlentscheidungen gibt es deshalb einen exakten Nachweis:

```ts
// core/random/uniform.test.ts (Skizze)
it('bildet die angenommenen Eingabewerte auf jedes Ergebnis gleich oft ab', () => {
  const bits = 10;                                   // 1.024 mögliche Eingabewerte
  const range = 2 ** bits;
  for (let n = 1; n <= range; n++) {
    const counts = new Array(n).fill(0);
    for (let x = 0; x < range; x++) {               // jeden Eingabewert genau einmal anbieten
      let calls = 0;
      const result = uniformIntFromWords(n, () => (calls++ === 0 ? x : 0), bits);
      if (calls === 1) counts[result]++;             // x wurde angenommen, nicht verworfen
    }
    expect(new Set(counts).size).toBe(1);            // alle Ergebnisse exakt gleich häufig
  }
});
```

Wird ein Eingabewert verworfen, fragt die Funktion ein zweites Mal; dieser Fall wird nicht gezählt. Weil `uniformInt` dieselbe Funktion mit 32 Bit verwendet, belegt der Test die Verzerrungsfreiheit des Produktivcodes, nicht einer Nachbildung. Ein zweiter Test prüft, dass verworfene Werte genau die Werte ab `limit` sind.

Nur dieser Nachweis kann eine Modulo-Verzerrung finden: Mit 32-Bit-Werten läge sie in der Größenordnung 10⁻⁹, weit unter dem, was die statistische Suite erkennt (14.4). Dasselbe gilt für die Verschiebung der gezeigten Gebäude durch das verdeckte Neulosen (5.4): Statistisch wäre schon die −0,073 % beim ersten Gebäude erst mit rund 250 Millionen Ziehungen zu sehen. *(neu in 0.88, S-6 der Prüfung von Zufall und Fairness)*

Die Sackgassen weist ebenso ein Test ohne Zufall exakt nach (K-15, S-1): `tests/support/placementEnumeration.ts` geht alle Belegungen durch, die ein Durchlauf des Planers erreichen kann, und rechnet die Wahrscheinlichkeiten mit ganzen Zahlen (`bigint`) aus. `planner.test.ts` prüft damit: Bei 2 und 3 Personen endet kein Durchlauf in einer Sackgasse; bei 4 Personen genau 1/4096 der Durchläufe, und die einzige Sackgasse sind die sechs B-Kreuzungen; das erste gezeigte Gebäude steht auf einer B-Kreuzung mit 4092/4095 · 1/24, auf jeder anderen mit 4096/4095 · 1/24. *(neu in 0.88)*

### 14.4 Statistische Tests

Die statistische Suite prüft mit dem echten `CryptoRandomSource` und jeweils 100.000 Ziehungen (NFA-ZF-02):

| Prüfung | Kategorien |
|---|---|
| Person losen | n = 2 bis 12 Personen |
| Platzierungsreihenfolge | alle n! Reihenfolgen für n = 2, 3, 4 |
| Kreuzung | gültige Kreuzungen in zwei festen Brettzuständen: leer und mit vier der sechs B-Kreuzungen belegt *(geändert in 0.88, K-15)* |
| Kante | die 3 angrenzenden Kanten eines Gebäudes, an je einer Kreuzung der Arten A, B und C (5.4) |
| Startrohstoffe mit Zurücklegen | 5 Rohstoffe je Ziehung |
| Startrohstoffe ohne Zurücklegen | alle geordneten Paare bei k = 2; verbleibende Rohstoffe je Ziehung |

Verfahren: Chi-Quadrat-Anpassungstest gegen die Gleichverteilung mit α = 0,001 je Test. Die kritischen Werte stehen als Tabelle in `tests/support`. Weil auch korrekter Code bei vielen Tests gelegentlich zufällig auffällt, wird ein fehlgeschlagener Test einmal wiederholt; erst ein zweiter Fehlschlag gilt als Fehler.

**Trennschärfe** *(neu in 0.88, S-6)*: Die Suite findet grobe Fehler sicher (eine Option, die nie kommt, ein falscher Vorrat, ein fehlerhaftes Mischverfahren), feine nicht. Ist **eine** Option bevorzugt, findet sie das mit 90 % Wahrscheinlichkeit erst ab dieser Größe (mit Wiederholungsregel, Werte aus der Prüfung von Zufall und Fairness vom 16.11.2026):

| Optionen | Beispiel | Anteil der bevorzugten Option, ab dem die Suite sie findet |
|---|---|---|
| 2 | Person n = 2 | 50,0 % → 50,7 % |
| 3 | Person n = 3, Straße | 33,3 % → 34,1 % |
| 6 | Person n = 6, Reihenfolge n = 3 | 16,7 % → 17,3 % |
| 12 | Person n = 12 | 8,3 % → 8,9 % |
| 24 | Kreuzung leeres Brett, Reihenfolge n = 4 | 4,2 % → 4,6 % |
| 120 | Rohstoffe, 120 Reihenfolgen | 0,83 % → 1,1 % |

Für einen Spieleabend reicht das: Eine Verzerrung unter einigen Prozent merkt niemand. Das Versprechen „exakt gleich“ (NFA-ZF-02) kann keine Statistik tragen; das tut der exakte Nachweis (14.3). Nicht statistisch zu sehen sind deshalb eine Modulo-Verzerrung und die Verschiebung durch das verdeckte Neulosen (5.4). Geprüft wird außerdem der Generator von Node, nicht der der Geräte; für die Geräte gibt es den Würfeltest der Diagnose (13.1).

**Wiederholungen** *(neu in 0.88, S-5)*: Ohne Fehler braucht in rund 1 von 33 Läufen ein Test die Wiederholung, die Suite scheitert zu Unrecht in rund 1 von 34.000 Läufen (29 Chi-Quadrat-Tests und die zwei Grenzen der Sackgassen-Messung, Stand K-16). Eine kleine echte Verzerrung zeigte sich zuerst als gehäufte Wiederholungen; der Job `stat` auf GitHub (nur bei Pull Requests nach `main`) zählt sie deshalb im Schritt „Count retries of the statistical suite“ und meldet sie als Warnung und in der Zusammenfassung des Laufs (K-15). Faustregel: Braucht derselbe Test in zwei aufeinanderfolgenden Läufen die Wiederholung (ohne Fehler etwa 1 zu einer Million), wird das untersucht, nicht hingenommen.

Zusätzlich misst die Suite für 4 Personen in beiden Spielversionen über 100.000 vollständige Platzierungen, wie oft verdeckt neu gelost werden musste. Das Ergebnis wird in `docs/test-reports/sackgassen.md` festgehalten (NFA-EW-08); `npm run test:stat` läuft mit dem ausführlichen Reporter und gibt die Messung bei jedem Lauf als Anmerkung aus. Erwartet sind 24,4 Sackgassen je 100.000 (exakt 1/4096, 14.3); liegt die Zahl außerhalb von 10 bis 43, scheitert der Test (K-15, S-2; ein fairer Lauf liegt dort in 0,055 % der Fälle). *(ergänzt in 0.88)*

**Ganze Generierungen** *(neu in 0.88, K-16)*: Die übrigen Prüfungen rufen die Bausteine einzeln auf. `tests/statistical/generation.stat.test.ts` lässt dagegen 100.000 Generierungen mit 4 Personen durch den echten Ablauf (`CATAN_GENERATION` mit Planer) und den echten Generator laufen und prüft: das erste Gebäude über die 24 Kreuzungen, die Zusammensetzung jeder Platzierung nach Kreuzungsarten A, B, C gegen die exakt gerechnete Verteilung (gezählt je Partie, weil die Gebäude einer Partie über die Abstandsregel zusammenhängen), die 24 Reihenfolgen und die Kante jeder Straße. Die Verschiebung durch das Neulosen kann sie nicht sehen (Trennschärfe oben); sie findet Fehler im Zusammenspiel der Bausteine. Die Suite braucht damit rund 70 Sekunden.

### 14.5 Ende-zu-Ende-Tests

Playwright-Szenarien (Auswahl):

- Vollständige Generierung mit 2, 3 und 4 Personen in beiden Spielversionen, mit allen Optionen und Wiederholungen.
- Neustart während einer Animation und nach einer Bestätigung (US-AB-05).
- Offline: alle Funktionen bei abgeschaltetem Netz (NFA-PL-03). Seit I1-D prüft `install.spec.ts` Manifest, Symbole und den Start ohne Netz. Der Offline-Test läuft nur in Chromium, weil Playwrights WebKit unter Windows jedes Neuladen im Offline-Modus abbricht, auch wenn ein Service Worker antwortet; Safari wird auf dem iPad geprüft (14.6). Alle übrigen Tests sperren den Service Worker (`serviceWorkers: 'block'`), damit sie nicht von seinem Cache abhängen. *(ergänzt in 0.15)*
- Export und Import mit allen Konfliktfällen; Rückgängig; Import aller Beispieldateien älterer Formatversionen.
- Sicherungspunkte: Auslöser, Aufbewahrung, Wiederherstellung, Sperren während einer Partie.
- Update: zwei aufeinanderfolgende Builds; neue Version bleibt nach Neustart inaktiv; während einer Partie Hinweis ohne Knopf; Sicherungsdialog; Sicherungspunkt „Vor Update“; Datenmigration.
- Netzwerkwächter: Jeder Test schlägt fehl, wenn eine Anfrage an eine fremde Adresse geht (NFA-DH-01).
- Darstellung: Smartphones im Hochformat, Tablets im Hoch- und Querformat ohne abgeschnittene Inhalte; Smartphones im Querformat zeigen nur den Hinweis zum Drehen (NFA-PL-04, E-29).
- Content-Security-Policy: Der Produktions-Build enthält das Meta-Tag aus 12.4.
- Fester Zufall (seit I2-C): `useSeededRandom(page, seed)` aus `tests/e2e/seededRandom.ts` ersetzt vor dem Laden der App `crypto.getRandomValues` durch Mulberry32 mit festem Startwert, sodass jeder Lauf dieselben Schritte lost. Der Produktions-Build bleibt unverändert; `crypto.randomUUID` arbeitet wie zuvor. Nur diese Datei darf `crypto` dafür verwenden (ESLint, Entwicklungsrichtlinien 8.2). `match.spec.ts` geht ganze Partien durch: 2, 3 und 4 Personen, beide Spielversionen, Startrohstoffe mit und ohne Zurücklegen, Reihenfolge selbst festgelegt, „Ohne Platzierung“, Wiederholen, Überspringen und Beenden. *(neu in 0.22)* Tests dessen, was nach dem Losen kommt (Antippen, Rückblick, Übersicht, Wiederholen), beginnen dagegen mit einer Partie, die `seedMatch` aus `tests/e2e/seedDatabase.ts` mit der Spiellogik und `SeededRandomSource` ausrechnet und direkt in die Datenbank schreibt (Entwicklungsrichtlinien 8.3). *(neu in 0.28)*
- Bewegungen der Karten (seit I2-E): `cardDraw.spec.ts` prüft sie im echten Tempo: Überspringen, Sperren während der Bewegung, Neustart mitten darin (FA-AB-07) und das Einsammeln der Reihenfolge nur nach „Wiederholen“ (E1). Die übrigen Partie-Tests (`match.spec.ts`, `board.spec.ts`, `layout.spec.ts`) laufen mit „Bewegung reduzieren“ (`reducedMotion: 'reduce'`), die Bewegungen springen dort ans Ende. Komponententests schalten Motion ganz ab (`MotionGlobalConfig.skipAnimations` in `tests/support/setupDom.ts`). *(neu in 0.32)*

Die Ende-zu-Ende-Tests laufen gegen `npm run preview`; lokal baut `npm run test:e2e` vorher den aktuellen Stand. Lokal laufen sie mit dem mkcert-Zertifikat über HTTPS; weil Playwrights WebKit unter Windows dem Zertifikatsspeicher von Windows nicht vertraut, ignorieren die Tests Zertifikatsfehler (die Seite bleibt ein sicherer Kontext). Auf GitHub laufen sie über `http://localhost`, das Browser ebenfalls als sicheren Kontext behandeln. Eine Fixture lässt jeden Test zusätzlich bei Fehlern in der Browser-Konsole fehlschlagen, darunter Verstöße gegen die Content-Security-Policy.

WebKit unter Windows nähert Safari an, ersetzt aber nicht den Test auf echten Apple-Geräten. Es zeichnet ohne Grafikkarte; mit sechs gleichzeitigen Läufen fror bei den langen Partie-Tests gelegentlich eine Seite ganz ein. Lokal liefen deshalb höchstens vier Tests gleichzeitig (`workers` in `playwright.config.ts`). *(neu in 0.23)* Seit die meisten Partie-Tests mit einer Partie aus `seedMatch` beginnen, laufen lokal wieder sechs gleichzeitig: drei volle Läufe damit waren fehlerfrei und etwa 15 % schneller als mit vier. Friert eine Seite wieder ein, geht es zurück auf vier. *(geändert in 0.28)* Am 12.11.2026 fror mit sechs wieder eine WebKit-Seite ein (I2-E); lokal laufen deshalb wieder vier. *(geändert in 0.32)* Auf GitHub laufen zwei gleichzeitig, und jeder Browser hat je Geräteart einen eigenen Rechner (16.3). Bis 0.96 waren es vier, Chromium und WebKit zusammen auf einem Rechner mit vier Kernen; ein Browser beschäftigt aber mehr als einen Kern. Im Container von GitHub dauerte derselbe WebKit-Lauf mit vier Browsern 5,3 und mit zweien 5,5 Minuten, jeder Test mit vieren aber doppelt so lange: Der längste brauchte 93 statt 48 % seiner 30 s. Weil die Rechner von GitHub bis zum Faktor zwei verschieden schnell sind (Bau der App in 16 bis 32 s) und die Suite mit jedem Bündel wächst, scheiterte #132 dreimal hintereinander. *(geändert in 0.97)* WebKit unter Linux zeichnet gelegentlich einige Sekunden lang nichts, auch bei wenig Last und in älteren Versionen; gemessen im Container von GitHub bis 5,7 s, Chromium nie. In den WebKit-Projekten wartet eine Erwartung deshalb 10 statt 5 s (`expect.timeout`), ein solcher Hänger verlangsamt einen Test nur. *(neu in 0.60)* Die Ursache steht seit dem 24.12.2026 fest: WebKit zeichnet unter Linux über OpenGL. Ohne Grafikkarte übernimmt das der Prozessor und übersetzt für jeden Effekt (Schatten, Verlauf, Filter) beim ersten Mal ein kleines Zeichenprogramm (Shader); so lange steht die Seite. Fertige Programme liegen in `~/.cache/mesa_shader_cache`, und dieser Ordner ist in jedem neuen Container leer. Löscht man nur ihn, sind die Pausen sofort wieder da. Auf GitHub zeichnet WebKit deshalb direkt auf dem Prozessor, ohne OpenGL (`WEBKIT_SKIA_ENABLE_CPU_RENDERING=1` in `ci.yml`): `archive.spec.ts` hatte im Container von GitHub damit keine Pause über 2 s mehr statt fünf und dauerte 37 statt 51 s. Lokal ändert sich nichts. *(neu in 0.97, #132)* Am 16.12.2026 blieb lokal der letzte WebKit-Test 44 Minuten stehen, über alle Zeitgrenzen eines Tests hinaus; einzeln lief er immer grün. Ein lokaler Lauf endet deshalb spätestens nach 45 Minuten, etwa dem Doppelten eines normalen, und meldet, was noch lief (`globalTimeout`, auf GitHub begrenzt der Job selbst). Der Entwicklungsserver läuft oft nebenher; er beobachtet die Ordner nicht, die Prüfungen und Builds schreiben (`coverage`, `dist`, `dist-acceptance`, `.e2e-builds`, Berichte), und sucht Abhängigkeiten nur ab `index.html` statt in jeder HTML-Datei des Projekts, auch nicht in `previews/` (`server.watch.ignored`, `optimizeDeps.entries` in `vite.config.ts`). Vorher löste jede neue Datei dort ein Neuladen offener Seiten aus. *(neu in 0.86, K-48)* Am 17.12.2026 hing im vollen Lauf ein Klick in WebKit bis zum Ende der Zeitgrenze, obwohl der Knopf sichtbar, bedienbar und ruhig war. Playwright prüft „ruhig“ über zwei Bilder (`requestAnimationFrame`); die Prüfung kam nie zurück, die Seite zeichnete also nichts mehr. Eine Lastprobe mit sechs WebKit-Browsern zeigte dasselbe in einem anderen Test: 27,5 s ohne ein Bild, dann weckte die erste Abfrage nach der Zeitgrenze die Seite, und 0,2 s später lief der Klick weiter. WebKit unter Windows verpasst unter Last also gelegentlich ein Aufwachen und schläft, bis die nächste Nachricht von außen kommt; wartet Playwright nur auf ein Bild, kommt keine. Die Ursache liegt im Browser, nicht im Test oder in der App. Lokal laufen deshalb höchstens drei WebKit-Browser gleichzeitig: Jedes WebKit-Gerät hat einen eigenen Worker (`workers: 1` im Projekt), und die WebKit-Geräte stehen vorn in der Warteschlange, sodass der vierte Worker solange Chromium-Tests nimmt. Der volle Lauf dauert damit so lange wie vorher (20,8 min). Ein Lauf nur eines WebKit-Geräts läuft lokal Test für Test; auf GitHub bleibt alles wie bisher. Läuft ein Test in seine Zeitgrenze, fragt eine Fixture die Seite ab, ob sie antwortet, wie viele Bilder sie in einer Sekunde zeichnet, ob ein Bildschirmfoto gelingt und ob danach wieder Bilder kommen, und hängt das Ergebnis als „freeze-probe“ an den Bericht (`freezeProbe` in `tests/e2e/fixtures.ts`). So zeigt der Bericht selbst, ob ein Browser einschlief oder der Test zu Recht wartete. *(neu in 0.89, K-50)*

### 14.6 Manuelle Abnahme vor jedem Release

Eine Checkliste in `docs/Abnahme-Checkliste.md` (angelegt mit I1-D) umfasst je Plattform: Installation, Start im Flugmodus, eine vollständige Generierung, Neustart mitten in der Generierung, Ton mit und ohne Stummschaltung bei laufender Musik, Vollsicherung über das Teilen-Menü, Import auf einem zweiten Gerät, Update mit Sicherungsdialog und persistenten Speicher. Unter iOS zusätzlich: Verhalten im Safari-Tab (nur Anleitung).

### 14.7 Nachweis der Prüfkriterien (Spezifikation, Kapitel 5)

| Prüfkriterium | Nachweis |
|---|---|
| NFA-ZF-01 | ESLint verbietet `Math.random`; einzige Implementierung von `RandomSource` im Produktivcode; Code-Review |
| NFA-ZF-02 | Exakter Nachweis (14.3) und statistische Suite (14.4) |
| NFA-ZF-03 | Schnittstelle `RandomSource`; Testquellen in `tests/support` |
| NFA-PL-01 | Manuelle Abnahme (14.6) |
| NFA-PL-02 | Eine Codebasis; Code-Review |
| NFA-PL-03 | Ende-zu-Ende-Test offline; manuelle Abnahme im Flugmodus |
| NFA-PL-04 | Ende-zu-Ende-Tests in vier Formaten; manuelle Abnahme |
| NFA-DH-01 bis -03 | Content-Security-Policy; Netzwerkwächter in Playwright; Code-Review |
| NFA-DH-04 | Beispieldateien je Formatversion; Importtests |
| NFA-DH-05 | `crypto.randomUUID()` als einzige Kennungsquelle; Code-Review |
| NFA-GB-01, -02, -06 | Abnahme durch den Product Owner |
| NFA-GB-04 | Manueller Test |
| NFA-GB-05 | Stylelint und ESLint gegen Farbwerte außerhalb der Tokens |
| NFA-I18N-01, -02 | ESLint gegen feste Texte (ADR-026) und typisierte Textschlüssel |
| NFA-EW-01 bis -06 | Architektur-Review anhand von Kapitel 4, 5 und 7; dependency-cruiser |
| NFA-EW-07 | Unit-, Eigenschafts- und statistische Tests (14.2 bis 14.4) |
| NFA-EW-08 | Austauschbarer `BuildingPlanner`; exakter Test der Sackgassenquote (14.3); Bericht zur Sackgassenquote |

---

## 15. Projekt- und Ordnerstruktur

```
boardbrain.github.io/                 Repository; lokal z. B. C:\dev\boardbrain
├─ .github/
│  ├─ workflows/
│  │  ├─ ci.yml                       Prüfungen bei neuen Commits eines Pull Requests (16.3)
│  │  ├─ pr-title.yml                 Titelprüfung, auch bei jeder Bearbeitung (16.3)
│  │  └─ deploy.yml                   Veröffentlichung bei Tags v* (16.3)
│  ├─ dependabot.yml                  Abhängigkeits-Updates, Ziel develop
│  └─ pull_request_template.md        PR-Vorlage mit Definition of Done
├─ .claude/
│  └─ settings.json                   Berechtigungen für Claude Code (16.5)
├─ .vscode/
│  ├─ extensions.json                 Empfohlene Erweiterungen
│  └─ settings.json                   Formatieren beim Speichern
├─ docs/                              Projektdokumentation, einzige Masterkopie (EP-08, EP-09)
│  ├─ BoardBrain_Anforderungsdokumentation.md
│  ├─ BoardBrain_Spezifikation.md
│  ├─ BoardBrain_Architektur.md
│  ├─ Entwicklungsrichtlinien.md      Verbindliche Arbeitsregeln (EP-12)
│  ├─ Setup-Anleitung.md              Einrichtung unter Windows
│  ├─ Setup-DoD.md                    Definition of Done der Setup-Phase
│  ├─ Abnahme-Checkliste.md           Manuelle Abnahme vor Releases (ab I1)
│  └─ test-reports/                   z. B. sackgassen.md
├─ public/
│  ├─ look.js                         setzt das Design vor dem ersten Bild (ADR-037)
│  ├─ icons/                          App-Symbole für alle Plattformen (aus npm run icons)
│  ├─ art/                            Rohstoffkarten und Landschaft als WebP (aus npm run art, ADR-030)
│  ├─ fonts/                          WOFF2-Schriften
│  └─ sounds/                         Klänge und LICENSES.md
├─ public-acceptance/
│  └─ icons/                          lila App-Symbole nur für den Build-Modus acceptance (12.1)
├─ scripts/
│  ├─ art/                            SVG-Quellen der großen Bilder einer Partie (ADR-030)
│  ├─ generate-art.mjs                Bilder aus den SVG-Quellen und Tokens erzeugen (ADR-030)
│  ├─ generate-icons.mjs              App-Symbole aus Logo und Tokens erzeugen (12.1)
│  └─ generate-patterns.mjs           Facetten des Designs „Glas“ erzeugen (13.4)
├─ src/
│  ├─ core/                           Fachlogik, framework-frei
│  │  ├─ shared/                      Result, assert, Hilfstypen (4.6)
│  │  ├─ random/                      RandomSource, uniformInt, pick
│  │  ├─ model/                       Entitäten, Kennungen, Invarianten
│  │  ├─ draws/                       Person losen, Reihenfolge
│  │  ├─ generation/                  Schritte, Ablauf, Wiederholung, Sitzungsmodell
│  │  ├─ results/                     Ergebnisregeln, Plausibilität, Sortierung
│  │  ├─ scorepad/                    Notizblock: Runden, Stände, Ziel (10.5)
│  │  ├─ stats/                       Kennzahlen, Rangliste, Diagrammdaten
│  │  ├─ exchange/                    Exportformat, Schema, Migrationen, Importanalyse
│  │  └─ backup/                      Aufbewahrung, Auslöser, Erinnerung
│  ├─ games/
│  │  ├─ types.ts                     Schnittstelle GameModule
│  │  ├─ registry.ts                  Liste der unterstützten Spiele
│  │  └─ catan/                       Spielmodul Catan (ADR-028)
│  │     ├─ board/                    Brettgeometrie, CATAN_BOARD
│  │     ├─ placement/                Regeln, BuildingPlanner, Straße, Schlangenreihenfolge, Spielversionen
│  │     ├─ generation/               Schrittarten, Optionen, Ablauf, Übersicht (ab I2-B)
│  │     └─ startingResources.ts      Rohstoffe und Startrohstoffe
│  ├─ app/
│  │  ├─ ports.ts                     Schnittstellen zu infra
│  │  └─ services/                    Anwendungsdienste (Kapitel 4.4)
│  ├─ infra/
│  │  ├─ db/                          Dexie-Datenbank, Repositories, Lesehooks
│  │  ├─ random/                      CryptoRandomSource
│  │  ├─ platform/                    Installation, Speicher, Teilen
│  │  ├─ audio/                       Klänge
│  │  └─ update/                      Brücke zum Service Worker
│  ├─ sw/                             Service Worker (ab I1, nicht im Setup)
│  ├─ ui/
│  │  ├─ views/                       Ansichten je Bereich, darunter diagnostics/ und match/ (Partie)
│  │  ├─ art/                         Illustrationen der Partie aus der Referenz I2
│  │  ├─ components/                  Wiederverwendbare Bausteine, Fehlerbildschirm
│  │  ├─ board/                       Brett-SVG
│  │  ├─ match/cards/                 Karten ziehen (Personen-, Rohstoffkarten, Rückseite)
│  │  ├─ charts/                      Diagramme
│  │  └─ styles/                      tokens.css, globale Stile
│  ├─ i18n/                           de.ts, t()
│  └─ main.tsx                        Einstieg, Zusammensetzung der Abhängigkeiten
├─ tests/
│  ├─ support/                        Testquellen für Zufall, Chi-Quadrat-Tabelle, Hilfen
│  ├─ fixtures/exports/               Beispieldateien je Formatversion
│  ├─ statistical/                    *.stat.test.ts
│  └─ e2e/                            Playwright-Szenarien
├─ CLAUDE.md                          Kurzfassung der Entwicklungsrichtlinien für Claude Code
├─ README.md                          Kurzbeschreibung, Adresse, Stand, Lizenz
├─ LICENSE                            PolyForm Strict 1.0.0, Copyright (c) 2026 Jonasss29
├─ CHANGELOG.md                       Änderungen je Release (deutsch)
├─ .gitattributes                     LF für alle Textdateien
├─ .gitignore
├─ .nvmrc                             Node.js-Hauptversion für lokal und GitHub
├─ .npmrc                             save-exact=true, engine-strict=true
├─ .prettierrc.json, .prettierignore
├─ commitlint.config.js
├─ index.html                         mit Content-Security-Policy (12.4)
├─ package.json, package-lock.json
├─ tsconfig.json                      Typprüfung von src (ohne src/sw) und tests/support, tests/statistical
├─ tsconfig.node.json                 Typprüfung der Konfigurationsdateien und tests/e2e
├─ tsconfig.sw.json                   Typprüfung des Service Workers mit den Typen für Worker
├─ vite.config.ts
├─ vitest.config.ts
├─ playwright.config.ts
├─ eslint.config.js
├─ stylelint.config.js
└─ .dependency-cruiser.cjs
```

Unit-Tests liegen neben dem getesteten Code (`placement.test.ts` neben `placement.ts`). Statistische und Ende-zu-Ende-Tests liegen in `tests/`, weil sie länger laufen und getrennt gestartet werden.

Nicht im Repository liegen die lokalen HTTPS-Zertifikate. Sie liegen im Benutzerordner unter `%USERPROFILE%\.boardbrain-certs\` (16.6); der Schlüssel der lokalen Zertifizierungsstelle bleibt im Ordner von mkcert.

---

## 16. Entwicklung, Build und Auslieferung

Die verbindlichen Arbeitsregeln stehen in `docs/Entwicklungsrichtlinien.md`, die Schritte der Einrichtung in `docs/Setup-Anleitung.md`. Dieses Kapitel beschreibt die technische Ausgestaltung.

### 16.1 Entwicklungsumgebung unter Windows

| Werkzeug | Installation | Zweck |
|---|---|---|
| Node.js 26 und npm | `winget install OpenJS.NodeJS` bis zur LTS-Einstufung von Node.js 26, danach `OpenJS.NodeJS.LTS` (direkt, ohne Versionsmanager) | Laufzeit und Paketverwaltung der Werkzeuge |
| Git für Windows | `winget install Git.Git` | Versionsverwaltung (EP-01); bringt Git Bash mit, das Claude Code nutzt |
| GitHub CLI (`gh`) | `winget install GitHub.cli`, Anmeldung über den Browser mit Berechtigung `workflow` | Pull Requests und Releases aus Claude Code; Anmeldung für Git |
| Claude Code | nativer Installer, Bedienung über die Erweiterung in VS Code | Umsetzung, Pflege von Code und Dokumentation |
| Visual Studio Code | vorhanden | Lesen und Nachvollziehen; Erweiterungen ESLint, Prettier, Stylelint, Playwright, Claude Code |
| mkcert | `winget install FiloSottile.mkcert` | Lokales HTTPS für Tests auf Mobilgeräten (16.6) |
| Brave, Chrome | Brave vorhanden; Chrome als Vergleichsbrowser | Tests und Entwicklertools (IndexedDB, Service Worker) |

Ein Versionsmanager für Node.js wird bewusst nicht verwendet: Es gibt nur ein Projekt, und ein Versionsmanager müsste zusätzlich in Git Bash eingebunden werden, in dem Claude Code seine Befehle ausführt. Das Projekt liegt in einem Pfad ohne Leerzeichen und außerhalb von OneDrive (z. B. `C:\dev\boardbrain`), weil die Synchronisation den Ordner `node_modules` stört.

Git-Einstellungen: `user.name` `Jonasss29`, `user.email` die noreply-Adresse von GitHub, `init.defaultBranch main`, `core.autocrlf false`, `pull.ff only`, `fetch.prune true`, `core.longpaths true`. Die Zeilenenden legt `.gitattributes` fest (`* text=auto eol=lf`).

### 16.2 Befehle

| Befehl | Wirkung |
|---|---|
| `npm run dev` | Entwicklungsserver, im WLAN erreichbar; über HTTPS, wenn das Zertifikat vorhanden ist (16.6); ohne Service Worker und ohne Content-Security-Policy |
| `npm run build` | Typprüfung und Produktions-Build nach `dist/` |
| `npm run build:acceptance` | wie `build`, im Modus `acceptance` nach `dist-acceptance/` für die lokale Abnahme-App „BoardBrain Dev“ mit lila Symbol (16.6, E-40) |
| `npm run preview:acceptance` | liefert `dist-acceptance/` auf Port 4174 aus, im WLAN erreichbar, über HTTPS wie `dev` |
| `npm run preview` | Produktions-Build lokal ausliefern, im WLAN erreichbar, über HTTPS wie `dev` |
| `npm test` | Unit-, Eigenschafts-, Datenbank- und Komponententests |
| `npm run test:stat` | Statistische Suite |
| `npm run test:e2e` | Playwright gegen `preview` (Chromium, WebKit; Smartphone- und Tablet-Formate) |
| `npm run format` | Prettier formatiert alle Dateien außer `docs/` |
| `npm run icons` | App-Symbole aus Logo und Tokens neu erzeugen (12.1); nur nach Änderungen an Logo oder Farben |
| `npm run art` | Rohstoffkarten und Landschaft aus den SVG-Quellen in `scripts/art` und den Tokens neu erzeugen (ADR-030); nur nach Änderungen an einer Quelle oder an Farben |
| `npm run patterns` | Facetten des Designs „Glas“ neu erzeugen (13.4); nur nach Änderungen an ihrer Zeichnung *(neu in 0.94)* |
| `npm run check` | Typen, ESLint, Stylelint, Prettier (nur prüfen), dependency-cruiser, `npm test` mit Abdeckungsprüfung |

### 16.3 Branches, Pull Requests und Auslieferung (ADR-023)

**Branches.** `main` enthält nur Releases, `develop` den integrierten Entwicklungsstand und ist Standard-Branch auf GitHub. Gearbeitet wird in kurzlebigen Arbeitsbranches nach dem Schema `‹typ›/‹beschreibung›`, die von `develop` abzweigen (EP-03); Hotfixes zweigen von `main` ab.

**Merge-Arten.** Arbeitsbranch nach `develop`: nur Squash merge, der Titel des Pull Requests wird zur Commit-Nachricht. `develop` bzw. `hotfix/…` nach `main`: nur Merge commit, damit `main` und `develop` ihre gemeinsame Geschichte behalten. Rebase merge ist abgeschaltet.

**Schutzregeln (Rulesets).** Für `develop` und `main`: Änderungen nur per Pull Request, null erforderliche Freigaben (der Product Owner kann seinen eigenen Pull Request nicht freigeben; die Kontrolle liegt darin, dass nur er mergt), erforderliche Prüfungen, kein Force-Push, kein Löschen, keine Ausnahmen. Für Tags `v*`: kein Verschieben, kein Löschen.

**Workflow `ci.yml`** (bei jedem Pull Request nach `develop` oder `main`, nur Leserechte; nur beim Öffnen und bei neuen Commits, nicht bei einer Bearbeitung von Titel oder Beschreibung):

| Job | Inhalt | Erforderlich für |
|---|---|---|
| `changes` | stellt mit `git diff --name-only --no-renames` gegen die gemeinsame Basis mit dem Ziel fest, ob der Pull Request nur Dateien unter `docs/` sowie `README.md` oder `CLAUDE.md` ändert (reine Doku-Änderung, Entwicklungsrichtlinien 3.6); `--no-renames` nennt bei verschobenen Dateien beide Pfade, eine leere Liste gilt als Code *(neu in 0.36, K-8)* | – |
| `check` | `npm ci`, `npm run check`, `npm audit --omit=dev --audit-level=high`; bei reiner Doku-Änderung werden die Schritte übersprungen | `develop`, `main` |
| `e2e` | sammelt das Ergebnis der acht Läufe `e2e ‹Browser›-‹Geräteart›` (Chromium und WebKit, je `phone`, `tablet`, `tablet-landscape` und `update`) und besteht nur, wenn alle bestanden haben. Die Läufe arbeiten gleichzeitig im offiziellen Playwright-Container (`mcr.microsoft.com/playwright`, Browser vorinstalliert); je `npm ci`, `npm run build`, `npm run test:e2e -- --project=‹Browser›-‹Geräteart›` mit zwei Tests gleichzeitig (14.5) *(geändert in 0.97; vorher Chromium und WebKit zusammen in einem Lauf je Geräteart)*. Jeder Test läuft weiterhin auf jedem Gerät. Eine neue Geräteart braucht einen Eintrag in der Matrix von `ci.yml`, sonst läuft sie auf GitHub nicht. Der Tag des Containers wird im Vorjob `playwright-version` aus `package-lock.json` gelesen und passt so immer exakt zur installierten Playwright-Version *(geändert in 0.30)*; WebKit zeichnet dort direkt auf dem Prozessor statt über OpenGL (14.5) *(neu in 0.97)* | `develop`, `main` |
| `stat` | `npm run test:stat` (nur bei Ziel `main`); bei reiner Doku-Änderung werden die Schritte übersprungen | `main` |
| `guard-main` | schlägt fehl, wenn ein Pull Request nach `main` nicht aus `develop` oder `hotfix/…` kommt (nur bei Ziel `main`) | `main` |

Übersprungene Jobs gelten bei GitHub als bestanden; `stat` und `guard-main` blockieren Pull Requests nach `develop` daher nicht. Aus demselben Grund laufen die Läufe von `e2e` auch dann, wenn der Vorjob `playwright-version` scheitert, und schlagen in diesem Fall fehl, statt übersprungen zu werden; `e2e` läuft auch nach einem gescheiterten oder übersprungenen Lauf und schlägt dann fehl.

**Reine Doku-Änderungen (K-8).** Meldet `changes` eine reine Doku-Änderung, überspringen `check` und `stat` ihre Schritte und bestehen; `playwright-version` und die Ende-zu-Ende-Läufe starten nicht (der Container würde sonst vor jedem Schritt geladen), und `e2e` besteht ohne sie. Die Pflichtprüfungen selbst laufen immer, damit nicht ein übersprungener Job als bestanden gilt: Scheitert `changes`, fehlt sein Ergebnis, und alle Prüfungen laufen voll. Bewusst nicht über `paths-ignore`, weil der Workflow dann gar nicht startete und die Pflichtprüfungen den Merge auf Dauer blockierten. *(neu in 0.36)*

**Workflow `pr-title.yml`** (bei jedem Pull Request nach `develop` oder `main`, nur Leserechte; beim Öffnen, bei neuen Commits und bei jeder Bearbeitung): Job `pr-title`, commitlint prüft den Titel des Pull Requests; erforderlich für `develop` und `main`. Er steht in einem eigenen Workflow, damit eine Bearbeitung des Pull Requests, etwa ein Haken in der Beschreibung, nur ihn neu startet und nicht alle Prüfungen. Bei neuen Commits läuft er trotzdem, weil GitHub erforderliche Prüfungen dem neuesten Commit zuordnet; ohne Ergebnis dort wartete der Merge auf ihn. Die Bedingung steht im Auslöser `on`, nicht in einem `if`, weil ein übersprungener erforderlicher Job als bestanden gälte. *(neu in 0.28)*

Wird das Ziel eines offenen Pull Requests geändert (z. B. von `develop` auf `main`), startet `ci.yml` nicht neu; die Jobs für `main` fehlen dann und blockieren den Merge. Abhilfe: Pull Request schließen und wieder öffnen. *(neu in 0.28)*

**Workflow `deploy.yml`** (bei Push eines Tags `v*`): `npm ci`, `npm run check`, `npm run build`, Hochladen und Veröffentlichen über die GitHub-eigenen Pages-Actions. Nur dieser Workflow erhält die Rechte `pages: write` und `id-token: write`. Die Umgebung `github-pages` erlaubt zusätzlich nur Tags `v*`, sodass GitHub die Regel „nur Releases werden veröffentlicht“ unabhängig vom Workflow durchsetzt (EP-03).

**Release.** (1) Pull Request `chore/release-x.y.z` nach `develop` mit Versionsnummer und Eintrag in `CHANGELOG.md`; (2) Pull Request `develop` nach `main` mit Titel `release: x.y.z`; (3) nach dem Merge erzeugt der Product Owner auf GitHub (Releases, „Draft a new release“) oder Claude Code nach seiner Zustimmung mit `gh release create vx.y.z --target main` das GitHub-Release mit Tag; der Tag löst die Veröffentlichung aus. Auch vor 1.0 ist es ein normales Release und damit „Latest“ (ohne Häkchen „Set as a pre-release“, ohne `--prerelease`); dass es eine Vorabversion ist, zeigt die Nummer 0.x *(geändert in 0.35 und 0.39)*. Bei Hotfixes wird `main` danach per Pull Request nach `develop` zurückgeführt.

**Erste Veröffentlichung.** Release 0.1.0 am Ende der Setup-Phase: der Stand des Setups mit der Diagnoseansicht (13.1), ohne Service Worker und ohne Datenspeicherung (EP-02, E-25). Er weist die gesamte Kette bis zur echten Adresse nach.

**Vorabversionen (E-40).** Vor 1.0 erscheinen Vorabversionen 0.x der echten App unter der echten Adresse, jeweils nach einem abgeschlossenen Inkrement und nur nach Freigabe durch den Product Owner; die erste ist 0.2.0 nach I2. Für ihre Daten gibt es kein Versprechen: Eine Änderung des Datenbankschemas darf sie verwerfen, statt sie zu übernehmen. Bis zum Update-Weg aus I4 (ADR-015) übernimmt der minimale Service Worker eine neue Version erst, wenn alle Fenster der App geschlossen sind (11); Testpersonen schließen die App dafür ganz und öffnen sie neu. *(neu in 0.35)*

**Keine öffentlichen Vorschauversionen einzelner Stände.** Eine Vorschau unter derselben Herkunft würde dieselbe Datenbank wie die echte App sehen; ein Unterordner wie `/test/` hätte dieselbe Herkunft. Zwischenstände werden lokal geprüft (16.6). *(geändert in 0.35)*

**Sicherheit auf GitHub.** Erlaubt sind nur Actions von GitHub selbst, Workflows haben standardmäßig nur Leserechte; Secret scanning mit Push protection, Dependabot alerts und security updates, CodeQL (Default setup) und Private vulnerability reporting sind aktiv. Dependabot version updates laufen monatlich, gebündelt, mit Ziel `develop` und Titelpräfix `deps:`.

### 16.4 `CLAUDE.md`

Die Datei im Repository ist die kurze, verbindliche Fassung der Entwicklungsrichtlinien für Claude Code und verweist für Details auf diese. Sie enthält unter anderem: Arbeitsablauf mit Story-Bündeln und Haltepunkten (EP-10); Schichten und Abhängigkeitsregeln; durchgehend englischer Code; kein `Math.random`, Zufall nur über `RandomSource`; keine Farbwerte außerhalb der Tokens; keine festen Texte; Animationen nur über Motion; jeder Schreibzugriff über Repositories; Sperren in Diensten prüfen; Fehlerbehandlung nach 4.6; Tests zu jeder Fachlogik; Git-Konventionen; vor jedem Pull Request `npm run check` und `npm run test:e2e` (außer bei reinen Doku-Änderungen), vor einem Pull Request nach `main` zusätzlich `npm run test:stat`. Sie verweist auf die Dokumente in `docs/`.

### 16.5 Claude Code

**Berechtigungen** stehen in `.claude/settings.json` im Repository; persönliche Ergänzungen in `.claude/settings.local.json`, die nicht ins Repository gelangt. Berechtigungen werden von Claude Code durchgesetzt, Anweisungen in `CLAUDE.md` nicht; harte Grenzen gehören deshalb in die Berechtigungen. Befehlsregeln stehen jeweils für das Bash- und das PowerShell-Werkzeug von Claude Code. Sie greifen auf die übliche Schreibweise eines Befehls und sind keine vollständige Sicherheitsgrenze; `develop` und `main` schützen zusätzlich die Rulesets auf GitHub.

| Bereich | Regel |
|---|---|
| Dateien im Projekt bearbeiten | ohne Nachfrage (`defaultMode: acceptEdits`) |
| `npm run …`, `npx` für Projektwerkzeuge, lokale `git`-Befehle, `git push` in Arbeitsbranches, `gh pr …` | erlaubt |
| `npm install` bzw. `npm uninstall` | Nachfrage (neue Abhängigkeiten sind ein Haltepunkt) |
| `git tag`, `gh release …`, `gh api`, `gh repo edit` | Nachfrage |
| Lesen von `rootCA-key.pem` und des Zertifikatsordners | verboten (Lesen und Bearbeiten, zusätzlich `cat` und `Get-Content` auf diese Pfade) |
| `git push --force`, `git reset --hard`, `rm -rf`, `gh repo delete` | verboten |
| Modus ohne Berechtigungsprüfung | gesperrt (`disableBypassPermissionsMode`) |
| Hinweise auf Claude in Commits und Pull Requests | abgeschaltet (`attribution` mit leeren Texten; Entwicklungsrichtlinien 3.3) |

### 16.6 Lokales HTTPS

mkcert erzeugt eine lokale Zertifizierungsstelle, die in Windows sowie von Hand auf Android und dem iPad als vertrauenswürdig installiert wird (ein eigenes iPhone gibt es nicht, auf fremden Geräten wird sie nie installiert; Anforderungsdokumentation OP-13), und ein Serverzertifikat für `localhost`, `127.0.0.1`, `::1` und die feste IP-Adresse des PCs im Heimnetz (Adressreservierung in der FRITZ!Box). Das Serverzertifikat liegt unter `%USERPROFILE%\.boardbrain-certs\` (`cert.pem`, `key.pem`) und wird vom Product Owner erzeugt, nicht von Claude Code. `vite.config.ts` liest es von dort und schaltet HTTPS nur ein, wenn die Dateien vorhanden sind; ohne Zertifikat (z. B. auf GitHub) laufen `dev` und `preview` über `http://localhost`. Der Schlüssel der Zertifizierungsstelle verlässt den PC nie.


**Lokale Abnahme-App (E-40).** Zur Abnahme baut Claude Code mit `npm run build:acceptance` nach `dist-acceptance/` und liefert mit `npm run preview:acceptance` auf Port 4174 aus (`https://192.168.178.20:4174/`). Der Modus `acceptance` gibt der App den Namen „BoardBrain Dev“ (`de.app.nameAbnahme`) und die lila Symbole (12.1). Weil sich die Herkunft von `https://boardbrain.github.io/` unterscheidet, ist sie ohnehin eine eigene App mit eigenen Daten; Name und Symbol machen sie auf dem Startbildschirm unterscheidbar. Eigener Ordner und eigener Port verhindern, dass die Ende-zu-Ende-Tests, die einen laufenden Server auf Port 4173 mitbenutzen, den Abnahme-Build prüfen. Ende-zu-Ende-Tests und Veröffentlichung bauen im Standardmodus nach `dist/`. *(neu in 0.35)*
---

## 17. Architekturentscheidungen (ADR)

Alle ADRs haben, sofern nicht anders angegeben, den Status **Angenommen**, das Datum 06.10.2026 und wurden vom Product Owner entschieden. Spätere Änderungen werden als neue ADR erfasst, die die alte ersetzt („Ersetzt durch ADR-0xx“).

### Übersicht

| ADR | Titel | Status |
|---|---|---|
| ADR-001 | PWA ohne nativen Wrapper | Angenommen |
| ADR-002 | TypeScript im strikten Modus | Angenommen |
| ADR-003 | React 19 mit React Compiler | Angenommen |
| ADR-004 | Motion für Animationen | Angenommen |
| ADR-005 | Vite als Build-Werkzeug | Angenommen |
| ADR-006 | Framework-freie Fachlogik in Schichten | Angenommen |
| ADR-007 | IndexedDB mit Dexie, eine Datenbank | Angenommen |
| ADR-008 | Englische Bezeichner, deutsche Kommentare | Angenommen; für Kommentare ersetzt durch ADR-027 |
| ADR-009 | Zufallsquelle und Verwerfungsverfahren | Angenommen |
| ADR-010 | Sackgassen: verdeckte Vorausberechnung | Angenommen |
| ADR-011 | UUID Version 4 als Kennungen | Angenommen |
| ADR-012 | Exportformat: versioniertes JSON, kein QR-Code | Angenommen |
| ADR-013 | Sicherungspunkte im Exportformat in derselben Datenbank | Angenommen |
| ADR-014 | Laufende Partie: erst speichern, dann zeigen | Angenommen |
| ADR-015 | Kontrollierte Update-Umschaltung | Angenommen |
| ADR-016 | Nutzung unter iOS nur installiert; persistenter Speicher | Angenommen |
| ADR-017 | Ton über Web Audio mit Audio-Session „ambient“ | Angenommen |
| ADR-018 | Eigene Textlösung und Design-Tokens als CSS-Variablen | Angenommen |
| ADR-019 | Hash-Routing mit React Router; Zustand für Sitzungszustand | Angenommen; für den Sitzungszustand ersetzt durch ADR-029 |
| ADR-020 | Teststrategie für den Zufall | Angenommen |
| ADR-021 | Eigene SVG-Diagramme | Angenommen |
| ADR-022 | Hosting auf GitHub Pages mit eigener Herkunft | Angenommen |
| ADR-023 | Branch- und Release-Modell | Angenommen |
| ADR-024 | Prettier als Formatierer | Angenommen |
| ADR-025 | Fehlerbehandlung mit Ergebnistyp | Angenommen |
| ADR-026 | ESLint 10 ohne eslint-plugin-react | Angenommen |
| ADR-027 | Code durchgehend englisch | Angenommen |
| ADR-028 | Spielspezifisches nur im Spielmodul | Angenommen |
| ADR-029 | Laufende Partie über Lesehook, Vorbereitung in einer Layout-Route | Angenommen |
| ADR-030 | Große Illustrationen als erzeugte Bilder | Angenommen |
| ADR-031 | Pausen der Uhr als Liste | Angenommen |
| ADR-032 | Mitgelieferte Handschrift für den Notizblock | Angenommen |
| ADR-033 | Exportdateien enden auf `.json.txt` | Angenommen |
| ADR-034 | In der installierten App auf iPhone und iPad speichert das Teilen-Menü | Angenommen |
| ADR-035 | Rückweg nach dem Update und Wege nach einem Fehler | Angenommen |
| ADR-036 | Neue Kennung für neue Tische mit zugeordneten Personen | Angenommen |

---

### ADR-001: PWA ohne nativen Wrapper

**Kontext:** Die App muss auf Android, iOS, iPadOS und Windows laufen, kostenlos und ohne Server (RB-01, RB-02). Native iOS-Apps erfordern ein kostenpflichtiges Entwicklerkonto.

**Entscheidung:** BoardBrain wird als reine Progressive Web App gebaut und über statisches Hosting ausgeliefert.

**Betrachtete Optionen:**

| Option | Vorteile | Nachteile |
|---|---|---|
| Reine PWA | Eine Codebasis, ein Auslieferungsweg, kostenlos, offline-fähig | iOS-Besonderheiten (getrennte Speicher, manuelle Installation); Update-Verhalten muss selbst gesteuert werden |
| Capacitor oder Tauri als Hülle | Echte Apps unter Android und Windows | Für iOS weiterhin kostenpflichtig; zwei Auslieferungswege |
| Flutter (Web) | Einheitliche Darstellung | Große Downloads, weniger webnah, PWA-Werkzeuge schwächer |

**Konsequenzen:** Einfache Auslieferung und Pflege. Die iOS-Besonderheiten werden durch ADR-016 abgefangen, das Update-Verhalten durch ADR-015.

---

### ADR-002: TypeScript im strikten Modus

**Kontext:** Der Code wird überwiegend von Claude geschrieben und muss vom Product Owner nachvollzogen werden (RB-04). Im Browser läuft nur JavaScript.

**Entscheidung:** TypeScript mit `strict: true` und `noUncheckedIndexedAccess: true`; gebrandete Kennungstypen (`PersonId`, `GroupId` …), damit Kennungen nicht verwechselt werden.

**Betrachtete Optionen:** JavaScript ohne Typen (weniger Sicherheit, Fehler erst zur Laufzeit); in Web-Code übersetzte Sprachen wie C# (Blazor) oder Dart (große Downloads, schwächere PWA-Werkzeuge).

**Konsequenzen:** Fehler fallen vor der Ausführung auf; Funktionssignaturen dokumentieren Ein- und Ausgaben. Etwas mehr Schreibaufwand, den Claude übernimmt.

---

### ADR-003: React 19 mit React Compiler

**Kontext:** Die Oberfläche braucht ein Framework, das DOM und Zustand synchron hält. Kandidaten waren React, Svelte 5 und Vue 3.

**Entscheidung:** React 19 mit aktiviertem React Compiler und den Lint-Regeln von `eslint-plugin-react-hooks` einschließlich der Compiler-Prüfungen.

**Betrachtete Optionen:**

| Option | Vorteile | Nachteile |
|---|---|---|
| React | Größte Verbreitung, meiste Routine bei der Codeerzeugung, großes Ökosystem, Marktwert der Kenntnisse | Mehr Code; Animationen nur mit Bibliothek; Fehlerquellen bei Effekten |
| Svelte 5 | Wenig Code, eingebaute Animationen, gekapseltes CSS | Kleineres Ökosystem; Risiko veralteter Syntax bei der Codeerzeugung |
| Vue 3 | Ausgewogen, eingebaute Übergänge | Kein entscheidender Vorteil; zwei API-Stile |

**Abwägung:** Bei gleich schönem Ergebnis und gleicher spürbarer Leistung gaben Verbreitung, Routine und der Wert über das Projekt hinaus den Ausschlag.

**Folge im Betrieb:** Der Compiler behält Werte, die beim Zeichnen ohne veränderliche Eingabe entstehen, etwa `new Date()` oder `localToday()`; Texte wie „heute“ oder „gerade eben“ blieben so stehen, bis die Seite neu aufgebaut wurde (gefunden bei I4-B). Die Zeit kommt deshalb als Zustand: `useToday` (`ui/views/games`, ein gemeinsamer Minutentakt und eine Prüfung beim Zurückkehren in die App, neu gezeichnet nur bei einem neuen Tag) und `useNow` (`ui/components`, für Uhren und „gerade eben“). *(neu in 0.64)*

**Konsequenzen:** Effekte mit falschen Abhängigkeiten werden durch Lint-Regeln und Compiler abgefangen; `useEffect` wird sparsam eingesetzt. Ein späterer Wechsel betrifft nur `ui` (ADR-006).

---

### ADR-004: Motion für Animationen

**Kontext:** Die Inszenierung ist Kern des Erlebnisses (Z-03). React bringt keine Animationen mit. Animationen über React-Zustand pro Bild würden auf älteren Geräten ruckeln.

**Entscheidung:** Motion (`motion/react`) für alle Animationen. Animiert wird über Motion-Werte, nie über React-Zustand pro Bild.

**Betrachtete Optionen:** CSS-Animationen und Web Animations API direkt (keine Abhängigkeit, aber mehr eigener Code für Glücksrad und Abläufe); React Spring (kleinere Verbreitung).

**Konsequenzen:** Eine zusätzliche Abhängigkeit mit hoher Verbreitung. Dauern und Kurven kommen aus den Tokens.

---

### ADR-005: Vite als Build-Werkzeug

**Kontext:** TypeScript und JSX müssen übersetzt und gebündelt werden; die Entwicklung braucht eine schnelle Vorschau, auch auf Mobilgeräten.

**Entscheidung:** Vite mit `@vitejs/plugin-react` und `vite-plugin-pwa`; Vitest nutzt dieselbe Konfiguration.

**Betrachtete Optionen:** webpack (langsamer, aufwendig zu konfigurieren); Create React App (eingestellt); Next.js (für Apps mit Server, widerspricht RB-02).

**Konsequenzen:** Schnelle Vorschau, Dateinamen mit Prüfsummen als Grundlage für ADR-015, App und Tests werden identisch übersetzt.

---

### ADR-006: Framework-freie Fachlogik in Schichten

**Kontext:** Fairness, Regeln und Daten sind der wertvollste und am strengsten zu prüfende Teil. Sie sollen unabhängig von Oberfläche und Speicher testbar und langlebig sein (NFA-EW-01 bis -07).

**Entscheidung:** Schichten `core`, `games`, `app`, `infra`, `ui`, `sw` mit den Abhängigkeitsregeln aus Kapitel 4.2, geprüft durch dependency-cruiser.

**Betrachtete Optionen:** Logik in Komponenten (schnell begonnen, schlecht testbar, an React gebunden).

**Konsequenzen:** Etwas mehr Struktur am Anfang; dafür vollständig testbare Fachlogik und austauschbare Oberfläche und Datenbank.

---

### ADR-007: IndexedDB mit Dexie, eine Datenbank

**Kontext:** Eine Web-App kann nur Browserspeicher nutzen. Gebraucht werden dauerhafte Speicherung, Transaktionen über mehrere Datenarten und Schema-Migrationen.

**Entscheidung:** IndexedDB über Dexie, eine Datenbank `boardbrain` mit den Stores aus Kapitel 7.3, `dexie-react-hooks` für Ansichten.

**Betrachtete Optionen:**

| Option | Bewertung |
|---|---|
| `localStorage` | Zu klein, synchron, keine Transaktionen |
| IndexedDB ohne Bibliothek | Umständliche Schnittstelle, Migrationen selbst bauen |
| `idb` | Dünne Hülle, mehr Eigenbau |
| SQLite oder PGlite (WebAssembly) | Relationale Abfragen, aber 1 bis 3 MB Download, mehr Technik, auf iOS fehleranfälliger; keine höhere Datensicherheit |
| Mehrere Datenbanken | Transaktionen wirken nur innerhalb einer Datenbank |

**Konsequenzen:** Kein Fremdschlüsselschutz durch die Datenbank; Invarianten prüft `core/model`. Statistik wird in TypeScript berechnet.

---

### ADR-008: Englische Bezeichner, deutsche Kommentare

**Status:** Angenommen; für Kommentare ersetzt durch ADR-027 (07.10.2026)

**Kontext:** Bibliotheken und Werkzeuge sind englisch; die Fachsprache und der Product Owner sind deutsch. Gemischte Bezeichner (`setSieger`, `partienCount`) sind schwer lesbar.

**Entscheidung:** Bezeichner, Dateinamen und das Exportformat sind englisch; Kommentare, Commit-Nachrichten und Dokumentation deutsch; die Zuordnung in Kapitel 4.5 ist verbindlich. Sichtbare Texte stehen ohnehin in den Sprachdateien.

**Betrachtete Optionen:** Deutsche Bezeichner (näher an der Fachsprache, aber Mischformen mit englischen APIs und Umlautprobleme).

**Konsequenzen:** Einheitlicher Code; die Begriffstabelle ist Teil von `CLAUDE.md`. Codeskizzen in früheren Gesprächen mit deutschen Bezeichnern dienten nur der Veranschaulichung.

---

### ADR-009: Zufallsquelle und Verwerfungsverfahren

**Kontext:** NFA-ZF-01 bis -03 verlangen kryptografisch sicheren, verzerrungsfreien und austauschbaren Zufall.

**Entscheidung:** Schnittstelle `RandomSource`; einzige Produktivimplementierung über `crypto.getRandomValues` mit Puffer; Umrechnung per Verwerfungsverfahren (Kapitel 6.2); `Math.random` per Lint-Regel verboten, auch für dekorative Zwecke.

**Betrachtete Optionen:** Modulo-Umrechnung (verzerrt); Gleitkomma-Umrechnung `Math.floor(x / 2^32 * n)` (ebenfalls verzerrt); externe Zufallsdienste (online, widerspricht NFA-PL-03).

**Konsequenzen:** Exakt nachweisbare Gleichverteilung; reproduzierbare Tests durch Austausch der Quelle.

---

### ADR-010: Sackgassen: verdeckte Vorausberechnung

**Kontext:** Bei 4 Personen kann die Platzierung in eine Sackgasse laufen. Nutzer dürfen sie nie sehen, bestätigte Gebäude nie verschwinden (E-09, US-PL-02 AK-4).

**Entscheidung:** Strategie `RetryOnDeadEnd` hinter der Schnittstelle `BuildingPlanner`: alle verbleibenden Gebäude verdeckt losen, bei Sackgasse neu losen, dann schrittweise anzeigen; der Plan wird mit der Sitzung gespeichert. Straßen werden im jeweiligen Schritt gelost.

**Betrachtete Optionen:** Gebäude einzeln losen und bei Sackgasse zurücksetzen (sichtbar, widerspricht E-09); vorausschauende Gültigkeit (Variante A, geparkt als PP-14).

**Konsequenzen:** Einfach und nachvollziehbar; Gesamtverteilung bedingt auf Durchläufe ohne Sackgasse (bewusst akzeptiert, 3.2). Variante A ist als zweite Implementierung nachrüstbar. *(präzisiert in 0.88)* Die Bedingung verschiebt bei 4 Personen auch die gezeigten Ziehungen: beim ersten Gebäude um höchstens 0,073 %, und in 1 von 1.365 Platzierungen kann eine gültige Kreuzung nicht gelost werden, leuchtet beim Aufblinken aber (5.4, Anforderungsdokumentation E-95).

---

### ADR-011: UUID Version 4 als Kennungen

**Kontext:** Unabhängig angelegte Datensätze auf verschiedenen Geräten dürfen nie kollidieren (3.9, NFA-DH-05).

**Entscheidung:** `crypto.randomUUID()` für alle Datensätze; Catan mit fester Kennung `c47a0000-0000-4000-8000-000000000001`.

**Betrachtete Optionen:** UUID Version 7 (zeitlich sortierbar, enthält aber den Anlagezeitpunkt und weniger Zufall; Sortierung brauchen wir nicht über Kennungen); fortlaufende Nummern (kollidieren zwischen Geräten).

**Konsequenzen:** Kollisionsfrei, synchronisationstauglich. Erfordert einen sicheren Kontext, auch beim lokalen Testen (mkcert).

---

### ADR-012: Exportformat: versioniertes JSON, kein QR-Code

**Kontext:** Exporte dienen der Sicherung und dem Austausch und müssen mit späteren Versionen lesbar bleiben (NFA-DH-04). Ein QR-Code wurde ausdrücklich nicht gewünscht.

**Entscheidung:** JSON mit Hülle (`format`, `formatVersion`, `appVersion`, `exportedAt`, `scope`, `data`, bei Vollsicherung `settings` und `appState`); Migrationskette; Schemaprüfung mit Valibot; Weitergabe über das Teilen-Menü bzw. Download; Endung `.json`, seit 0.64 `.json.txt` (ADR-033).

**Betrachtete Optionen:** Eigene Endung `.boardbrain` (auf iOS unzuverlässig in der Dateiauswahl); komprimiertes Format (unlesbar, unnötig); Prüfsumme (verhindert bewusste Handkorrektur, Schemaprüfung genügt); QR-Code (zu geringe Kapazität, nicht gewünscht).

**Konsequenzen:** Lesbare, robuste Dateien; je Formatversion eine dauerhafte Beispieldatei für Tests.

---

### ADR-013: Sicherungspunkte im Exportformat in derselben Datenbank

**Kontext:** Sicherungspunkte müssen atomar mit der auslösenden Änderung entstehen und auch nach Updates wiederherstellbar sein.

**Entscheidung:** Sicherungspunkte enthalten ein Exportobjekt (`scope.type = 'snapshot'`) und liegen im Store `snapshots` derselben Datenbank. Wiederherstellung über die Migrationskette des Exportformats.

**Betrachtete Optionen:** Kopie der Datenbank-Stores im internen Format (nach Schemaänderungen nicht mehr lesbar); separate Datenbank (keine gemeinsame Transaktion).

**Konsequenzen:** Eine einzige Lese- und Migrationslogik für Import und Wiederherstellung; Sicherungspunkt und Änderung sind immer konsistent.

---

### ADR-014: Laufende Partie: erst speichern, dann zeigen

**Kontext:** Die laufende Partie muss jeden Neustart überstehen, auch wenn das Betriebssystem die App beendet (US-AB-05).

**Entscheidung:** Jeder Schritt wird gelost und dauerhaft gespeichert, bevor seine Animation beginnt; Bestätigungen werden ebenfalls sofort gespeichert. Eine unterbrochene Animation wird nach dem Neustart mit demselben Ergebnis erneut abgespielt.

**Betrachtete Optionen:** Speichern erst nach Bestätigung (ein Neustart würde neu losen); Ergebnis nach Neustart ohne Animation zeigen (nimmt die Spannung, obwohl vermutlich niemand das Ergebnis gesehen hat).

**Konsequenzen:** Ein Schreibvorgang je Schritt; bei der geringen Datenmenge unkritisch.

---

### ADR-015: Kontrollierte Update-Umschaltung

**Kontext:** Das Standardverhalten von Service Workern aktiviert neue Versionen beim Neustart ohne Zustimmung. FA-UP-02 verlangt ausdrückliche Bestätigung und keine Updates während einer Partie; FA-UP-03 einen Sicherungsdialog.

**Entscheidung:** Eigener Service Worker mit einem Cache je Build und einem Zeiger auf die aktive Version (Kapitel 11). Umschaltung nur auf Befehl der App nach Sicherungsdialog und Sicherungspunkt „Vor Update“.

**Betrachtete Optionen:**

| Option | Bewertung |
|---|---|
| Standardverfahren (`registerType: 'prompt'`) | Einfach, aber Aktivierung beim nächsten Kaltstart ohne Zustimmung; widerspricht FA-UP-02 |
| Automatische Updates | Widerspricht FA-UP-02 |
| Kontrollierte Umschaltung | Erfüllt die Anforderungen; rund 150 Zeilen eigener Code, sorgfältige Tests nötig |

**Konsequenzen:** Der Service Worker muss abwärtskompatibel bleiben und darf keine App-Logik enthalten. Update-Abläufe sind fester Bestandteil der Ende-zu-Ende-Tests.

---

### ADR-016: Nutzung unter iOS nur installiert; persistenter Speicher

**Kontext:** Unter iOS und iPadOS haben installierte Web-App und Safari-Tab getrennte Speicher. Daten aus dem Tab fehlen in der App. Browser können Daten bei Speicherknappheit löschen, wenn kein persistenter Speicher gewährt ist.

**Entscheidung:** Unter iOS und iPadOS zeigt die App im Browser ausschließlich eine Installationsanleitung. Sind im Tab schon Daten gespeichert, bietet sie zusätzlich eine Vollsicherung an, damit sie sich in die installierte App übernehmen lassen (E-63, *ergänzt in 0.62*). Auf allen Plattformen fordert sie persistenten Speicher an, zeigt seinen Status und warnt, wenn er fehlt.

**Betrachtete Optionen:** Nutzung im Tab mit Dauerwarnung; einmaliger Hinweis. Beide würden Datenverlust oder fehlende Daten in Kauf nehmen.

**Konsequenzen:** Kein Ausprobieren ohne Installation unter iOS (Installation dauert Sekunden). Unter Android und Windows teilen Tab und installierte App ihre Daten; dort genügt ein Hinweis.

---

### ADR-017: Ton über Web Audio mit Audio-Session „ambient“

**Kontext:** Dezente Soundeffekte (FA-IN-03), abschaltbar (FA-IN-05), ohne Musik anderer Apps zu unterbrechen und mit Rücksicht auf die Stummschaltung (FA-IN-07).

**Entscheidung:** Web Audio API, Freischaltung beim Start der Generierung, `navigator.audioSession.type = 'ambient'` wo verfügbar, eigener Tonschalter.

**Betrachtete Optionen:** HTML-Audioelemente (höhere Latenz, unterbrechen unter iOS eher andere Wiedergabe); Audio-Session „playback“ (ignoriert den Stummschalter, unterbricht Musik).

**Konsequenzen:** Auf Plattformen ohne Audio-Session-Steuerung entscheidet der Browser über das Verhalten bei Stummschaltung; der Tonschalter der App greift immer.

**Status (0.31):** zurückgestellt bis nach Version 1 (Anforderungsdokumentation E-38); die Entscheidung gilt, sobald Klänge kommen.

---

### ADR-018: Eigene Textlösung und Design-Tokens als CSS-Variablen

**Kontext:** NFA-I18N-01/-02 verlangen ausgelagerte Texte, NFA-GB-05 zentrale Farben; beides soll automatisch prüfbar sein.

**Entscheidung:** Typisiertes Textobjekt `de.ts` mit `t()`, `Intl` für Formate, `react/jsx-no-literals`. Tokens als CSS-Variablen in `tokens.css`, CSS Modules für Komponenten, Stylelint- und ESLint-Regeln gegen Farbwerte außerhalb der Tokens.

**Betrachtete Optionen:** i18next oder ähnliche Bibliotheken (mächtiger als nötig); CSS-in-JS oder Tailwind (Farben schwerer zentral zu erzwingen).

**Konsequenzen:** Keine zusätzlichen Abhängigkeiten; fehlende Texte und unzulässige Farben fallen beim Bauen auf.

**Hinweis (0.4):** Die Regel gegen feste Texte setzt seit dem Setup ADR-026 um; `react/jsx-no-literals` entfällt. Die Entscheidung selbst bleibt unverändert.

---

### ADR-019: Hash-Routing mit React Router; Zustand für Sitzungszustand

**Kontext:** Die App braucht Navigation mit funktionierender Zurück-Taste unter Android, ohne Serverkonfiguration auf GitHub Pages; die laufende Partie braucht einen gemeinsamen Zustand über mehrere Ansichten.

**Entscheidung:** React Router mit Hash-Routing; Zustand für Sitzung und Vorbereitung; gespeicherte Daten über `useLiveQuery`.

**Betrachtete Optionen:** Pfad-Routing (braucht Umleitungstricks auf GitHub Pages); eigene Navigation ohne Bibliothek (Zurück-Taste aufwendig); React Context mit `useReducer` (möglich, aber mehr Code und unnötige Neuberechnungen).

**Konsequenzen:** Adressen enthalten `#`, was für eine installierte App unsichtbar ist.

**Nachtrag (0.22):** Der Teil „Zustand für Sitzung und Vorbereitung“ ist durch ADR-029 ersetzt; das Paket wurde nie installiert.

---

### ADR-020: Teststrategie für den Zufall

**Kontext:** Fairness ist das wichtigste Qualitätsmerkmal. Statistische Tests allein können Verzerrungen nur wahrscheinlich erkennen und schlagen gelegentlich zufällig fehl.

**Entscheidung:** Dreistufig: exakter Nachweis der Umrechnung durch vollständiges Durchzählen; deterministische Tests und Eigenschaftstests für Regeln und Abläufe; Chi-Quadrat-Tests mit dem echten Generator (100.000 Ziehungen, α = 0,001, eine Wiederholung bei Fehlschlag) in einer eigenen Suite.

**Betrachtete Optionen:** Nur Chi-Quadrat-Tests (kein exakter Nachweis, häufigere Fehlalarme); fester Startwert für alle Tests (prüft nicht den echten Generator).

**Konsequenzen:** Hohe Sicherheit bei vertretbarer Laufzeit; die statistische Suite läuft vor Merges nach `main`, nicht bei jedem Speichern.

---

### ADR-021: Eigene SVG-Diagramme

**Kontext:** Es gibt genau ein Diagramm, den Verlauf der Siege (US-ST-04; bis 0.52 zwei, die Verteilung entfiel mit E-60). Farben müssen aus Tokens, Texte aus Sprachdateien stammen.

**Entscheidung:** Eine eigene SVG-Komponente; Daten aus `core/stats`. Auch kleine Hilfspakete wie `d3-scale` oder `d3-shape` entfallen: Sie hätten am Aussehen nichts geändert, die nötige Rechnung (lineare Umrechnung, runde Achsenwerte) ist kurz (Entscheidung des Product Owners in I3-E, 30.11.2026). *(ergänzt in 0.53)*

**Betrachtete Optionen:** Chart.js oder Recharts (schneller eingebaut, eigene Farb- und Textlogik, zusätzliche Abhängigkeit).

**Konsequenzen:** Volle Kontrolle über Darstellung und Barrierefreiheit; weitere Diagramme (PP-16) erfordern eigene Arbeit.

---

### ADR-022: Hosting auf GitHub Pages mit eigener Herkunft

**Status:** Angenommen (Setup-Planung, 06.10.2026; klärt OP-12)

**Kontext:** Die Herkunft (Schema, Domain, Port) bestimmt, welche Daten eine Web-App sieht. Alle Projektseiten unter `‹konto›.github.io/‹projekt›/` teilen sich eine Herkunft. Ein späterer Adresswechsel trennt Nutzer von ihren Daten; sie müssten exportieren und importieren.

**Entscheidung:** Kostenlose GitHub-Organisation `boardbrain`, Repository `boardbrain.github.io`; die App liegt unter `https://boardbrain.github.io/` mit eigener Herkunft und Wurzelpfad `/`. Quellcode und Veröffentlichung liegen im selben Repository. Datenbankname `boardbrain`. Keine öffentlichen Vorschauversionen. Die Organisation und das Repository werden nie umbenannt.

**Betrachtete Optionen:**

| Option | Bewertung |
|---|---|
| Organisationsseite (gewählt) | Eigene Herkunft, kurze Adresse, kostenlos; Repository-Name ist vorgegeben |
| Projektseite in eigener Organisation | Faktisch eigene Herkunft, solange kein anderes Repository der Organisation Pages nutzt; längerer Pfad in Vite, Manifest und Service Worker |
| Projektseite unter dem persönlichen Konto | Teilt die Herkunft mit allen Pages-Projekten des Kontos |
| Zweites persönliches Konto | Verstößt gegen die Nutzungsbedingungen von GitHub |
| Kostenlose Subdomain eines Dritten (z. B. js.org) | Abhängig von Ehrenamtlichen; bei Entzug ist die Herkunft verloren |
| Eigene Domain | Kostenpflichtig (RB-01) |
| Cloudflare Pages oder Netlify | Eigene Subdomain kostenlos; zusätzliches Konto, Abweichung von E-05 ohne Mehrwert |

**Konsequenzen:** Die Adresse steht vor der ersten Veröffentlichung fest und bleibt unverändert. Der persönliche Kontoname erscheint nicht in der Adresse.

---

### ADR-023: Branch- und Release-Modell

**Status:** Angenommen

**Kontext:** EP-02 bis EP-05 verlangen einen `main`-Branch nur mit Releases, Entwicklung in separaten Branches und Releases nach Semantic Versioning. Der Product Owner arbeitet allein, Claude Code schreibt den Großteil des Codes, und eine schnelle Umsetzung hat Vorrang (E-22).

**Entscheidung:** Schlankes Git Flow mit `main` (Releases), `develop` (Standard-Branch, Integration) und kurzlebigen Arbeitsbranches für Story-Bündel; Squash merge nach `develop`, Merge commit nach `main`; Conventional Commits für die Titel der Pull Requests; Veröffentlichung ausschließlich durch Tags `v*` auf `main`, durchgesetzt durch Workflow, Umgebungsschutz und Tag-Schutz (16.3).

**Betrachtete Optionen:**

| Option | Bewertung |
|---|---|
| GitHub Flow (nur `main` und Feature-Branches) | `main` enthielte vor 1.0 unfertige Stände; widerspricht EP-02 |
| Vollständiges Git Flow mit `release/…`-Branches | Zusätzlicher Aufwand ohne Nutzen für einen Einzelentwickler |
| Squash auch nach `main` | Zerstört die gemeinsame Geschichte von `main` und `develop`; jeder folgende Release-PR zeigte alte Änderungen erneut |
| Release-Automatisierung (release-please, semantic-release) | Lohnt erst bei vielen Releases; release-please wäre eine Action eines Dritten |

**Konsequenzen:** Auf `develop` steht ein Commit je Bündel; jedes Release ist ein Merge-Commit auf `main` mit Tag. Zwischencommits bleiben im Pull Request einsehbar. Nur der Product Owner mergt (EP-11).

---

### ADR-024: Prettier als Formatierer

**Status:** Angenommen

**Kontext:** Der Stack enthielt keinen Formatierer. Einheitliche Formatierung macht Änderungen lesbar und erspart Diskussionen über Form.

**Entscheidung:** Prettier für Code, CSS, JSON und YAML mit einfachen Anführungszeichen, Zeilenlänge 100 und LF; `eslint-config-prettier` schaltet kollidierende ESLint-Regeln ab; VS Code formatiert beim Speichern; `npm run check` prüft die Formatierung. `docs/` ist ausgenommen, weil Prettier Markdown-Tabellen auf gleiche Spaltenbreite auffüllt und kleine Änderungen so zu großen Änderungen machen würde.

**Betrachtete Optionen:**

| Option | Bewertung |
|---|---|
| Prettier (gewählt) | Standard neben ESLint, formatiert alle benötigten Dateiarten |
| Biome | Deutlich schneller, Formatierer und Linter in einem; die benötigten ESLint-Regeln (React Hooks und Compiler, `jsx-no-literals`, typbasierte Prüfungen, Projektregeln) fehlen, sodass zwei überlappende Werkzeuge entstünden |
| dprint | Schnell, weniger verbreitet; kein Vorteil für dieses Projekt |
| ESLint Stylistic | Formatierung über Lint-Regeln; langsamer und aufwendiger zu konfigurieren |

**Konsequenzen:** Eine zusätzliche Entwicklungsabhängigkeit; keine Formfragen in Pull Requests.

---

### ADR-025: Fehlerbehandlung mit Ergebnistyp

**Status:** Angenommen

**Kontext:** Ein großer Teil der Abläufe kennt erwartbare Fehlschläge (Eingaben, Importdateien, Sperren). Geworfene Ausnahmen sind in TypeScript nicht typisiert und werden leicht vergessen.

**Entscheidung:** Erwartbare Fehler werden als `Result<T, E>` mit typisiertem Fehlercode zurückgegeben; unerwartete Fehler werden geworfen und an den Grenzen aufgefangen (4.6). Der Ergebnistyp ist eine kleine eigene Lösung in `core/shared`.

**Betrachtete Optionen:**

| Option | Bewertung |
|---|---|
| Eigener Ergebnistyp (gewählt) | Wenige Zeilen, vollständig typisiert, keine Abhängigkeit |
| Ausnahmen für alles | Fehlerfälle sind im Typ nicht sichtbar und werden leicht übersehen |
| Bibliothek (z. B. neverthrow) | Mehr Komfort, aber eine Abhängigkeit für eine triviale Aufgabe (Architektur 3.2) |

**Konsequenzen:** TypeScript erzwingt die Behandlung beider Fälle; Fehlercodes werden über die Sprachdatei übersetzt.

---

### ADR-026: ESLint 10 ohne eslint-plugin-react

**Status:** Angenommen (Setup, 07.10.2026; Entscheidung des Product Owners; ergänzt ADR-018)

**Kontext:** `eslint-plugin-react` 7.37.5 (letztes Release April 2025) unterstützt ESLint nur bis Version 9; aktuell ist ESLint 10. Gebraucht werden aus dem Plugin nur wenige Regeln: keine festen Texte in JSX (`jsx-no-literals`), kein `dangerouslySetInnerHTML` (`no-danger`), kein Index als `key`, nur Funktionskomponenten.

**Entscheidung:** ESLint 10. Die benötigten Regeln werden mit der eingebauten Regel `no-restricted-syntax` nachgebildet und melden auf Deutsch, welche Projektregel verletzt ist. Jede Ersatzregel ist durch einen Negativtest belegt. Bedingung des Product Owners war, dass alle übrigen ESLint-Plugins ESLint 10 unterstützen: typescript-eslint, eslint-plugin-react-hooks, eslint-plugin-jsdoc und eslint-plugin-testing-library nennen ESLint 10 ausdrücklich, @vitest/eslint-plugin wird mit ESLint 10 getestet; eslint-plugin-check-file (`>=9`) und eslint-config-prettier (`>=7`) erlauben es über offene Versionsbereiche und wurden praktisch geprüft.

**Betrachtete Optionen:**

| Option | Bewertung |
|---|---|
| ESLint 10 mit Ersatzregeln (gewählt) | Aktuelle, gepflegte Version; eine Abhängigkeit weniger; Regeln prüfen nur die Syntax |
| ESLint 9.39 mit eslint-plugin-react | Entspricht dem bisherigen Wortlaut, aber ESLint 9 läuft aus; ein Umstieg wäre bald nötig |
| `@eslint-react/eslint-plugin` | Zusätzliche Abhängigkeit, ohne Regel gegen feste Texte |
| eslint-plugin-react unter ESLint 10 erzwingen | Nicht unterstützt, fehleranfällig |

**Konsequenzen:** Der Index als `key` wird nur an den üblichen Namen `i`, `idx` und `index` erkannt, Klassenkomponenten nur bei direkter Ableitung von `Component` oder `PureComponent`; der Rest bleibt Review. Unterstützt eslint-plugin-react später ESLint 10, kann es die Ersatzregeln wieder ablösen (neue ADR).

---

### ADR-027: Code durchgehend englisch

**Status:** Angenommen (Setup, 07.10.2026; Entscheidung des Product Owners; ersetzt ADR-008 für Kommentare)

**Kontext:** ADR-008 legte englische Bezeichner und deutsche Kommentare fest, Entwicklungsrichtlinien 8.2 deutsche Testnamen. Der Product Owner hat im Setup entschieden, dass Code immer englisch ist.

**Entscheidung:** Code- und Konfigurationsdateien sind vollständig englisch: Bezeichner, alle Kommentare (`//`, `/* … */`, `/** … */`, `#`) einschließlich Doku-Kommentaren, Testnamen, Fehler- und Protokollmeldungen, Meldungen der Prüfwerkzeuge und Namen von Workflow-Schritten. Anforderungs-IDs werden weiterhin genannt, z. B. `// FA-PL-03: distance rule` oder `describe('US-AB-03 Repeat step')`. Deutsch bleiben nur die Texte der Oberfläche in `src/i18n/de.ts` (die App ist deutsch, NFA-I18N) sowie Dokumentation (`docs/` und Markdown-Dateien), Commit-Nachrichten und Pull Requests.

**Betrachtete Optionen:** Deutsche Kommentare und Testnamen (ADR-008, Entwicklungsrichtlinien 8.2, bisher); nur Kommentare englisch (uneinheitlich).

**Konsequenzen:** Code liest sich durchgehend englisch, passend zu Bezeichnern und Bibliotheken. Fachbegriffe folgen der Zuordnung in 4.5. Tests finden Elemente der Oberfläche weiterhin über deren deutsche Beschriftung. Die Sprache wird nicht automatisch geprüft (Review).

---

### ADR-028: Spielspezifisches nur im Spielmodul

**Status:** Angenommen (Bündel I2-A, 29.10.2026; Entscheidung des Product Owners)

**Kontext:** Die Skizzen in 4.3 und 5.2 bis 5.6 legten Teile, die nur Catan betreffen, in `core`: Brettmodell, Platzierungsregeln, Sackgassen-Strategie, Gebäudearten, Rohstoffe und die Schrittarten der Generierung. Ein anderes Spiel mit sechseckigem Brett und Sackgassen ist nicht absehbar; spätere Varianten wie weitere Modi (PP-01), Regeln nach Feldinhalt (PP-04), Seefahrer (PP-11) oder die vorausschauende Gültigkeit (PP-14) sind ebenfalls Catan.

**Entscheidung:** Was nur Catan betrifft, liegt im Catan-Modul `games/catan`, zusammen mit seinen Tests:

- das Brettmodell und das Brett (`games/catan/board`, `CATAN_BOARD`),
- Platzierungsregeln, Sackgassen-Strategie, Straße, Schlangenreihenfolge, Spielversionen und Gebäudearten (`games/catan/placement`),
- die Rohstoffe und die Startrohstoffe (`games/catan/startingResources.ts`),
- ab I2-B die Schrittarten der Generierung; `core/generation` kennt nur einen allgemeinen Schritt.

In `core` liegt, was auch Personen, Gruppen, Ergebnisse oder andere Spiele betrifft: Zufall, Person und Reihenfolge losen, Entitäten, Ablaufsteuerung, Statistik. Dazu gehört auch das Farbmodell der Gruppen (`catanColor`, `excludesCatan`, `CATAN_COLOR_KEYS` in `core/model`), weil die Catan-Farbe und „Catan ausschließen“ nach Spezifikation 3.3 und FA-PG-04 Eigenschaften der Gruppe und Teil der gespeicherten Daten sind (7.1).

**Betrachtete Optionen:** Catan-Teile in `core` wie in den Skizzen (gegen NFA-EW-01); allgemeine Bausteine für Brett und Platzierung in `core`, nur die Catan-Regeln im Spielmodul (verworfen: ein zweites Spiel mit dieser Mechanik ist nicht absehbar, die Bausteine hätten nur Spielzeugbeispiele als zweite Anwendung); das Farbmodell sofort zu einer allgemeinen Spielerfarbe je Spiel verallgemeinern (verworfen: ohne zweites Spiel mit Farben wäre die allgemeine Form geraten).

**Konsequenzen:** Die Module `core/board` und `core/placement` entfallen; dependency-cruiser prüft die Schichtregel `core` ← `games` unverändert. Die Oberfläche bezieht Brett und Geometrie über `@/games/catan`. Die Varianten PP-01, PP-04, PP-11 und PP-14 ergänzen Regeln, Bretter oder Strategien im Catan-Modul. Die Skizzen in 5.3 bis 5.5 bleiben zur Veranschaulichung stehen; die Abschnitte „Umsetzung (I2-A)“ nennen den tatsächlichen Ort. Das Farbmodell wird erst verallgemeinert, wenn ein zweites Spiel mit Spielfarben hinzukommt, dann mit einer Datenmigration (8.2).

---

### ADR-029: Laufende Partie über Lesehook, Vorbereitung in einer Layout-Route

**Status:** Angenommen (Bündel I2-C, 02.11.2026; Entscheidung des Product Owners)

**Kontext:** ADR-019 sah Zustand für die laufende Partie und die Vorbereitung vor. Die laufende Partie steht aber ohnehin in der Datenbank und wird dort nach jedem Tipp gespeichert, bevor sie erscheint (ADR-014); ein Abbild in einem Store müsste nach jeder Änderung von Hand mit der Datenbank abgeglichen werden. Die Vorbereitung lebt nur über die vier Seiten Spiel, Tisch, Optionen und Farben und geht bei einem Neustart bewusst verloren (Spezifikation 3.5).

**Entscheidung:** Kein Paket Zustand. Die laufende Partie liest jede Ansicht über den Lesehook `useCurrentSession(db)` mit `useLiveQuery`, wie alle gespeicherten Daten (13.2); geändert wird sie nur über den `SessionService`. Die Vorbereitung hält die Layout-Route `#/partie/neu` (`PreparationLayout`) mit `useState` und reicht sie über den Outlet-Kontext von React Router an ihre Seiten.

**Betrachtete Optionen:** Zustand wie in ADR-019 (eine Abhängigkeit mehr und ein zweiter Stand neben der Datenbank); React Context mit eigenem Provider für die Vorbereitung (gleichwertig, aber ein zusätzlicher Baustein neben der ohnehin nötigen Layout-Route); Vorbereitung in der Adresse (lange Adressen, Personen und Farben ließen sich von Hand verfälschen).

**Konsequenzen:** Eine Quelle der Wahrheit für die Partie; ein Neustart, ein zweiter Tab oder ein doppelter Tipp zeigen immer den gespeicherten Stand, den Doppeltipp fängt `advance(shownStep)` ab (10.3). Die Vorbereitung verschwindet, sobald man `#/partie/neu` verlässt; das entspricht Spezifikation 3.5. Braucht später eine weitere Ansicht sie, liegt sie unter derselben Layout-Route.

---

### ADR-030: Große Illustrationen als erzeugte Bilder

**Status:** Angenommen (Bündel I2-C, 03.11.2026; Entscheidung des Product Owners)

**Kontext:** Die Illustrationen der Referenz I2 waren als SVG-Komponenten in die App übernommen und wurden bei jeder Anzeige mit SVG-Filtern gezeichnet (heller Rand um das Symbol, Weichzeichner). Safari unter iPadOS malte um das große Symbol der Rohstoffkarten einen dunklen Kasten; Chrome unter Android und Playwrights WebKit unter Windows zeigten keinen Fehler. Allein die Rohstoffkarten waren rund 10.600 Zeilen und der größte Teil des Partie-Codes (530 kB).

**Entscheidung:** Die großen Illustrationen, die fünf Rohstoffkarten und die Landschaft der Catan-Karte, sind fertige Bilder. Ihre Quellen liegen als SVG in `scripts/art` und verweisen auf die Tokens (`var(--color-art-…)`); `npm run art` (`scripts/generate-art.mjs`) zeichnet sie mit Playwright und den Werten aus `tokens.css` und speichert sie als WebP mit Transparenz in 1200 px Breite in `public/art/`. Die Bilder werden mit committet, wie die App-Symbole (12.1). Kleine Grafiken ohne Probleme bleiben SVG-Komponenten in `ui/art`.

**Betrachtete Optionen:** SVG-Komponenten behalten und den Filter für Safari umbauen (ungewiss, ohne iPad nicht nachstellbar, Code bleibt groß); Bilder von Hand mit einem Grafikprogramm erstellen (Farben nicht mehr aus den Tokens, keine reproduzierbare Quelle); PNG statt WebP (rund doppelt so groß bei gleicher Schärfe).

**Konsequenzen:** Alle Browser zeigen dieselben Pixel. Der Partie-Code schrumpft von 530 auf 101 kB (gepackt von 93 auf 26 kB); die sechs Bilder sind zusammen rund 720 kB und liegen im Speicher des Service Workers. Eine Farbe oder Form ändert man in Tokens oder Quelle und erzeugt die Bilder mit `npm run art` neu; vergisst man das, zeigt die App den alten Stand. Die Bilder sind auf 1200 px Breite begrenzt, das reicht für die größten Karten in dreifacher Auflösung (Entscheidung des Product Owners: hohe Auflösung).


### ADR-031: Pausen der Uhr als Liste

**Status:** Angenommen (Bündel I3-B, 21.11.2026; Entscheidung des Product Owners nach der Abnahme)

**Kontext:** Die Uhr der laufenden Partie speicherte den Beginn und die Summe der Pausen. Korrigieren ließ sie sich nur über die Dauer (±1, ±5 Minuten) und den Beginn; wo eine Pause lag, wusste niemand mehr. Beim Spieleabend vergisst man oft anzuhalten, etwa beim Essen, und will die Pause später genau nachtragen oder eine falsche wieder löschen.

**Entscheidung:** Die Uhr speichert jede Pause mit Anfang und Ende (`pauses: { from; to? }[]`). Die Dauer ergibt sich aus dem Beginn und den Pausen. Das Blatt zeigt daraus einen Verlauf von oben; Beginn und Pausen lassen sich ändern, Pausen löschen und in Minuten nachtragen. `core/generation` prüft jede bearbeitete Uhr als Ganzes, der Dienst speichert sie nur als Ganzes.

**Betrachtete Optionen:** Summe behalten und Dauer mit Schritten korrigieren (bisher; ungenau, Pausen unsichtbar); Zeitleiste zum Ziehen (Vorschau Z2; auf dem Handy zu fummelig); Stoppuhr mit Runden (K1; Runden braucht am Spieltisch niemand).

**Konsequenzen:** Die Sitzung hat eine neue Version (5). ~~Eine laufende Partie der Version 4 wandelt Version 2 der Datenbank um, die alte Summe wird eine Pause direkt nach dem Beginn.~~ *(entfallen in 0.56: Version 4 gab es nur während der Entwicklung)* Die Prüfregeln (keine Überschneidung, nicht vor dem Beginn, nicht in der Zukunft, nur die letzte Pause offen) liegen in `core` und gelten für Oberfläche und Dienst gleich. Die Liste wächst mit jeder Pause, bleibt aber klein (wenige Einträge je Abend).

### ADR-032: Mitgelieferte Handschrift für den Notizblock

**Status:** Angenommen (Bündel I3-C2, 24.11.2026; Freigabe der Schriftdatei durch den Product Owner)

**Kontext:** Der Notizblock soll wie ein echter Block mit handgeschriebenen Zahlen wirken (E-55). Bisher nutzt die App nur Systemschriften. Eine Handschrift ist auf Android, iOS und Windows nicht einheitlich vorhanden, und Schriften aus dem Netz kommen nicht in Frage (Offline-Betrieb, keine Netzwerkzugriffe außer Service Worker und Updates).

**Entscheidung:** Die App liefert die Schrift Patrick Hand (SIL Open Font License 1.1) als Datei `public/fonts/PatrickHand-Regular.woff2` (etwa 24 KB) mit, samt Lizenztext `public/fonts/OFL-PatrickHand.txt`. `global.css` bindet sie per `@font-face` mit `font-display: swap` ein; `tokens.css` nennt sie als `--font-family-pad`. Sie gilt nur für die Zahlen und Rundennummern des Notizblocks. Der Service Worker legt sie wie alle Dateien von `public/` in den Zwischenspeicher.

**Betrachtete Optionen:** Kalam, Caveat, Architects Daughter, Gochi Hand und Nanum Pen Script (Vorschau FT1 bis FT5; schlechter lesbar oder zu verspielt); Systemschrift (wirkt nicht wie ein Block); eine selbst gezeichnete Schrift (Aufwand ohne Nutzen).

**Konsequenzen:** Eine kleine Datei mehr im ersten Laden; keine neue Abhängigkeit im Sinne von `package.json`. Die Schrift hat nur einen Schnitt; fette Zahlen erzeugt der Browser. Die Lizenz verlangt, den Lizenztext mitzuliefern und die Schrift nicht unter ihrem Namen verändert weiterzugeben.

---

### ADR-033: Exportdateien enden auf `.json.txt`

**Status:** Angenommen (Bündel I4-B, 03.12.2026; Entscheidung des Product Owners nach der Abnahme auf dem Galaxy)

**Kontext:** Auf dem Galaxy (Brave) landete „Teilen“ immer im Download. Chromium lässt über `navigator.share` nur Dateien mit bestimmten Endungen und Dateiarten teilen (Bilder, Audio, Video, PDF, `.txt`, `.csv`, `.html`). `.json` gehört nicht dazu, unabhängig von der angegebenen Dateiart; `navigator.canShare` stimmt trotzdem zu, erst `share` lehnt mit `NotAllowedError: Permission denied` ab. Ein zweiter Versuch mit anderer Endung ist nicht möglich, weil die Ablehnung die Nutzeraktion verbraucht („Must be handling a user gesture“). Geprüft in Chrome am PC und mit einer Testseite auf den Geräten.

**Entscheidung:** Alle Exportdateien heißen `‹…›.json.txt` und haben die Dateiart `text/plain`, beim Teilen und beim Speichern, auf allen Geräten. Der Inhalt bleibt das JSON-Format aus 8.1. Der Import nimmt `.json.txt`, `.txt` und `.json` an, damit auch eine Datei geht, deren Endung `.txt` jemand entfernt hat.

**Betrachtete Optionen:** Teilen als `.json.txt`, Speichern als `.json` (zwei Namen für dieselbe Datei); nur `.txt` (kein Hinweis auf den Inhalt); `.json` und auf Android kein Teilen (Umweg über die Dateien-App); `.json` mit anderer Dateiart oder ohne (von Chromium ebenso abgelehnt); Inhalt als Text statt als Datei teilen (Empfänger müsste ihn erst wieder als Datei speichern); „Speichern unter …“ mit Ortswahl (`showSaveFilePicker`, nur Chromium, in Brave nicht sicher verfügbar, teilt nicht an andere Apps).

**Konsequenzen:** Eine Regel für alle Geräte, ohne den Browser zu erkennen. Dateien lassen sich überall teilen und in jedem Editor ansehen. Der Name ist länger und hat eine doppelte Endung; unter Windows wird `.txt` oft ausgeblendet. Die Attrappen in Unit- und Ende-zu-Ende-Tests lehnen wie Chromium alles außer `.txt` mit `text/plain` ab, sodass ein Rückfall auf `.json` auffällt. Lässt Chromium eines Tages JSON zu, kann die Endung zurück auf `.json`; der Import nimmt beide.

### ADR-034: In der installierten App auf iPhone und iPad speichert das Teilen-Menü

**Status:** Angenommen (Bündel I4-B, 04.12.2026; Entscheidung des Product Owners nach der Abnahme auf dem iPad)

**Kontext:** In der vom Home-Bildschirm gestarteten App öffnete „Speichern“ auf dem iPad nur eine große Vorschau der Datei (Name auf schwarzem Grund, oben „X“ und Teilen, unten „Mehr“); gespeichert war nichts, die App vermerkte trotzdem ein Backup. iOS und iPadOS führen in installierten Web-Apps weder `<a download>` noch Downloads mit `Content-Disposition: attachment` aus (von anderen Entwicklern bis iOS 18.4 nachgestellt). Einen „Speichern unter“-Dialog (`showSaveFilePicker`) kennt Safari nicht; alle Browser auf iOS nutzen Safaris Technik.

**Entscheidung:** Läuft die App auf iPhone oder iPad vom Home-Bildschirm (`navigator.standalone`) und kann sie Dateien teilen, geht auch „Speichern“ über `navigator.share`. Das Teilen-Menü bietet „In Dateien sichern“; der zuletzt gewählte Ordner, etwa „Downloads“, ist dort voreingestellt. Die Seite zeigt nur einen Knopf: beim Backup „Speichern“, beim Teilexport „‹N …› teilen“, beide mit dem Teilen-Symbol, wie unter iOS für alles, was das Teilen-Menü öffnet (Entscheidung des Product Owners 04.12.2026). Ein geschlossenes Menü zählt nicht als Backup. Im Safari-Tab bleibt der Download, Safari fragt dort „Laden?“.

**Betrachtete Optionen:** So lassen (vier Tipps über die Vorschau, Backup fälschlich vermerkt); zwei Knöpfe, die beide das Menü öffnen (doppelt); nach dem Speichern fragen, ob die Datei angekommen ist (ein Tipp mehr bei jedem Backup); Erkennung über die Gerätekennung (das iPad meldet sich oft als Mac).

**Konsequenzen:** Drei Tipps bis zur Datei in „Downloads“ statt vier, und ein Abbruch wird erkannt. Weniger lässt iOS in installierten Web-Apps nicht zu. Die Unterscheidung hängt allein an `navigator.standalone`, das es nur in Safari auf iPhone und iPad gibt. Gelingt das Teilen aus einem anderen Grund nicht, fällt die App wie bisher auf den Download zurück.

---

### ADR-035: Rückweg nach dem Update und Wege nach einem Fehler

**Status:** Angenommen (Bündel I4-D, 05.12.2026; Entscheidung des Product Owners in der Planung, H3 A)

**Kontext:** Nach ADR-015 entfernte der Service Worker beim Umschalten den alten Build. Kann der neue die Daten nicht öffnen, etwa weil sein Umbau scheitert, säße das Gerät auf einem kaputten Stand fest; helfen könnte nur ein weiteres Update, und das bietet eine App, die nicht startet, nicht an. Ebenso dürfte kein Fehler an anderer Stelle, ein gescheiterter Sicherungspunkt oder eine veraltete Datei auf GitHub Pages, Updates für immer sperren. Der Product Owner verlangte: „Hier darf wirklich nichts falsch laufen, weil sonst später Updates sperren könnten.“

**Entscheidung:** Der Zeiger merkt sich neben dem aktiven Build den vorigen und ob der aktive die Daten geöffnet hat (`confirmed`). Bis zur Bestätigung bietet ein Bildschirm ohne Datenbank „Vorige Version starten“ an; danach entfällt der Rückweg, weil die Daten im neuen Format vorliegen können. Daten eines neueren Builds fasst die App nicht an und bietet „Neueste Version starten“ an. Die Fehlerseite bietet eine bereitliegende neue Version an. Grundsatz: Nur eine laufende Partie oder ein Notizblock darf ein Update aufhalten (E-72); jeder Zweifel im Service Worker endet beim neuesten vollständigen Build, nie bei einem alten (R1 bis R9 in 11.5).

**Betrachtete Optionen:** Alten Build sofort entfernen wie bisher (kein Rückweg); Rückweg auch nach der Bestätigung (die vorige Version könnte Daten im neuen Format nicht lesen); Rückweg über ein Backup (setzt eines voraus und verliert alles danach).

**Konsequenzen:** Bis zur Bestätigung belegt ein weiterer Build rund 2,4 MB. Der Service Worker bekommt die Nachrichten `confirm` und `rollback`; das Protokoll ist als Vertrag festgehalten (R7). Die Wege nach einem Fehler sind in Ende-zu-Ende-Tests mit echten Builds nachgewiesen, darunter ein Build mit scheiterndem Umbau (11.6). Abweichung von ADR-015 nur im Aufräumen; die kontrollierte Umschaltung bleibt.

---

### ADR-036: Neue Kennung für neue Tische mit zugeordneten Personen

**Status:** Angenommen (Bündel I4-E, 06.12.2026; Entscheidung des Product Owners in der Planung, F1)

**Kontext:** Eine Kennung bezeichnet überall denselben Datensatz (Spezifikation 3.9), und die Personen eines Tischs ändern sich nie. Beim Import kann ein unbekannter Tisch neu angelegt werden, während seine Personen Personen hier zugeordnet werden, etwa „Anna“ der Freunde der eigenen „Anna“. Behielte der neue Tisch seine Kennung, gäbe es ihn auf zwei Geräten mit verschiedenen Personen. Ein Import in die Gegenrichtung fände dann einen bekannten Tisch mit anderen Mitgliedern, und das ließe sich durch keine Entscheidung auflösen.

**Entscheidung:** Ein beim Import neu angelegter Tisch behält seine Kennung nur, wenn alle seine Personen mit ihren Kennungen übernommen werden. Sobald eine Person zugeordnet ist, bekommt er eine neue Kennung, und seine Partien zeigen auf sie. Jede importierte Person hat für die ganze Datei genau eine Zuordnung, keine Person hier wird zwei importierten zugeordnet, und eine Person mit bekannter Kennung bleibt sie selbst (Anforderungsdokumentation E-77). Eine Datei mit einem Tisch, den es hier mit gleicher Kennung und anderen Personen gibt, kann BoardBrain nicht schreiben; sie wird vollständig abgelehnt (`file-conflicts`).

**Betrachtete Optionen:** Kennung behalten und Mitglieder ersetzen (derselbe Tisch mit verschiedenen Personen auf zwei Geräten); Zuordnung von Personen nur zusammen mit der Zuordnung des Tischs (Freunde, die einen Tisch neu anlegen und dabei bekannte Personen meinen, fänden keinen Weg); die Datei vor dem Import umschreiben lassen (nicht zumutbar).

**Konsequenzen:** Wird dieselbe Datei erneut importiert, ist der Tisch der Datei wieder unbekannt; ordnet man ihn dem damals angelegten Tisch und dieselben Personen zu, erkennt der Import die Partien als gleich (K1, US-EI-05 AK-7), weil Partien ihre Kennung behalten. Das prüft ein Eigenschaftstest. Die neue Kennung vergibt wie jede andere nur `infra` (`crypto.randomUUID()` über den Dienst).

---

### ADR-037: Kopie des Designs in `localStorage`

**Status:** Angenommen (Bündel I6-C, 22.12.2026; Entscheidung des Product Owners in der Planung)

**Kontext:** Die Einstellungen stehen in IndexedDB (`meta.settings`). Die Datenbank antwortet erst nach dem ersten Bild. Wer „Samt“ gewählt hat, sähe deshalb bei jedem Start kurz „Holz“ aufblitzen.

**Entscheidung:** Nach jedem Anzeigen legt die App eine kleine Kopie (Design, Akzentfarbe, Farbe der Statusleiste) unter `boardbrain-look` in `localStorage` ab. `public/look.js` läuft im Kopf der Seite vor dem ersten Bild und setzt daraus die Merkmale am Wurzelelement. Maßgeblich bleibt die Datenbank: Sobald sie antwortet, gleicht `LookHost` das Aussehen ab. Die Kopie ist kein Datensatz und steht weder in Backups noch in Sicherungspunkten.

**Betrachtete Optionen:** Aufblitzen hinnehmen (wirkt bei jedem Start wie ein Fehler); das erste Bild zurückhalten, bis die Datenbank antwortet (verlängert jeden Start); Einstellungen nur in `localStorage` (keine Transaktionen, nicht im Backup, siehe ADR zur Speicherung).

**Konsequenzen:** Fehlt die Kopie oder ist sie unlesbar, startet die App in „Holz“ und wechselt, sobald die Datenbank antwortet. Schlüssel und Merkmale stehen an zwei Stellen, in `look.js` und in `infra/platform/look.ts`; ein Ende-zu-Ende-Test hält beide zusammen, indem er das erste Bild ohne geladene App prüft. App-Symbol und Startbild unter Android legt das System bei der Installation fest, sie bleiben Holz.

---

## 18. Risiken und offene Punkte

### 18.1 Risiken

| Risiko | Auswirkung | Gegenmaßnahme |
|---|---|---|
| Fehler im eigenen Service Worker | App startet nicht oder aktualisiert sich nicht | Minimaler Umfang ohne App-Logik; Ende-zu-Ende-Tests mit zwei Builds; Abnahme auf allen Geräten |
| Apple ändert das Verhalten von Web-Apps unter iOS | Installation oder Speicher beeinträchtigt | Vollsicherung als Rückfallebene; Abnahme bei jedem Release; Beobachtung der WebKit-Ankündigungen |
| Brave unter Android installiert nur als Verknüpfung | Kein Vollbild oder kein persistenter Speicher | Frühe Prüfung in Inkrement I1; Chrome als Ausweichbrowser |
| Browser löscht Daten (Einstellungen, Speicherknappheit) | Datenverlust | Persistenter Speicher, Warnung, Export-Erinnerung, Sicherungsdialog vor Updates |
| Fehlgeschlagene Datenmigration nach Update | Daten nicht nutzbar | Sicherungspunkt „Vor Update“; Migrationstests mit Beispieldaten |
| Subtile Fehler in React-Effekten | Fehlverhalten in Randfällen | React Compiler, Hooks-Lint-Regeln, sparsame Effekte, Komponenten- und Ende-zu-Ende-Tests |
| Veraltete Abhängigkeiten | Sicherheits- oder Kompatibilitätsprobleme | Dependabot (Sicherheitsupdates sofort, übrige monatlich gebündelt); wenige Abhängigkeiten |
| Große Story-Bündel werden nicht vollständig gelesen | Code ist schwerer nachzuvollziehen (RB-04) | Pull-Request-Beschreibung nach Vorlage; Anforderungs-IDs im Code; strenge automatische Regeln; Bündel bei Fachlogik kleiner schneiden |
| Nutzungsgrenzen des Claude-Plans | Unterbrechungen während eines Bündels | neue Sitzung je Bündel; während der Arbeit nur die betroffenen Tests (Entwicklungsrichtlinien 8.2, 14) |

### 18.2 Offene Punkte

| ID | Punkt | Phase |
|---|---|---|
| OP-12 | Dauerhafte Adresse der App | Setup – geklärt: ADR-022 |
| OP-13 | Vorabversionen der echten App vor 1.0 | Umsetzung – geklärt: 16.3, Anforderungsdokumentation E-40 |
| OP-06 | Visuelle Gestaltung von Glücksrad, Aufblinken und Klängen | Design – geklärt: Karten ziehen statt Glücksrad (`docs/design/i2d-running-match-final-preview.html`); Aufblinken, Spannungsmodus und Tempo mit D-2 (`docs/design/d2-staging-final-preview.html`, 13.6); Klänge nach Version 1 (Anforderungsdokumentation E-38) |
| OP-11 | Konkrete Farbwerte der Paletten | Design – geklärt: 13.4, Anforderungsdokumentation E-26 |

---

## 19. Nächste Schritte

1. **Setup-Phase** mit Claude Code nach `docs/Setup-Anleitung.md`, bis alle Punkte der `docs/Setup-DoD.md` erfüllt sind; Abschluss mit Release 0.1.0. *Abgeschlossen am 07.10.2026.*
2. **Umsetzung ab Inkrement I1** in Story-Bündeln (EP-10) nach `docs/Umsetzungsplan.md`: zuerst `core/random` mit dem Losbaustein, weil dort die strengsten Prüfkriterien gelten; `core/board` in I1, `core/placement` als erstes Bündel von I2; in I1 außerdem Manifest und minimaler Service Worker, um die Installation unter Brave für Android früh zu prüfen (18.1).
3. **Design:** OP-11 parallel zu I1 (Farbwerte stehen nur in `tokens.css`), OP-06 innerhalb von I2, bevor Aufblinken und Klänge gebaut werden (Anforderungsdokumentation E-32); das Ziehen der Karten legt seit 0.25 die Referenz aus I2-D fest. *OP-11 erledigt am 07.10.2026 (13.4).* *OP-06 erledigt am 11.11.2026 mit D-2.*
4. **Nach I2:** Entscheidung über Vorabversionen (OP-13). *Erledigt am 12.11.2026 (16.3, E-40); erste Vorabversion 0.2.0.*
