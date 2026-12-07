# MECHANIC_DEPENDENCIES — Abhängigkeiten und Zustandsverträge
Version 0.1 · Designmatrix, nicht Implementierungsstatus

## Lesen der Matrix
Zeile = Mechanik, die ihren Eingang aus einer anderen Mechanik bezieht oder deren Ergebnis verändert. Ein Vertrag ist erst geschlossen, wenn beide Seiten Input/Output, Einheit, Zeitpunkt und Fehlerfall vereinbaren. 'Offen' kennzeichnet bewusst nicht spezifizierte Phasen. Zyklen sind erwünscht (Wirtschaft), werden aber über definierte Tick-Grenzen aufgelöst. Die allgemeine Phase ist keine Erlaubnis, offene Details zu erfinden.

| ID / Mechanik | Liest (direkte Eingänge) | Verändert / liefert (direkte Empfänger) | Phase / Stand |
|---|---|---|---|
| GEO Geografie/Häfen | historische Geodaten, Datum | Hafen-ID, Landmaske, Klimaregion → NAV, POP, PROD, MKT | P01 Basis vorhanden; P03 Wasserzugangsvertrag spezifiziert; P04 Standortprofile spezifiziert |
| CLK Uhr | Spielbefehle zur Zeitsteuerung | geordnete Stunden, Tage, Wochen → alle zeitlichen Systeme | P02 spezifiziert |
| MKT Markt | POP Bedarf, PROD Outputs, SHIP/WARE Bestand, GEO Ort, CLK, FIN | Quotes, Handel, Knappheit, Historie → NPC, UI, ROUTE, POP, FIN | P02 Preisvertrag; P04 dynamische Nachfrage spezifiziert |
| FIN Konten/Ledger | MKT, SHIP, PROD, WARE, POP, NPC, ROUTE | Kassen, Kostenbasis, Ereignisse → alle zahlenden Akteure, STAT | P02 Grundvertrag |
| POP Bevölkerung | GEO, MKT Versorgung/Preise, FIN Einkommen, PROD Jobs, historische Ereignisse, CLK | Arbeitskräfte, Nachfrage, Wachstum → MKT, PROD, NPC | P02 statisch; P04 dynamisch spezifiziert |
| PROD Produktion/Bau | GEO Eignung, POP Arbeit, MKT/WARE Inputs, FIN, CLK | Outputs, Arbeitsplätze, Kapitalbindung → MKT, POP, WARE, STAT | P04 spezifiziert |
| NAV Navigation/Wind | GEO Wasserzugang, CLK/Saison, SHIP Eigenschaften, OBS lokales Wissen, WX tatsächlicher Wind nur für Bewegung | Strecke, prognostizierte ETA, Erreichbarkeit → SHIP, NPC, ROUTE, UI | P03 spezifiziert; ersetzt P02 feste Überfahrten |
| WX Wetterwelt | GEO, CLK, separater deterministischer Wetter-RNG | tatsächlicher lokaler Wind/Sicht/Wetter → physische Fahrt und OBS, nicht direkt an Entscheider | P03 spezifiziert |
| OBS Beobachtung/Wissen | GEO Gelände, WX lokal, SHIP Ausguck/Mast/Ort, CLK | autorisierte Wetter-/Kontaktmeldungen → NAV, NPC, ROUTE, UI, SAVE | P03 spezifiziert |
| SHIP Schiffe/Flotten | NAV, FIN, MKT/WARE Fracht, POP ggf. Besatzung | Standort, Kapazität, Kosten, Ankünfte → MKT, ROUTE, NPC, STAT | P02 Grundzustand; P03 Flotten/Betrieb spezifiziert |
| WARE Lager/Reservierung | MKT/PROD/SHIP/ROUTE, FIN, Kapazität | physisch/frei/reserviert/in Transit, Kostenbasis → MKT, PROD, ROUTE, NPC | P02 Schiffsfracht; P03 direkter Transfer; Landlager P04 spezifiziert; Routen P06 offen |
| NPC Händler/Bau | MKT Quotes, POP/PROD, NAV prognostizierte ETA, OBS eigenes Wissen, SHIP/WARE, FIN, CLK | gleiche Befehle wie Spieler, Transitprognose → MKT, PROD, WARE, STAT | P05 offen |
| ROUTE Automatisierung | MKT, NAV, OBS eigenes Wissen, SHIP, WARE, FIN, CLK | geordnete Befehle/Fehler/Route-ID → dieselben Systeme, STAT | P06 offen |
| STAT Statistik/Progression | FIN Ledger, MKT Historie, SHIP/WARE Vermögen, PROD, ROUTE | lesbare Kennzahlen/Meilensteine → UI/Spieler | P02 minimal; P06 offen |
| UI Interaktion | Snapshots/Quotes/Fehler aller Systeme | validierte Befehle → zuständige Mechanik, keine direkten Bestandsänderungen | P02 Handelsablauf; weitere Phasen offen |
| SAVE Persistenz | kompletter Zustand, Regel-/Schemaversion, RNG, CLK | wiederhergestellter Zustand → alle Systeme | P07 offen |

