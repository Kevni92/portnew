"""Build the offline shoreline packs, river centerlines and surface textures."""

import argparse
import gzip
import json
import struct
from pathlib import Path
from zipfile import ZipFile

import numpy as np
import shapefile
import rasterio
from rasterio.enums import Resampling
from rasterio.windows import from_bounds
from PIL import Image, ImageFilter
from shapely import STRtree, make_valid
from shapely.geometry import box, shape
from shapely.geometry.polygon import orient

import build_geography as geography
from build_geography_detail import polygons

GSHHG = "gshhg-shp-2.3.7.zip"
RIVERS = "ne_10m_rivers_lake_centerlines.zip"
MARBLE = "world.200407.3x21600x10800.jpg"
SOURCES = {
    GSHHG: (
        "https://www.soest.hawaii.edu/pwessel/gshhg/gshhg-shp-2.3.7.zip",
        "8dbbe7e071e77e9e75f2d639239099ebca8d5c16d6a07df8169729d49f15cf41",
    ),
    RIVERS: (
        "https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_rivers_lake_centerlines.zip",
        "ded71b01870855ccfe19b51f2ec14c9bb48fae23c0e9f3c11974d426433b5c38",
    ),
    MARBLE: (
        "https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-base/july/" + MARBLE,
        "dea8b4dc8a4f93f5f8bce0c8c85a508a178e7901e9ed8e6bf86e6ce7ef6d61e2",
    ),
}
STEP = 10
COLUMNS = 36
ROWS = 18
FULL_TILES = {(row, column) for row, column in (
    (12, 16), (12, 17), (13, 16), (13, 17), (13, 18),
    (14, 17), (14, 18), (14, 19), (12, 10), (13, 10), (13, 11),
)}


def collect_polygons(archive, quality, selected_bounds=None):
    levels = (("L1", "L3"), ("L2", "L4"))
    result = []
    for group in levels:
        geometries = []
        for level in group:
            basename = f"GSHHS_shp/{quality}/GSHHS_{quality}_{level}"
            if basename + ".shp" not in archive.namelist():
                continue
            with archive.open(basename + ".shp") as shp:
                with shapefile.Reader(shp=shp) as reader:
                    for part in reader.iterShapes(bbox=selected_bounds):
                        for polygon in polygons(shape(part.__geo_interface__)):
                            if polygon.is_valid:
                                geometries.append(polygon)
                            else:
                                geometries.extend(polygons(make_valid(polygon)))
        result.append(STRtree(geometries))
    return result


def encode_cell(body, tree, west, south, wide):
    region = box(west, south, west + STEP, south + STEP)
    parts = []
    for index in sorted(tree.query(region, predicate="intersects")):
        parts.extend(polygons(tree.geometries[index].intersection(region)))
    body.extend(struct.pack("<H", len(parts)))
    maximum = 0xFFFFFF if wide else 0xFFFF
    for polygon in parts:
        oriented = orient(polygon, sign=1)
        rings = [oriented.exterior, *oriented.interiors]
        body.extend(struct.pack("<H", len(rings)))
        for ring in rings:
            source = np.asarray(ring.coords[:-1], dtype=np.float64)
            packed = np.clip(np.rint((source - (west, south)) * (maximum / STEP)), 0, maximum)
            body.extend(struct.pack("<I", len(packed)))
            if wide:
                body.extend(packed.astype("<u4").view(np.uint8).reshape(-1, 4)[:, :3].tobytes())
            else:
                body.extend(packed.astype("<u2").tobytes())


def pack_atlas(trees, tiles, output, wide=False):
    offsets = []
    body = bytearray()
    for row in range(ROWS):
        for column in range(COLUMNS):
            offsets.append(len(body))
            if (row, column) in tiles:
                for tree in trees:
                    encode_cell(body, tree, column * STEP - 180, row * STEP - 90, wide)
    offsets.append(len(body))
    signature = b"PND1" if wide else b"PNC1"
    output.write_bytes(gzip.compress(signature + struct.pack(f"<{len(offsets)}I", *offsets) + body,
                                     compresslevel=6, mtime=0))


