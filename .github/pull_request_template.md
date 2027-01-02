## Was

<!-- Kurze Zusammenfassung in Klartext. -->

## Stories und Abnahmekriterien

<!-- Enthaltene Stories, z. B. „Stories: US-PG-01 bis US-PG-04“; Bezüge wie „Fixes #12“.
     Je Abnahmekriterium: automatisierter Test (Name) oder manueller Prüfschritt. -->

| Kriterium | Nachweis |
|---|---|
|  |  |

## Bewusst nicht enthalten

<!-- Was fehlt oder in ein späteres Bündel gehört. -->

## Entscheidungen

<!-- Was selbst entschieden wurde und warum. -->

## Testanleitung

<!-- Konkrete Schritte für die Abnahme durch den Product Owner. -->

1.

## Checkliste (Definition of Done, Entwicklungsrichtlinien 12.1)

- [ ] Alle Abnahmekriterien erfüllt; jedes hat einen Test oder Prüfschritt
- [ ] `npm run check` lokal bestanden, `npm run test:e2e` voll oder gezielt nach Richtlinien 3.6 (wenn nicht voll: Begründung oben), ohne neue Warnungen
- [ ] Texte aus der Sprachdatei, Farben aus den Tokens, Zufall aus `RandomSource`
- [ ] Neue Abläufe in der Oberfläche haben einen Ende-zu-Ende-Test für den Hauptweg
- [ ] Betroffene Dokumente in `docs/` angepasst (Version und Änderungshistorie)
- [ ] Keine neue Abhängigkeit ohne Zustimmung des Product Owners
- [ ] Abnahme durch den Product Owner
