# Aktueller Stand

[P02](https://github.com/Kevni92/portnew/issues/3) ergänzt die Weltkarte um 72 Hafenmärkte mit zwölf Waren, regionalem Bedarf, täglichem Verbrauch und mengenabhängigen Preisen. Die Fortuna startet pausiert in Amsterdam. Geld, Fracht, Kostenbasis und Überfahrten werden über dieselbe deterministische Command-API gebucht. Handel ist nur am eigenen Liegeplatz möglich. Der Markt zeigt Preisvergleich, Bestandsverlauf und Finanzen.

[PR #24](https://github.com/Kevni92/portnew/pull/24) enthält die P02-Abnahme. Geprüft wurden die Szenarien S01–S04 mit Vitest und der gebaute Spielablauf unter `/portnew/` mit Playwright. Im Browser wurden Kauf in Amsterdam, die bezahlte 96-Stunden-Überfahrt, vier Marktabschlüsse, Verkauf in London, Bedienung im Hochformat und Kartensteuerung geprüft. Der Spielzustand ist serialisierbar und läuft in P02 als Browsersitzung.

Als Nächstes folgt [P03](https://github.com/Kevni92/portnew/issues/4) mit Navigation, Wind und Flotten. Bis dahin verwendet das Spiel die sechs vereinfachten Überfahrten aus BALANCING B-04.

[P01](https://github.com/Kevni92/portnew/issues/2) liefert einen drehbaren und zoombaren Globus mit physischen Küstenlinien, NOAA-Höhenrelief und einem kuratierten Hafenkatalog für den Spielstart um 1650. Hafenmarker und Beschriftungen berücksichtigen Perspektive, Zoom und Sichtbarkeit. Häfen lassen sich auf der Karte sowie über die Hafenliste auswählen. Der Produktionsstand wurde im Browser unter einem Pages-Unterpfad geprüft.

Die Weltkarte füllt den Viewport, mit Hafeninspektor und Kartensteuerung als Overlays. Die Drag-Bewegung skaliert mit dem Ausschnitt. Hafenbeschriftungen und größere Marker-Trefferflächen dienen der Auswahl. Die Nahansicht kombiniert ein dichteres, geneigtes Gelände-Mesh mit Vektorküsten und reicht bis zu einem Ausschnitt von 350 m. „Schiffsansicht“ zeigt eine maßstäbliche 25-m-Pinasse vor IJmuiden als Modellvorschau.

Die Ansicht verwendet einen dunklen Ozean unabhängig von den Tiefenfarben der Basiskarte. Im Nahbereich kommen animierte Wellen hinzu. Vor IJmuiden laufen sie auf einen stilisierten Sand- und Dünenstreifen zu. Amsterdam erhält bei großem Zoom eine modellierte Hafenszene mit Giebelhäusern und einem Kanal. Die Pinasse hat Rigg, gebogene Segel und eine dezente Rollbewegung.

Die Karte lädt detailliertere Küstenkacheln bis zum höchsten verfügbaren Detailgrad rund um Nieuw Amsterdam und in Teilen Westeuropas. Satellitenfarben, ein zusätzliches Regionalraster um Iberien und den Maghreb sowie stilisierte Felder und Waldtexturen ergänzen das Relief. Die Weltkarte zeigt 202 Flüsse und 72 Häfen. Zehn Binnenhäfen bilden zwei vorbereitete Abschnitte auf Rhein und Donau. Die eigentliche Befahrung gehört zu [P03](https://github.com/Kevni92/portnew/issues/4).

Die Kartendaten liegen lokal im Build. Der reproduzierbare Import und die Quellen stehen in [SOURCES.md](SOURCES.md) und [ATTRIBUTIONS.md](../ATTRIBUTIONS.md). Die geografische Basis verwendet heutige physische Küstenlinien als historische Näherung. Die Häfen enthalten für die spätere Simulation gekennzeichnete Modellwerte.

Die Weltkarte ist auf [GitHub Pages](https://kevni92.github.io/portnew/) veröffentlicht. Der [erste erfolgreiche Deploy](https://github.com/Kevni92/portnew/actions/runs/47855821028) stammt aus dem [P01-Merge](https://github.com/Kevni92/portnew/pull/11).

Die Darstellung historischer Landstraßen wurde entfernt. Handel und Navigation konzentrieren sich auf Seewege und Flüsse. Die Berechnung der Küsten- und Flussmaske läuft im Hintergrund; visuelle und Performance-Abnahme im WebGL-Browser steht noch aus.

Die Detailwartezeit wurde weiter bearbeitet: Küsten außerhalb des Ausschnitts werden vor dem Zeichnen beschnitten, kommende Detaildateien vorab geladen und fertige Zwischenstände beim Zoomen angezeigt. Playwright/Chromium mit Software-WebGL: Schiffsansicht und acht schnelle Zoomschritte ohne JavaScriptfehler geprüft. Isolierter Nahzoom-Maskentest: zuvor ca. 680 ms, danach 270–475 ms; UI-Gesamtzeiten lagen in beiden Versionen bei etwa 1–1,6 s und belegen noch keine Beschleunigung der gesamten Darstellung.

Ufergestaltung: Gauß-/Chaikin-Glättung begrenzt die treppenförmigen Quellkonturen, ortsfestes Domain Warping variiert die Strandbreite. Sand und Brandung blenden abhängig von Zoom und Maskenauflösung allmählich aus. Prüfung umfasst Typcheck, Tests, Build und Playwright-Screenshots im Hochformat über mehrere Zoomstufen.
