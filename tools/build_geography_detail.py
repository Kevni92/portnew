"""Erzeuge die Zoom-Textur und den globalen Vektoratlas für Küsten und Seen."""

import argparse
import gzip
import struct
from pathlib import Path
from zipfile import ZipFile

import numpy as np
import shapefile
from PIL import Image
from rasterio.features import rasterize
from rasterio.transform import from_bounds
from shapely import STRtree, make_valid
from shapely.geometry import box, shape
from shapely.geometry.polygon import orient

import build_geography as geography

LAND = "ne_10m_land.zip"
LAKES = "ne_10m_lakes.zip"
SOURCES = {
    LAND: "e547d749445eaa0964aba76738090ec88f5e63c4585122170f98c67a7ea922dc",
    LAKES: "0803a06f9c3cb4671d89b68c48b142aad9366ba40f665245e12a913fbc61722a",
}
STEP = 10
ATLAS_SIZE = (8192, 4096)


def polygons(geometry):
    if geometry.is_empty:
        return
    if geometry.geom_type == "Polygon":
        yield geometry
    elif geometry.geom_type in ("MultiPolygon", "GeometryCollection"):
        for child in geometry.geoms:
            yield from polygons(child)


def read_shapes(path):
    with ZipFile(path) as archive, archive.open(f"{path.stem}.shp") as source:
        with shapefile.Reader(shp=source) as shapes:
            for record in shapes.iterShapes():
                for raw_polygon in polygons(shape(record.__geo_interface__)):
                    yield from polygons(make_valid(raw_polygon))


def encode_tile(output, tree, west, south):
    region = box(west, south, west + STEP, south + STEP)
    parts = []
    for index in sorted(tree.query(region, predicate="intersects")):
        parts.extend(polygons(tree.geometries[index].intersection(region)))

    output.extend(struct.pack("<H", len(parts)))
    for piece in parts:
        piece = orient(piece, sign=1)
        rings = [piece.exterior, *piece.interiors]
        output.extend(struct.pack("<H", len(rings)))
        for ring in rings:
            coordinates = np.asarray(ring.coords[:-1], dtype=np.float64)
            packed = np.clip(np.rint((coordinates - (west, south)) * (65535 / STEP)), 0, 65535)
            output.extend(struct.pack("<I", len(packed)))
            output.extend(packed.astype("<u2").tobytes())


def create_atlas(land, lakes):
    land_index = STRtree(land)
    lake_index = STRtree(lakes)
    offsets = []
    body = bytearray()
    for latitude in range(-90, 90, STEP):
        for longitude in range(-180, 180, STEP):
            offsets.append(len(body))
            encode_tile(body, land_index, longitude, latitude)
            encode_tile(body, lake_index, longitude, latitude)
    offsets.append(len(body))
    header = b"PNC1" + struct.pack(f"<{len(offsets)}I", *offsets)
    return gzip.compress(header + body, compresslevel=9, mtime=0)


def make_color_atlas(land, lakes, source):
    width, height = ATLAS_SIZE
    transform = from_bounds(*geography.BOUNDS, width=width, height=height)
    mask = np.zeros((height, width), dtype=np.uint8)
    rasterize(((piece, 255) for piece in land), out=mask, transform=transform)
    rasterize(((piece, 0) for piece in lakes), out=mask, transform=transform)
    elevation = geography.surface_elevation(source, ATLAS_SIZE)
    return Image.fromarray(geography.shade_map(elevation, mask))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=Path(__file__).resolve().parents[1] / "public" / "geography")
    options = parser.parse_args()
    options.cache.mkdir(parents=True, exist_ok=True)
    for filename, digest in SOURCES.items():
        url = f"https://naturalearth.s3.amazonaws.com/10m_physical/{filename}"
        geography.DATASETS[filename] = (url, digest)

    land = list(read_shapes(geography.verified_source(options.cache, LAND)))
    lakes = list(read_shapes(geography.verified_source(options.cache, LAKES)))
    etopo = geography.verified_source(options.cache, geography.ETOPO)
    options.output.mkdir(parents=True, exist_ok=True)
    (options.output / "world-coast.pnc").write_bytes(create_atlas(land, lakes))
    make_color_atlas(land, lakes, etopo).save(options.output / "world-albedo-detail.webp", quality=86, method=6)
    print(f"Detaildaten in {options.output} erstellt.")


if __name__ == "__main__":
    main()
