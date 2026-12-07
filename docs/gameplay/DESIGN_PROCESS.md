# DESIGN_PROCESS — verbindlicher Konzept- und Kompatibilitätsprozess
Version 0.1 · nur Game Design, keine Implementierungsanweisung für konkrete Dateistruktur

## Rollen und Arbeitsstand
Game-Design-Chat pflegt docs/gameplay/ in separaten Dokumentations-Branches und Design-PRs. ChatGPT Work implementiert freigegebene Regeln, Tests, CI, technische Architektur und tatsächlichen Roadmap-/Statusfortschritt. Beide lesen den aktuellen main-Stand und offene PRs, bevor sie schreiben. Nicht parallel dieselben Dateien ändern. Ein Design-PR kann parallel zu einem Implementierungs-PR laufen, solange keine gemeinsamen Dateien oder ungeklärten Regeländerungen betroffen sind; die bestehende Regel 'ein aktiver Implementierungs-PR' bleibt unverändert. Bei Abweichung zwischen laufendem Code und neuem Design muss der Entwickler die Differenz benennen und die Umsetzung synchronisieren, nicht still zwei Varianten pflegen.

## Reifegrade
- **Entwurf:** Mechanikidee, offene Regeln, Abhängigkeiten noch nicht geschlossen. Nicht implementierungsreif für den betroffenen Funktionsumfang.
- **Spezifiziert vX.Y:** konkrete Regeln, akzeptierte phasenbezogene Übergänge, nachvollziehbares Beispiel, Akzeptanzfälle. Für die bezeichnete Phase umsetzbar; vorläufiges Balancing ist als solches markiert. Nicht mit Nutzerabnahme oder Code-Fertigstellung verwechseln.
- **Integriert:** alle für diese Phase aktiven Kantenverträge gegenseitig konsistent und Szenarien des Designs rechnerisch geprüft; zukünftige Verträge mit expliziter Abgrenzung/Verantwortung. Kritische offene Fragen sperren nur die betroffene Mechanik, nicht unabhängige Arbeit.
- **Implementiert/verifiziert:** Entwicklungsagent weist gemergten Code, grüne relevante CI und tatsächlich geprüfte Akzeptanzfälle nach. Erst dann Roadmap-Fortschritt. Keine Statusänderung allein durch einen Design-Commit.

## Ablauf bei jeder Mechanik oder Regeländerung
1. Iststand lesen: AGENTS, Vision, diese Prozessdatei, SIMULATION_RULES, MECHANIC_DEPENDENCIES, BALANCING, DESIGN_DECISIONS, SIMULATION_SCENARIOS, betreffende Phase und vorhandenen Code/PR-Stand soweit relevant. Offene Widersprüche suchen.
2. Spielerziel formulieren: welche sinnvolle Entscheidung, welche Kosten/Risiken, welche Rückmeldung? Scope und Nicht-Ziele explizit.
3. Regeln vollständig spezifizieren: Voraussetzungen, erlaubte Aktionen, Zustände/Übergänge, Kosten/Inputs/Outputs, Dauer, Limits, Fehlerfälle, Abbruch, UI-Information, Datenherkunft. Keine Implementierung als Platzhalter-Mechanik tarnen.
4. Abhängigkeiten analysieren: betroffene Mechanik-IDs und Kanten Cxx aus der Matrix. Pro Kante Inputs/Outputs/Einheiten/Eigentümer/Zeitpunkt/Validierung festlegen. Rückkopplungen, zeitliche Reihenfolge, Konkurrenz um dieselben Ressourcen, Reservierungen und Save/Load beachten. Bei zukünftiger Phase Anschlussvertrag und offene Entscheidung mit zuständiger Phase notieren.
5. Zahlen zentral festlegen: neue Parameter in BALANCING, Regeln in Mechanikdatei; Beispiel nachrechnen. Normalfall, Extremfall und mechanikübergreifender Fall. Prüfen auf Geld-/Waren-Duplikation, unbegrenzte Gewinnschleifen, tote Wirtschaft, unspielbare Wartezeit, unrealistische Progression und unfairen NPC-Vorteil.
6. Konflikte aktiv schließen: betroffene alte Spezifikationen, Matrix, Parameter und Szenarien im selben Design-PR aktualisieren. Änderungen im DESIGN_DECISIONS mit Grund und betroffenen Phasen festhalten. Keine widersprüchliche alte Regel als weiterhin gültig stehen lassen. Bei größeren Änderungen an bereits implementiertem Verhalten Folgeaufgabe verlinken; keine heimliche Migration.
7. Designreview anhand der Checkliste; erst danach den Status im Gameplay-Index ändern. PR mit Änderungsübersicht, betroffenen Dokumenten/Verträgen, geprüften Rechenfällen, offenen Punkten und vorhandenen Implementierungsrisiken. Design-PR nur nach relevanter grüner CI mergen. Issue mit neuen Links und Version kommentieren. Der Programmieragent soll main aktualisieren und die Spezifikation lesen.
8. Nach Implementierung: Testergebnisse und beobachtetes Balancing abgleichen. Reale Messwerte erst nach Testlauf dokumentieren. Bei neuem Problem zurück zu Schritt 1; weder Design noch Code ohne Begründung umdeuten.

