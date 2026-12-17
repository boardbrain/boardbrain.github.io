# BoardBrain – Messung der Sackgassen

| Feld | Inhalt |
|---|---|
| Projekt | BoardBrain |
| Dokumenttyp | Testbericht (NFA-EW-08, Architektur 14.4) |
| Version | 0.2 |
| Stand | 17.12.2026 |
| Grundlage | BoardBrain_Anforderungsdokumentation.md 6.2, BoardBrain_Spezifikation.md 3.2, BoardBrain_Architektur.md 5.4 |
| Sprache | Deutsch |

## Änderungshistorie

| Version | Datum | Änderung |
|---|---|---|
| 0.1 | 29.10.2026 | Erste Messung mit Bündel I2-A |
| 0.2 | 17.12.2026 | K-14: exakte Rechnung ergänzt (neu Kapitel 4, Quote genau 1/4096, einzige Sackgassen-Stellung, Verschiebung der gezeigten Ziehungen), Grenzen der Messung und exakter Test aus K-15; Bewertung berichtigt, „jede einzelne Ziehung bleibt exakt gleichverteilt“ gilt nur innerhalb eines Durchlaufs |

## 1. Worum es geht

Bei 4 Personen kann die Platzierung in eine Sackgasse laufen: Für ein weiteres Gebäude gibt es keine gültige Inlandkreuzung mehr (Anforderungsdokumentation 6.2.4). Die Strategie `RetryOnDeadEnd` lost dann alle offenen Gebäude verdeckt neu (Variante B, E-09). Für die Nutzer ist das unsichtbar. Gemessen wird, wie oft das vorkommt.

## 2. Verfahren

- Test: `tests/statistical/placement.stat.test.ts`, Block „NFA-EW-08 Dead ends with 4 persons“, Aufruf mit `npm run test:stat`.
- Je Spielversion 100.000 vollständige Platzierungen mit 8 Gebäuden auf dem Standardbrett, mit dem echten Zufallsgenerator (`CryptoRandomSource`).
- Gezählt wird, wie viele Durchläufe je Platzierung nötig waren. Ein Durchlauf mehr als einer heißt: Ein Durchlauf endete in einer Sackgasse und wurde verworfen.
- Die Spielversion ändert nur die Gebäudeart, nicht die Regeln für die Kreuzungen. Beide Messungen müssen also im Rahmen des Zufalls gleich ausfallen.
- Seit K-15 scheitert der Test, wenn die Zahl der Sackgassen außerhalb von 10 bis 43 je 100.000 liegt (erwartet 24,4, Kapitel 4; ein fairer Lauf liegt dort in 0,055 % der Fälle). *(ergänzt in 0.2)*

## 3. Ergebnis

Lauf vom 29.10.2026:

| Spielversion | Platzierungen | Durchläufe insgesamt | davon Sackgassen | Platzierungen mit Neulosen | Höchstzahl Durchläufe |
|---|---|---|---|---|---|
| Basisspiel | 100.000 | 100.024 | 24 (0,02 %) | 24 (0,02 %) | 2 |
| Städte & Ritter | 100.000 | 100.019 | 19 (0,02 %) | 19 (0,02 %) | 2 |

Ein früherer Lauf am selben Tag ergab 26 bzw. 24 Sackgassen.

## 4. Exakte Rechnung

*(neu in 0.2)* Die Messung schätzt die Quote. Sie lässt sich auch exakt ausrechnen, indem man alle Belegungen durchgeht (Prüfung von Zufall und Fairness vom 16.11.2026, `docs/test-reports/analyse/2026-11-16-zufall-und-fairness.md`, Kapitel 4.1.4; für K-14 am 17.12.2026 unabhängig nachgerechnet). Seit K-15 prüft das ein Test ohne Zufall bei jedem `npm run check`: `src/games/catan/placement/planner.test.ts` mit der Aufzählung aller Belegungen in `tests/support/placementEnumeration.ts` (Architektur 14.3).

Die 24 Inlandkreuzungen zerfallen in drei Arten:

