# BALANCING — gemeinsamer Parameterkatalog
Stand v0.4 · P02/P03/P04-Startwerte · Spielbalance, keine historischen Messwerte.

## Autorität und Pflege
Dies ist die zentrale Referenz für numerische Balanceparameter. Die Mechanikdokumente bestimmen, **wie** sie angewandt werden. Tabellen/Beispiele in anderen Dokumenten sind nur Erläuterungen; bei Änderungen müssen Beispiele und Abnahmefälle im selben Design-PR neu berechnet werden. Es gibt keine zweite unabhängig gepflegte Balancekonfiguration in Markdown. Spätere Implementierung: eine zentrale datengetriebene Konfiguration mit stabilen IDs und klarer Einheit; keine versteckten UI-Konstanten. Code und Spezifikation sind bei Abweichungen abzugleichen, nicht automatisch gleichzusetzen.

Status: **P02–P04 vorläufig spezifiziert für den Prototyp**; P05–P07 noch nicht numerisch festgelegt. Änderungen an Spielbalance dürfen erst nach Prüfung der relevanten Szenarien erfolgen. Version der Balance in späteren Spielständen mitführen; Save-Migrationen in P07 definieren.

## B-01 — Start und Zeit (P02)
| Parameter-ID | Wert | Einheit / Kontext |
|---|---:|---|
| start.date | 1650-01-01 00:00 | vereinfachter gregorianischer Kalender |
| start.port | amsterdam | stabile Hafen-ID |
| start.cash | 3000 | G (Gulden, Modellwährung) |
| start.ship | Pinasse | genau ein eigenes Schiff |
| start.shipName | Fortuna | Anzeigename |
| start.cargoCapacity | 400 | Lose = 40 t |
| start.crew | 12 | Personen; P02 nur informativ |
| currency.scale | 100 | Cent je G |
| goods.lotMass | 100 | kg je Los |
| time.hoursPerDay | 24 | Spielstunden |
| time.realSecondsPerDay | 30 | reale Sekunden bei 1x |
| time.speeds | 0, 1, 2, 5, 10, 30 | Faktor; 0 = Pause |
| time.startSpeed | 0 | Start pausiert |
| history.days | 365 | maximale tägliche Historienpunkte |
| market.previewHistory | 7, 30 | Spieltage |
| travel.p02CostPerDay | 3 | G/Tag, einmal bei Abfahrt gebucht |

P02 pausiert in verborgenem Tab, ohne Offline-Fortschritt. P03 ändert die Reiseparameter, nicht unbemerkt die Zeitbasis oder die Geldeinheit.

## B-02 — Waren und Bevölkerungsbedarf (P02)
Bedarfsraten in kg pro 1.000 Einwohner pro Spieltag; Basispreis G/Los (100 kg). Das letzte Feld ist zusätzlicher Gewerbebedarf je 1.000 Einwohner der Gesamtstadt.

| ID | Name | Basis G/100 kg | Grund/Handwerk/Wohlhabend/Elite (kg/1.000/Tag) | Gewerbe (kg/1.000/Tag) |
|---|---|---:|---|---:|
| grain | Getreide | 3 | 450 / 400 / 350 / 300 | 0 |
| rice | Reis | 4 | 220 / 200 / 180 / 150 | 0 |
| fish | Fisch (konserviert) | 5 | 100 / 120 / 140 / 160 | 0 |
| salt | Salz | 3 | 15 / 20 / 25 / 30 | 15 |
| timber | Holz | 5 | 20 / 30 / 40 / 60 | 100 |
| iron | Eisen | 9 | 1 / 3 / 5 / 8 | 40 |
| wool | Wolle | 8 | 2 / 4 / 6 / 8 | 40 |
| textiles | Tuch | 12 | 12 / 20 / 40 / 68 | 0 |
| wine | Wein | 10 | 5 / 15 / 40 / 100 | 0 |
| sugar | Zucker | 16 | 2 / 5 / 20 / 60 | 0 |
| spices | Gewürze (Sammelgut P02) | 28 | 0 / 1 / 5 / 18 | 0 |
| tools | Werkzeuge | 14 | 2 / 5 / 8 / 12 | 25 |

Stadtklasse 1/2/3: 1.000/5.000/20.000 modellierte Einwohner. Die Bevölkerungsklassen sind reine Modellwerte.

| Stadtklasse | Grundbevölkerung | Handwerk | Wohlhabend | Elite |
|---|---:|---:|---:|---:|
| 1 | 75% | 20% | 4% | 1% |
| 2 | 65% | 25% | 8% | 2% |
| 3 | 50% | 30% | 15% | 5% |

| Region | Getreide-Haushaltsrate | Reis-Haushaltsrate |
|---|---:|---:|
| Europa | 100% | 10% |
| Amerika | 80% | 25% |
| Afrika | 50% | 80% |
| Asien | 30% | 150% |

Alle anderen Haushaltsraten 100%; Gewerberaten unverändert. Bevölkerungsanteile summieren sich auf 100%. Ungerundete Bedarfsraten dienen der Zielbestandsberechnung; Bruchteile bei Verbrauch und Zufuhr werden separat fortgeschrieben. P04 erweitert Katalog, Arbeitskosten, Konsummuster und regionale Produktion.