## Kantenverträge (zentrale Übergabepunkte)
| Vertrag | Verantwortlicher Produzent | Konsument | Übergabe und Zeitpunkt | Schutz / offen |
|---|---|---|---|---|
| C01 Hafenidentität | GEO | MKT, SHIP, NAV, POP, PROD | stabile ID, Ort, Region bei Start; Öffnung durch datiertes Ereignis | Stadtpunkt ≠ Wasseranker; P03 definiert validierte Reede/Korridore; Anschlüsse tatsächlich prüfen |
| C02 Bedarf → Ziel | POP | MKT | kg/Spieltag und Zielbestand in Losen; P02 bei Initialisierung | P04 Tagesabschluss mit 7-Tage-Glättung; Markthistorie nicht umschreiben |
| C03 Marktquote | MKT | UI, NPC, ROUTE | je Los, Gesamtcent, Max-Menge, Ort, aktuelle Momentaufnahme | erneute atomare Prüfung, keine Reservierung |
| C04 Geld/Fracht | MKT + FIN + SHIP/WARE | STAT, UI | ein zusammenhängender Kauf-/Verkaufsabschluss, Kostenbasis + korrelierte Buchung | kein mehrfacher Abgang; nur ein Schreiber je Teilzustand |
| C05 Ankunft | SHIP mit NAV/CLK | MKT, UI, ROUTE, NPC | Hafen-ID + fällige Spielstunde; genau ein Ankunftsereignis | P02/P03 Handel erst nach Hafenankunft; P03 definiert Abbruch, Ankern und Umleitung |
| C06 Frachtkapazität | SHIP/WARE | MKT, ROUTE, PROD, NPC | verfügbare Lose/ggf. Versorgungsraum vor Auftrag | P03 separate Proviantkapazität je Schiff, Flottenverteilung atomar |
| C07 Rezept/Arbeit | PROD + POP | MKT, FIN, WARE | Input/Output-Lose, belegte Personen, Kosten, Dauer, Ort | P04 Bau-/WIP-/Arbeitsvertrag spezifiziert |
| C08 Versorgung | MKT + PROD | POP | Wunsch, erfüllter Bedarf, Fehlmenge; täglicher Abschluss | P02 Verbrauch ohne Bevölkerungsänderung; P04 tägliche Kaufkraft/Zufriedenheit und monatliches Wachstum spezifiziert |
| C09 Transitangebot | SHIP/WARE/NPC | NPC, ROUTE, UI | Menge, Ziel, erwartete Ankunft, Gültigkeit | keine Erhöhung des physischen Markts; Ablauf und Freigabe P05 |
| C10 Kennzahlen | FIN/MKT/SHIP/WARE/PROD | STAT | realisierte Buchungen, Kostenbasis, Snapshots, Zeitstempel | keine fiktiven Werte; Bewertungsreferenz und P&L-Abgrenzung |
| C11 Persistenz | SAVE/CLK | gesamter Kern | versionierter Zustand inkl. Reservierungen, Restmengen, Befehls-/Ereignisposition, RNG | P07 Validierung/Migration; keine doppelte Ankunft nach Reload |
| C12 Zeitplanung | CLK | alle | feste Reihenfolge pro Tick; P03 Bewegung, Abrechnung, Ankunft und Tagesjobs | keine sofortige rekursive Neubewertung ganzer Wirtschaft |
| C13 Navigationsplan | NAV/GEO/SHIP | SHIP, NPC, ROUTE, UI | gültige Wasser-/Flusskanten, Klassen/Tiefgang, nm, ETA Stunden, Herkunft/Ziel und Prognose | keine Landroute; revalidate bei Befehl; aktuelle Position bei Umleitung |
| C14 Betriebsbudget | SHIP/FIN/Hafendienst | MKT, NPC, ROUTE, STAT, SAVE | freies/gebundenes Geld, Proviant kg/Kostenbasis, erwartete und tatsächliche Ausgaben, Notverbindlichkeit | keine Doppelbuchung oder versteckter Kredit; P04 ersetzt exogenen Dienst |
| C15 Flotten-/Werftvertrag | SHIP/WARE/FIN | MKT, NPC, ROUTE, STAT, SAVE | Mitglieds-IDs, individuelle Kapazitäten und Kostenbasis, gemeinsame Position, Werftangebot/Preis, Reparaturfrist | ein Schiff höchstens eine Flotte; atomare Umladung, Eigentumswechsel am Werfthafen; P04 Produktionswerft |

