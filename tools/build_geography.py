"""Rendere die lokalen Portnew-Globusdaten aus gepinnten geografischen Quellen."""

import argparse
import hashlib
import math
import shutil
import urllib.request
from pathlib import Path
from zipfile import ZipFile

import numpy as np
import rasterio
import shapefile
from PIL import Image
from rasterio.crs import CRS
from rasterio.enums import Resampling
from rasterio.features import rasterize
from rasterio.transform import from_bounds

SIZE = (4096, 2048)
ELEVATION_SIZE = (2048, 1024)
MAX_ELEVATION_METRES = 8800
EARTH_RADIUS_METRES = 6_371_000
BOUNDS = (-180, -90, 180, 90)
LAND = "ne_50m_land.zip"
LAKES = "ne_50m_lakes.zip"
ETOPO = "ETOPO_2022_v1_60s_N90W180_surface.tif"
DATASETS = {
    LAND: (
        "https://naturalearth.s3.amazonaws.com/50m_physical/ne_50m_land.zip",
        "0b8e670cf80dce9cbebe2a193bc44ba5602758c22e1fa603980553646d7ff162",
    ),
    LAKES: (
        "https://naturalearth.s3.amazonaws.com/50m_physical/ne_50m_lakes.zip",
        "f28d42c286d96b57a17aac2cbeb432f8c65532c20063495711fbc64e24666df3",
    ),
    ETOPO: (
        "https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO2022/data/60s/"
        "60s_surface_elev_gtif/" + ETOPO,
        "9d27d4b8ea8e76977e2988bca667d7c8fa68b927355feffcddd6b4875a7fd08e",
    ),
}


def verified_source(cache, filename):
    url, expected_digest = DATASETS[filename]
    path = cache / filename
    candidate = path
    if not path.exists():
        candidate = path.with_suffix(path.suffix + ".part")
        print(f"Lade {filename}", flush=True)
        with urllib.request.urlopen(url, timeout=120) as response, candidate.open("wb") as target:
            shutil.copyfileobj(response, target)
    with candidate.open("rb") as source:
        actual_digest = hashlib.file_digest(source, "sha256").hexdigest()
    if actual_digest != expected_digest:
        raise ValueError(f"SHA-256 stimmt für {candidate} nicht überein: {actual_digest}")
    if candidate != path:
        candidate.replace(path)
    return path


def landmask(land_path, lakes_path):
    width, height = SIZE
    transform = from_bounds(*BOUNDS, width=width, height=height)
    out = np.zeros((height, width), dtype=np.uint8)
    for path, value in [(land_path, 255), (lakes_path, 0)]:
        with ZipFile(path) as archive, archive.open(f"{path.stem}.shp") as source:
            with shapefile.Reader(shp=source) as shapes:
                rasterize(
                    ((shape.__geo_interface__, value) for shape in shapes.iterShapes()),
                    out=out,
                    transform=transform,
                )
    return out


def surface_elevation(path, size):
    width, height = size
    with rasterio.open(path) as source:
        if (
            source.crs != CRS.from_epsg(9518)
            or not np.allclose(source.bounds, BOUNDS)
            or source.transform.a <= 0
            or source.transform.e >= 0
        ):
            raise ValueError(f"Unerwartete Projektion oder Ausrichtung der ETOPO-Datei: {path}")
        return source.read(1, out_shape=(height, width), resampling=Resampling.average)


def smoothstep(start, stop, values):
    proportion = np.clip((values - start) / (stop - start), 0, 1)
    return proportion * proportion * (3 - 2 * proportion)


