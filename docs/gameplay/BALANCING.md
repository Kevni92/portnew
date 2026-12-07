# BALANCING — gemeinsamer Parameterkatalog
Stand v0.1 · P02-Startwerte · Spielbalance, keine historischen Messwerte.

## Autorität und Pflege
Dies ist die zentrale Referenz für numerische Balanceparameter. Die Mechanikdokumente bestimmen, **wie** sie angewandt werden. Tabellen/Beispiele in anderen Dokumenten sind nur Erläuterungen; bei Änderungen müssen Beispiele und Abnahmefälle im selben Design-PR neu berechnet werden. Es gibt keine zweite unabhängig gepflegte Balancekonfiguration in Markdown. Spätere Implementierung: eine zentrale datengetriebene Konfiguration mit stabilen IDs und klarer Einheit; keine versteckten UI-Konstanten. Code und Spezifikation sind bei Abweichungen abzugleichen, nicht automatisch gleichzusetzen.

Status: **P02 vorläufig freigegeben für den Prototyp** (bisheriger Designstand); P03–P07 noch nicht numerisch festgelegt. Änderungen an Spielbalance dürfen erst nach Prüfung der relevanten Szenarien erfolgen. Version der Balance in späteren Spielständen mitführen; Save-Migrationen in P07 definieren.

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
| Bridgetown, Recife, Salvador | Zucker | Tuch, Werkzeuge |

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

Vor P03/P04/P05/P06-Implementierung ergänzen: Schiffspreise, Mannschaft/Versorgung, Wind-/Fahrzeiten, Bauzeiten/-kosten, Rezeptmengen, Löhne/Arbeitsplätze, NPC-Kapital und Planungsschwellen, Lagerkosten und Progression. Bis dahin ausdrücklich **offen**, keine impliziten Defaultwerte aus diesem Dokument ableiten.

Messen: Nettoertrag je Spieltag und je eingesetztem G, Kapitalbindung, erste profitable Reise, Zeit bis zum zweiten Schiff, Grundbedarfsdeckung, Stockout-Dauer, NPC-Transportdeckung, Auslastung und Vermögensverteilung. Zielkorridore werden mit den zugehörigen Mechaniken festgelegt; keine erfundenen Messwerte oder Garantie auf Gewinn. Änderungen an einem Parameter mindestens in Normal-, Knappheits- und Grenzszenarien prüfen.
