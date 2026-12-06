"""Build the gallery's fictional cable hoist with Blender 4.5 LTS.

From the repository root:
    blender --background --factory-startup --python scripts/prepare_hydro_hoist.py

Working dimensions are in metres, with X along the crest, Y up and +Z downstream.
The Blender conversion below preserves that basis in the exported Y-up GLB.
"""

import math
from functools import lru_cache
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
TAU = math.tau


def blender_xyz(p):
    x, y, z = p
    return (x, -z, y)


def linear(c):
    v = c / 255.0
    return v / 12.92 if v < 0.04045 else ((v + 0.055) / 1.055) ** 2.4


def finish(name, rgb, metal, rough):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    p = mat.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = [linear(c) for c in rgb] + [1.0]
    p.inputs["Metallic"].default_value = metal
    p.inputs["Roughness"].default_value = rough
    return mat


bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
paint = finish("Deep teal machinery enamel", (47, 99, 101), 0.48, 0.39)
frame = finish("Graphite structural steel", (74, 85, 83), 0.54, 0.48)
bright = finish("Machined zinc and axle steel", (181, 186, 171), 0.74, 0.34)
gold = finish("Safety yellow handrail", (227, 166, 53), 0.34, 0.40)
wire = finish("Greased wire rope", (111, 115, 105), 0.67, 0.39)
dark = finish("Brake shoes and seals", (49, 54, 52), 0.38, 0.54)
red = finish("Oxide red brake caliper", (160, 68, 43), 0.48, 0.46)
ivory = finish("Light grey control cabinet", (171, 175, 162), 0.33, 0.48)


@lru_cache(maxsize=None)
def box_shape(size, radius):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        for i in range(3):
            v.co[i] *= size[i]
    if radius:
        bmesh.ops.bevel(
            bm,
            geom=list(bm.edges),
            offset=min(radius, min(size) / 3),
            segments=1,
            affect="EDGES",
        )
    bm.verts.ensure_lookup_table()
    bm.verts.index_update()
    result = (
        [tuple(v.co) for v in bm.verts],
        [tuple(v.index for v in f.verts) for f in bm.faces],
    )
    bm.free()
    return result


