# SIMULATION_SCENARIOS — gemeinsame Design- und Abnahmeszenarien
Version 0.1 · keine behaupteten Testergebnisse

Diese Fälle verbinden mehrere Mechaniken. Sie definieren Inputs und erwartete Ergebnisse, nicht eine bestimmte Testbibliothek. Status **rechnerisch geprüft** bedeutet nur Designrechnung; Implementierung gilt erst nach realem Test/CI als verifiziert. **Entwurf** bedeutet, dass die späteren Detailparameter noch fehlen und die Abnahme erst mit der zugehörigen Phase konkretisiert wird.

## S01 — Manueller Handel und Geld-/Warenbilanz (P02; Designrechnung)
Verträge C03/C04/C10, Regeln R-02/R-03/R-04/R-07. Isolierte Fixture, keine echten Hafen-Startdaten: Tuch B=1.200 Cent, T=84, Hafen A 168 Lose, B 37 Lose, Spieler 300.000 Cent, Schiff leer, beide Marktkassen ausreichend. Kauf 20 Lose in A, anschließend Verkauf 20 Lose in B. Markt zwischen Trades eingefroren; Reisegebühr als separate Buchung 1.200 Cent.
- Kauf 16.954 Cent, Spieler 283.046 Cent, A 148 Lose, Fracht 20 Lose mit Kostenbasis 16.954 Cent.
- Reisegebühr 1.200 Cent → Spieler 281.846 Cent, Betriebskostenkonto +1.200.
- Verkauf 32.958 Cent → Spieler 314.804 Cent, B 57 Lose, Fracht 0, Kostenbasis 0.
- Realisierter Handelsgewinn 16.004 Cent, Netto nach Reisekosten 14.804 Cent. Summe physischer Lose A+B+Schiff konstant 205; Kontensumme inkl. Gegenkonten unverändert.
- Derselbe Kauf in A und sofortiger Rückverkauf ohne weitere Marktänderung ergibt Verlust. Unzureichendes Bargeld, volle Fracht, fehlendes Marktgeld oder bestätigtes Preislimit verletzt: keine Teilmutation. Prüfen auch letzten Losverkauf ohne Restkostenbasis.
Tatsächliche P02-Spielreise verändert den Markt; kein garantierter Ertrag.

## S02 — Verbrauch, Hinterland und Zeit (P02; Designrechnung)
R-01/R-02/R-08, C02/C08/C12. Isolierte Ware mit Bedarf 250 kg/Tag (=2,5 Lose) und Hinterlandfaktor 0,5 (=1,25 Lose/Tag), Start 10 Lose, keine Markttransaktionen; Kappungsgrenze nicht erreicht.
| Tag | Zufuhr Lose | Verbrauch Lose | Schlussbestand Lose | Zufuhrrest kg | Verbrauchsrest kg |
|---:|---:|---:|---:|---:|---:|
| 1 | 1 | 2 | 9 | 25 | 50 |
| 2 | 1 | 3 | 7 | 50 | 0 |
| 3 | 1 | 2 | 6 | 75 | 50 |
| 4 | 2 | 3 | 5 | 0 | 0 |
Gesamtsaldo 10 + 5 − 10 = 5. Mit 0 Startbestand und ohne Zufuhr: 0 Verbrauch, 10 Lose ungedeckter Bedarf nach vier Tagen, kein negativer Bestand und kein Nachholberg. Wiederhole denselben Lauf mit 1x und 30x; identische Zustände/Restmengen, Pause ohne Fortschritt. Bei Hinterlanddeckel nur Eingang kürzen, vorhandene Spielerlieferungen nicht löschen. Exogene Quelle und Verbrauch im Ledger.

## S03 — Bevölkerung und Marktbedarf (P02; Designrechnung)
R-07, C02/C08. Amsterdam Klasse 3, 20.000 Modellbewohner, 50/30/15/5% gemäß B-02. Tuch: 20 × (0,50×12 + 0,30×20 + 0,15×40 + 0,05×68) = 428 kg/Tag → 90 Lose Zielbestand. Testweise 10 Prozentpunkte von Grundbevölkerung zu Elite verschieben, Gesamtbevölkerung bleibt gleich: 20 × (0,40×12 + 0,30×20 + 0,15×40 + 0,15×68) = 540 kg/Tag → 114 Lose Zielbestand. Bei gleichem Bestand 90 muss die Tuchquote bei höherem T steigen; in laufendem P02 gibt es noch keine solche Bevölkerungsänderung. Regionales Getreide/Reis-Muster ebenfalls testen. P04 ersetzt die Testvariation durch echte Haushaltsentwicklung.

## S04 — Überfahrt und Ortsbindung (P02; spezifiziert)
R-01/R-04/R-05/R-08, C04/C05/C06. Start pausiert in Amsterdam, 3.000 G, leere Pinasse. Zulässige Ware kaufen. London aus der Ferne ansehen: kein Handel. Fahrt Amsterdam–London: einmal 12 G abziehen, 96 Spielstunden unterwegs, bei Pause kein Zeitablauf, unterwegs kein Markttransfer; bei Stunde 96 genau eine Ankunft im richtigen Hafen und vier Tagesjobs bei Start um Mitternacht. Fracht unverändert (P02 kein Verderb), kein zweiter Fahrtkostenabzug. Am Ziel verkaufen; reale Marktquote/Marktgeld und Kostenbasis beachten. P03 muss einen Nachfolgefall mit gültigem Wasserweg und Wind ausarbeiten; feste P02-Zeiten nicht als Navigationszielwerte übernehmen.

