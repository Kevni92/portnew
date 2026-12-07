# Quellen und Asset-Policy
- Historische saisonale Seefahrt, Monsun, Manila-Galeonen, Kaprouten: https://www.cambridge.org/core/journals/journal-of-global-history/article/seasonality-of-empire-coping-with-the-intermittence-of-the-global-in-portuguese-asia-and-beyond-15001650/462F6EF614C7EE61F6751B5601206319 .
- Sklavenhandel: https://www.slavevoyages.org/ als Rechercheeinstieg; Lizenz für konkrete Datenexporte vor Redistribution prüfen. Menschen historisch korrekt benennen.
- Hafenmetadaten: je Hafen historische Quelle/Zeitraum und Koordinaten nachweisen; Schätzungen markieren. Keine unüberprüften heutigen politischen Grenzen.
- Assets: eigene prozedurale Geometrie bevorzugt; externe CC0/CC-BY/kompatible Lizenzen nur nach Prüfung des konkreten Assets. Importierte Assets stehen mit Titel, Urhebern, Lizenz und Änderungen in [ATTRIBUTIONS.md](../ATTRIBUTIONS.md). Nichtkommerzielle oder unklare Lizenz nicht übernehmen.

## Globusdaten

| Datei in `public/geography/` | Format | Inhalt |
|---|---|---|
| `world-albedo.webp` | 4096 × 2048, RGB in sRGB | ETOPO-Oberfläche mit stilisierter Land- und Meeresfarbe und berechneter Hangschattierung. Küsten und große Seen aus Natural Earth. |
| `world-landmask.png` | 4096 × 2048, 1 Bit | Weiß für Land, Schwarz für Wasser einschließlich großer Seen. Die Küsten entsprechen den vereinfachten Natural-Earth-Polygonen. |
| `world-elevation.png` | 2048 × 1024, 8-Bit-Graustufen linear | Landoberfläche von 0 bis 8.800 m, dekodiert als Pixelwert × 8.800 / 255. Wasser und Land unter Meereshöhe haben den Wert 0. |

Alle Raster benutzen die volle Welt in equirektangularer WGS-84-Anordnung. Die westliche Bildkante liegt bei −180°, die obere bei +90°. Für den Pixel mit Spaltenindex `x` und Zeilenindex `y` gilt `lon = (x + 0.5) * 360 / Breite - 180` und `lat = 90 - (y + 0.5) * 180 / Höhe`. Der Ausgangsdatensatz ETOPO verwendet EGM2008 für die vertikale Bezugsfläche. Landform und Höhen stammen aus heutigen Datensätzen. Politische Grenzen fehlen. Enge Flüsse, Kanäle und Ankerplätze brauchen für die Navigation zusätzliche Daten.

Die Farbtextur und die Höhenkarte mitteln das ursprüngliche 60″-Raster. Meeresfarbe entsteht aus der ETOPO-Bathymetrie. Landfarben sind kartografisch stilisiert. Der Reliefkontrast dient der visuellen Lesbarkeit.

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
