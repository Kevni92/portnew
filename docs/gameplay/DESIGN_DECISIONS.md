# DESIGN_DECISIONS — Entscheidungsregister
Stand v0.1 · laufend ergänzen, nicht überschreiben ohne nachvollziehbaren Änderungsverweis.

| ID | Status | Entscheidung / Begründung | Auswirkungen / Verweise |
|---|---|---|---|
| D001 | geltend | Startjahr 1650, unabhängiger Kaufmann, kein Seekampf; globaler Handelsfokus. | GEO, POP, MKT, SHIP; GAME_DESIGN |
| D002 | geltend | Eine Simulationsuhr und ein autoritativer Zustand; UI/NPCs nutzen gleiche Befehlsregeln. Vermeidet divergierende Simulation. | CLK, FIN, MKT, NPC, ROUTE; R-01/R-04 |
| D003 | P02-Startwert | 100 kg je Warenlos und 100 Cent je Gulden. Verhindert uneindeutige Einheiten und Geldrundung. Keine Behauptung historischer Kaufkraft. | MKT, SHIP, WARE, FIN; B-01/B-02 |
| D004 | P02-Übergang | Sofortige bestandsabhängige Preise und beidseitiger Spread, keine zusätzliche gleitende Preiskurve. | MKT, NPC, ROUTE; B-03, S01 |
| D005 | P02-Übergang | Statische Bevölkerung und 12 Waren, begrenzte Hinterlandzufuhr sowie exogenes Haushalts-/Gewerbekonto. Offene Ökonomie statt scheinbar geschlossenem Geldkreislauf. | POP, MKT, FIN, PROD; P04 ersetzt/erweitert, P05 ergänzt NPCs |
| D006 | P02-Übergang | Feste, klar beschriftete Überfahrten; keine echte Seerouten- oder Windbehauptung. | NAV, SHIP, FIN; B-04; P03 ersetzt |
| D007 | geltend | Spieler und NPC kaufen zu denselben Marktbedingungen; geplante Transitware ist kein physischer Bestand. | MKT, NPC, ROUTE, WARE; C03/C09 |
| D008 | geltend | Menschen als Personen-/Arbeitsstatus statt gewöhnlicher Warenstapel; historische Gewalt kontextualisieren, freie Arbeit tragfähig halten. | POP, PROD, GEO; P04 offen |
| D009 | geltend | Design und Implementierung getrennt. Zentrale Invarianten, Schnittstellenmatrix, Parameterkatalog, Szenarien und Änderungsreview sind Referenz. | DESIGN_PROCESS, AGENTS, Gameplay-Index |
| D010 | offen | P03 echte Wasserwege, Ankerzugänge, Windpolar, Versorgung, Fahrtkosten, Schiffsklassen und Flotten. | GEO/NAV/SHIP/FIN/ROUTE; S04/S06 |
| D011 | offen | P04 geschlossene Produktionsketten, Arbeit/Löhne, dynamische Bevölkerung und Konsum, Übergang vom exogenen P02-Modell. | PROD/POP/MKT/FIN/WARE; S05/S07 |
| D012 | offen | P05 NPC-Eintritt/Finanzierung, verzögerte Konkurrenz, Transitreservierung und langfristige Stabilitätskorridore. | NPC/MKT/SHIP/FIN; S06/S07 |
| D013 | offen | P06 Routenregel-Ausführung, Lager, Statistik/Vermögen/Progression; P07 Speichermigration und Endabnahme. | ROUTE/WARE/STAT/SAVE; S08/S09 |

P02-Startwerte sind dokumentierte Designannahmen des ersten Prototyps, nicht ausdrücklich einzeln vom Nutzer abgenommene Zahlen. Änderungen mit Einfluss auf mehrere Systeme erhalten eine neue D-ID; alte Entscheidung als ersetzt markieren und neue ID verlinken. Jede neue Entscheidung nennt Grund, Alternativen bei wesentlicher Tragweite, betroffene R-/C-/S-IDs und Folgeaufgaben.
