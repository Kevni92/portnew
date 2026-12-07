# Quellen und Asset-Policy
- Historische saisonale Seefahrt, Monsun, Manila-Galeonen, Kaprouten: https://www.cambridge.org/core/journals/journal-of-global-history/article/seasonality-of-empire-coping-with-the-intermittence-of-the-global-in-portuguese-asia-and-beyond-15001650/462F6EF614C7EE61F6751B5601206319 .
- Sklavenhandel: https://www.slavevoyages.org/ als Rechercheeinstieg; Lizenz für konkrete Datenexporte vor Redistribution prüfen. Menschen historisch korrekt benennen.
- Hafenmetadaten: je Hafen historische Quelle/Zeitraum und Koordinaten nachweisen; Schätzungen markieren. Keine unüberprüften heutigen politischen Grenzen.
- Safawidische Handelswege: [Encyclopaedia Iranica, „Commerce vi. In the Safavid and Qajar periods“](https://www.iranicaonline.org/articles/commerce-vi/) belegt Seidenwege von Qazvin über Tabriz nach Erzurum sowie über Hamadan nach Bagdad/Mosul und Aleppo; zudem die Route Semnan–Teheran–Qom–Kashan–Isfahan. [„Caravan“](https://www.iranicaonline.org/articles/aravan-pers/) beschreibt Tabriz–Diyarbakir–Birecik–Aleppo und die Verknüpfung des Safawidischen Karawanensystems mit den osmanischen Handelszentren. Für die Route Istanbul–Tabriz dient [„French Travelers in Persia, 1600–1730“](https://www.iranicaonline.org/articles/france-vii-french-travelers-in-persia-1600-1730/) als ergänzender Beleg für Reisewege über Anatolien, Erzurum und Tabriz.
- Via Regia: Das [Institut für Sächsische Geschichte und Volkskunde (ISGV), „Reisen in der Frühen Neuzeit“](https://reise.isgv.de/reisen/) nennt die West-Ost-Trasse über Leipzig; von dort verlief eine Verbindung über Naumburg und Erfurt nach Frankfurt. Es beschreibt Leipzigs Messen und die unbefestigten, wetterabhängigen Wege des 17. Jahrhunderts. Die Karte verbindet deshalb nur diese belegten Knoten schematisch; sie zeigt keine standardisierte Straßenoberfläche.
- Assets: eigene prozedurale Geometrie bevorzugt; externe CC0/CC-BY/kompatible Lizenzen nur nach Prüfung des konkreten Assets. Importierte Assets stehen mit Titel, Urhebern, Lizenz und Änderungen in [ATTRIBUTIONS.md](../ATTRIBUTIONS.md). Nichtkommerzielle oder unklare Lizenz nicht übernehmen.

## Globusdaten

| Datei in `public/geography/` | Format | Inhalt |
|---|---|---|
| `world-albedo.webp` | 4096 × 2048, RGB in sRGB | ETOPO-Oberfläche mit stilisierter Land- und Meeresfarbe und berechneter Hangschattierung. Küsten und große Seen aus Natural Earth. |
| `world-landmask.png` | 4096 × 2048, 1 Bit | Weiß für Land, Schwarz für Wasser einschließlich großer Seen. Die Küsten entsprechen den vereinfachten Natural-Earth-Polygonen. |
| `world-elevation.png` | 2048 × 1024, 8-Bit-Graustufen linear | Landoberfläche von 0 bis 8.800 m, dekodiert als Pixelwert × 8.800 / 255. Wasser und Land unter Meereshöhe haben den Wert 0. |

Alle Raster benutzen die volle Welt in equirektangularer WGS-84-Anordnung. Die westliche Bildkante liegt bei −180°, die obere bei +90°. Für den Pixel mit Spaltenindex `x` und Zeilenindex `y` gilt `lon = (x + 0.5) * 360 / Breite - 180` und `lat = 90 - (y + 0.5) * 180 / Höhe`. Der Ausgangsdatensatz ETOPO verwendet EGM2008 für die vertikale Bezugsfläche. Landform und Höhen stammen aus heutigen Datensätzen. Politische Grenzen fehlen. Enge Flüsse, Kanäle und Ankerplätze brauchen für die Navigation zusätzliche Daten.

Die Farbtextur und die Höhenkarte mitteln das ursprüngliche 60″-Raster. Meeresfarbe entsteht aus der ETOPO-Bathymetrie. Landfarben sind kartografisch stilisiert. Der Reliefkontrast dient der visuellen Lesbarkeit.

## Historische Handelsstraßen

`src/data/historical-trade-routes.ts` enthält erweiterbare, quellenbezogene Korridore für den Zeitraum um 1650. Jeder Korridor hat eine stabile ID, eine Folge von Marktorten mit Koordinaten, Zeitraum, Verkehrsart, beispielhaften Warengruppen und Quellen-URLs. Die Daten umfassen persische Seide nach Aleppo, Tabriz–Erzurum–Aleppo, Anatolien–Persien und Via Regia Frankfurt–Erfurt–Leipzig. `src/render/trade-routes.ts` stellt die Folgen als dezente Großkreislinien auf dem Globus dar; zusätzliche Datensätze können der Zeichenfunktion übergeben werden.

Die Quellen belegen Handelsverbindungen und Reiseachsen, aber keine exakten, durchgehend vermessenen Straßenverläufe. Die Linien verbinden ausgewählte Knoten schematisch; sie sind keine Wegfindungsgraphen und belegen weder ein jährliches Verkehrsvolumen noch sichere oder ununterbrochene Passage. Güterlisten sind illustrative Beispiele, keine vollständigen Frachtstatistiken. Das Modell zeigt bewusst ein Netz miteinander verbundener Routen statt einer vermeintlich einzelnen „Seidenstraße“. Die Koordinaten dienen der Übersichtskarte, nicht einer präzisen historischen Kartierung.

### Datensätze und Prüfsummen

| Datensatz | Datei | SHA-256 |
|---|---|---|
| [Natural Earth 1:50 Mio. Land 4.1.0](https://naturalearth.s3.amazonaws.com/50m_physical/ne_50m_land.zip) | `ne_50m_land.zip` | `0b8e670cf80dce9cbebe2a193bc44ba5602758c22e1fa603980553646d7ff162` |
| [Natural Earth 1:50 Mio. Seen 5.0.0](https://naturalearth.s3.amazonaws.com/50m_physical/ne_50m_lakes.zip) | `ne_50m_lakes.zip` | `f28d42c286d96b57a17aac2cbeb432f8c65532c20063495711fbc64e24666df3` |
| [NOAA ETOPO 2022 v1 Eisoberfläche 60″](https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO2022/data/60s/60s_surface_elev_gtif/ETOPO_2022_v1_60s_N90W180_surface.tif) | `ETOPO_2022_v1_60s_N90W180_surface.tif` | `9d27d4b8ea8e76977e2988bca667d7c8fa68b927355feffcddd6b4875a7fd08e` |

### Neu erzeugen

Mit Python 3.12 im Repository-Stamm. Der Erstlauf lädt rund 446 MiB Quelldaten, prüft SHA-256 und validiert die Ausrichtung anhand geografischer Stichproben. Vite verwendet die versionierten Ergebnisse direkt.

```bash
python3.12 -m venv /tmp/portnew-geography-env
/tmp/portnew-geography-env/bin/python -m pip install -r tools/geography-requirements.txt
/tmp/portnew-geography-env/bin/python tools/build_geography.py --cache /tmp/portnew-geography-cache
```

## Küstendetails und Zoom-Textur

Die Detailansicht verwendet die gemeinfreien Land- und Seepolygone im Maßstab 1:10 Mio. Aus ihnen entstehen eine Farbtextur mit 8192 × 4096 Pixeln und ein binärer Küstenatlas. Die Farbtextur kombiniert dieselben Vektoren mit NOAA ETOPO wie die Übersicht. Im Nahzoom rastert der Client die Vektoren für den jeweiligen Blickbereich und legt sie auf ein dichteres Gelände-Mesh. Das Geländeraster und die Küsten sind geografische Näherungen. Kleine Hafenbecken, historische Uferverläufe und einzelne Gebäude liegen unterhalb der Auflösung dieser Quellen.

| Eingabe | Version | SHA-256 |
|---|---|---|
| [Natural Earth 1:10 Mio. Land](https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_land.zip) | 5.1.1 | `e547d749445eaa0964aba76738090ec88f5e63c4585122170f98c67a7ea922dc` |
| [Natural Earth 1:10 Mio. Seen](https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_lakes.zip) | 5.0.0 | `0803a06f9c3cb4671d89b68c48b142aad9366ba40f665245e12a913fbc61722a` |

`python -B tools/build_geography_detail.py --cache /pfad/zum/geodaten-cache` erzeugt `world-albedo-detail.webp` und `world-coast.pnc`. Der gzip-komprimierte Atlas enthält Kacheln von jeweils 10 × 10 Grad mit Landkonturen und Seepolygonen. Die Positionsauflösung des Atlasformats beträgt rund 17 m am Äquator. Die kartografische Genauigkeit richtet sich nach dem Vektordatensatz.

## Gestaltung vor IJmuiden und in Amsterdam

Die Nahansicht zeigt die für die Nordseeküste bei IJmuiden typischen [Sandstrände](https://www.ijmuiden.nl/en/beach/) und [Dünen](https://www.iamsterdam.com/en/explore/area/water-history/cycleseeing-route) als stilisierte Materialien entlang der Vektorküste. Strandbreite, Brandung und Felder sind prozedural gestaltet. Das Amsterdamer Hafenviertel ist eine kleine stilisierte Szene mit eigener Geometrie. Sie ist von den Geodaten und der späteren Navigation getrennt.

## Küstenstufen, Regionalfarben und Flüsse

| Eingabe | SHA-256 |
|---|---|
| [GSHHG 2.3.7](https://www.soest.hawaii.edu/pwessel/gshhg/gshhg-shp-2.3.7.zip) | `8dbbe7e071e77e9e75f2d639239099ebca8d5c16d6a07df8169729d49f15cf41` |
| [Natural Earth 1:10 Mio. Rivers 5.0.0](https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_rivers_lake_centerlines.zip) | `ded71b01870855ccfe19b51f2ec14c9bb48fae23c0e9f3c11974d426433b5c38` |
| [NASA Blue Marble Juli 2004](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-map/) | `dea8b4dc8a4f93f5f8bce0c8c85a508a178e7901e9ed8e6bf86e6ce7ef6d61e2` |

Nach dem Detailimport erzeugt `python -B tools/build_geography_layers.py --cache /pfad/zum/geodaten-cache` die neuen Ebenen. Das Skript verwendet außerdem NOAA ETOPO und die vorhandene `world-albedo-detail.webp`. Die Küstenpakete teilen die hochauflösende GSHHG-Stufe in sechs Längengradbänder ab 60° Süd und ergänzen die feinste Stufe in Teilen Westeuropas und am unteren Hudson. Die Küsten sind eine geografische Annäherung an 1650. Die NASA-Farben im Welt- und Iberienraster und die daraus abgeleitete Waldwahrscheinlichkeit sind moderne Bilddaten. Felder, Waldgruppen und die Wellenoberfläche sind stilisiert.

Die Flusslinien bilden den geografischen Verlauf ab. Linienbreite und Wassertiefe sind spielerische Modellwerte. Die geplanten Binnenrouten und ihre Tiefgangsgrenzen stehen in [inland-waterways.ts](../src/data/inland-waterways.ts). [Geschichte der Rheinschifffahrt](https://www.ccr-zkr.org/11010100-en.html)
