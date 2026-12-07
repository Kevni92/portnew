# BALANCING — gemeinsamer Parameterkatalog
Stand v0.3 · P02/P03-Startwerte · Spielbalance, keine historischen Messwerte.

## Autorität und Pflege
Dies ist die zentrale Referenz für numerische Balanceparameter. Die Mechanikdokumente bestimmen, **wie** sie angewandt werden. Tabellen/Beispiele in anderen Dokumenten sind nur Erläuterungen; bei Änderungen müssen Beispiele und Abnahmefälle im selben Design-PR neu berechnet werden. Es gibt keine zweite unabhängig gepflegte Balancekonfiguration in Markdown. Spätere Implementierung: eine zentrale datengetriebene Konfiguration mit stabilen IDs und klarer Einheit; keine versteckten UI-Konstanten. Code und Spezifikation sind bei Abweichungen abzugleichen, nicht automatisch gleichzusetzen.

Status: **P02 und P03 vorläufig spezifiziert für den Prototyp**; P04–P07 noch nicht numerisch festgelegt. Änderungen an Spielbalance dürfen erst nach Prüfung der relevanten Szenarien erfolgen. Version der Balance in späteren Spielständen mitführen; Save-Migrationen in P07 definieren.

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

Vor P04/P05/P06-Implementierung ergänzen: Bauzeiten/-kosten, Rezeptmengen, städtische Löhne/Arbeitsplätze, NPC-Kapital und Planungsschwellen, Lagerkosten und Progression. P03-Schiffspreise, Mannschaft/Versorgung, Wind-/Fahrtparameter siehe B-06–B-08. Bis dahin ausdrücklich **offen**, keine impliziten Defaultwerte aus diesem Dokument ableiten.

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
