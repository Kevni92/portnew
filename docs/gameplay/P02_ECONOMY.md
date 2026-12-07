# P02 — Markt, Waren, Geld und Verbrauch
Version 0.1 · Spezifikation für den ersten spielbaren Wirtschaftsprototyp · Issue #3

## 1. Spielerlebnis
Der Spieler soll einen Preisunterschied erkennen, Fracht einkaufen, Kapital binden, sie anderswo verkaufen und den tatsächlichen Gewinn nachvollziehen. Der Markt reagiert auf die gehandelte Menge. Eine Ware ist nicht beliebig verfügbar; eine große Lieferung drückt den Absatzpreis. Knappheit entsteht auch ohne Spieler durch täglichen Verbrauch. Die Welt ist nicht auf den Spieler zugeschnitten: alle 62 Startorte erhalten eigene Märkte. Für den ersten Prototyp sind keine Nationenboni, Kredite, Steuern, NPC-Flotten oder komplexen Produktionsgebäude notwendig. P03–P06 ergänzen diese Systeme, ohne den Handelsvertrag zu ändern.

## 2. Einheitlicher Waren- und Geldvertrag
- Spielwährung: Gulden (G); ein G = 100 interne ganzzahlige Geldeinheiten. Kein separater Wechselkurs oder physische Goldware in P02. UI zeigt G mit höchstens zwei Nachkommastellen.
- Handelbare Menge: ein Los = 100 kg; 10 Lose = 1 t. Frachtkapazität zählt Masse, keine Slot-Boni. Markt-, Schiffs- und spätere Lagerbestände sind nichtnegative ganzzahlige Lose. Die UI zeigt Tonnen mit einer Nachkommastelle. Alle Preise im Markt sind G pro Los (100 kg), ausdrücklich beschriftet. Keine Preis-/Mengenverwechslung mit Tonnen.
- Startkapital: 3.000 G bar. Pinasse 40 t = 400 Lose, anfangs leer. Besatzung: 12 (als Information, echte Besatzungskosten/Verbrauch folgen P03).
- Nur der Simulationskern verändert Bestand und Geld. Eine Transaktion ist entweder vollständig oder unverändert; negative Mengen, NaN, Überlauf, unberechtigte Schiffe und unbekannte IDs ablehnen. Stabile Waren-IDs und Hafen-IDs aus dem bestehenden Hafenkatalog; Namen sind Anzeige, keine Schlüssel.
- Interne Rundung: Kauf pro Los auf den nächsten Cent aufrunden, Verkauf pro Los abrunden; erst dann addieren. Keine Rundung von Gesamtpreis in G und kein Floating-Point-Geldbestand.
- Bestandsänderungen entstehen ausschließlich durch Startbestand, Handel, ausdrücklich gebuchte Hinterlandzufuhr/Abgabe, Verbrauch und später Produktion, Verderb oder Transporte. Normale Marktbestände sind nicht das Eigentum des Spielers. Es gibt keine automatische Spielerbelieferung.

## 3. Startkatalog
Die nachstehenden Werte sind konkrete Balance-Startwerte, keine historischen Preisangaben. Nachfrage in kg je 1.000 Einwohner pro Spieltag; getrennt nach aggregierten Haushaltsschichten. Handels- und Gewerbebedarf ist eine weitere Rate für den gesamten Ort. Normale Kauf-/Verkaufsregeln sind für jede Ware identisch.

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

P04 erweitert den Katalog um einzelne Gewürze, Baumwolle, Rohstoffe, verarbeitete Waren usw. P02-Sammelgut 'spices' später durch nachvollziehbare Migration aufteilen, nicht still löschen. 'luxury' aus dem historischen Hafenkatalog ist kein eigener Waren-ID im P02-Markt. Konservierter Fisch ist in P02 nicht verderblich; Verderb ist eine spätere Regel. Basispreise gelten weltweit nur als Referenz, nicht als fester Marktpreis.

## 4. Städte, Kaufkraft und Nachfrage
Der vorhandene Katalog enthält 62 Orte und grobe historische Metadaten. Die folgenden Bevölkerungszahlen sind getrennte, reproduzierbare Spielwerte. Bedeutung 1/2/3 ergibt 1.000/5.000/20.000 modellierte Einwohner. Die Bevölkerung ist in P02 statisch; tatsächliche historische Einwohnerzahlen werden nicht aus Beschreibungstexten geparst. Keine Behauptung, die Werte seien historische Stadtgrößen.

