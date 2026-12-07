# P02 — Spielstart, Bedienung, manueller Handel und Abnahme
Version 0.1 · Ergänzt [Markt und Wirtschaft](P02_ECONOMY.md) · Issue #3

Numerische Parameter: [BALANCING.md](BALANCING.md). Phasenübergreifende Zustandsverträge und Abnahme: [MECHANIC_DEPENDENCIES.md](MECHANIC_DEPENDENCIES.md), [SIMULATION_SCENARIOS.md](SIMULATION_SCENARIOS.md).

## 1. Was der Spieler erreichen soll
In den ersten 5–10 realen Minuten soll ein neuer Spieler verstehen, warum Preise zwischen Orten variieren, eine erste Ladung kaufen, ein anderes Ziel auswählen, dort verkaufen und den Gewinn beurteilen. Diese Zeit ist ein Designziel, kein garantierter Benchmark. Keine automatische Geschenkware, kein Skriptgewinn, keine künstliche Level-Hürde. Die bestehende Weltkarte bleibt das Hauptfenster; P02 soll sie um funktionierenden Handel ergänzen, nicht die Geografie neu implementieren.

## 2. Startbildschirm und Zustände
Am 1. Januar 1650, 00:00 liegt die eigene leere Pinasse in Amsterdam. Startkapital 3.000 G, freie Kapazität 40,0 t. Das Spiel ist pausiert. Name der Startpinasse „Fortuna“ (änderbarer Name später). Kamera auf Amsterdam/Region, sofern bestehende Kartennavigation das erlaubt; Hafen und Schiff sind als eigener Zustand ausgewählt, nicht mit Kamera gekoppelt. In P02 steht genau ein steuerbares Schiff zur Verfügung; spätere Flottenliste verwendet dieselben IDs.

Kopfzeile: Datum/Uhrzeit, Pause/1x/2x/5x/10x/30x, Kassenbestand, optional aktueller Netto-Cashflow. Linke kompakte Schiffsliste: Name, Typ, Ort/Ziel, Status (im Hafen / unterwegs), Ladung x/40,0 t. Rechts Kontextinspektor mit Stadtname, Region, Markt, relevanten historischen Metadaten. Das Karten-Overlay muss nicht dauerhaft alle Warenspalten zeigen; ein ein-/ausklappbarer Handelsdialog ist zulässig. „Schiffsansicht“ ist derzeit eine Modellvorschau; P02 darf sie nicht als echte Schiffsposition ausgeben, sofern sie nicht an den autoritativen Zustand gekoppelt ist. Statuszeile zeigt die letzten Ereignisse (Kauf, Verkauf, Abfahrt, Ankunft), keine Fake-Ereignisse. Fokus und Tastaturbedienung bleiben erhalten.

### Hafen auswählen
Linksklick auf Marker oder Hafenliste wählt Hafen aus. Der Spieler kann alle Häfen inspizieren, auch entfernt. P02 zeigt global bekannte Marktwerte (keine Fog-of-War- oder Nachrichtenverzögerung; spätere Entscheidung in P05). Fernansicht ist als „Markt ansehen — Schiff nicht vor Ort“ gekennzeichnet. Kaufen/Verkaufen ist deaktiviert, mit sichtbarer Begründung. Ein Wechsel der Auswahl darf weder Schiff teleportieren noch Zeit vorspulen. Zur eigenen Position zurückkehren: Klick auf Schiffseintrag.

### Handelsansicht
Pro Ware mindestens: Name, verfügbarer Stadtbestand in t, eigener Frachtbestand in t, Kaufpreis und Verkaufspreis je 100 kg, Reichweite/Knappheit. Sortierbar nach Name, Preis und Reichweite; Filter alle Waren / an Bord / knapp. Bei leerem Bestand „ausverkauft“, nicht 0 G. Anzeige der Preise für ein Los; für größere Menge wird eine Quote berechnet. Reichweite <7 Tage als knapp, 7 bis <21 als ausreichend, ≥21 als gut versorgt; zusätzlich numerischer Wert, nicht Farbe allein. Marktplatz-Kapazitätsgrenze oder fehlendes Marktgeld beim Verkauf sichtbar.