## B-03 — Marktparameter (P02)
| Parameter-ID | Wert | Verwendung |
|---|---:|---|
| market.targetDays | 21 | Zielreichweite |
| market.minTargetLots | 10 | Mindestzielbestand |
| market.initialLow | 0,45 | Faktor auf Zielbestand |
| market.initialNormal | 1,0 | Faktor auf Zielbestand |
| market.initialHigh | 2,0 | Faktor auf Zielbestand |
| market.priceRatioMin | 0,45 | Untergrenze Knappheitsverhältnis |
| market.priceRatioMax | 3,5 | Obergrenze Knappheitsverhältnis |
| market.priceExponent | 0,65 | Elastizitätsparameter |
| market.priceEpsilon | 1 | Los im Zähler und Nenner |
| market.quoteMidpoint | 0,5 | Los zwischen Vor- und Nachbestand |
| market.buyMultiplier | 1,06 | Kaufpreis aus Akteurssicht |
| market.sellMultiplier | 0,94 | Verkaufspreis aus Akteurssicht |
| market.cashPerInhabitant | 10 | G Anfangskasse je Einwohner |
| market.hinterlandHigh | 1,2 | Zufuhranteil des Wunschbedarfs |
| market.hinterlandNormal | 1,0 | Zufuhranteil des Wunschbedarfs |
| market.hinterlandLow | 0,5 | Zufuhranteil des Wunschbedarfs |
| market.hinterlandImport | 0 | Zufuhranteil bei expliziten Importwaren |
| market.hinterlandCap | 3 | Faktor auf T; nur Zufuhr deckeln |
| market.storageCap | 4 | Faktor auf T; Absatzobergrenze |
| market.minStorageCap | 50 | Lose |
| market.scarceDays | 7 | Reichweite darunter knapp |
| market.goodDays | 21 | Reichweite ab diesem Wert gut versorgt |

| Hafen/Region | Faktor 2,0 (Startüberschuss) | Faktor 0,45 (Startknappheit) |
|---|---|---|
| Europa | Getreide, Wolle | Reis, Zucker, Gewürze |
| Amerika | Holz, Zucker | Eisen, Werkzeuge, Tuch |
| Afrika | Salz, Holz | Tuch, Eisen, Werkzeuge |
| Asien | Reis, Gewürze, Tuch | Wein, Werkzeuge |
| Amsterdam (zusätzlich/Override) | Tuch, Holz | Zucker, Gewürze |
| London (Override) | Wolle | Tuch |
| Danzig, Riga | Getreide, Holz | Wein |
| Stockholm | Eisen, Holz | Tuch |
| Bordeaux, Nantes, Lissabon, Cádiz | Wein | Tuch |
| Bridgetown, Recife (recife-mauritsstad), Salvador | Zucker | Tuch, Werkzeuge |

Regionseinträge zuerst, dann Hafenausnahmen. Nicht genannte Güter normal. Explizite Importausnahmen mit Zufuhr 0: Zucker/Gewürze Europa, Wein Asien. Diese Einträge sind Marktstart-/Hinterlandannahmen, keine Standorterlaubnis für Plantagen. Herkunfts- und Verbrauchsmengen werden im Ledger sichtbar gemacht.

## B-04 — Vereinfachte P02-Überfahrten
| Verbindung | Dauer pro Richtung | Einmalig bezahlte Fahrtkosten |
|---|---:|---:|
| Amsterdam – Rotterdam | 1 Tag | 3 G |
| Amsterdam – London | 4 Tage | 12 G |
| Amsterdam – Hamburg | 3 Tage | 9 G |
| Hamburg – Kopenhagen | 4 Tage | 12 G |
| Kopenhagen – Danzig | 3 Tage | 9 G |
| London – Bordeaux | 8 Tage | 24 G |

Nur diese bidirektionalen Verbindungen im P02-Übergang. Keine physikalische Navigation behaupten. Die Parameter verlieren in P03 ihre Gültigkeit; dauerhafte Schiffspolar- und Routenparameter werden erst dort festgelegt.

## B-05 — Auswertungsgrößen und Freigabe künftiger Werte
Zu jedem neu vorgeschlagenen Parameter: ID, Einheit, Startwert, zulässige Domäne, verantwortliche Mechanik, beeinflusste Szenarien, beabsichtigte Wirkung. Bei abgeleiteten Größen Formel statt zweitem unabhängigen Wert speichern. Nominalwerte nicht mit Testfixtures verwechseln. Die Handelsfixture mit T=84 ist bewusst kein Amsterdam-Startwert.

Vor P05/P06-Implementierung ergänzen: NPC-Kapital und Planungsschwellen, Progressionsziele und Routenparameter. P04 Bau, Rezepte, Arbeit, Bevölkerung und Lager siehe B-10–B-14. P03-Schiffspreise, Mannschaft/Versorgung, Wind-/Fahrtparameter siehe B-06–B-08. Bis dahin ausdrücklich **offen**, keine impliziten Defaultwerte aus diesem Dokument ableiten.

Messen: Nettoertrag je Spieltag und je eingesetztem G, Kapitalbindung, erste profitable Reise, Zeit bis zum zweiten Schiff, Grundbedarfsdeckung, Stockout-Dauer, NPC-Transportdeckung, Auslastung und Vermögensverteilung. Zielkorridore werden mit den zugehörigen Mechaniken festgelegt; keine erfundenen Messwerte oder Garantie auf Gewinn. Änderungen an einem Parameter mindestens in Normal-, Knappheits- und Grenzszenarien prüfen.

## B-06 — Navigation und Wind (P03)
Alle Werte sind bewusst vereinfachte Startparameter, keine rekonstruierten Wetter-/Schiffsdaten. Seemeilen und Spielstunden; echte Küstengeometrie.

| Parameter-ID | Wert | Bedeutung |
|---|---:|---|
| nav.radiusKm | 6371 | Kugelmodell |
| nav.nmKm | 1,852 | km pro Seemeile |
| nav.openCellDegrees | ≤0,5° | offene See; Küste feiner |
| nav.openWaterClearanceNm | 2 | Offshore-Sicherheitsabstand; validierte Engstellen ausgenommen |
| nav.minSpeedKn | 0,4 | Mindestgeschwindigkeit der normalen Modellfahrt |
| nav.maxSpeedKn | 8,5 | maximale normale Seegeschwindigkeit/Graphheuristik |
| nav.loadPenalty | 0,15 | bei vollem Handelsfrachter |
| nav.conditionBase | 0,65 | plus 0,35 × Zustand/100 |
| nav.reserveFactor | 1,25 | Planstunden mit Puffer |
| nav.reserveExtraHours | 48 | zusätzlicher Puffer; bei Meeresziel inkl. Rückfahrt |
| nav.lowSupplyHours | 48 | Warnschwelle |
| wind.itczAmplitudeDeg | 5 | saisonale Verschiebung |
| wind.blendDegrees | 5 | räumliche Übergangsbreite |
| wind.localCellDegrees | 5 | Variation aus Seed/Zelle |
| wind.localPeriodHours | 72 | Variation aus Seed/Epoche |
| wind.localDirectionDelta | ±15° | interpolierte Abweichung |
| wind.localStrengthDelta | ±20% | interpolierte Abweichung |
| wind.minMaxKn | 3 / 32 | Grenzen |
| river.downstreamKn | 3 | vor Zustands-/Lastfaktor |
| river.upstreamKn | 1,5 | vor Zustands-/Lastfaktor |
| river.rhineDraftMax | 1,15 m | bestehender Korridor |
| river.danubeDraftMax | 0,95 m | bestehender Korridor |