| Stadtklasse | Grundbevölkerung | Handwerk | Wohlhabend | Elite |
|---|---:|---:|---:|---:|
| 1 | 75% | 20% | 4% | 1% |
| 2 | 65% | 25% | 8% | 2% |
| 3 | 50% | 30% | 15% | 5% |

Für jede Ware: gewichteter Bedarf = Summe aus Gruppenbevölkerung × jeweiliger Rate / 1.000, zuzüglich Gewerberate × Gesamtbevölkerung / 1.000. Die regionale Modifikation betrifft die gewichtete Haushaltsrate, nicht den Gewerbeanteil. Europa: Getreide 100%, Reis 10%. Amerika: Getreide 80%, Reis 25%. Afrika: Getreide 50%, Reis 80%. Asien: Getreide 30%, Reis 150%. Andere Waren zunächst 100%; P04 differenziert genauer nach Klima und Einkommen. Diese Prozente sind abstrahierte Spielwerte, keine ethnischen oder historischen Aussagen.

P02 bildet relative Kaufkraft über die vier Bedarfsprofile ab; es gibt noch keine individuelle Lohnsimulation. Bei gleichem Bevölkerungsumfang erhöht ein höherer Eliteanteil die Nachfrage nach Zucker, Wein, Gewürzen und Tuch. P04 führt dynamische Einkommen, Beschäftigung, Wachstum und Zufriedenheit ein. Für P02 bleibt die Wunschmenge bei Knappheit bestehen; die tatsächlich konsumierte Menge ist höchstens der verfügbare Bestand. Nicht erfüllter Bedarf wird als Fehlmenge sichtbar, aber nicht zusätzlich am nächsten Tag aufgeschlagen. Es gibt keine sofortigen Todesfälle oder Zufriedenheitsstrafen in P02.

Rechenregel für tägliche Mengen: gewünschte kg rational berechnen (Festkomma oder exakte Bruchzähler), unter 100 kg verbleibende Restmenge je Ort/Ware fortschreiben. Pro Tag vollständige Lose entnehmen; ungedeckte ganze Lose als Fehlmenge erfassen und nicht als Restmenge erneut nachfordern. Auf diese Weise gehen kleine Bedarfe nicht durch Abrunden verloren. Für Anzeigewerte und Lagerziel mit der ungerundeten Tagesrate rechnen.

Beispiel Amsterdam (Klasse 3, 20.000 Einwohner): Tuch = 20 × (0,50×12 + 0,30×20 + 0,15×40 + 0,05×68) = 428 kg/Tag. Zielbestand Tuch = ceil(21 × 428/100) = 90 Lose. Für den P02-Start gilt unten eine explizite Tuch-Ausnahme mit T=84 nur in der isolierten Rechen-Testfixture, nicht für das echte Amsterdam.

## 5. Startbestände und regionale Versorgung
Jeder Markt führt alle 12 Waren, auch wenn Lagerbestand oder Absatz null sind. Zielbestand T = max(10, ceil(21 × Tagesbedarf in kg / 100)). Marktreichweite = Bestand in Losen × 100 / erwartete Tagesnachfrage in kg; bei Bedarf null UI „kein regelmäßiger Bedarf“, nicht Infinity. P02-Zielbestände werden bei der Initialisierung berechnet und bleiben konstant, bis P04 die dynamische Nachfrage einführt.

Startbestand S = floor(T × Faktor). Ohne Override Faktor 1,0. Knapp = 0,45; Überschuss = 2,0. Die Faktoren definieren Start- und nicht Mindestbestände. Die alten 'startingStock'-Gruppen sind Modellmetadaten aus P01, nicht zusätzliche Spielinventare; nicht doppelt einbuchen. Die UI muss echte Bestände zeigen, sobald P02 angebunden ist.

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

Die vier Regionseinträge werden zuerst angewandt, danach die benannten Ausnahmen (stabile Hafen-ID zuordnen). Andere Güter bleiben bei 1,0. Zucker- und Tuch-Überhang außerhalb belegter Erzeugungsorte ist ein Startlager-/Handelsbestand, nicht automatisch ein Produktionsrecht. Vorübergehend aggregierte Regionen dienen dem Spielbalancing; genauere Quellen/Produktionsstandorte P04.

