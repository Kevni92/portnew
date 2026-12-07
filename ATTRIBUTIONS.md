# Geografische Daten

Stand des Imports am 7. Dezember 2026.

- **Natural Earth** von Tom Patterson, Nathaniel Vaughn Kelso und Beitragenden. Gemeinfreie Vektordaten, importiert als 1:50-Mio.-Landpolygone (Version 4.1.0) und Seen (Version 5.0.0). Rasterisiert für `public/geography/world-landmask.png` und die Küsten der Farbtextur. [Datensätze](https://www.naturalearthdata.com/downloads/50m-physical-vectors/) · [Nutzungsbedingungen](https://www.naturalearthdata.com/about/terms-of-use/)
- **ETOPO 2022 Global Relief Model**, NOAA National Centers for Environmental Information (NCEI). Globale Eisoberfläche in einem GeoTIFF mit 60 Bogensekunden Rasterweite, Version 1, CC0 1.0. Mittlere Höhen rasterisiert und quantisiert für `public/geography/world-elevation.png`. Topografie, Bathymetrie und daraus berechnete Hangschattierung fließen in `public/geography/world-albedo.webp` ein. [Datensatz](https://doi.org/10.25921/fd45-gt74) · [Datenbeschreibung und Lizenz](https://doi.org/10.5194/essd-17-1835-2025)

- **Natural Earth 1:10 Mio. Detaildaten** von Tom Patterson, Nathaniel Vaughn Kelso und Beitragenden. Gemeinfreie Land- und Seepolygone, für `world-coast.pnc` gekachelt und für `world-albedo-detail.webp` mit NOAA ETOPO rasterisiert. [Datensätze](https://www.naturalearthdata.com/downloads/10m-physical-vectors/)

- **GSHHG 2.3.7** von Paul Wessel und Walter H. F. Smith. Die ausgelieferten Küstenpakete verwenden gekachelte und quantisierte Ableitungen der hochauflösenden und vollständigen GSHHG-Vektoren. Copyright bei den Urhebern, lizenziert unter GNU LGPL 3.0 oder neuer. [Originaldaten](https://www.soest.hawaii.edu/pwessel/gshhg/gshhg-shp-2.3.7.zip) · [Lizenzhinweis](public/geography/licenses/GSHHG.txt) · [LGPL](public/geography/licenses/LGPL-3.0.txt) · [GPL](public/geography/licenses/GPL-3.0.txt)
- **NASA Blue Marble Next Generation**, Reto Stöckli und NASA Earth Observatory. Das Juli-Mosaik 2004 liefert regionale Landfarben und eine aus der Farbe geschätzte Waldverteilung. [Datensatz](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-map/)
- **Natural Earth 1:10 Mio. River and Lake Centerlines**. Gemeinfreie Flusslinien, für die Kartenanzeige gekachelt und vereinfacht gespeichert. [Datensatz](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-rivers-lake-centerlines/)