| C16 Beobachtung | OBS (WX/GEO/SHIP/CLK) | NAV, NPC, ROUTE, UI, SAVE | lokaler autorisierter Wissenssnapshot: Zeit, Quelle, Sichtstufe, beobachtete Werte, veraltete Meldungen | kein Truth-Snapshot, kein fremder Livekontakt außerhalb Sicht, lokale Taktik; R-11 |
| C17 Wetterphysik | WX | SHIP, OBS, SAVE | tatsächlicher lokaler Wind/Phänomene je Stunde, Wetter-RNG und Systeme intern | tatsächliche Werte nur physische Auswertung/Beobachtung, keine direkte Planung; Sturm wirkt auf Tempo/Verschleiß |

| C18 Produktion/Arbeit/Bau | PROD/POP/FIN/WARE | MKT, NPC, ROUTE, STAT, SAVE | lokale Standorttags, reservierte Inputs/Outputplatz, Arbeitsstellen, Tagesfortschritt, Kostenbasis und tatsächlicher Output | keine Doppelbelegung; keine gratis Outputs; WIP getrennt |
| C19 Lagervertrag | WARE/PROD/SHIP | MKT, ROUTE, NPC, STAT, SAVE | Hafen/Eigentümer, physisch/frei/reserviert, Kapazität, Kostenbasis; atomarer lokaler Transfer | kein Marktgewinn bei Transfer, kein Lager über Land; R-02 |
| C20 Hafendienste/Werft | PROD/FIN/POP | SHIP, NPC, ROUTE, STAT | tatsächlicher Servicebestand/-preis, Crewbindung, bezahlte Werftaufträge, Material-/Zeitbedarf | P03-Gratisnachschub aus; keine zweite Reise-/Baugebühr |
| C21 Haushalts- und Stadtvertrag | POP/MKT/FIN | PROD, MKT, NPC, STAT, SAVE | Kohorten/Wallets, Arbeitsplatzbindung, Wunsch/effektiver Bedarf, tägliche Versorgung, monatliches Wachstum | keine negative Kasse oder doppelte Person; externe Quellen explizit; Status getrennt von Ware |

## Wesentliche Rückkopplungen
- **Versorgungszyklus:** POP → Bedarf/T → MKT Preise/Fehlmengen → verfügbare Versorgung und Kaufkraft → POP (P04). P02 bleibt Bevölkerung konstant, Bedarf/Ziel fest; P04 definiert 7-Tage-Nachfrageglättung, tägliche Zufriedenheit und monatliche Entwicklung.
- **Produktionszyklus:** MKT Knappheit → Investition durch Spieler/NPC → PROD Bau/Jobs → Outputs → MKT Angebot/Preis → FIN Gewinn → Investitionsentscheidung. P04 definiert Produktions-, Arbeits- und Finanzierungslimits; P05 muss diese bei Investitionsentscheidungen anwenden.
- **Logistikzyklus:** MKT Preisunterschied → NAV/SHIP ETA und Kosten → Route/NPC Entscheidung → Fracht unterwegs → Ankunft → MKT Preisänderung → neue Entscheidung. Transit ist kein Lagerbestand.
- **Wachstumszyklus:** FIN Gewinn → weitere Schiffe/Lager/Produktion → Kapazität und Konkurrenz → niedrigere Margen/mehr Absatz → FIN. Progression entsteht aus Kapital/Risiko/Logistik, nicht aus kostenlosen Level-Belohnungen.

- **Wetter-/Wissenszyklus:** WX lokale physische Wirkung → SHIP Fahrt/Verbrauch → OBS aus neuer Position → NAV lokale taktische Reaktion → SHIP nächster Tick. Kein Rückgriff auf versteckte künftige Wetterfelder.

## Impact-Matrix für Designreviews
Bei Änderung einer Zeile zuerst alle direkt betroffenen Kanten lesen, dann auch deren Empfänger und Rückkopplungen. Jede neue Mechanik ergänzt hier ihre ID und mindestens einen Übergabevertrag oder benennt explizit, warum kein neuer Vertrag nötig ist. Für indirekte Abhängigkeiten kann 'unverändert, weil ...' mit Begründung ausreichen. Für offene zukünftige Mechaniken wird ein Schnittstellenbedarf/Blocker festgehalten; eine offene Kante darf nicht als vollständig validiert gelten.

Beispiel Baumwollplantage (P04): GEO → PROD Standort; POP → PROD Arbeitskräfte; WARE/FIN → Bauinputs/Kosten; PROD → WARE Outputs; WARE/SHIP/NAV → Transport; MKT → Absatzquote und Preis; POP → Arbeit/Konsum; NPC → gleiche Bau-/Handelsregeln; ROUTE → Abholung; STAT → Gewinn. Erst mit allen betreffenden Verträgen und Szenario S05 ist der Mechanismus übergreifend freigabefähig.