def shade_map(elevation, mask):
    height, width = elevation.shape
    latitude = (90 - (np.arange(height, dtype=np.float32) + 0.5) * 180 / height)[:, None]
    absolute_latitude = np.abs(latitude)
    metres_per_cell = EARTH_RADIUS_METRES * math.tau / width
    zonal_ratio = np.maximum(0.25, np.cos(np.radians(latitude)))
    land_elevation = np.maximum(0, elevation)
    relief = np.where(mask, land_elevation, 0)
    # Zentraldifferenzen mit umlaufender Datumsgrenze; dy wächst nach Süden.
    slope_east = (np.roll(relief, -1, axis=1) - np.roll(relief, 1, axis=1))
    slope_east *= 9 / (2 * metres_per_cell * zonal_ratio)
    slope_south = np.gradient(relief, axis=0) * (9 / metres_per_cell)
    north_west_light = (0.68 + 0.52 * slope_east + 0.52 * slope_south)
    normal_length = np.sqrt(1 + slope_east**2 + slope_south**2)
    hillshade = np.clip((north_west_light / normal_length - 0.68) * 1.65, -0.55, 0.45)

    # Farbgebung ist kartografisch stilisiert; Küstenform, Meerestiefe und Relief sind geografisch.
    arid_belt = np.exp(-((absolute_latitude - 26) / 9) ** 2) * 0.68
    terrain_tint = smoothstep(100, 1600, land_elevation)
    snow_line = np.maximum(400, 4900 - 57 * absolute_latitude)
    snowy_highlands = smoothstep(snow_line, snow_line + 750, land_elevation)
    polar_snow = smoothstep(59, 73, -latitude)
    ice = np.maximum(snowy_highlands, polar_snow)
    shelves = 1 - smoothstep(0, 1600, np.maximum(0, -elevation))
    lat_light = np.cos(np.radians(latitude))
    channels = []
    for green, sand, rock, snow, abyss, shelf in [
        (80, 155, 164, 222, 15, 38),
        (114, 139, 131, 222, 48, 94),
        (80, 86, 92, 207, 60, 101),
    ]:
        ground = green + (sand - green) * arid_belt
        ground = ground + (rock - ground) * terrain_tint
        ground = ground + (snow - ground) * ice
        lit_ground = ground * (1 + hillshade)
        ocean = abyss + (shelf - abyss) * shelves + 5 * lat_light
        channels.append(np.clip(np.where(mask, lit_ground, ocean), 0, 255).astype(np.uint8))
    return np.stack(channels, axis=-1)


def sample(grid, longitude, latitude):
    height, width = grid.shape
    column = math.floor((longitude + 180) * width / 360) % width
    row = min(height - 1, math.floor((90 - latitude) * height / 180))
    return grid[row, column]


def validate_geography(mask, height):
    locations = {
        "England": (-1.5, 52.0, True),
        "Madagaskar": (47.0, -20.0, True),
        "Amazonasbecken": (-60.0, -4.0, True),
        "Michigansee": (-87.0, 44.5, False),
        "Äquatorialatlantik": (-35.0, 0.0, False),
        "Westpazifik": (170.0, 0.0, False),
        "Antarktis": (0.0, -85.0, True),
    }
    for name, (longitude, latitude, is_land) in locations.items():
        if bool(sample(mask, longitude, latitude)) != is_land:
            raise ValueError(f"Landmaske: {name} liegt am falschen Rasterpunkt")
    if sample(height, 86.9, 28.1) < 4000 or sample(height, -42, 72) < 1700:
        raise ValueError("Höhenraster: Himalaya oder Grönlandeis liegt am falschen Rasterpunkt")
    if sample(height, -35, 0) != 0:
        raise ValueError("Höhenraster: Meereshöhe muss als Null exportiert werden")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True, help="Ordner für Originaldaten")
    parser.add_argument(
        "--output",
        type=Path,
        default=Path(__file__).resolve().parents[1] / "public" / "geography",
        help="Zielordner für Globusdaten",
    )
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    inputs = {filename: verified_source(args.cache, filename) for filename in DATASETS}
    mask = landmask(inputs[LAND], inputs[LAKES])
    elevation = surface_elevation(inputs[ETOPO], SIZE)
    compact_elevation = surface_elevation(inputs[ETOPO], ELEVATION_SIZE)
    mask_image = Image.fromarray(mask).convert("1", dither=Image.Dither.NONE)
    height_mask = np.asarray(mask_image.resize(ELEVATION_SIZE, Image.Resampling.NEAREST))
    compact_elevation = np.where(height_mask, np.clip(compact_elevation, 0, MAX_ELEVATION_METRES), 0)
    validate_geography(mask, compact_elevation)
    height_image = np.rint(compact_elevation * (255 / MAX_ELEVATION_METRES)).astype(np.uint8)

    args.output.mkdir(parents=True, exist_ok=True)
    Image.fromarray(shade_map(elevation, mask)).save(
        args.output / "world-albedo.webp", quality=86, method=6,
    )
    mask_image.save(args.output / "world-landmask.png", optimize=True)
    Image.fromarray(height_image).save(args.output / "world-elevation.png", optimize=True)
    print(f"Geografische Koordinaten geprüft. Globusdaten in {args.output} erstellt.")


if __name__ == "__main__":
    main()
