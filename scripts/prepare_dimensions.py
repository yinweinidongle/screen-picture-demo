"""Generate original, reusable parts with Blender's bmesh. Run with bpy 5.3.1.
Y is up, Z points towards the viewer. Each node is an independent part at
its local origin. The tiny embedded GLBs contain no textures or animation.
"""

import bpy
import bmesh
from math import sin, cos, tau
from pathlib import Path
import json, struct

ROOT = Path(__file__).resolve().parents[1]


def bevel(profile, depth, r):
    n = len(profile)
    points = [(x, y, z) for z in [-depth / 2, depth / 2] for x, y in profile]
    sides = [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
    return part(points, sides + [tuple(range(n)), tuple(range(n, 2 * n))], r)


def part(points, faces, r=0):
    bm = bmesh.new()
    v = [bm.verts.new(p) for p in points]
    for f in faces:
        bm.faces.new([v[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    if r:
        bmesh.ops.bevel(
            bm,
            geom=list(bm.verts) + list(bm.edges),
            offset=r,
            segments=3,
            affect="EDGES",
            clamp_overlap=True,
        )
    bmesh.ops.triangulate(bm, faces=list(bm.faces))
    bm.normal_update()
    bm.verts.index_update()
    result = (
        [list(v.co) for v in bm.verts],
        [list(v.normal) for v in bm.verts],
        [v.index for f in bm.faces for v in f.verts],
    )
    bm.free()
    return result


def limb(sections, n=20):
    # Loft elliptical cross sections with optional anterior displacement.
    p = []
    for y, x, z, d in sections:
        p.extend((cos(tau * i / n) * x, y, d + sin(tau * i / n) * z) for i in range(n))
    faces = []
    for j in range(len(sections) - 1):
        for i in range(n):
            a = j * n + i
            b = j * n + (i + 1) % n
            faces.append((a, b, b + n, a + n))
    return part(p, faces + [list(range(n)), list(range(len(p) - n, len(p)))])


def write(name, parts):
    data = bytearray()
    doc = {
        "asset": {
            "version": "2.0",
            "generator": "VIZ/LAB Blender " + bpy.app.version_string,
        },
        "scene": 0,
        "scenes": [{"nodes": list(range(len(parts)))}],
        "nodes": [],
        "meshes": [],
        "bufferViews": [],
        "accessors": [],
    }

    def add(rows, vector):
        while len(data) % 4:
            data.append(0)
        values = [x for v in rows for x in v] if vector else rows
        chunk = struct.pack("<" + str(len(values)) + ("f" if vector else "H"), *values)
        idx = len(doc["bufferViews"])
        doc["bufferViews"].append(
            dict(buffer=0, byteOffset=len(data), byteLength=len(chunk))
        )
        data.extend(chunk)
        bounds = (
            dict(min=list(map(min, zip(*rows))), max=list(map(max, zip(*rows))))
            if vector
            else {}
        )
        doc["accessors"].append(
            dict(
                bufferView=idx,
                componentType=5126 if vector else 5123,
                count=len(rows),
                type="VEC3" if vector else "SCALAR",
                **bounds
            )
        )
        return idx

    for i, (partname, (p, n, f)) in enumerate(parts.items()):
        doc["nodes"].append(dict(mesh=i, name=partname))
        doc["meshes"].append(
            dict(
                name=partname,
                primitives=[
                    dict(
                        attributes=dict(POSITION=add(p, True), NORMAL=add(n, True)),
                        indices=add(f, False),
                    )
                ],
            )
        )
    while len(data) % 4:
        data.append(0)
    doc["buffers"] = [dict(byteLength=len(data))]
    info = bytearray(json.dumps(doc, separators=(",", ":")).encode())
    while len(info) % 4:
        info.append(32)
    header = struct.pack(
        "<4sIII4s", b"glTF", 2, 28 + len(info) + len(data), len(info), b"JSON"
    )
    (ROOT / "assets/models" / (name + ".glb")).write_bytes(
        header + info + struct.pack("<II", len(data), 0x004E4942) + data
    )
    print(name, len(data))


if __name__ == "__main__":
    write(
        "calibre",
        {
            "lug": bevel(
                [(0, 0), (0.68, -0.38), (0.54, 0.55), (0.37, 1.12), (0.06, 1.04)],
                0.66,
                0.07,
            ),
            "bridge": bevel(
                [
                    (-1.4, 0.14),
                    (-1, 0.36),
                    (-0.5, 0.19),
                    (0.3, 0.21),
                    (0.78, 0.37),
                    (1.35, 0.28),
                    (1.53, 0),
                    (1.36, -0.25),
                    (0.57, -0.12),
                    (-0.63, -0.11),
                    (-1.14, -0.28),
                    (-1.47, -0.1),
                ],
                0.12,
                0.032,
            ),
            "hand": bevel(
                [
                    (-0.07, -0.45),
                    (0.07, -0.45),
                    (0.11, 0.72),
                    (0.0, 2.2),
                    (-0.11, 0.72),
                ],
                0.065,
                0.016,
            ),
        },
    )
    write(
        "dougong",
        {
            "gong": bevel(
                [
                    (-2, 0.45),
                    (-1.44, 0.45),
                    (-1.44, 0.32),
                    (-1.03, 0.32),
                    (-1.03, 0.45),
                    (-0.27, 0.45),
                    (-0.27, 0.14),
                    (0.27, 0.14),
                    (0.27, 0.45),
                    (1.03, 0.45),
                    (1.03, 0.32),
                    (1.44, 0.32),
                    (1.44, 0.45),
                    (2, 0.45),
                    (2, 0.16),
                    (1.79, 0.14),
                    (1.69, -0.01),
                    (1.28, -0.08),
                    (1.03, -0.23),
                    (0.76, -0.4),
                    (-0.76, -0.4),
                    (-1.03, -0.23),
                    (-1.28, -0.08),
                    (-1.69, -0.01),
                    (-1.79, 0.14),
                    (-2, 0.16),
                ],
                0.52,
                0.018,
            ),
            "dou": bevel(
                [
                    (-0.36, -0.35),
                    (0.36, -0.35),
                    (0.36, -0.21),
                    (0.59, 0.01),
                    (0.59, 0.35),
                    (0.268, 0.35),
                    (0.268, 0.09),
                    (-0.268, 0.09),
                    (-0.268, 0.35),
                    (-0.59, 0.35),
                    (-0.59, 0.01),
                    (-0.36, -0.21),
                ],
                0.83,
                0.015,
            ),
        },
    )
    write(
        "kinetic",
        {
            "torso": limb(
                [
                    (0, 0.126, 0.104, 0),
                    (0.08, 0.172, 0.122, 0),
                    (0.18, 0.127, 0.086, 0),
                    (0.26, 0.137, 0.094, 0),
                    (0.39, 0.187, 0.115, 0.01),
                    (0.46, 0.215, 0.107, 0),
                    (0.5, 0.191, 0.09, 0),
                    (0.53, 0.095, 0.075, 0),
                    (0.57, 0.06, 0.065, 0),
                ]
            ),
            "head": limb(
                [
                    (-0.116, 0.03, 0.033, 0.048),
                    (-0.09, 0.06, 0.07, 0.027),
                    (-0.04, 0.076, 0.092, 0.014),
                    (0.022, 0.083, 0.098, 0.0),
                    (0.067, 0.075, 0.083, -0.008),
                    (0.103, 0.05, 0.053, -0.009),
                    (0.115, 0.02, 0.02, 0),
                ]
            ),
            "thigh": limb(
                [
                    (0.04, 0.051, 0.065, 0),
                    (-0.04, 0.091, 0.102, 0),
                    (-0.13, 0.09, 0.094, 0.012),
                    (-0.28, 0.073, 0.08, 0.009),
                    (-0.39, 0.053, 0.06, 0),
                    (-0.46, 0.045, 0.048, 0),
                ]
            ),
            "shin": limb(
                [
                    (0.016, 0.05, 0.05, 0),
                    (-0.09, 0.064, 0.07, -0.018),
                    (-0.16, 0.06, 0.065, -0.022),
                    (-0.29, 0.036, 0.04, -0.011),
                    (-0.44, 0.029, 0.033, 0),
                ]
            ),
            "upper": limb(
                [
                    (0.045, 0.036, 0.041, 0),
                    (-0.016, 0.069, 0.07, 0),
                    (-0.12, 0.049, 0.06, 0.004),
                    (-0.19, 0.054, 0.061, 0.007),
                    (-0.31, 0.033, 0.038, 0),
                ]
            ),
            "fore": limb(
                [
                    (0.014, 0.032, 0.034, 0),
                    (-0.057, 0.046, 0.049, 0.007),
                    (-0.156, 0.038, 0.037, 0),
                    (-0.26, 0.022, 0.024, 0),
                ]
            ),
        },
    )