Windzonen: L = Breitengrad minus saisonales ITCZ-Zentrum, |L| als Zonengrenze. Richtung aus Grad (N/S bezeichnet Hemisphäre relativ zum ITCZ-Zentrum). Interpolation an Grenzen in Vektoren; 0°–5° ITCZ modelliert Schwachwind, keine Behauptung einheitlicher tatsächlicher Windrichtung.

| Betrag von L in Grad | Richtung N / S | Stärke kn |
|---|---|---:|
| 0–5 | 90 / 90 | 4 |
| >5–30 | 45 / 135 | 16 |
| >30–35 | 90 / 90 | 7 |
| >35–60 | 250 / 290 | 18 |
| >60–90 | 60 / 120 | 12 |

Monsun: Indischer Ozean 5–25° N, 45–100° E; Ostasien 10–30° N, 105–125° E. Regionale Vektoren innerhalb der Bereiche; über 5° Randbreite zur globalen Zone mischen. Monatswerte:

| Monate | Indischer Ozean (aus / kn) | Ostasien (aus / kn) |
|---|---|---|
| Dezember–Februar | 45° / 17 | 30° / 16 |
| März–Mai | linear zwischen Winter und Sommer (Monatsmitten) | ebenso |
| Juni–September | 225° / 19 | 180° / 17 |
| Oktober–November | linear zwischen Sommer und Winter (Monatsmitten) | ebenso |

Für Übergangsmonate Richtung entlang kürzestem Winkelpfad interpolieren; bei exakt 180° Differenz in Richtung zunehmender Winkel drehen. Stärke linear interpolieren. Im übrigen Jahr benachbarte Monatsmitten interpolieren. Das ist ein bewusst vereinfachtes Monsunmodell, keine nautische Wettervorhersage.

Effektive Polare (Kurs relativ zur Wind-aus-Richtung, Zwischenwerte linear):

| α | Längs-/Mischrigg | Rahsegelrigg |
|---:|---:|---:|
| 0° | 0,38 | 0,22 |
| 45° | 0,55 | 0,38 |
| 90° | 1,00 | 0,85 |
| 135° | 1,00 | 1,00 |
| 180° | 0,80 | 0,95 |

Windstärkefaktor (linear zwischen Stützstellen): 3 kn→0,35; 8→0,70; 16→1,00; 24→1,10; 32→0,80.

## B-07 — Schiffe, Proviant und Betrieb (P03)
Alle Preise in G. Fracht in 100-kg-Losen, Proviant in kg (separat). Referenz kn gilt vor Last, Zustand und Polar. Flussbarke nutzt B-06-Flussgeschwindigkeiten. Typen sind historisch inspirierte Spielklassen, keine exakt rekonstruierten Tonnagen.

| Klassen-ID | Typ | Frachtlose | Proviant kg | Crew | Tiefgang m | Referenz kn / Rigg | Preis G | Betrieb G/Tag |
|---|---|---:|---:|---:|---:|---|---:|---:|
| pinnace | Pinasse | 400 | 3600 | 12 | 2,0 | 5,2 / Längs-Misch | 4200 | 0,60 |
| sloop | Schaluppe | 250 | 1600 | 8 | 1,4 | 6,0 / Längs-Misch | 3500 | 0,45 |
| fluyt | Fleute | 1800 | 12000 | 24 | 3,5 | 5,0 / Rah | 10500 | 1,40 |
| galleon | Handelsgaleone | 3000 | 24000 | 50 | 4,5 | 4,8 / Rah | 21000 | 2,80 |
| east-indiaman | Ostindienfahrer | 4500 | 35000 | 65 | 5,5 | 5,3 / Rah | 36000 | 4,00 |
| riverboat | Flussbarke | 350 | 500 | 4 | 0,85 | Fluss / kein Segelpolar | 2600 | 0,35 |

| Parameter-ID | Wert | Einheit / Verwendung |
|---|---:|---|
| crew.provisionPerDay | 4 | kg/Person/Spieltag |
| crew.wagePerDay | 0,18 | G/Person/Spieltag unterwegs/vor Anker |
| service.provisionPrice | 4 | Cent/kg |
| service.stockPerImportance | 20000 | kg × Stadtklasse; Start und Max |
| service.dailySupplyPerImportance | 5000 | kg/Tag × Stadtklasse |
| river.towCostPerDay | 2 | G/Tag stromaufwärts |
| ship.wearPerDay | 0,1 | Prozentpunkte/Tag auf See |
| ship.conditionMin | 40 | % |
| ship.warningCondition | 70 | % darunter Warnung |
| ship.minDepartureCondition | 50 | % |
| repair.pricePerPoint | 0,003 | Faktor × Klassenpreis je fehlendem Prozentpunkt |
| repair.pointsPerDay | 2 | Zustandspunkte pro Tag, Dauer auf volle Tage |
| rescue.speedKn | 1,5 | Obergrenze; zusätzlich normale effektive Geschwindigkeit des Verbands beachten |
| rescue.fee | 100 | G je Schiff/Notfahrtereignis |
| rescue.missingCostMultiplier | 2 | nicht gedeckte Betriebskosten/Notproviant |
| start.provisionKg | 0 | Startpinasse |
| start.condition | 100 | % |