| Art | Anzahl | Lage |
|---|---|---|
| A | 6 | Ecken des Mittelfelds |
| B | 6 | eine Kante von einer Ecke des Mittelfelds nach außen |
| C | 12 | die übrigen, außen an den sechs umliegenden Feldern |

- **Quote:** Bei 4 und 6 Gebäuden (2 und 3 Personen) gibt es keine Sackgasse. Bei 8 Gebäuden (4 Personen) endet ein Durchlauf mit der Wahrscheinlichkeit **genau 1/4096 = 0,0244 %** in einer Sackgasse, also 24,4 je 100.000. Die Messung in Kapitel 3 (24 und 19, früher 26 und 24) passt dazu.
- **Einzige Stellung:** Die einzige Sackgasse ist, dass die ersten sechs Gebäude genau die sechs B-Kreuzungen sind (Anforderungsdokumentation 6.2.4). Daraus folgt die Quote: (6 · 5 · 4 · 3 · 2 · 1) / (24 · 20 · 16 · 12 · 8 · 4) = 1/4096. Mit sieben Gebäuden gibt es keine weitere.
- **Was das Neulosen an den gezeigten Ziehungen ändert:** Gezeigt wird nur ein Durchlauf ohne Sackgasse. Dadurch sind bei 4 Personen die gezeigten Ziehungen nicht mehr exakt gleichverteilt:

  | Gebäude | Anteil der Platzierungen, in denen die gezeigte Ziehung nicht exakt gleichverteilt ist | größte Abweichung einer Kreuzung vom gleichen Anteil |
  |---|---|---|
  | 1 | 100 % | B −0,073 % (4092/4095 · 1/24), A und C +0,024 % (4096/4095 · 1/24) |
  | 2 | 25 % | −0,29 % bis +0,10 % |
  | 3 | 6,2 % | −1,2 % bis +0,39 % |
  | 4 | 1,5 % | −4,8 % bis +1,6 % |
  | 5 | 0,37 % | −20 % bis +6,7 % |
  | 6 | 0,073 % (1 von 1.365) | −100 % bis +33 % |
  | 7, 8 | 0 % | exakt gleichverteilt |

  Je mehr B-Kreuzungen belegt sind, desto stärker wird die letzte freie benachteiligt, desto seltener ist aber dieser Stand. Im äußersten Fall stehen die ersten fünf Gebäude auf fünf B-Kreuzungen. Dann sind vier Kreuzungen gültig: Die sechste B-Kreuzung würde die Sackgasse auslösen und wird nie gezeigt, die drei anderen kommen mit je 1/3 statt 1/4. Beim Aufblinken leuchtet sie trotzdem (Anforderungsdokumentation E-95).
- **Obergrenze des Planers:** Im ungünstigsten Stand gelingt ein Durchlauf mit 3/4. 10.000 Fehlversuche in Folge (`MAX_PLAN_ATTEMPTS`) sind damit praktisch unmöglich.

## 5. Bewertung

- Sackgassen sind sehr selten: genau 1 von 4.096 Durchläufen mit 4 Personen *(berichtigt in 0.2, vorher „etwa 1 von 4.000“)*. Ein zweiter Durchlauf hat in der Messung immer genügt.
- Die Rechenzeit des Neulosens spielt keine Rolle; eine ganze Platzierung dauert Bruchteile einer Millisekunde.
- Weil so selten neu gelost wird, verschiebt die Bedingung auf Durchläufe ohne Sackgasse die Verteilung nur geringfügig (Anforderungsdokumentation 6.2.6). Innerhalb eines Durchlaufs ist jede Ziehung exakt gleichverteilt; die gezeigten Ziehungen sind bei 4 Personen um die Werte aus Kapitel 4 verschoben *(berichtigt in 0.2)*.
- Bei 2 und 3 Personen braucht die Platzierung nie mehr als einen Durchlauf. Das prüft ein Eigenschaftstest in `src/games/catan/placement/planner.test.ts`.
- Die vorausschauende Variante A (PP-14) ist nach diesen Zahlen nicht nötig. Sie machte jede gezeigte Ziehung exakt gleichverteilt; der Gewinn wäre rechnerisch, nicht spürbar (E-95).