Hinterlandzufuhr P02: eine klar benannte, begrenzte Modellquelle, keine NPC-Schiffe und kein simuliertes Spielergebäude. Für Waren mit regionalem oder lokalem Überschuss liefert das Hinterland 120% des täglichen Wunschbedarfs, für normale Ware 100%, für Knappheitswaren 50%. Für explizit importierte Luxuswaren (Zucker/Gewürze in Europa, Wein in Asien) 0%, bis tatsächliche Routen in P03/P05 folgen. Override-Tabelle bestimmt die Klassifikation; keine Produktionserlaubnis daraus ableiten. Mengen wie Verbrauch mit eigenem Restzähler akkumulieren. Zufuhr stoppen, soweit sie den Bestand über 3 × T treiben würde; zugeführte Lose explizit im Ledger markieren, keine Rückgabe von gestrichenen Mengen an den Spieler. Vom Spieler angelieferte Bestände oberhalb 3T bleiben erhalten. Markt-Kapazitätsgrenze für Verkauf: max(4T, 50 Lose). Der Markt kauft keine Ware, die über diese Grenze hinausgeht; das ist eine Lagerbeschränkung, keine Preisuntergrenze. Initial- und Handelsbestände niemals automatisch abschneiden.

P02-Ökonomie ist bewusst eine offene Modellökonomie; es wird kein endlos autonomer Gleichgewichtslauf versprochen. P04 ersetzt regionale Modellzuflüsse sukzessive durch echte Rezepte, lokale Lieferketten und explizite Hinterlandflüsse; P05 ergänzt NPC-Schiffsverkehr. Es darf keine kostenlose Warenquelle für Spieler oder sofortige automatische Auffüllung fehlender Luxusimporte geben.

## 6. Preisbildung (verbindliche Referenz für P02)
Lokale Marktgröße beeinflusst Preisempfindlichkeit. Bei Bestand S nahe Ziel T liegt der Referenzpreis nahe Basiswert B (Cent je Los). Definiere die stetige Mittelkursfunktion:
- r = clamp((T+1)/(s+1), 0,45, 3,5)
- M(s) = B × r^0,65
- Für Kauf von n Losen aus Bestand S: Preis für Los i (i = 0 bis n−1) = ceil(M(S−i−0,5) × 1,06).
- Für Verkauf von n Losen an Bestand S: Erlös für Los i = floor(M(S+i+0,5) × 0,94).
- Kaufsumme/Verkaufssumme = Summe der Lospreise; durchschnittlicher Preis = Summe/n. 'Kaufen' und 'Verkaufen' immer aus Sicht des Spielers. Keine Zusatzgebühr in P02. 6% Auf-/Abschlag pro Seite modelliert Händlerspanne, keine zusätzliche Gebühr buchen.
- s ist der Mittelpunkt zwischen Vor- und Nachbestand für ein einzelnes Los. Nur zulässige Mengen quotieren, sodass s nie negativ wird. Durch denselben Mittelpunkt beim Rückhandel ist der sofortige Kauf-und-Rückverkauf bei unverändertem Markt stets verlustbehaftet.
- clamp beschränkt das Knappheitsverhältnis, nicht direkt den Preisfaktor. Die Preisfunktion ist für S ≥ 0 monoton nicht steigend. Bei T=0 (nur für Testfälle) T=10 erzwingen.
- Der Preis folgt Bestandsänderungen sofort. Keine zusätzlich gleitende Preisfunktion in P02, weil sonst Verbrauch, Handel und UI unterschiedliche Preise zeigen könnten. Nach Tageswechsel neu aus Bestand berechnen. P04 kann eine explizit spezifizierte träge Nachfrage ergänzen; innerhalb einer Transaktion bleibt T konstant.
- UI zeigt Preis für nächstes Los (bei S=0 Kaufpreis als „nicht verfügbar“), Mengenangebot, Absatzlimit, Gesamtsumme und Durchschnitt. Verkaufskurs ist nur dann ausführbar, wenn Markt Platz und Geld hat. Vor Bestätigung darf sich der Markt ändern; Ausführung muss erneut validieren. Weder Marktquoten noch UI-Caches reservieren Ware.