Volle Vorräte ergeben vor Reservepuffer: Pinasse 75 Tage, Schaluppe 50, Fleute 125, Galeone 120, Ostindienfahrer 134,6, Flussbarke 31,25. Nutzbare Planreichweite ist geringer (B-06). Tagesaufwand Pinasse bei normaler Reise: 2,76 G Lohn/Betrieb + 1,92 G Verbrauch = 4,68 G, Reparatur separat. Keine P02-Pauschale zusätzlich. P04/P05 müssen die Startwerte zusammen mit dem Marktmodell testen und nach realen Simulationsdaten balancieren.

## B-08 — Werften (P03)
| Parameter-ID | Wert | Bedeutung |
|---|---|---|
| yard.seaPorts | amsterdam, london, hamburg, lisbon, havana, batavia, goa | alle fünf Seeschiffklassen |
| yard.riverPorts | dordrecht, regensburg | nur riverboat |
| yard.initialStock | 1 | je zugelassener Klasse/Ort |
| yard.maxStock | 1 | je zugelassener Klasse/Ort |
| yard.restockDays | 30 | nach Leerwerden, explizite exogene Werftlieferung |
| yard.accountStart | 1000000 | G gemeinsames Werftkonto, explizit exogen |
| yard.sellMultiplier | 0,65 | × Klassenpreis × Zustand/100 |
| yard.newCondition | 100 | % |
| yard.newCargoProvision | 0 | beide Bestände leer |

Reparaturdienst an allen aktiven Häfen, P03 temporärer Dienstleistungsvertrag. Vorräte und fertig gelieferte Schiffe werden als exogene Ressourcen bilanziert; P04 ersetzt diese Quellen ausdrücklich, keine parallele doppelte Produktion.

## B-09 — Sichtweite und dynamisches Wetter (P03)
| Klassen-ID | Mastspitze über Wasser (m) | Ausguck über Wasser (m) |
|---|---:|---:|
| pinnace | 23 | 18 |
| sloop | 18 | 14 |
| fluyt | 33 | 26 |
| galleon | 39 | 31 |
| east-indiaman | 45 | 36 |
| riverboat | 5 | 3 |

Historisch inspirierte Spielwerte; keine exakten Schiffsbau-Messungen. Ausguck ≤ Mastspitze, beide >0. Horizont aus Geometrie, keine zweite frei eingestellte Reichweite.

| Parameter-ID | Wert | Bedeutung |
|---|---:|---|
| sight.detailHorizonFactor | 0,40 | Detailradiusanteil Wasserhorizont |
| sight.detailMaxKm | 6 | maximale Detailsicht |
| sight.detailWeatherFactor | 0,40 | Anteil meteorologischer Sicht |
| sight.contactQuantizationKm | 1 | Fernkontakt-Raster |
| sight.clearKm | 45 | klare Luft, tags |
| sight.rainKm | 15 | Regen |
| sight.fogKm | 3 | dichter Nebel |
| sight.stormKm | 8 | Sturmregen |
| sight.nightFactor | 0,25 | bei Sonnenhöhe ≤−6° |
| sight.lineSampleMaxKm | 2 | maximale Abtastlänge Sichtlinie |
| sight.contactMemoryHours | 24 | letzte Kontaktmeldung auf Karte |
| sight.weatherMemoryHours | 12 | letzte Wetterbeobachtung auf Karte |
| weather.maxWindKn | 65 | Grundwind B-06 weiterhin 3–32 kn |
| weather.formationTries | 16 | Kandidaten je Entstehungsversuch |
| weather.maxSystemsPerRegion | 3 | gleichzeitig |
| weather.maxSystemsGlobal | 24 | gleichzeitig |
| weather.extratropicalBand | 35–65° | absolute Breite der Entstehung |
| weather.extratropicalDailyChance | 0,18 / 0,08 | Winter-/Sommerhalbjahr je Region |
| weather.extratropicalRadiusKm | 250–700 | gleichverteilt |
| weather.extratropicalLifetimeHours | 72–168 | ganzzahlige Stunden |
| weather.extratropicalPeakKn | 38–60 | Spitzenwind |
| weather.extratropicalMotionKn | 12–25 | Kurs 60–110° |
| weather.tropicalBand | 8–25° | absolute Breite der Entstehung |
| weather.tropicalDailyChance | 0,12 | je Region im Saisonfenster, sonst 0 |
| weather.tropicalRadiusKm | 120–350 | gleichverteilt |
| weather.tropicalLifetimeHours | 72–240 | ganzzahlige Stunden |
| weather.tropicalPeakKn | 42–65 | Spitzenwind |
| weather.tropicalMotionKn | 6–14 | Kurs NH 290°, SH 250°; ab absoluter Breite 25° über 10° Breite linear auf NH 60° / SH 120° drehen |
| weather.tropicalLandDecayPerHour | 0,04 | Intensitätsmultiplikator ×0,96 je Landstunde, bleibt danach reduziert |
| weather.fogCellDeg | 1 | zusammenhängende deterministische Zellen |
| weather.fogEpochHours | 48 | zeitliche Interpolation |
| weather.fogProbability | 0,12 / 0,02 | je Zelle/Epoche in 40–65° absoluter Breite / sonst |
| weather.reefThresholdKn | 34 | automatische Sturmreaktion |
| weather.heavyThresholdKn | 50 | Schwerwetterfahrt |
| weather.wearMultiplierReef | 2 | normaler Verschleiß ×2 |
| weather.wearMultiplierHeavy | 4 | normaler Verschleiß ×4 statt ×2 |
| weather.rerouteGain | 0,10 | Zeitersparnis für normale lokale Umfahrung |
| weather.heavyDetourMax | 0,25 | maximal 25% Mehrzeit zum Vermeiden beobachteter Schwerwetterzone |
| weather.rerouteCooldownHours | 6 | normale automatische Umplanung |

Windstärkefaktor B-06 bei 32 kn 0,80, darüber linear weiter: 34→0,70; 50→0,35; 65→0,18. Keine zusätzliche Geschwindigkeitspönale doppelt anwenden. Bei Sturmwind ≥34 kn Sicht auf stormKm begrenzen; bei Regen (Systemgewicht w≥0,25) auf rainKm; Nebel auf fogKm; Minimum aller zutreffenden Klassen. Für weiche Übergänge bei Nebel normalisierte interpolierte Fog-Dichte f in [0,1], Sicht = clearKm × (1−f) + fogKm × f; kein sprunghafter Wechsel an Zellgrenze. Nacht nach Sichtklassen. Verschleißschwellen verwenden tatsächlichen Wind am gefahrenen Standort, nicht beobachtete entfernte Zonen. Ausguckhöhe selbst ändert keine Schiffsgeschwindigkeit.