class Batch:
    """Group parts sharing one moving pivot to keep browser draw calls bounded."""

    def __init__(self, name, at=(0, 0, 0)):
        self.name, self.at = name, at
        self.vertices, self.faces, self.faces_info, self.materials = [], [], [], []

    def surface(self, vertices, faces, material, smooth=()):
        off = len(self.vertices)
        self.vertices.extend(blender_xyz(p) for p in vertices)
        if material not in self.materials:
            self.materials.append(material)
        mat = self.materials.index(material)
        for n, indices in enumerate(faces):
            self.faces.append(tuple(off + i for i in indices))
            self.faces_info.append((mat, n in smooth))

    def box(self, center, size, mat, bevel=0.018):
        verts, faces = box_shape(tuple(size), bevel)
        self.surface(
            [tuple(c + n for c, n in zip(center, v)) for v in verts], faces, mat
        )

    def lathe(self, a, b, profile, mat, sides=24, smooth=True):
        """Profile consists of (fraction of length, radius) pairs."""
        a, b = Vector(a), Vector(b)
        axis = (b - a).normalized()
        perp = axis.cross(
            Vector((0, 1, 0)) if abs(axis.y) < 0.9 else Vector((1, 0, 0))
        ).normalized()
        other = axis.cross(perp)
        circle = [
            perp * math.cos(TAU * i / sides) + other * math.sin(TAU * i / sides)
            for i in range(sides)
        ]
        verts = [
            a.lerp(b, t) + unit * radius for t, radius in profile for unit in circle
        ]
        faces = []
        for j in range(len(profile) - 1):
            for i in range(sides):
                n = (i + 1) % sides
                faces.append(
                    (
                        j * sides + i,
                        j * sides + n,
                        (j + 1) * sides + n,
                        (j + 1) * sides + i,
                    )
                )
        curved_count = len(faces)
        faces.extend(
            [
                tuple(reversed(range(sides))),
                tuple(range((len(profile) - 1) * sides, len(verts))),
            ]
        )
        self.surface(verts, faces, mat, range(curved_count) if smooth else ())

    def rod(self, a, b, r, mat, sides=10):
        self.lathe(a, b, [(0, r), (1, r)], mat, sides, sides > 6)

    def axle(self, x0, x1, y, z, radius, mat, segments=24):
        self.rod((x0, y, z), (x1, y, z), radius, mat, segments)

    def beam(self, x, y, z, length, height, width):
        for sign in (-1, 1):
            self.box(
                (x, y + sign * (height / 2 - 0.032), z),
                (length, 0.064, width),
                frame,
                0.009,
            )
        self.box((x, y, z), (length, height - 0.1, 0.072), frame, 0.009)

    def export(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        for mat in self.materials:
            mesh.materials.append(mat)
        for poly, (idx, smooth) in zip(mesh.polygons, self.faces_info):
            poly.material_index = idx
            poly.use_smooth = smooth
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        obj.location = blender_xyz(self.at)
        return obj


body = Batch("FixedBridge")
# Four shoes and an independently braced machinery platform above the inspection deck.
for x in (-5.15, 5.15):
    for z in (-1.4, 1.35):
        body.box((x, 0.09, z), (0.83, 0.18, 0.76), bright)
        body.box((x, 1.64, z), (0.31, 3.15, 0.32), frame)
        for dx in (-0.31, 0.31):
            for dz in (-0.24, 0.24):
                body.rod(
                    (x + dx, 0.18, z + dz), (x + dx, 0.255, z + dz), 0.058, bright, 6
                )
    for s in (-1, 1):
        body.rod((x, 0.28, s * 1.34), (x, 3.12, -s * 1.34), 0.079, frame)
for z in (-1.42, 1.42):
    body.beam(0, 3.23, z, 11.78, 0.48, 0.31)
    for x in (-4.5, -1.5, 1.5, 4.5):
        body.rod((x - 1.35, 1.8, z), (x, 3.13, z), 0.068, frame)
        body.rod((x + 1.35, 1.8, z), (x, 3.13, z), 0.068, frame)
    body.beam(0, 1.75, z, 11.1, 0.18, 0.15)
for x in (-5.4, -3.5, -1.75, 0, 1.75, 3.5, 5.4):
    body.box((x, 3.29, 0), (0.18, 0.22, 3.94), frame)
body.box((0, 3.5, -0.15), (11.84, 0.13, 3.68), frame)
# Grated apron, toeboards and an access ladder. The ladder leads into a gap in the rail.
for x in (-5.75, 5.75):
    for z in (-1.85, -0.2, 1.52):
        body.rod((x, 3.56, z), (x, 4.60, z), 0.045, gold)
    for y in (4.06, 4.57):
        body.rod((x, y, -1.85), (x, y, 1.52), 0.043, gold)
for z in (-1.85, 1.52):
    body.box((0, 3.64, z), (11.53, 0.15, 0.045), gold, 0.006)
    spans = [(-5.75, 5.75)] if z > 0 else [(-4.48, 5.75)]
    for lo, hi in spans:
        for n in range(7):
            x = lo + n * (hi - lo) / 6
            body.rod((x, 3.56, z), (x, 4.60, z), 0.046, gold)
        for y in (4.06, 4.57):
            body.rod((lo, y, z), (hi, y, z), 0.048, gold)
for i in range(35):
    body.box((-5.65 + i * 0.332, 3.585, -1.43), (0.055, 0.047, 0.55), bright, 0.006)
for x in (-5.62, -4.82):
    body.rod((x, 0.12, -1.98), (x, 4.1, -1.98), 0.047, gold)
for n in range(11):
    body.rod(
        (-5.62, 0.32 + n * 0.30, -1.98), (-4.82, 0.32 + n * 0.30, -1.98), 0.035, bright
    )

# Cylindrical drive, gear cases and the machinery which appears when orbiting the model.
drive_y = 4.59
for sign in (-1, 1):
    x = sign * 3.52
    for support in (-1.30, 1.30):
        xx = x + support
        body.box((xx, 3.79, 0), (0.53, 0.42, 0.93), paint)
        body.box((xx, 4.13, 0), (0.41, 0.57, 0.68), paint, 0.06)
        body.axle(xx - 0.22, xx + 0.22, drive_y, 0, 0.35, paint)
        body.axle(xx - 0.25, xx + 0.25, drive_y, 0, 0.23, bright)
        for dz in (-0.35, 0.35):
            body.rod((xx, 3.98, dz), (xx, 4.05, dz), 0.065, bright, 6)
    body.axle(x - 1.55, x + 1.55, drive_y, 0, 0.19, bright)
    # Centre and orient each winding drum about its own X axis.
    drum = Batch("Drum_" + ("L" if sign < 0 else "R"), (x, drive_y, 0))
    drum.axle(-1.16, 1.16, 0, 0, 0.595, paint, 32)
    # The envelope follows one continuous helix, so the turns remain legible
    # under grazing light without modelling the hidden underside of every strand.
    sections, facets, turns = 100, 32, 20
    verts, faces = [], []
    for row in range(sections + 1):
        along = row / sections
        for j in range(facets):
            angle = TAU * j / facets
            phase = TAU * turns * along - angle
            radius = 0.59 + 0.077 * (0.5 + 0.5 * math.cos(phase)) ** 0.48
            verts.append(
                (
                    2.04 * along - 1.02,
                    radius * math.cos(angle),
                    radius * math.sin(angle),
                )
            )
    for row in range(sections):
        for j in range(facets):
            k = (j + 1) % facets
            faces.append(
                (
                    row * facets + j,
                    row * facets + k,
                    (row + 1) * facets + k,
                    (row + 1) * facets + j,
                )
            )
    drum.surface(verts, faces, wire, range(len(faces)))
    for dx in (-1.09, 1.09):
        drum.lathe(
            (dx - 0.09, 0, 0),
            (dx + 0.09, 0, 0),
            [(0, 0.752), (0.17, 0.795), (0.83, 0.795), (1, 0.75)],
            paint,
            32,
        )
        drum.axle(dx - 0.11, dx + 0.11, 0, 0, 0.31, bright, 24)
        for i in range(6):
            yy, zz = 0.48 * math.sin(i * TAU / 6), 0.48 * math.cos(i * TAU / 6)
            drum.axle(dx - 0.105, dx + 0.105, yy, zz, 0.059, bright, 6)
    drum.export()
    mx = sign * 1.12
    body.box((mx, 3.84, -0.85), (1.65, 0.39, 1.16), paint, 0.09)
    body.axle(mx - 0.67, mx + 0.67, 4.26, -0.78, 0.345, paint, 24)
    for i in range(14):
        angle = i * TAU / 14
        yy, zz = 4.26 + 0.344 * math.cos(angle), -0.78 + 0.344 * math.sin(angle)
        body.rod((mx - 0.54, yy, zz), (mx + 0.54, yy, zz), 0.052, paint, 6)
    body.axle(mx - 0.72, mx - 0.58, 4.26, -0.78, 0.36, dark)
    for i in range(5):
        body.box(
            (mx - 0.727, 4.26 + (i - 2) * 0.087, -0.78),
            (0.03, 0.026, 0.42),
            bright,
            0.003,
        )
    body.box((mx, 4.68, -0.78), (0.43, 0.24, 0.39), paint, 0.035)
    body.box((sign * 1.68, 4.38, 0.10), (0.90, 1.33, 0.98), paint, 0.095)
    body.box((sign * 1.68, 4.54, 0.614), (0.69, 0.85, 0.058), bright, 0.027)
    for xx in (-0.24, 0.24):
        for yy in (-0.27, 0.27):
            body.rod(
                (sign * 1.68 + xx, 4.54 + yy, 0.64),
                (sign * 1.68 + xx, 4.54 + yy, 0.7),
                0.047,
                dark,
                6,
            )
    body.axle(x - sign * 1.43, x - sign * 1.64, drive_y, 0, 0.41, dark)
    body.box((x - sign * 1.55, drive_y + 0.24, 0.22), (0.19, 0.37, 0.38), red, 0.055)
    # Rope lead and grooved upper sheaves extend over the water side of the crest.
    for dx in (-0.25, 0.25):
        body.box((x + dx, 4.57, 1.82), (0.14, 0.25, 1.67), frame)
        body.rod((x + dx, 3.58, 1.32), (x + dx, 4.96, 2.47), 0.105, frame)
        body.rod((x + dx, 4.54, 1.18), (x + dx, 5.30, 2.37), 0.09, frame)
        body.rod((x + dx, drive_y + 0.58, 0.15), (x + dx, 5.59, 2.42), 0.034, wire)
        body.lathe(
            (x + dx - 0.083, 5.23, 2.45),
            (x + dx + 0.083, 5.23, 2.45),
            [
                (0, 0.38),
                (0.23, 0.39),
                (0.4, 0.32),
                (0.6, 0.32),
                (0.77, 0.39),
                (1, 0.38),
            ],
            bright,
            24,
        )
    body.axle(x - 0.48, x + 0.48, 5.23, 2.45, 0.12, frame)
    for dx in (-0.43, 0.43):
        body.box((x + dx, 4.99, 2.44), (0.105, 0.54, 0.59), paint, 0.07)
    # The two independently named lower blocks meet the animated lifting points.
    block = Batch("Lower_" + ("L" if sign < 0 else "R"), (x, -4.55, 1.07))
    for dx in (-0.25, 0.25):
        block.lathe(
            (dx - 0.1, 0, 0),
            (dx + 0.1, 0, 0),
            [
                (0, 0.36),
                (0.22, 0.39),
                (0.42, 0.31),
                (0.58, 0.31),
                (0.78, 0.39),
                (1, 0.36),
            ],
            bright,
            24,
        )
    for dx in (-0.43, 0.43):
        block.box((dx, -0.13, 0), (0.1, 0.79, 0.51), paint, 0.085)
    block.axle(-0.53, 0.53, 0, 0, 0.112, dark)
    block.axle(-0.53, 0.53, -0.44, 0, 0.094, bright)
    block.export()
    ropes = Batch("Ropes_" + ("L" if sign < 0 else "R"), (x, 5.23, 2.45))
    for dx in (-0.25, 0.25):
        for dz in (-0.30, 0.30):
            ropes.rod((dx, 0, dz), (dx, -1, dz), 0.032, wire, 8)
    ropes.export()

# Cabinet bracket, door seams, hinges, conduit and enamel warning stripes.
body.box((5.17, 4.34, -0.74), (0.92, 1.48, 0.48), ivory, 0.05)
body.box((5.17, 4.34, -0.482), (0.79, 1.34, 0.046), frame)
body.box((5.17, 4.34, -0.447), (0.73, 1.28, 0.045), ivory)
body.box((5.43, 4.4, -0.405), (0.042, 0.23, 0.06), dark, 0.012)
body.box((5.08, 4.70, -0.409), (0.28, 0.19, 0.02), dark, 0.008)
for i, material in enumerate([gold, red, paint]):
    body.rod(
        (4.97 + i * 0.115, 4.41, -0.422),
        (4.97 + i * 0.115, 4.41, -0.375),
        0.042,
        material,
        12,
    )
for x in (-5.0, 4.8):
    body.box((x, 3.82, -0.9), (0.28, 0.48, 0.19), dark)
    body.rod((x, 3.77, -0.96), (x, 3.77, -1.48), 0.036, bright)
body.rod((-5, 3.77, -1.48), (4.8, 3.77, -1.48), 0.036, bright)
body.export()
output = ROOT / "assets/models/hydro-hoist.glb"
output.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=str(output),
    export_format="GLB",
    export_yup=True,
    export_texcoords=False,
    export_normals=True,
    export_tangents=False,
    export_cameras=False,
    export_lights=False,
    export_animations=False,
    export_extras=False,
    export_apply=True,
)
