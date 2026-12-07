# Gameplay-Spezifikation — Arbeitsbereich Game Design

Diese Dokumente ergänzen die Spielvision in [GAME_DESIGN.md](../GAME_DESIGN.md) um konkrete, implementierbare Spielregeln. Der Programmieragent soll die zur Phase gehörende Detail-Spezifikation vor Änderungen lesen. Die technische Umsetzung bleibt ihm überlassen; Mechanik, Interaktionen und Abnahmekriterien werden hier festgelegt.

## Gemeinsame verbindliche Designgrundlagen
Vor jeder Mechanikänderung lesen und im selben PR bei Bedarf aktualisieren:
- [SIMULATION_RULES.md](SIMULATION_RULES.md): Invarianten R-01–R-11.
- [MECHANIC_DEPENDENCIES.md](MECHANIC_DEPENDENCIES.md): gerichtete Abhängigkeiten, Übergabeverträge C01–C21, Rückkopplungen.
- [BALANCING.md](BALANCING.md): zentrale Parameter, Einheiten und Startwerte.
- [DESIGN_PROCESS.md](DESIGN_PROCESS.md): Reifegrade, verpflichtender Designreview, PR-Checkliste.
- [DESIGN_DECISIONS.md](DESIGN_DECISIONS.md): geltende, temporäre und offene Entscheidungen.
- [SIMULATION_SCENARIOS.md](SIMULATION_SCENARIOS.md): gemeinsame Rechen- und Abnahmeszenarien S01–S09.

**P02–P04** sind spezifiziert, nicht als implementiert oder vollständig phasenübergreifend integriert ausgewiesen. P05–P07 haben offene Anschlussverträge; die jeweilige Spezifikation muss sie vor der Implementierung schließen. Designfreigabe ist keine Code-Abnahme.

## Status und Verantwortlichkeiten
- **Spezifiziert (v0.1)**: konsistenter Vorschlag für die Umsetzung; Startwerte sind bewusst vorläufiges Balancing, keine historischen Messwerte. Darf im Prototyp umgesetzt werden; Änderungen an den Regeln und Parametern in einem Design-PR begründen und dokumentieren. Eine Nutzerabnahme ist damit nicht vorweggenommen.
- **Entwurf ausstehend**: Vision bleibt bestehen, Detailregeln noch nicht festgelegt. Agent soll keine weitreichende Ersatzmechanik erfinden oder zukünftige Abnahme behaupten.
- **Implementiert/verifiziert**: ausschließlich anhand des tatsächlichen Codes, CI und der Roadmap, nicht durch Vorhandensein eines Design-Dokuments.
- **Priorität bei Konflikten**: neuere explizite Nutzerentscheidung vor phasenspezifischem Design vor allgemeiner Vision. Konflikte mit vorhandener Implementierung oder Architektur dokumentieren, keine stillen Änderungen am Verhalten.

| Phase | Spezifikation | Designstatus |
|---|---|---|
| P02 | [Markt, Waren, Geld, Verbrauch](P02_ECONOMY.md) | Spezifiziert v0.1 |
| P02 | [Spielstart, Handel, Bedienung und Abnahme](P02_PLAYER_FLOW.md) | Spezifiziert v0.1 |
| P03 | [Seefahrt, Wind, Navigation und Bedienung](P03_NAVIGATION.md) | Spezifiziert v0.1 |
| P03 | [Schiffe, Flotten, Versorgung, Betrieb und Werften](P03_FLEETS.md) | Spezifiziert v0.1 |
| P03 | [Sichtweite, begrenztes Wissen und dynamisches Wetter](P03_VISIBILITY_WEATHER.md) | Spezifiziert v0.1; ausdrückliche Nutzeranforderung |
| P04 | [Waren, Rohstoffe und Standortregeln](P04_GOODS.md) | Spezifiziert v0.1 |
| P04 | [Produktion, Bau, Lager und Dienste](P04_PRODUCTION.md) | Spezifiziert v0.1 |
| P04 | [Bevölkerung, Arbeit, Kaufkraft, Stadtentwicklung](P04_POPULATION.md) | Spezifiziert v0.1 |
| P05 | Händler-NPCs, Konkurrenz, Wirtschaftsstabilität, Hinterland | Entwurf ausstehend |
| P06 | Automatisierte Routen, Lager, Unternehmen, Progression, Statistik | Entwurf ausstehend |
| P07 | Persistenz, Onboarding, UX, Performance und Abnahme | Entwurf ausstehend |

## Arbeitsweise
Je Mechanik ein Dokument mit Spielziel, Regeln aus Spielersicht, konkreten Aktionen und Rückmeldungen, Zuständen, Zahlen/Einheiten, Wechselwirkungen, Fehlerfällen, einem durchgerechneten Beispiel und überprüfbaren Abnahmekriterien. Regelparameter zentral in der späteren Implementierung halten; Daten nicht in UI hart codieren. Das Design-Team ändert nur Dokumentation in eigenen Branches, der Entwicklungsagent verantwortet Code, Tests, Roadmap und Status. Keine parallelen Änderungen an denselben Dateien. Verlinke neue Spezifikationen im zugehörigen Issue; Work soll vor dem nächsten Arbeitsschritt main aktualisieren und diese Verweise lesen. Bei offenen Detailfragen ist ein kleiner ausdrücklich gekennzeichneter Vorschlag besser als eine unsichtbare Annahme.

## Nächste Design-Aufgaben
1. P03 ist spezifiziert: bei der Implementierung reale Wasseranschlüsse und Reise-/Wirtschaftsverhalten überprüfen; danach P04 ausarbeiten.
2. P04: vollständiger Waren-/Rezeptkatalog, Klima-/Standortbedingungen, Kapazität und Bauzeiten, Einkommen/Haushalte, Wachstum, freie und historisch eingeordnete unfreiwillige Arbeitsverhältnisse.
3. P05: NPC-Kapital, Gewinnberechnung, Frachtreservierung, Knappheitsalter, Eintritt und Austritt, messbare 365-Tage-Szenarien.
4. P06: Routen-Editor und Ausführungsregeln, Lagerbuchhaltung, Geschäftskennzahlen, Progressionskurve.
5. P07: Bedienbarkeit, Spielstand, Abnahmeszenarien und Leistung.

Design-PRs sind keine Implementierungs-PRs. Keine Behauptung, dass ein Paket durch diese Spezifikation abgeschlossen wäre.