Wetterregionen (Längengrade in ° Ost, negative Werte West; Grenzen disjunkt je Systemtyp, Datumsgrenze korrekt behandeln; nur Ozean):
- Gemäßigt: Nord-/Südatlantik −80..20; Nord-/Südpazifik 140..180 und −180..−80; südlicher Indischer Ozean 20..140. Jeweils 35–65° absolute Breite, Nordwinter Okt–März, Südwinter Apr–Sep; sonst Sommerwahrscheinlichkeit. An genau gemeinsamer Grenze stabile Regions-ID priorisieren.
- Tropisch: Nordatlantik −85..−15 Juni–Nov; östlicher Nordpazifik −150..−90 Mai–Nov; westlicher Nordpazifik 100..180 Mai–Nov; nördlicher Indischer Ozean 45..100 Apr–Jun und Okt–Dez; südlicher Indischer Ozean 35..135 Nov–Apr; Südpazifik 135..180 und −180..−130 Nov–Apr. 8–25° absolute Breite, jeweilige Hemisphäre. Saisonfenster sind Modellannahmen; kein Anspruch auf exakte Frequenz. Parameter vor P05-Langzeitabnahme anhand Reisezeiten, Versorgungsausfällen und Rentabilität prüfen.

## B-10 — P04 Warenkatalog
Elf bisherige P02-Waren (grain,rice,fish,salt,timber,iron,wool,textiles,wine,sugar,tools) behalten B-02-Basispreise und Haushaltsraten; spices wird pepper (gleiche Rate und Preis). B-02-Gewerberate wird durch tatsächliche Industrienachfrage ersetzt. Neue Waren: Preis G/100 kg, Haushaltsbedarf kg pro 1.000 Gruppenpersonen/Tag (Grund/Handwerk/Wohlhabend/Elite).
| ID | Name | Basis G/Los | Haushaltsraten |
|---|---|---:|---|
| meat | Konserviertes Fleisch | 9 | 45/65/90/120 |
| copper | Kupfer | 13 | 0/0/0/0 |
| coal | Kohle | 4 | 0/0/0/0 |
| flax | Flachs | 5 | 0/0/0/0 |
| hemp | Hanf | 5 | 0/0/0/0 |
| cotton | Baumwolle | 7 | 0/0/0/0 |
| linen | Leinen | 11 | 8/12/18/24 |
| rope | Seilwerk | 11 | 0/0/0/0 |
| sailcloth | Segeltuch | 14 | 0/0/0/0 |
| clay | Ton | 2 | 0/0/0/0 |
| sand | Quarzsand | 2 | 0/0/0/0 |
| ceramics | Keramik | 8 | 2/5/12/24 |
| glass | Glas | 12 | 0/2/6/15 |
| paper | Papier | 13 | 0/2/5/15 |
| beer | Bier | 6 | 25/40/50/40 |
| grapes | Weintrauben | 5 | 0/0/0/0 |
| olives | Oliven | 5 | 0/0/0/0 |
| olive_oil | Olivenöl | 11 | 3/5/10/18 |
| sugarcane | Zuckerrohr | 3 | 0/0/0/0 |
| molasses | Melasse | 5 | 0/0/0/0 |
| rum | Rum | 15 | 0/2/8/20 |
| cacao | Kakao | 22 | 0/0/3/12 |
| tobacco | Tabak | 17 | 0/2/7/18 |
| indigo | Indigo | 25 | 0/0/0/0 |
| coffee | Kaffee | 25 | 0/0/4/15 |
| tea | Tee | 23 | 0/0/4/14 |
| pepper | Pfeffer | 28 | 0/1/5/18 |
| cinnamon | Zimt | 32 | 0/0/2/8 |
| cloves | Nelken | 40 | 0/0/1/5 |
| nutmeg | Muskat | 38 | 0/0/1/5 |
| silk | Seide | 36 | 0/0/1/6 |
| porcelain | Porzellan | 30 | 0/0/1/8 |
| silver | Silber | 150 | 0/0/0/0 |
| gold | Gold (Metall) | 400 | 0/0/0/0 |
| pelts | Pelze | 15 | 0/1/4/10 |
| ivory | Elfenbein (historisch) | 35 | 0/0/0/1 |

Endgewerbe-Bedarf kg/1.000 Gesamteinwohner/Tag (aus kommunalem Konto, zusätzliche explizite Verbrauchssenke, keine Produktionsoutputs): copper 4, coal 15, indigo 2, silver 0,5, gold 0,1, rope 3, sailcloth 3; andere 0. Endgewerbe-Kauflimit 1,5×Basis. Gold und Silber sind ausdrücklich nicht Währung. Neue Waren ohne Bedarf können Bau-/Rezeptbedarf haben. Kein Elfenbein-Nachschub; einmalige 5 Lose nur elmina,luanda,mozambique-island.

