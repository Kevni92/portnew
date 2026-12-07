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
| D010 | P03 spezifiziert | P03 ersetzt P02-Testreisen durch validierte, zeitgewichtete Wasserwege mit Windpolar, Hafenreeden und Binnenkorridoren; tatsächliche Graphprüfung ausstehend. | GEO/NAV/SHIP/FIN/ROUTE; S10/S11 |
| D011 | P04 spezifiziert | Reale Produktionsketten, Arbeit/Löhne, dynamische Bevölkerung und Konsum; P02-Gratishinterland und P03-Gratisdienste werden ersetzt; explizite begrenzte externe Dienste bleiben. | PROD/POP/MKT/FIN/WARE; S05/S07 |
| D012 | offen | P05 NPC-Eintritt/Finanzierung, verzögerte Konkurrenz, Transitreservierung und langfristige Stabilitätskorridore. | NPC/MKT/SHIP/FIN; S06/S07 |
| D013 | offen | P06 Routenregel-Ausführung, Lager, Statistik/Vermögen/Progression; P07 Speichermigration und Endabnahme. | ROUTE/WARE/STAT/SAVE; S08/S09 |
| D014 | P03-Startwert | Wind aus Klimazonen mit deterministischer Variation; effektive Polare statt manueller Segelsteuerung. | NAV/CLK/SHIP; B-06, C13, S10/S11 |
| D015 | P03-Übergang | Proviant als getrennter gekaufter Vorrat, gebundenes Betriebsgeld, Stundenabrechnung; keine P02-Reisepauschale zusätzlich. Exogene Hafendienste und Crew ohne Hafenlohn bis P04. | FIN/SHIP/MKT/POP; B-07, C14, S12 |
| D016 | P03-Startwert | Notfahrt statt Totalverlust; einzige eng begrenzte Ausnahme vom Kreditverzicht: explizite Notdienstverbindlichkeit ohne Geldgutschrift, Tilgung vor weiteren normalen Unternehmungen. | FIN/SHIP/STAT/SAVE; R-03, S15 |
| D017 | P03-Startwert | Flotte hält individuelle Fracht/Budgets, langsamstes Schiff bestimmt Tempo, Umbau nur im gemeinsamen Hafen. Rhein/Donau als getrennte Barken-Korridore, Dordrecht als Umschlag. | SHIP/WARE/GEO; C06/C15, S13 |
| D018 | P03-Übergang | Begrenzter Markt für fertige Schiffe mit fester exogener Nachlieferung, Kauf am Werfthafen (auch fern beauftragbar), Reparaturdienst; P04 ersetzt Produktion/Dienste. | SHIP/FIN/PROD/POP; B-08, S14 |
| D019 | P03-Startwert | Kein unmittelbarer gewinnbringender Schiffs-Rückverkauf; Kaufpreis, laufende Kosten und Reichweite sind vorläufige Balancewerte, P05/P06 müssen Progression empirisch prüfen. | FIN/STAT/SHIP; B-07/B-08, S12/S14 |

| D020 | geltend (Nutzeranforderung) | Kein globales Live-Wetter oder Fremdschiffswissen. Mast-/Ausguckhöhe, Erdkrümmung, meteorologische Sicht, Informationsstufen und veraltete Beobachtungen. | OBS/WX/NAV/NPC/ROUTE/UI/SAVE; R-11, C16, S16/S17 |
| D021 | P03-Startwert | Dynamische wandernde, saisonal/regionabhängige Sturmgebiete und Nebel; reale lokale Auswirkungen auf Tempo, Verschleiß, Kosten/ETA. Wetterdaten vollständig getrennt vom Wissen. | WX/SHIP/FIN; B-09, C17, S18/S19 |
| D022 | P03-Startwert | Globale Klimamittel und eigene Unternehmensmeldungen als Komfort; taktische Autopiloten nur mit lokalem Wissen ihres Verbands. Lokale Wetterumfahrung mit Schwelle/Cooldown, kein Hellsehen. P02-Marktinfos unverändert. | NAV/NPC/ROUTE/OBS; R-11, S17/S18 |

| D023 | P04-Startwert | Stabiler 47-Waren-Katalog; spices→pepper ohne Mengen-/Kostenänderung, Standorttags statt Freitext. | GEO/MKT/PROD; B-10/B-11, S24 |
| D024 | P04-Startwert | Bau/WIP/Lager mit realen Inputs, Arbeitszeit, Kostenbasis und lokaler Absatzbeschränkung. | PROD/WARE/FIN; B-12/B-13, S20/S21 |
| D025 | P04-Übergang | Kommunale Startbetriebe statt P02-Gratishinterland; keine laufende spontane Gründung oder Gratisware; echte Proviant-/Werftproduktion statt P03-Gratiszufuhr. | MKT/PROD/SHIP; C18/C20, S23 |
| D026 | P04-Startwert | Haushaltswallets, Arbeitsmarkt, verzögerte Nachfrage/Zufriedenheit, monatliches Wachstum und begrenzte Zuwanderung; expliziter begrenzter externer Dienstsektor. | POP/FIN/MKT; B-14, S22/S24 |
| D027 | P04-Scope | Historische Personenstatus und koloniale Gewalt getrennt vom Warenmarkt, keine interaktive Menschenhandels-/Zwangsarbeitsoptimierung; freie bezahlte Arbeit für alle Produktionsketten. Kapstation als datiertes Entwicklungsereignis mit bestehender lokaler Gesellschaft. | POP/GEO/PROD; R-06, S24 |

P02-Startwerte sind dokumentierte Designannahmen des ersten Prototyps, nicht ausdrücklich einzeln vom Nutzer abgenommene Zahlen. Änderungen mit Einfluss auf mehrere Systeme erhalten eine neue D-ID; alte Entscheidung als ersetzt markieren und neue ID verlinken. Jede neue Entscheidung nennt Grund, Alternativen bei wesentlicher Tragweite, betroffene R-/C-/S-IDs und Folgeaufgaben.