### Kauf/Verkauf
Ware auswählen, Kauf oder Verkauf wählen, Menge in 0,1-t-Schritten oder Max eingeben. Eingabe akzeptiert deutsche Dezimalnotation; kein stilles Runden von 0,15 t. Vorschau zeigt Menge, durchschnittlichen Preis je 100 kg, Gesamtsumme, Bargeld danach, Fracht danach, bei Verkauf den realisierten Handelsgewinn. Schaltfläche eindeutig „Kaufen für X G“ oder „Verkaufen für X G“. Standardmenge 0,1 t, bei Wechsel der Ware Eingabe zurücksetzen. Max berücksichtigt die gesamte mengenabhängige Quote, nicht nur den Preis des ersten Loses.
Bei Ausführung nur einmal buchen (Button während ausstehendem Befehl sperren). Erfolgsmeldung mit tatsächlich ausgeführter Menge und Geldbetrag; Warenzeile, Schiff und Kasse sofort aktualisieren. Bei Preis-/Mengenänderung keine versteckte Teilbuchung: Nachricht mit neuem verfügbaren Angebot, erneut bestätigen. Fehlerzustände: nicht im Hafen, kein Platz, nicht genug Geld, nicht genug Ware, Markt voll, Markt ohne Geld, Preis geändert, ungültige Menge. Schaltflächen mit nachvollziehbarer Begründung deaktivieren; Server-/Sim-Prüfung bleibt verbindlich. Tab/Keyboard: Mengenfeld, Aktion und Bestätigung erreichbar, Escape schließt Dialog ohne Buchung. Keine Pflicht für eine modale zweite Bestätigung bei jeder Transaktion; die bepreiste Aktionsschaltfläche selbst ist die Bestätigung.

## 3. P02-Testverbindungen und Abgrenzung zu P03
Der P02-Schnitt soll den Handelskreislauf spielbar machen, obwohl echte Seerouten, Wind und Navigation erst P03 kommen. Bis dahin explizit als „Vereinfachte Überfahrt (P02)“ beschriftete feste bidirektionale Verbindungen, keine beliebige Teleportation und keine gerenderte Linie quer über Land. Keine optische Positionsinterpolation als echte Navigation behaupten. Die bestehenden historischen Hafenmarker sind weiterhin inspizierbar.