## B-11 — P04 Ressourcen- und Standorttags
Modell-Startprofile, keine historische Ortsbeweisführung. Hafen-ID exakt aus Datenkatalog, 'Europa' = region exakt Europa; später neu aktivierte Orte benötigen eigene explizite Tags statt automatischer Freigabe über allgemeine Region.
| Tag | Hafen-IDs / Regel |
|---|---|
| GRAIN | Europa; Nordamerika: new-amsterdam,boston,quebec,jamestown; Südamerika: buenos-aires; Afrika: elmina,cacheu,luanda,mogadishu; Asien: surat,basra,nagasaki |
| RICE | surat,goa,cochin,calicut,masulipatnam,malacca,batavia,banten,manila,macau,nagasaki,ayutthaya,colombo,cacheu,elmina |
| FISH | alle aktiven Hafen-IDs einschließlich Binnenhäfen (aggregierte lokale Fischerei) |
| SALT | lubeck,cadiz,lisbon,marseille,venice,nantes,bristol,rotterdam,dordrecht,passau,linz,cacheu,sao-tome,mocha,basra,surat,cochin,malacca,bridgetown |
| TIMBER | Europa außer cadiz,lisbon,seville; new-amsterdam,boston,quebec,jamestown,buenos-aires,recife-mauritsstad,salvador,rio-de-janeiro; cacheu,elmina,luanda,mozambique-island; goa,cochin,calicut,malacca,batavia,banten,manila,ayutthaya,nagasaki,colombo |
| IRON | stockholm,bristol,hamburg,cologne,linz,passau,goa,surat,nagasaki,boston |
| COPPER | stockholm,bristol,linz,nagasaki |
| COAL | london,bristol,cologne,wesel |
| WOOL | Europa; buenos-aires,jamestown,boston,basra,surat |
| FLAX | Europa außer mediterranen Südhäfen cadiz,lisbon,seville,marseille,genoa,venice; new-amsterdam,quebec,jamestown,basra |
| COTTON | surat,goa,cochin,calicut,masulipatnam,basra,mogadishu,elmina,jamestown,bridgetown,recife-mauritsstad,salvador; keine pauschale Europa-Freigabe |
| GRAPE | bordeaux,nantes,lisbon,cadiz,seville,marseille,genoa,venice,mainz,koblenz,cologne,vienna,pressburg |
| OLIVE | lisbon,cadiz,seville,marseille,genoa,venice |
| CANE | bridgetown,willemstad,havana,santo-domingo,san-juan,recife-mauritsstad,salvador,rio-de-janeiro,sao-tome,batavia,banten,goa |
| CACAO | veracruz,cartagena-de-indias,portobelo |
| TOBACCO | jamestown,bridgetown,havana,santo-domingo,san-juan,salvador,recife-mauritsstad |
| INDIGO | surat,masulipatnam,goa,veracruz,salvador |
| COFFEE | mocha (Hinterland); keine sofortige Kaffeeplantage in Europa/Karibik 1650 |
| TEA | macau (chinesisches Hinterland); keine europäische Teeproduktion |
| PEPPER | cochin,calicut,banten,malacca,batavia |
| CINNAMON | colombo (Hinterland) |
| CLOVE | batavia (regionale Hinterland-/Inselversorgung, nicht Java-Anbau behauptet) |
| NUTMEG | batavia (regionale Hinterland-/Inselversorgung) |
| SILK | macau,surat,masulipatnam,genoa,venice |
| PORCELAIN | macau (Hinterland) |
| SILVER | veracruz,callao,acapulco,nagasaki (Hinterland) |
| GOLD | elmina,cacheu,luanda (Hinterland) |
| PELTS | quebec,boston,new-amsterdam,riga |
| ANY | alle aktiven Häfen; verarbeitende Betriebe nur nach lokaler Infrastruktur- und Arbeitsprüfung |

Saisonmodell: abs. Breite ≥30°, Pflanzen grain/rice/flax/hemp/grapes/olives/cotton: Winter 0,5, Sommer 1,25, übrige 1,0 (Südhalbjahr sechs Monate versetzt). Alle übrigen 1,0. Primärquellen und Abfälle im Ledger. 