## Kopierbare Checkliste für Design-PRs
- [ ] Spielerentscheidung, Scope, Nicht-Ziele und Phasenabgrenzung klar.
- [ ] Regeln und Übergänge vollständig, Grenzfälle/Ablehnungen/Abbruch definiert.
- [ ] Invarianten R-01 bis R-11 geprüft; jede relevante Abweichung explizit aufgelöst.
- [ ] Betroffene Mechaniken/Kanten benannt, Inputs/Outputs/Einheiten/Zeitpunkt konsistent.
- [ ] Zeitablauf und Rückkopplungen ohne doppelte Buchungen oder rekursive Schleife.
- [ ] Balanceparameter zentral erfasst; Beispiele numerisch geprüft.
- [ ] Mindestens ein mechanikübergreifender Normalfall und ein Grenzfall mit erwarteten Ergebnissen.
- [ ] Betroffene alte Dokumente und Designentscheidungen im selben PR aktualisiert.
- [ ] Zukünftige offene Verträge und konkrete Blocker gekennzeichnet.
- [ ] Entwickler kann die Regeln ohne zentrale Gameplay-Entscheidungen selbst zu erfinden umsetzen.
- [ ] Keine unbestätigten Implementierungs-/Abnahmebehauptungen.

## Vorlage pro Mechanik
Titel/Version/Phase/Issue · Spielerziel · Verfügbare Aktionen · Zustände/Übergänge · Regeln und Berechnung (Parameter-IDs) · Ein-/Ausgänge und Besitzer · Zeitablauf · UI/Fehler · Interaktionen (Matrix-IDs) · historische/Balance-Annahmen · Normal- und Grenzbeispiel · Abnahmekriterien · offene Fragen/Übergangsregeln · Änderungsverlauf.

## Vorläufige P02/P03-Integration
P02 ist als spezifizierter Prototypschnitt verwendbar. Die feste Testreise, aggregierte Haushaltskasse, regionale Hinterlandzufuhr, statische Bevölkerung und 12-Waren-Katalog sind explizite Übergangsverträge; ihre Ablösung durch P03–P05 muss vor der jeweiligen Implementierung spezifiziert werden. Keine P02-Regel unbemerkt auf späteres Endgame übertragen. P02-Rechenfälle S01–S04 sind im Design nachvollzogen bzw. definiert; tatsächliche Tests sind Aufgabe des Entwicklungsagenten.

P03 schließt C01/C05/C06 für seine Phase und ergänzt C13–C15. P02-Testreisen werden durch P03-Wasserwege und Kosten ersetzt; P02-Marktkern bleibt. Temporäre Hafendienste, Crew-Vertragskosten und fertige Werftlieferungen müssen durch P04/P05 konkret abgelöst werden. Die Notdienstverbindlichkeit ist eine eng begrenzte, ausdrücklich dokumentierte Ausnahme ohne reguläre Kreditmechanik. S10–S19 definieren die phasenübergreifenden Abnahmefälle; tatsächliche Routengraph-, Browser- und Langzeittests bleiben offen.

Bei neuen Mechaniken zusätzlich Informationsfluss prüfen: welche Daten besitzt der autoritative Zustand, welche kennt der jeweilige Akteur, welche sind nur veraltet/prognostiziert? R-11/C16/C17 sind insbesondere für NPC-Logik, Routenplanung, Statistik, UI, Speicherstände und spätere Serverprojektionen verbindlich. Keine globale Live-Wetterkenntnis durch neue Features einführen.

P04 schließt Produktions-/Arbeits-/Haushalts-/Lagereingänge für seine Phase (C18–C21). P02-Gratishinterland und externe Haushaltskasse sowie P03-Gratisproviant/Gratiswerftnachlieferung werden ausdrücklich abgelöst; P03-Fahrt- und Informationsverträge bleiben. S20–S24 sind Designfixtures. P05 muss tatsächliche 365-Tage-Versorgungs-/Liquiditäts-/Konkurrenzverläufe prüfen, bevor dauerhafte Stabilität behauptet wird.