Die verbindliche Verbindungstabelle steht in [BALANCING, B-04](BALANCING.md#b-04--vereinfachte-p02-überfahrten).

Diese Zeiten sind Spielparameter für P02, keine historisch vermessenen Routen. Die Schaltfläche „Überfahrt planen“ zeigt nur zulässige Ziele vom aktuellen Hafen, Dauer, Kosten (3 G pro Tag für diese vereinfachte Reise) und Ankunftszeit. Abfahrt nur nach Bestätigung, bei Hafenstatus und ausreichendem Bargeld; Kosten sofort einmalig buchen, verbleibende Spielstunden speichern, Status unterwegs. Kein Markt- oder Lagerhandel unterwegs, kein Reiseabbruch und keine Zieländerung in P02 (P03 definiert das). Die Uhr bleibt bei Abfahrt auf der gewählten Geschwindigkeit, also bei Pause auch weiter pausiert; ein Hinweis erklärt das. Während der Reise werden Märkte täglich weiter simuliert. Bei Erreichen der Zielstunde wird der Hafenstatus gesetzt, Log-Eintrag erzeugt; kein automatischer Kauf/Verkauf. Die Karte darf auf den Zielhafen fokussieren, muss nicht. Keine zusätzliche Tagesgebühr oder versteckte Kosten beim Anlegen, Besatzungsversorgung und Verschleiß folgen P03.

P03 ersetzt die festen Verbindungen und Kosten durch [Navigation](P03_NAVIGATION.md), [Flotten und Betrieb](P03_FLEETS.md). Keine zusätzliche P02-Pauschale für neue P03-Reisen. P02-Status 'unterwegs' und Ankunftsereignis sind keine Ersatzarchitektur für P03; die Waren-/Geldbuchung bleibt gleich. Für einen hypothetischen P02-Spielstand mit bereits bezahlter fester Überfahrt: Restdauer als gekennzeichnete Alt-Reise beenden, keine zusätzliche P03-Gebühr/Proviantpflicht auf dieser Alt-Reise, danach regulärer P03-Status am Zielhafen. Kein zweiter Kostenabzug. P07 definiert die konkrete Migration, P02 hat noch keine persistente Save-Pflicht.

## 4. Entscheidungshilfe statt Spiel-Autopilot
In P02 gibt es noch keinen automatischen Handel. Ein kompakter Preisvergleich soll den Spieler jedoch nicht zum Abtippen zwingen: ausgewählte Ware in aktuellem Hafen und einem erreichbaren Ziel, aktuelle Ziel-Verkaufsvorschau für die gewählte Menge, Einkaufspreis, Fahrtkosten, geschätzter Bruttogewinn und Netto nach Reise. Bei bereits geladener Ware deren tatsächliche Kostenbasis verwenden. Zielkurs wird anhand Zielbestand und Marktkasse zum Zeitpunkt der Vorschau berechnet. Preise können sich während der Reise ändern, daher „Schätzung bei heutigen Preisen“ sichtbar. Kein versprochener Gewinn oder garantierter Absatz. Bei nicht erreichbarem Ziel oder unbekannten Daten „nicht verfügbar“, keine erfundene Rendite. P06 erweitert Vergleich auf Routen und Historie.

## 5. Spielerstatistik
P02 minimal: Bargeld, Ausgaben für Einkauf, realisierte Verkaufserlöse, realisierter Handelsgewinn (mit Kostenbasis), Reisekosten, geschätzter Frachtwert. Frachtwert aus momentanem lokalem Absatzangebot; unterwegs letzten Hafen als Referenz kennzeichnen; falls kein gültiger Referenzpreis Kostenbasis als ausdrücklich markierter Buchwert. Kein doppeltes Zählen von Fracht und Umsatz. Für unverkaufte Waren nur Bewertung, kein realisierter Gewinn. Tageskurve für ausgewählte Ware: Marktbestand und Preis aus tatsächlicher Historie, kein zufällig generiertes Diagramm. Erste Ansicht ohne Verlauf erklärt „noch keine abgeschlossenen Spieltage“. Finanz- und Routenübersichten folgen P06.

## 6. Lernpfad (optional, jederzeit schließbar)
1. „Du besitzt eine Pinasse in Amsterdam. Suche eine Ware mit Überschuss.“
2. „Vergleiche den Preis in London oder einem anderen erreichbaren Hafen.“
3. „Kaufe eine Menge, die zu deinem Kapital und Frachtraum passt.“
4. „Plane die Überfahrt und lasse die Zeit verstreichen.“
5. „Verkaufe am Ziel. Vergleiche Verkaufserlös, Einkauf und Fahrtkosten.“
Der Spieler kann jeden Schritt frei überspringen. Kein Tutorial-Questzwang, keine Belohnung in G, kein vorbestimmter Gewinn. Einmalige Hinweise dürfen nicht den gesamten Kartenbereich überdecken. Kein Neustart-/Ladesystem vor P07 voraussetzen; P02 kann einen klar beschrifteten „Neues Spiel“-Button mit Bestätigung besitzen, der alles auf den Seed zurücksetzt.

## 7. Abnahme aus Spielersicht
A. Neuer Start: Karte ist bedienbar, Datum, 3.000 G, Amsterdam und 0/40 t stimmen. Spiel pausiert; 10 reale Sekunden verändern ohne Befehl weder Uhr noch Bestand.
B. Entfernten Hafen anklicken: Markt sichtbar, Kauf/Verkauf nicht möglich, Schiffsposition unverändert. Schiffseintrag führt zurück zum Ort.
C. In Amsterdam eine zulässige Menge Tuch kaufen: 1,0 t entspricht 10 Losen, Bargeld und Marktbestand sinken, Fracht und Kostenbasis steigen korrekt. Unzulässiger Max-/Mengenversuch scheitert sauber; kein Geld oder Fracht verschwindet.
D. Bei gültiger Route Amsterdam–London die 4-Tage-Überfahrt starten: 12 G werden einmal abgebucht, kein Handel unterwegs, bei 30x Ankunft nach genau 96 Spielstunden, Märkte haben vier Tagesjobs ausgeführt. Bei pausiertem Spiel keine Ankunft ohne Zeitfortschritt.
E. Am Ziel eine zulässige Menge verkaufen: Schiffsfracht sinkt, lokale Ware und Spieler-Geld steigen, Verkaufserlös, Kostenbasis und realisierter Gewinn stimmen, Log-Eintrag erscheint. Zu großer Verkauf schlägt atomar fehl. Der Nettoertrag kann wegen Marktentwicklung auch negativ sein.
F. Die Menge einer Kauf-/Verkaufsquote erhöhen: Gesamtbetrag verändert sich nicht bloß linear, sofern der Kurs nicht an der Clamp-Grenze liegt. Sofortiger Rückhandel bringt keinen Gewinn.
G. Gleicher Start und gleiche Befehle mit 1x/30x: identisches Ergebnis nach gleicher Spielzeit. UI zeigt tatsächlichen Zustand, keine statischen Werte.
H. Gebaute Pages-Version unter Repository-Unterpfad öffnen: Karte, Auswahl, Bedienoberfläche und manueller Handel laufen ohne sichtbare Laufzeitfehler. Keine Behauptung vollständiger P03–P07-Funktion.

Ein kurzer integrierter Kern-Test und ein Browser-Smoke-Test reichen für P02, sofern die Preis-, Transaktions- und Zeitinvarianten in kleinen Unit-Tests abgesichert sind. Die Abnahme gilt erst nach Umsetzung und Prüfung durch den Entwicklungsagenten.