## B-12 — P04 Produktionsmodule
Je Zeile ein Batch je Vollzeittag, 100-kg-Lose; Format Ware:Menge, — = keine Handelsinputs (explizite Naturquelle). Preis Baugebühr ohne Material/Lohn. Baumaterial separat. Arbeiter je Modul. Bauarbeiter ceil(Arbeiter/2), min 1. Wartung G/Tag bei voller Arbeit. Historisch inspirierte Spielwerte; Outputs von Primärproduktion inklusive lokaler Naturmasse als Quelle, verarbeitende Input-Output-Differenz als Senke.
| ID | Betrieb | Output Lose | Input Lose | Standort | Arbeit | Wartung G | Baugebühr G | Bau Tage | Baumaterial Lose |
|---|---|---|---|---|---:|---:|---:|---:|---|
| grain_farm | Getreidehof | grain:4 | — | GRAIN | 12 | 0.5 | 480 | 14 | timber:12,tools:2 |
| rice_farm | Reishof | rice:4 | — | RICE | 12 | 0.5 | 480 | 14 | timber:12,tools:2 |
| fishery | Fischerei/Salzung | fish:4 | salt:1 | FISH | 10 | 0.6 | 420 | 12 | timber:10,rope:2,tools:2 |
| saltworks | Salzwerk | salt:4 | — | SALT | 8 | 0.5 | 380 | 14 | timber:8,tools:2 |
| forest | Forstbetrieb | timber:5 | — | TIMBER | 10 | 0.6 | 450 | 14 | timber:10,tools:3 |
| iron_mine | Eisenerz/Verhüttung | iron:3 | timber:1 | IRON | 15 | 0.8 | 750 | 25 | timber:18,tools:4 |
| copper_mine | Kupferbergwerk/Verhüttung | copper:2 | timber:1 | COPPER | 15 | 0.8 | 800 | 25 | timber:18,tools:4 |
| coal_mine | Kohlengrube | coal:5 | — | COAL | 12 | 0.7 | 650 | 21 | timber:15,tools:3 |
| sheep_farm | Schafhof | wool:3,meat:1 | grain:1 | WOOL | 10 | 0.5 | 480 | 14 | timber:10,tools:2 |
| flax_farm | Flachshof | flax:4 | — | FLAX | 10 | 0.5 | 460 | 14 | timber:10,tools:2 |
| hemp_farm | Hanfhof | hemp:4 | — | FLAX | 10 | 0.5 | 460 | 14 | timber:10,tools:2 |
| cotton_farm | Baumwollhof | cotton:4 | — | COTTON | 12 | 0.7 | 650 | 21 | timber:15,tools:3 |
| weaver | Tuchweberei | textiles:3 | wool:4 | ANY | 12 | 0.6 | 650 | 18 | timber:12,tools:4 |
| cotton_weaver | Baumwollweberei | textiles:3 | cotton:4 | ANY | 12 | 0.6 | 650 | 18 | timber:12,tools:4 |
| linen_mill | Leinenweberei | linen:3 | flax:4 | ANY | 10 | 0.5 | 600 | 18 | timber:10,tools:3 |
| ropewalk | Seilerei | rope:3 | hemp:4 | ANY | 8 | 0.5 | 520 | 14 | timber:10,tools:2 |
| sailmaker | Segeltuchweberei | sailcloth:3 | hemp:2,linen:2 | ANY | 10 | 0.5 | 650 | 18 | timber:10,tools:3 |
| smithy | Schmiede | tools:3 | iron:3,timber:1 | ANY | 12 | 0.7 | 700 | 21 | timber:12,iron:3,tools:4 |
| clay_pit | Tongrube | clay:5 | — | ANY | 6 | 0.4 | 300 | 10 | timber:6,tools:1 |
| sand_pit | Sandgrube | sand:5 | — | ANY | 6 | 0.4 | 300 | 10 | timber:6,tools:1 |
| pottery | Töpferei | ceramics:4 | clay:4,timber:1 | ANY | 10 | 0.6 | 480 | 14 | timber:10,tools:2 |
| glassworks | Glashütte | glass:3 | sand:4,timber:2 | ANY | 12 | 0.8 | 750 | 21 | timber:15,tools:4 |
| papermill | Papiermühle | paper:2 | linen:2,flax:1 | ANY | 10 | 0.6 | 700 | 21 | timber:15,tools:3 |
| brewery | Brauerei | beer:4 | grain:4,timber:1 | ANY | 10 | 0.6 | 500 | 14 | timber:10,tools:2 |
| vineyard | Weinberg | grapes:4 | — | GRAPE | 12 | 0.6 | 600 | 28 | timber:10,tools:2 |
| winery | Kelterei | wine:3 | grapes:4 | ANY | 8 | 0.5 | 550 | 14 | timber:10,tools:2 |
| olive_grove | Olivenhain | olives:4 | — | OLIVE | 10 | 0.5 | 600 | 28 | timber:10,tools:2 |
| oil_press | Ölmühle | olive_oil:2 | olives:4 | ANY | 8 | 0.5 | 550 | 14 | timber:10,tools:2 |
| cane_farm | Zuckerrohrhof | sugarcane:8 | — | CANE | 16 | 0.8 | 850 | 28 | timber:20,tools:4 |
| sugar_mill | Zuckermühle | sugar:3,molasses:2 | sugarcane:8,timber:1 | ANY | 16 | 1 | 1000 | 30 | timber:22,iron:4,tools:5 |
| distillery | Brennerei | rum:3 | molasses:4,timber:1 | ANY | 10 | 0.7 | 800 | 21 | timber:15,iron:2,tools:3 |
| cacao_farm | Kakaohof | cacao:2 | — | CACAO | 12 | 0.7 | 900 | 35 | timber:15,tools:3 |
| tobacco_farm | Tabakhof | tobacco:3 | — | TOBACCO | 12 | 0.7 | 650 | 21 | timber:12,tools:3 |
| indigo_farm | Indigohof | indigo:1 | — | INDIGO | 12 | 0.7 | 850 | 28 | timber:12,tools:3 |
| coffee_farm | Kaffeehof | coffee:2 | — | COFFEE | 14 | 0.8 | 1000 | 35 | timber:15,tools:4 |
| tea_farm | Teegarten | tea:2 | — | TEA | 14 | 0.8 | 1000 | 35 | timber:15,tools:4 |
| pepper_farm | Pfefferhof | pepper:2 | — | PEPPER | 14 | 0.8 | 1000 | 35 | timber:15,tools:4 |
| cinnamon_farm | Zimtgarten | cinnamon:2 | — | CINNAMON | 14 | 0.8 | 1000 | 35 | timber:15,tools:4 |
| clove_farm | Nelkenhain | cloves:1 | — | CLOVE | 14 | 0.8 | 1100 | 35 | timber:15,tools:4 |
| nutmeg_farm | Muskathain | nutmeg:1 | — | NUTMEG | 14 | 0.8 | 1100 | 35 | timber:15,tools:4 |
| silk_house | Seidenproduktion | silk:1 | — | SILK | 16 | 1 | 1200 | 35 | timber:18,tools:4 |
| porcelain_works | Porzellanwerk | porcelain:2 | clay:3,timber:2 | PORCELAIN | 16 | 1 | 1300 | 35 | timber:18,tools:5 |
| silver_mine | Silberbergwerk | silver:1 | timber:2,tools:1 | SILVER | 24 | 1.5 | 1800 | 45 | timber:25,iron:5,tools:8 |
| gold_mine | Goldgewinnung | gold:1 | timber:2,tools:1 | GOLD | 32 | 2 | 2600 | 60 | timber:30,iron:6,tools:10 |
| fur_trading | Pelzgewinnung/Hinterland | pelts:2 | — | PELTS | 12 | 0.7 | 600 | 21 | timber:12,tools:3 |

| Parameter | Wert |
|---|---|
| prod.bufferPerGoodLots | 20, mindestens 2×Batchmenge |
| prod.targetInputBatches | 3 (bis Puffergrenze) |
| prod.buyLimitMultiplier | 1,5 |
| prod.sellLimitMultiplier | 0,6 |
| municipal.buyLimitMultiplier | 2,0 |
| municipal.sellLimitMultiplier | 0,45 |
| municipal.initialModuleCoverage | 0,65 × lokaler Wunschbedarf |
| municipal.initialModuleMinMax | 1 / 4 je zulässiges Primärrezept (Edelmetall max 1) |
| prod.maxBatchCompletionsPerDay | 2 |
| prod.plotsPerResidents | 250, mindestens 10, Startlimit min. Initialmodule+4 |
| prod.primaryTagLimit | max(initiale Zahl+2, 2×Klasse + floor(max(0, Einwohner−Start)/1000)) |