### Rechenfixture (isoliertes Testbeispiel, keine Zusicherung echter Hafenpreise)
Tuch B=1.200 Cent, T=84 Lose in zwei Testhäfen. Hafen A S=168, Hafen B S=37. Spieler kauft 20 Lose (2 t) bei A, verkauft dieselbe Menge bei B ohne zwischenzeitliche Bestandsänderung.
- Einkauf: 169.54 G; durchschnittlich 8.48 G/Los; A danach 148 Lose.
- Verkauf: 329.58 G; durchschnittlich 16.48 G/Los; B danach 57 Lose.
- Handelsbruttogewinn: 160.04 G; Kassenbestand bei 3.000 G Start und ohne Fahrkosten: 3160.04 G.
- Mit einer P02-Testverbindung von 4 Tagen à 3 G sind 12 G Reisekosten abzuziehen. Nettogewinn: 148.04 G. Die echte Reise kann den Markt täglich ändern, weshalb diese Fixture den Markt zwischen den beiden Transaktionen einfriert. Keine Gewinn-Garantie in einer laufenden Partie.

## 7. Transaktionsregeln und Geldkreislauf
Markt besitzt ein getrenntes Kassenkonto pro Stadt. Anfangsgeld = 10 G pro modelliertem Einwohner (exogener Startwert). Kauf durch Spieler: Marktbestand −n, Schiffsfracht +n, Spieler-Geld −Kaufsumme, Markt-Geld +Kaufsumme. Verkauf umgekehrt. Bei beiden Aktionen die Summe auf Spieler- und Marktkonto erhalten. Marktkasse darf nicht negativ werden. Markt-Kaufkraft für Verkauf ist das kleinere von Lagerplatz und der größten durch sein Geld gedeckten Loszahl. Haushaltsverbrauch bucht Warenabgang; Haushalts-/Gewerbekasse ist in P02 ein aggregiertes externes Modellkonto, das den ausgeführten Verbrauch zum aktuellen Einzel-Verkaufspreis des Markts bezahlt (d.h. derselben Kaufpreisfunktion wie ein Spieler-Kauf; Verbrauchsmenge begrenzt durch Bestand). Hinterlandzufuhr wird aus diesem Modellkonto als exogene Lieferung an den Markt ohne Geldtransfer gebucht. Dieses Konto ist keine spielbare Geldquelle; exogene Geldzuflüsse werden explizit als solche im Ledger gezeigt, nicht als geschlossene Volkswirtschaft ausgegeben. P04 ersetzt diese Abstraktion durch Löhne/Produktionszahlungen. Reisekosten gehen an ein nicht spielbares Betriebskostenkonto. Keine zusätzlichen Gebühren, Zinserträge, Kredite oder Geldspawns für den Spieler.

Handel nur, wenn eigenes Schiff in aktivem Hafen liegt, nicht unterwegs. Hafen auswählen allein ändert den Schiffsort nicht. Kauf ist begrenzt durch Marktbestand, freie Ladekapazität und verfügbares Geld; Verkauf durch Fracht, Marktlagerplatz und Marktkasse. Benutzer kann explizit 'Max' wählen; dann höchste derzeit zulässige Anzahl, niemals stillschweigend die gewünschte Menge reduzieren. Anfragen mit Null, negativen, gebrochenen Losen oder unzureichenden Ressourcen ablehnen; keine Teilbuchung, kein negatives Gold.

Preisgrenze für manuell bestätigtes Angebot: Kauf maximal bestätigter Gesamtpreis, Verkauf minimal bestätigter Gesamterlös. Neuquote zum Ausführungszeitpunkt; bei Verletzung keine Buchung, aktuelle Quote anzeigen und erneut bestätigen lassen. Bei einer besseren Quote zulässig. Keine durch Zeitstopp erzwungenen Preisgarantien. Falls später NPCs oder Routen handeln, verwenden sie dieselbe Prüfung.

Frachtkostenbasis: pro Ware Gesamtanschaffungskosten als Cent, gemittelt über vorhandene Lose; Teilverkauf nimmt floor(Kostenbasis × verkaufte Lose / Gesamtlose), letzter Verkauf nimmt kompletten Rest. Handelsspanne = Verkaufserlös − ausgebuchte Anschaffungskosten. Keine unrealisierte Preissteigerung als Einkommen. Reiseausgabe getrennt verbuchen; Gesamt-Cashflow = Verkauf − Einkauf − Reisekosten; noch vorhandene Ware ist Vermögen, nicht bereits realisierter Gewinn. Beispiel: 3 Lose für 100 Cent, nach Verkauf von einem Los Kostenbasis 67 Cent, danach bei vollständigem Verkauf 67 Cent ausbuchen. Keine Rundungsreste nach Verkauf des letzten Loses.