def write_shoreline(source, output):
    with ZipFile(source) as archive:
        high = collect_polygons(archive, "h")
        for group in range(6):
            tiles = {(row, column) for row in range(3, ROWS) for column in range(group * 6, (group + 1) * 6)}
            pack_atlas(high, tiles, output / f"shore-{group}.pnc")
            print(f"Küstenstreifen {group} fertig", flush=True)
        for group, tiles in (
            ("hudson", {(12, 10), (13, 10), (13, 11)}),
            ("europe", FULL_TILES - {(12, 10), (13, 10), (13, 11)}),
        ):
            extent = (min(c for _, c in tiles) * STEP - 180, min(r for r, _ in tiles) * STEP - 90,
                      (max(c for _, c in tiles) + 1) * STEP - 180, (max(r for r, _ in tiles) + 1) * STEP - 90)
            full = collect_polygons(archive, "f", extent)
            pack_atlas(full, tiles, output / f"shore-full-{group}.pnc", wide=True)
            print(f"Vollauflösung {group} fertig", flush=True)


def write_rivers(source, output):
    exceptional = {"Guadalquivir", "Rhine", "Waal", "Lek", "IJssel", "Danube", "Hudson", "Amstel", "Elbe", "Main"}
    with ZipFile(source) as archive:
        stem = source.stem
        with archive.open(stem + ".shp") as shp, archive.open(stem + ".dbf") as dbf:
            rows = []
            with shapefile.Reader(shp=shp, dbf=dbf) as reader:
                for record in reader.iterShapeRecords():
                    rec = record.record
                    name = rec["name"] or rec["name_en"]
                    rank = rec["scalerank"]
                    if rec["featurecla"] != "River" or not name or (rank > 5 and name not in exceptional):
                        continue
                    points = record.shape.points
                    parts = [*record.shape.parts, len(points)]
                    for start, end in zip(parts, parts[1:]):
                        if end - start < 2:
                            continue
                        coordinates = [value for p in points[start:end] for value in (round(p[0], 5), round(p[1], 5))]
                        rows.append([name, rec["name_de"] or name, rank, coordinates])
    payload = json.dumps(rows, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    (output / "rivers.pnr").write_bytes(gzip.compress(payload, compresslevel=7, mtime=0))


def write_surfaces(marble, source_texture, output):
    Image.MAX_IMAGE_PIXELS = 250_000_000
    with Image.open(marble) as original:
        color = original.resize((8192, 4096), Image.Resampling.LANCZOS).convert("RGB")
    if not source_texture.exists():
        raise FileNotFoundError(f"Zunächst tools/build_geography_detail.py ausführen: {source_texture}")
    with Image.open(source_texture) as relief:
        # Keep terrain shading while the satellite mosaic supplies the color variation.
        combined = Image.blend(relief.convert("RGB"), color, 0.63)
    combined.filter(ImageFilter.UnsharpMask(radius=1.15, percent=26, threshold=3)).save(
        output / "world-regional-color.webp", quality=83, method=5,
    )

    sample = np.asarray(color.resize((2048, 1024), Image.Resampling.LANCZOS), dtype=np.float32) / 255.0
    red, green, blue = np.moveaxis(sample, -1, 0)
    green_signal = np.clip((green - blue) * 5.2, 0.0, 1.0)
    dryness = np.clip((red - green * 0.94) * 12.0, 0.0, 1.0)
    forest = green_signal * (1.0 - dryness) * np.clip((0.52 - green) * 2.8, 0.0, 1.0)
    Image.fromarray(np.rint(forest * 255).astype(np.uint8)).save(output / "world-woodland.webp", quality=88, method=6)

    # Tileable slopes of a band-limited Gaussian sea surface. No repeating sine-wave grid.
    size = 256
    rng = np.random.default_rng(1675)
    fx, fy = np.meshgrid(np.fft.fftfreq(size), np.fft.fftfreq(size))
    radial = np.hypot(fx, fy)
    spread = np.exp(-((radial - 0.077) / 0.054) ** 2) * np.minimum(1.0, radial * 26)
    spread *= 0.42 + 0.58 * (fx * 0.82 + fy * 0.57) ** 2 / np.maximum(radial ** 2, 1e-10)
    elevation = np.fft.ifft2(np.fft.fft2(rng.standard_normal((size, size))) * spread).real
    slopes = []
    for axis in (0, 1):
        gradient = np.roll(elevation, -1, axis=axis) - np.roll(elevation, 1, axis=axis)
        slopes.append(np.clip(0.5 + gradient / (gradient.std() * 7.8), 0.0, 1.0))
    low = np.fft.ifft2(np.fft.fft2(rng.standard_normal((size, size))) * np.exp(-(radial / 0.035) ** 2)).real
    slopes.append(np.clip(0.5 + low / (low.std() * 5), 0.0, 1.0))
    Image.fromarray(np.rint(np.stack(slopes, -1) * 255).astype(np.uint8)).save(output / "wave-slopes.png")


def write_iberia(marble, etopo, output):
    # The source mosaic has 60 pixels per degree in both directions.
    west, south, east, north = (-15, 25, 16, 49)
    bounds = ((west + 180) * 60, (90 - north) * 60, (east + 180) * 60, (90 - south) * 60)
    with Image.open(marble) as original:
        color = np.asarray(original.crop(bounds).convert("RGB"), dtype=np.float32) / 255
    h, w, _ = color.shape
    with rasterio.open(etopo) as source:
        terrain = np.asarray(source.read(1, window=from_bounds(west, south, east, north, source.transform),
                                         out_shape=(h, w), resampling=Resampling.bilinear), dtype=np.float32)
    sx = (east - west) * 111195 * np.cos(np.radians(np.linspace(north, south, h)))[:, None] / w
    sy = (north - south) * 111195 / h
    dy, dx = np.gradient(np.maximum(0, terrain))
    dx /= sx
    dy /= sy
    shade = (0.74 + 1.5 * (dx + dy)) / np.sqrt(1 + 6 * (dx * dx + dy * dy))
    tint = np.stack((0.94 + np.minimum(2800, np.maximum(0, terrain)) * 0.00006,
                     np.full_like(shade, 0.94), np.full_like(shade, 0.89)), axis=-1)
    result = color * tint * np.clip(shade, 0.5, 1.28)[:, :, None] * 1.22
    Image.fromarray(np.rint(np.clip(result, 0, 1) * 255).astype(np.uint8)).save(
        output / "iberia-regional.webp", quality=86, method=5,
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=Path(__file__).resolve().parents[1] / "public" / "geography")
    parser.add_argument("--layer", choices=("all", "shore", "rivers", "surface", "iberia"), default="all")
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    args.output.mkdir(parents=True, exist_ok=True)
    geography.DATASETS.update(SOURCES)
    if args.layer in ("all", "shore"):
        write_shoreline(geography.verified_source(args.cache, GSHHG), args.output)
    if args.layer in ("all", "rivers"):
        write_rivers(geography.verified_source(args.cache, RIVERS), args.output)
    if args.layer in ("all", "surface"):
        write_surfaces(geography.verified_source(args.cache, MARBLE), args.output / "world-albedo-detail.webp", args.output)
    if args.layer in ("all", "iberia"):
        Image.MAX_IMAGE_PIXELS = 250_000_000
        write_iberia(geography.verified_source(args.cache, MARBLE),
                     geography.verified_source(args.cache, geography.ETOPO), args.output)


if __name__ == "__main__":
    main()
