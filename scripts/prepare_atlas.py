"""Prepare numerical 3D map packs from pinned NYC Open Data and USGS 3DEP snapshots.

This is an optional maintenance step. Builds, tests and the browser use the committed
packs. Install requirements-assets.txt first. See docs/screens/atlas.md.
"""

import argparse
import json
import struct
from pathlib import Path

import numpy as np
from PIL import Image
from shapely import make_valid, transform
from shapely.geometry import box, shape
from shapely.ops import unary_union

from prepare_assets import ROOT, acquire, sha256

# Local equirectangular coordinates in metres. Z points south in Three.js.
WEST = -74.005
NORTH = 40.711


def project(x, y):
    return (x - WEST) * 84480, (NORTH - y) * 111064


def parts(geometry, kind):
    if geometry.is_empty:
        return
    if geometry.geom_type == kind:
        yield geometry
    elif hasattr(geometry, "geoms"):
        for item in geometry.geoms:
            yield from parts(item, kind)


def load(folder, dataset):
    dataset = json.loads((folder / (dataset + ".geojson")).read_bytes())
    for feature in dataset["features"]:
        geometry = transform(shape(feature["geometry"]), project, interleaved=False)
        yield geometry if geometry.is_valid else make_valid(geometry), feature[
            "properties"
        ]


def line(points):
    # Quarter-metre signed coordinates. Skip repeated vertices after quantisation.
    flat = []
    for x, z in points:
        pair = [round(x * 4), round(z * 4)]
        if flat[-2:] != pair:
            flat.extend(pair)
    return struct.pack("<H" + "h" * len(flat), len(flat) // 2, *flat)


def polygon(geometry):
    rings = [geometry.exterior, *geometry.interiors]
    return struct.pack("<H", len(rings)) + b"".join(
        line(ring.coords[:-1]) for ring in rings
    )


def manhattan(folder):
    # The census polygons were clipped to shorelines by DCP. Remove internal seams.
    bounds = box(-1790, -3500, 3510, 2680)
    land = unary_union([g for g, _ in load(folder, "tracts")]).intersection(bounds)
    coast = [polygon(p) for p in parts(land.simplify(1.4), "Polygon") if p.area >= 12]

    roads = []
    trunks = {
        "BROADWAY",
        "CANAL ST",
        "SOUTH ST",
        "WEST ST",
        "PARK ROW",
        "CHURCH ST",
        "BOWERY",
        "WALL ST",
        "ALLEN ST",
        "E  HOUSTON ST",
        "W  HOUSTON ST",
        "PEARL ST",
        "CENTRE ST",
        "FLATBUSH AVE EXT",
        "TILLARY ST",
        "ATLANTIC AVE",
        "WATER ST",
    }
    for g, prop in load(folder, "streets"):
        kind = int(prop["rw_type"])
        if kind not in (1, 2, 6, 9):
            continue
        name = prop.get("full_street_name", "")
        if "TUNL" in name or "UNDERPASS" in name:
            continue
        grade = 3 if kind == 2 else 2 if name in trunks else 0 if kind == 6 else 1
        for l in parts(g.intersection(bounds).simplify(1.2), "LineString"):
            if l.length >= 5:
                roads.append(struct.pack("<H", grade) + line(l.coords))

    buildings = []
    for g, prop in load(folder, "footprints"):
        height = round(float(prop.get("height_roof") or 0) * 3.048)
        year = int(float(prop.get("construction_year") or 0))
        if height < 22:
            continue
        for p in parts(g, "Polygon"):
            if p.area < 32 or not bounds.contains(p.centroid):
                continue
            simplified = p.simplify(1.3 if height >= 500 else 2.1)
            meta = struct.pack("<HHI", height, year, int(prop["objectid"]))
            buildings.append(meta + polygon(simplified))
    print("Land / roads / buildings:", len(coast), len(roads), len(buildings))
    header = struct.pack("<4sHHH", b"NYC1", len(coast), len(roads), len(buildings))
    return header + b"".join(coast + roads + buildings)


def rainier(folder):
    # Read a numerical GeoTIFF grid (NAD83, PixelIsArea). Interpolate at cell
    # centres onto a square local metric lattice centred near Columbia Crest.
    with Image.open(folder / "usgs.tif") as dem:
        lon_step, lat_step, _ = dem.tag_v2[33550]
        _, _, _, lon0, lat0, _ = dem.tag_v2[33922]
        values = np.asarray(dem)
    size = 769
    axis = np.linspace(-12000, 12000, size)
    x = ((-121.760 + axis / 76260) - lon0) / lon_step - 0.5
    z = (lat0 - (46.852 - axis / 111168)) / lat_step - 0.5
    i, j = x.astype(int), z.astype(int)
    if (
        i.min() < 0
        or j.min() < 0
        or i.max() + 1 >= values.shape[1]
        or j.max() + 1 >= values.shape[0]
    ):
        raise ValueError("Sampling footprint outside source tile")
    along = values[:, i] * (1 - (x - i)) + values[:, i + 1] * (x - i)
    h = along[j] * (1 - (z - j)[:, None]) + along[j + 1] * (z - j)[:, None]
    if not np.isfinite(h).all() or not 0 < h.min() < 1800 or not 4370 < h.max() < 4400:
        raise ValueError("Unexpected 3DEP elevation range")
    print(
        "Grid / min / max / summit:",
        size,
        round(h.min(), 2),
        round(h.max(), 2),
        np.unravel_index(h.argmax(), h.shape),
    )
    return (
        struct.pack("<4sHH", b"DEM1", size, 24000)
        + np.rint(h * 10).astype("<u2").tobytes()
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, default=ROOT / ".local/asset-sources")
    parser.add_argument("--offline", action="store_true")
    args = parser.parse_args()
    acquire(args.cache, args.offline, "atlas")
    packs = {"manhattan": manhattan(args.cache), "rainier": rainier(args.cache)}
    manifest = ROOT / "assets/manifest.json"
    inventory = json.loads(manifest.read_text())
    for name, content in packs.items():
        key = f"assets/geo/{name}.bin"
        target = ROOT / key
        target.write_bytes(content)
        row = next(item for item in inventory["assets"] if item["path"] == key)
        row["sha256"] = sha256(target)
        print(name, len(content), row["sha256"][:10])
    manifest.write_text(
        json.dumps(inventory, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
        newline="\n",
    )


if __name__ == "__main__":
    main()