## 8. Wirtschaftsuhr und Tagesablauf
Spielstart 1. Januar 1650, 00:00 (vereinfachter gregorianischer Kalender, keine Zeitzonen-Simulation). Start pausiert. 1x = 30 reale Sekunden pro Spieltag, 2x/5x/10x/30x; Pause stoppt automatische Ticks, aber nicht valide Handelsbefehle. Zeit in ganzzahligen Spielstunden, 24 Stunden pro Tag. Geschwindigkeit wirkt nur auf reale Wartezeit, nicht auf Ökonomieraten. Hintergrundtab: Spielzeit pausiert beim Verbergen und wird nicht nachgeholt, wenn der Spieler zurückkehrt; bestehende manuelle Pause bleibt erhalten. Keine Offline-Zeitverarbeitung in P02. Simulationslast darf den Takt vorübergehend verzögern, niemals Stunden überspringen.

Reihenfolge eines Stundenübergangs: offene Befehle in Eingangsreihenfolge abschließen, Spielstunde erhöhen, fällige Ankünfte verarbeiten, bei Mitternacht Tagesjob: (1) begrenzte Hinterlandzufuhr, (2) täglichen Verbrauch und Fehlmenge buchen, (3) Tagesabschluss mit Preisen/Beständen/Handelsumsatz und Kassenbewegung erfassen. Reihenfolge Hafen-ID und Waren-ID stabil. Preisvorschau zwischen Stunden liest aktuellen Zustand. Statistik pro Tag maximal 365 Tageswerte je Ware/Hafen als Ringpuffer, P02 zeigt optional 7/30 Tage. Der Kern kann ohne DOM dieselbe Anzahl Stunden ausführen; Gleichheit bei identischem Startzustand, Befehlen und Seed.

## 9. Schnittstellen zu späteren Phasen
P03: Reisephase nutzt dieselbe Schiffsfracht, Ort/Unterwegs-Status, Marktquote, Uhr und Geldbuchung; ersetzt nur die festen Testverbindungen. P04: dynamische Bevölkerung verändert T, echte Produktion und Bau verbrauchen Ware, Standortregeln sind eigene Daten, Güterkatalog wird ergänzt. P05: NPCs nutzen dieselbe Markt-API, reservieren geplante Transitfracht separat (nicht als Marktbestand). P06: Routen-Aktionen spezifizieren Mengen- und Preisgrenzen, Ledger erhält Route-ID und Lagerkosten. Keine UI-spezifische Zweitberechnung; eine Marktlogik für alle Akteure.

## 10. Abnahmekriterien
- Initialzustand: jeder bestehende Hafen-ID hat 12 Warenmärkte, Modellwerte für Einwohner, begrenzte Marktkasse, Warenbestände und Zielbestände. Startkapital und leere Pinasse stimmen exakt.
- Die Rechenfixture liefert die angegebenen Centbeträge; Buy/Sell-Spread verhindert sofortigen Arbitragegewinn, Preis steigt bei Abnahme und sinkt bei Zunahme bis zu den Clamp-Grenzen.
- Ein abgelehnter Kauf/Verkauf verändert weder Geld, Fracht, Stadtbestand, Kostenbasis noch Ledger; zwei aufeinanderfolgende Befehle können nicht denselben Bestand verkaufen.
- Getreide-/Reisbedarf ist regional unterschiedlich. Bei sonst gleicher Population erhöht ein höherer Eliteanteil den Luxusbedarf. Bei Bestandsmangel sind konsumierte Menge und ungedeckter Bedarf korrekt.
- Bei täglichem Verbrauch/Zufuhr werden Bruchteile über Zeit erhalten, die Zufuhrgrenze funktioniert, und durch den Spieler eingebrachte Waren verschwinden nicht.
- Identische 30 simulierte Tage bei unterschiedlicher realer Beschleunigung ergeben gleichen Zustand und Ledger. Kein Geld oder Bestand negativ, jede Exogenität ist erkennbar.
- Kein Test muss eine vollständige 365-Tage-NPC-Wirtschaft in P02 vortäuschen. P05 erhält dafür eigene Kriterien.