## B-13 — P04 Infrastruktur, Konten, Dienste und Werften
| Modul | Baugebühr G | Material Lose | Arbeiter Bau | Vollzeittage | Kapazität |
|---|---:|---|---:|---:|---|
| Lager | 350 | timber:15,tools:2 | 6 | 10 | 600 Lose (60 t) |
| Wohnhausgruppe | 400 | timber:15,tools:2 | 8 | 14 | +100 Einwohner |
| Werft | vorhandene P03-Standorte, kein neuer Bau in P04 | siehe Schiffsrezepte | — | — | 1 aktiver Bauauftrag |

| Parameter | Wert |
|---|---|
| warehouse.dailyCost | 0,5 G |
| municipal.cashStartPerPerson | 20 G, einmalige Ausstattung |
| provision.serviceCashStartPerPerson | 2 G, einmalig |
| local.serviceCashStartPerPerson | 2 G, einmalig |
| provision.batch | grain:1 ODER rice:1 + fish:1 + Wasserquelle 200 kg → 400 kg |
| provision.workersPerBatch | 4 |
| provision.dailyBatchMax | 5×Stadtklasse |
| provision.batchWage | 0,50 G |
| provision.batchOverhead | 0,20 G |
| provision.priceFloor | 4 Cent/kg |
| provision.markup | 1,10 |
| provision.startStock | B-07 service.stockPerImportance × Klasse; einmalig, Kostenbasis 4 Cent/kg |
| yard.maxConcurrentOrders | 1 pro Werfthafen |
| yard.finishedMarkup | 1,15 auf tatsächliche Baukosten; min. B-07-Listenpreis |
| yard.playerOrderFee | 15% geschätzte Baukosten, Gebühr einmalig |
| repair.material | timber ceil(fehlende Zustandspunkte/5), tools ceil(fehlende Zustandspunkte/10) Lose; bei 0 Schaden kein Auftrag |

Schiffsrezepte: gesamte Materialliste einmal vor Bau reservieren; Vollzeittage und Arbeitskräfte pro Auftrag. Kein Schiffoutput ohne Bau; keine P03-Gratisnachlieferung ab P04.
| Klasse | Material Lose | Arbeiter | Vollzeittage |
|---|---|---:|---:|
| pinnace | timber:220,iron:12,rope:8,sailcloth:8,tools:8 | 20 | 45 |
| sloop | timber:150,iron:8,rope:6,sailcloth:6,tools:6 | 16 | 35 |
| fluyt | timber:650,iron:35,rope:24,sailcloth:20,tools:20 | 40 | 90 |
| galleon | timber:1000,iron:60,copper:8,rope:40,sailcloth:35,tools:30 | 60 | 120 |
| east-indiaman | timber:1500,iron:80,copper:12,rope:60,sailcloth:50,tools:45 | 80 | 160 |
| riverboat | timber:100,iron:4,rope:4,tools:4 | 12 | 25 |

P03 Werftlistenpreise bleiben B-07. Baukosten = Materialquote + tatsächliche Löhne + Spielerauftragsgebühr (nur für eigene Aufträge); bei kommunalem Bau ohne Auftragsgebühr. Bau kann billiger als Kaufpreis sein, Zeit/Kapitalbindung und echte Inputknappheit bleiben. Schiffsmaterial kann vor Bau aus eigenem Hafenlager in Auftrag übertragen werden; kommunale Werft darf pro Tag fehlende Materialien in WIP-Vorrat für einen konkreten geplanten Auftrag zu normaler Quote kaufen (kein Fortschritt bis alle Inputs da, kein negativer Saldo). Spieler kann vorbereitende Lagerlieferungen in Teilmengen durchführen, eigentlicher Bauauftrag atomar. Markt-Lagergrenzen können dadurch schrittweise überwunden werden, kein Zwang, 1500 Lose in einer Quote zu kaufen. 
## B-14 — P04 Bevölkerung, Einkommen und Wachstum
| Gruppe | Startwallet G/Person | Arbeitsfähig | Tagesausgabenbasis G/Person | Dienstlohn G/Tag | Einkommensziel G/Tag je Person |
|---|---:|---:|---:|---:|---:|
| Grund | 5 | 0,45 | 0,08 | 0,18 | 0,08 |
| Handwerk | 12 | 0,50 | 0,16 | 0,30 | 0,15 |
| Wohlhabend | 40 | 0,45 | 0,40 | 0,60 | 0,25 |
| Elite | 100 | 0,30 | 0,90 | 1,20 | 0,30 |

| Parameter | Wert |
|---|---|
| pop.budgetSavingsFraction | 0,01 pro Tag |
| pop.serviceJobsBasic | 0,35 der arbeitsfähigen Grund/Handwerk |
| pop.serviceJobsUpper | 0,75 der arbeitsfähigen Wohlhabend/Elite |
| labor.productionDailyWage | 0,24 G |
| labor.constructionDailyWage | 0,30 G |
| labor.shipCrewDailyWage | B-07 0,18 G |
| pop.teaAsiaFactor / coffeeMochaFactor | 2 / 2 (nur Asien bzw. mocha; sonst 1) |
| pop.initialSatisfaction | 65 |
| pop.satisfactionDailySmoothing | 0,10 |
| pop.demandHistoryDays | 7 |
| pop.targetDailyChangeMax | 10%, mindestens 1 Los |
| pop.initialHousingFactor | 1,15 |
| pop.migrationPoolInitial | 0,10 × Startbevölkerung |
| pop.monthlyNaturalGrowth | +0,001 bei guten Bedingungen / −0,001 bei anhaltender Unterversorgung / sonst 0 |
| pop.monthlyMigrationMax | 0,002 × Einwohner, je Richtung |
| pop.goodCoverage / goodSatisfaction | 0,85 / 65 |
| pop.badCoverage / badSatisfaction | 0,50 / 35 |
| pop.mobilityBasicToCraft | 0,001/Monat |
| pop.mobilityCraftToRich | 0,0005/Monat |
| pop.mobilityCoverage / employment | 0,9 / 0,8 |
| pop.mobilityWalletFactor | 2 × Startwallet (Handwerk→Wohlhabend) |

Werte sind vorläufige Modellannahmen. P05 muss echte Versorgung, Liquidität, Beschäftigung, Preisverläufe und Progressionszeit im 365-Tage-Lauf messen; kein versprochener Gleichgewichtszustand.