## S05 — Produktion, Arbeit und Klima (P04; Entwurf)
GEO→PROD, POP→PROD, WARE→PROD, FIN→PROD, PROD→MKT, MKT→POP, SHIP. Eine Baumwollplantage in geeignetem Gebiet bauen: Standorttest, Bauinputs und Kosten reservieren/verbuchen, Beschäftigung, echte Bauzeit, danach nur produzieren, wenn die freigegebenen Arbeit-/Inputregeln erfüllt sind. Baumwolloutput bleibt lokal bis zur tatsächlichen Verschiffung. Versuch in ungeeigneter Region ablehnen ohne Kostenverlust. Zweiter Bauauftrag darf gebundene Ressourcen/Arbeitskräfte nicht doppelt nutzen. Absatz nach Europa senkt dort den Preis, ändert Bedarf nicht durch Teleportation. P04 muss genaue Rezeptmengen, Baukosten, Löhne, Arbeits-/Klima-IDs, Abbruch und Rechnungsbeispiel liefern; freie Arbeitsalternative prüfen. Noch keine numerische Abnahmefreigabe.

## S06 — Transportchancen und NPC-Konkurrenz (P03/P05; Entwurf)
NAV/SHIP→NPC, MKT→NPC, C09, R-05/R-07. Region A Überschuss, B Mangel. Spieler sieht eine Chance und kann handeln. Mangel bleibt über die in P05 verbindlich festzulegende Schwelle bestehen; NPC entscheidet anhand verfügbarer Mittel, Fracht, Kosten, ETA und angekündigter Lieferungen. Ware wird nicht vor Ankunft verbucht, mehrere Händler berücksichtigen eingehende Mengen; Lieferung lindert Mangel und senkt Preis. Abbruch/Verlust einer angekündigten Fracht gibt Prognose frei. Gegenfall: kurzfristige Knappheit wird nicht instantan durch Spawn geschlossen; kein NPC kostenloses Geld oder Ware. P03/P05 ergänzen genaue Routen, Dauer, Schwellen, Budgets, erwartete Deckung.

## S07 — Langfristige Wirtschaftsstabilität (P04/P05; Entwurf)
POP/MKT/PROD/FIN/NPC/SHIP. Seeded 365 Spieltage, ohne Spielerhandel, zusätzlich Nachfrage-/Angebotsschock und aktive Spielerpartie. Messen: Waren-/Geldbilanzen, Grundbedarfsdeckung, Stockout-Tage, Einwohner/Jobs, Transitdeckung, NPC-Ausfälle, Preise, Marktkassen, Produktion. Keine negativen Zustände, keine unsichtbaren Quellen, mindestens eine nachvollziehbare zeitweilige Knappheit und Erholung im geeigneten Szenario. Korridore und konkreter Seed/Testaufbau erst mit P04/P05 definieren. Keine Garantie, dass jeder Markt immer versorgt ist. Abhängigkeit zu Progressionsszenario S08.

## S08 — Vom Einzelschiff zum Handelsunternehmen (P06; Entwurf)
SHIP/NAV/MKT/FIN/WARE/PROD/ROUTE/STAT. Startpinasse, manueller Handel, Reinvestition, Schiffskauf, Lager, automatisierte Route mit Preis-/Mengenlimits, Produktionsbetrieb. Kein automatischer Kauf über Budget/Limit; volle Lager oder fehlender Bestand lösen dokumentiertes Verhalten aus; manueller Override stoppt Doppelbefehle. Buchhaltung trennt Umsatz, Kostenbasis, Reisekosten, Vermögen. Gewinn nicht garantiert; Progression muss im geeigneten reproduzierbaren Szenario möglich sein. Zielzeit bis zum zweiten Schiff, Werft-/Lagerpreise und Routenkosten erst P03/P06 konkretisieren. P06 darf nicht isoliert neue Preise erfinden.

## S09 — Wiederaufnahme und Endabnahme (P07; Entwurf)
SAVE/CLK/SHIP/WARE/ROUTE/FIN/MKT/NPC. Speichern während einer Fahrt mit reservierter Fracht, späterer Reload und Fortsetzung. Identische Stunde, RNG, Kostenbasis, Reservierungen, Route und Ereignisposition; keine doppelte Ankunft, Zahlung oder Tagesproduktion. Vergleiche mit durchgehendem deterministischem Lauf. Browser ohne Backend, Pages-Unterpfad, UI verständlich, 100+ aktive Schiffe gemäß Roadmap; konkrete Leistungsbudgets/Messumgebung P07 definieren. Keine P07-Freigabe, solange S05–S09 nicht konkretisiert und verifiziert sind.

## Pflege
Jede Regeländerung nennt betroffene S-IDs; bestehende erwartete Zahlen im selben PR aktualisieren. Neue komplexe Mechanik mindestens einen Normal- und einen Grenzfall ergänzen. Designrechnungen sind handprüfbare Referenzen; große Langzeitläufe dürfen in separater CI laufen, kleine Invarianten schnell in PR-CI.
