"""Bake the plunge pool using Blender 4.5 LTS. The runtime loads the exported surface, volume and spray data.

blender -b --factory-startup -t 6 -P scripts/prepare_hydro_splash.py -- bake
blender -b --factory-startup -t 6 -P scripts/prepare_hydro_splash.py -- sample
python3 scripts/prepare_hydro_splash.py atlas

Repeat the three commands with "flood" after the stage name for the second
discharge and its spray table. Blender supplies bpy and NumPy. The Python
atlas stage uses NumPy and Pillow, plus SciPy for the flood particle groups.
Work files live under .local/hydro-bake. One Blender unit is one metre.

Surface textures contain 8 x 8 tiles, in row-major time order, frames 41–104
at 18 fps. Within a tile, increasing columns point across the channel while
increasing rows point downstream. Linear RGBA8 stores height / 5.5 m, signed
normal X/Y remapped to [0,1], and a geometric breaking index with a 9/255
alpha floor. Treat the image as data, without gamma or premultiplication.

The additional Blender stage "volume" (optionally followed by "flood") writes a
gzip stream of 64 x 32 x 60 x 56 bytes, ordered [frame, height, downstream, X].
A voxel centre has coordinates (i+.5)/N along each axis. Values decode to signed
distance in metres as (byte-128)/127, negative inside the liquid.

The flood spray table has one row per frame, 64 tracked slots. RGB covers
[XMIN,XMAX], [YMIN,YMAX], and absolute height [0,5.9] m. Alpha encodes an
effective packet radius over [0,.30] m. Zero marks an empty slot. Source
positions come from the solver's secondary spray particles. The flood atlas
stage also exports 40 x 40 x 24 spray-density cells per frame. Run 'density flood'
to repack this field directly from an existing flood spray-samples directory.
"""

from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / ".local/hydro-bake"
START, END = 1, 108
FPS = 18
# Blender +Y is downstream; +Z is up. These sample bounds are inside the domain.
XMIN, XMAX, YMIN, YMAX = -4.95, 4.95, -3.4, 7.3
NX, NY = 96, 96
FRAMES = tuple(range(41, 105))
CACHE = WORK / "flip-cache"


def bake(flood=False):
    import bpy

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.gravity = (0, 0, -9.81)
    scene.render.fps = FPS
    scene.frame_start, scene.frame_end = START, END
    WORK.mkdir(parents=True, exist_ok=True)

    def cube(name, location, dimensions):
        bpy.ops.mesh.primitive_cube_add(size=1, location=location)
        obj = bpy.context.object
        obj.name = name
        obj.dimensions = dimensions
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        return obj

    def fluid(obj, kind):
        mod = obj.modifiers.new(kind, "FLUID")
        mod.fluid_type = kind
        bpy.context.view_layer.update()
        return mod

    def inlet(name, location, dimensions, vel=None, mode="INFLOW"):
        obj = cube(name, location, dimensions)
        f = fluid(obj, "FLOW").flow_settings
        f.flow_type = "LIQUID"
        f.flow_behavior = mode
        f.flow_source = "MESH"
        f.surface_distance = 0.8
        if vel:
            f.use_initial_velocity = True
            f.velocity_coord = vel
        return obj

    def solid(obj):
        settings = fluid(obj, "EFFECTOR").effector_settings
        settings.effector_type = "COLLISION"
        settings.surface_distance = 0.001
        return obj

    # A prefilled pool, a submerged terminal sill, and a downstream drain keep
    # the tailwater level independent of the continuing jet inflow.
    inlet("Initial tailwater", (0, 1.2, 0.64), (10.2, 12.7, 1.18), mode="GEOMETRY")
    inlet(
        "Outlet beyond terminal sill",
        (0, 7.85, 2.55),
        (10.6, 0.76, 4.9),
        mode="OUTFLOW",
    )
    solid(cube("Terminal sill", (0, 7.1, 0.54), (10.6, 0.64, 1.08)))
    # A supercritical approach enters on a falling chute then leaves the lip.
    ramp = cube("Inclined chute", (0, -5.18, 1.78), (10.7, 3.84, 0.43))
    ramp.rotation_euler.x = -0.31
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    solid(ramp)
    left = inlet(
        "Jet left", (-2.25, -6.12, 2.94), (2.16, 1.03, 1.02), (0.42, 8.75, -1.70)
    )
    center = inlet(
        "Jet centre", (0, -6.03, 3.06), (2.36, 1.16, 1.33), (-0.20, 10.65, -1.86)
    )
    right = inlet(
        "Jet right", (2.28, -6.08, 2.91), (2.12, 1.06, 0.98), (-0.34, 8.28, -1.57)
    )
    if flood:
        # A deeper gate opening produces an overfall that strikes the same toe
        # with more downward momentum. Its outflow is continuous throughout.
        for jet, delta in [(left, 1.25), (center, 1.58), (right, 1.40)]:
            jet.location.z += delta
            jet.scale.z = 1.27
            flow = jet.modifiers[0].flow_settings
            velocity = flow.velocity_coord.copy()
            flow.velocity_coord = (velocity.x, velocity.y * 1.02, -3.2)
    for i, (x, y, w) in enumerate(
        [(-3.24, 3.57, 0.91), (-0.46, 3.30, 1.08), (2.76, 3.74, 0.95)]
    ):
        solid(cube(f"Energy dissipator {i+1}", (x, y, 0.62), (w, 1.48, 1.24)))
    domain = cube("FLIP liquid surface", (0, 0, 2.95), (10.8, 16.5, 5.9))
    d = fluid(domain, "DOMAIN").domain_settings
    d.domain_type = "LIQUID"
    bpy.context.view_layer.update()
    d.resolution_max = 92
    d.simulation_method = "FLIP"
    d.flip_ratio = 0.91
    d.cache_type = "ALL"
    d.cache_directory = str(CACHE)
    d.cache_frame_start, d.cache_frame_end = START, END
    d.cache_data_format = "OPENVDB"
    d.cache_mesh_format = "BOBJECT"
    d.time_scale = 1.0
    d.cfl_condition = 2.0
    d.timesteps_min = 2
    d.timesteps_max = 7
    d.use_mesh = True
    d.mesh_scale = 2
    d.mesh_particle_radius = 1.65
    d.use_speed_vectors = True
    if flood:
        d.use_spray_particles = True
        d.cache_particle_format = "UNI"
        d.sndparticle_potential_min_wavecrest = 1.2
        d.sndparticle_potential_min_trappedair = 3.0
        d.sndparticle_sampling_wavecrest = 100
        d.sndparticle_sampling_trappedair = 120
        d.sndparticle_life_min = 1.0
        d.sndparticle_life_max = 4.0
    d.use_collision_border_top = False
    d.use_collision_border_front = False
    d.use_collision_border_back = False
    d.use_fractions = True
    scene.frame_set(START)
    bpy.context.view_layer.objects.active = domain
    bpy.ops.wm.save_as_mainfile(filepath=str(WORK / "plunge.blend"))
    print("Beginning Mantaflow FLIP for 108 frames", flush=True)
    result = bpy.ops.fluid.bake_all()
    print("Fluid bake returned", result, flush=True)
    if "FINISHED" not in result or not (CACHE / "mesh").exists():
        raise RuntimeError("No Mantaflow mesh cache was produced")
    bpy.ops.wm.save_as_mainfile(filepath=str(WORK / "plunge.blend"))


def sample(flood=False):
    """Raycast the cached triangle meshes, including multiple free surfaces."""
    import bpy
    import numpy as np

    bpy.ops.wm.open_mainfile(filepath=str(WORK / "plunge.blend"))
    scene = bpy.context.scene
    obj = bpy.data.objects["FLIP liquid surface"]
    depths = np.full((len(FRAMES), NY, NX, 2), np.nan, dtype="float32")
    normals = np.zeros((len(FRAMES), NY, NX, 2), dtype="float32")
    nz = 2.95  # Domain object origin in world metres.
    counts = []
    if flood:
        (WORK / "spray-samples").mkdir(exist_ok=True)
    for f, frame in enumerate(FRAMES):
        scene.frame_set(frame)
        o = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        if len(o.data.vertices) < 100:
            raise RuntimeError(f"No cached liquid mesh on frame {frame}")
        counts.append([len(o.data.vertices), len(o.data.polygons)])
        for j in range(NY):
            y = YMIN + (j + 0.5) * (YMAX - YMIN) / NY
            for i in range(NX):
                x = XMIN + (i + 0.5) * (XMAX - XMIN) / NX
                hit, point, n, _ = o.ray_cast((x, y, 6.5 - nz), (0, 0, -1))
                if not hit:
                    continue
                high = point.z + nz
                depths[f, j, i, 1] = high
                # The first upward-facing interface above the basin bottom is
                # the bulk water. An overhanging tongue or a separated droplet
                # intercepted above it remains in the second depth channel.
                start = 0.31 - nz
                for _ in range(8):
                    hit, point, n, _ = o.ray_cast((x, y, start), (0, 0, 1))
                    if not hit:
                        break
                    if n.z > 0.002:
                        depths[f, j, i, 0] = point.z + nz
                        normals[f, j, i, :] = [n.x, n.y]
                        break
                    start = point.z + 0.0005
        if flood:
            system = next(
                ps for ps in o.particle_systems if ps.settings.type == "SPRAY"
            )
            particles = system.particles
            pos = np.empty(len(particles) * 3, np.float32)
            particles.foreach_get("location", pos)
            pos = pos.reshape(-1, 3)
            inside = (
                (np.abs(pos[:, 0]) < 4.73)
                & (pos[:, 1] > -1.62)
                & (pos[:, 1] < 5.4)
                & (pos[:, 2] < 5.73)
            )
            pos = pos[inside]
            ix = np.clip(
                ((pos[:, 0] - XMIN) * NX / (XMAX - XMIN)).astype(int), 0, NX - 1
            )
            iy = np.clip(
                ((pos[:, 1] - YMIN) * NY / (YMAX - YMIN)).astype(int), 0, NY - 1
            )
            ceiling = np.nan_to_num(depths[f, :, :, 1], nan=1.23)
            # These are real Mantaflow secondary parcels above even the highest
            # resolved free surface. Exclude foam still clinging to the mesh.
            pos = pos[pos[:, 2] > ceiling[iy, ix] + 0.11]
            np.save(WORK / "spray-samples" / f"{frame:03}.npy", pos)
        if f % 12 == 0:
            print("Sampled FLIP mesh frame", frame, counts[-1], flush=True)
    np.savez_compressed(
        WORK / "samples.npz", depths=depths, normals=normals, counts=counts
    )


def atlas(flood=False):
    import numpy as np
    from PIL import Image

    src = np.load(WORK / "samples.npz")
    depths = src["depths"]
    base, highest = depths[:, :, :, 0], depths[:, :, :, 1]
    dry = ~np.isfinite(base)
    base = np.where(dry, np.where(np.isfinite(highest), highest, 1.23), base)
    top = np.where(np.isfinite(highest), highest, base)
    separated = np.maximum(0, top - base)
    dx = (XMAX - XMIN) / NX
    dy = (YMAX - YMIN) / NY
    # Grid normals interpolate the raycast free surface across a physical
    # pixel footprint. Retain a little subpixel slope from the triangle hit.
    vz, sy, sx = np.gradient(base, 1 / FPS, dy, dx)
    norm = np.sqrt(1 + sx * sx + sy * sy)
    nx = -sx / norm * 0.78 + src["normals"][:, :, :, 0] * 0.22
    ny = -sy / norm * 0.78 + src["normals"][:, :, :, 1] * 0.22
    # Breaking index is a geometric proxy, not a measured gas concentration.
    # It reacts to real folding, fast vertical displacements and steep faces.
    steep = np.sqrt(sx * sx + sy * sy)
    fold = np.clip(separated / 0.85, 0, 1)
    rapid = np.clip((np.abs(vz) - 0.35) / 2.7, 0, 1)
    shear = np.clip((steep - 0.32) / 1.4, 0, 1)
    breaking = np.clip(0.57 * fold + 0.35 * rapid + 0.48 * shear, 0, 1)
    a = np.stack(
        [base / 5.5, nx * 0.5 + 0.5, ny * 0.5 + 0.5, 0.035 + 0.965 * breaking], axis=-1
    )
    tiles = np.clip(np.rint(a * 255), 0, 255).astype("uint8")
    image = (
        tiles.reshape(8, 8, NY, NX, 4)
        .transpose(0, 2, 1, 3, 4)
        .reshape(8 * NY, 8 * NX, 4)
    )
    out = (
        ROOT
        / "assets/art"
        / ("hydro-splash-flood.webp" if flood else "hydro-splash.webp")
    )
    Image.fromarray(image).save(out, lossless=True, method=5, exact=True)
    print("mesh vertices min/max", src["counts"].min(axis=0), src["counts"].max(axis=0))
    print(
        "height 2/50/98%",
        np.quantile(base, [0.02, 0.5, 0.98]),
        "height variation p50/95",
        np.quantile(np.ptp(base, axis=0), [0.5, 0.95]),
        "normal tilt p90",
        np.quantile(steep, 0.9),
        "vertical speed p95",
        np.quantile(np.abs(vz), 0.95),
        "suspended ray fraction",
        np.mean(separated > 0.16),
        "dry fraction",
        np.mean(dry),
        "bytes",
        out.stat().st_size,
        flush=True,
    )


def spray_atlas():
    """Find compact, detached maxima in Mantaflow's secondary spray population.

    Each selected centre represents a real packet of near-neighbour parcels.
    The representative radius is derived from their spatial distribution; a
    pocket of disconnected mist with near-uniform density does not get a slot.
    """
    import numpy as np
    from PIL import Image
    from scipy.ndimage import gaussian_filter, maximum_filter
    from scipy.optimize import linear_sum_assignment
    from scipy.spatial import cKDTree

    origin = np.array([XMIN, -1.80, 0.2])
    cell = 0.19
    shape = (53, 40, 30)
    centres = np.zeros((len(FRAMES), 64, 3), np.float32)
    radii = np.zeros((len(FRAMES), 64), np.float32)
    packet_counts = []
    for f, frame in enumerate(FRAMES):
        pos = np.load(WORK / "spray-samples" / f"{frame:03}.npy")
        if len(pos) < 45:
            continue
        ix = np.floor((pos - origin) / cell).astype(int)
        valid = ((ix >= 0) & (ix < shape)).all(axis=1)
        grid = np.bincount(
            np.ravel_multi_index(ix[valid].T, shape), minlength=np.prod(shape)
        ).reshape(shape)
        density = gaussian_filter(grid.astype(float), 0.78)
        environment = gaussian_filter(density, 2.30)
        maxima = (
            (maximum_filter(density, size=5) == density)
            & (density > 6)
            & (density - environment > 0.44 * density)
        )
        which = np.argwhere(maxima)
        if not len(which):
            continue
        which = which[np.argsort(-density[tuple(which.T)])[:34]]
        points = []
        radius = []
        tree = cKDTree(pos)
        for point in origin + (which + 0.5) * cell:
            members = tree.query_ball_point(point, 0.25)
            if len(members) < 45:
                continue
            cluster = pos[members]
            distance = np.linalg.norm(cluster - point, axis=1)
            weights = np.exp(-0.5 * (distance / 0.135) ** 2)
            centre = np.average(cluster, weights=weights, axis=0)
            spread = np.average(((cluster - centre) ** 2).sum(axis=1), weights=weights)
            points.append(centre)
            radius.append(np.clip(np.sqrt(5.0 / 3 * spread) * 0.83, 0.045, 0.24))
        if not points:
            continue
        points = np.array(points)
        radius = np.array(radius)
        packet_counts.append(len(pos))
        used = set()
        if f:
            prev = np.where(radii[f - 1] > 0)[0]
            prediction = centres[f - 1, prev].copy()
            if f > 1:
                known = prev[radii[f - 2, prev] > 0]
                prediction[radii[f - 2, prev] > 0] += 0.6 * (
                    centres[f - 1, known] - centres[f - 2, known]
                )
            costs = np.linalg.norm(prediction[:, None, :] - points[None, :, :], axis=2)
            left, right = linear_sum_assignment(costs)
            for a, b in zip(left, right):
                slot = prev[a]
                if (
                    costs[a, b] > 0.60
                    or np.linalg.norm(centres[f - 1, slot] - points[b]) > 0.72
                ):
                    continue
                centres[f, slot] = points[b]
                radii[f, slot] = radius[b]
                used.add(b)
        # A vacant frame between tracks prevents an unrelated packet crossing
        # the basin as the runtime interpolates adjacent frames.
        available = np.where((radii[f] == 0) & ((radii[f - 1] == 0) if f else True))[0]
        for slot, b in zip(available, [b for b in range(len(points)) if b not in used]):
            centres[f, slot] = points[b]
            radii[f, slot] = radius[b]
    for f in range(1, len(FRAMES) - 1):
        isolated = (radii[f - 1] == 0) & (radii[f + 1] == 0)
        radii[f, isolated] = 0
    # Slot identity is local to a clip. The empty seam is safe to interpolate.
    radii[0] = 0
    radii[-1] = 0
    a = np.zeros((len(FRAMES), 64, 4), dtype=np.uint8)
    xyz = (centres - np.array([XMIN, YMIN, 0])) / np.array(
        [XMAX - XMIN, YMAX - YMIN, 5.9]
    )
    a[:, :, :3] = np.rint(np.clip(xyz, 0, 1) * 255).astype(np.uint8)
    a[:, :, 3] = np.rint(radii / 0.30 * 255).astype(np.uint8)
    a[radii == 0] = 0
    out = ROOT / "assets/art/hydro-spray-atlas.png"
    Image.fromarray(a).save(out, optimize=True)
    print(
        "actual detached Mantaflow particles/frame",
        min(packet_counts),
        max(packet_counts),
        "selected visible groups/frame median",
        np.median((radii > 0).sum(axis=1)),
        "physical radius 10/90%",
        np.quantile(radii[radii > 0], [0.1, 0.9]),
        "bytes",
        out.stat().st_size,
        flush=True,
    )


def volume(flood=False):
    """Convert the closed Mantaflow triangle mesh to a metric narrow-band SDF.

    Upward rays establish solid/air intervals, including multiple disjoint
    sheets. For each voxel the mesh BVH then measures the Euclidean distance
    to the closest triangle, not the vertical distance to a height field.
    """
    import bpy
    import gzip
    import math
    import numpy as np
    from mathutils.bvhtree import BVHTree

    nx, ny, nz = 56, 60, 32
    z_extent = 5.9
    domain_origin_z = 2.95
    xs = [float(XMIN + (i + 0.5) * (XMAX - XMIN) / nx) for i in range(nx)]
    ys = [float(YMIN + (j + 0.5) * (YMAX - YMIN) / ny) for j in range(ny)]
    zs = [(k + 0.5) * z_extent / nz - domain_origin_z for k in range(nz)]
    out = np.empty((len(FRAMES), nz, ny, nx), np.uint8)
    multiple = 0
    bpy.ops.wm.open_mainfile(filepath=str(WORK / "plunge.blend"))
    scene = bpy.context.scene
    domain = bpy.data.objects["FLIP liquid surface"]
    for f, frame in enumerate(FRAMES):
        scene.frame_set(frame)
        graph = bpy.context.evaluated_depsgraph_get()
        evaluated = domain.evaluated_get(graph)
        if len(evaluated.data.vertices) < 100:
            raise RuntimeError(f"Missing liquid mesh for frame {frame}")
        tree = BVHTree.FromObject(domain, graph)
        for j, y in enumerate(ys):
            for i, x in enumerate(xs):
                start = -domain_origin_z - 0.20
                cuts = []
                while len(cuts) < 48:
                    hit, normal, _, _ = tree.ray_cast((x, y, start), (0.0, 0.0, 1.0))
                    if hit is None:
                        break
                    if abs(normal.z) > 0.00001:
                        cuts.append((hit.z, normal.z < 0.0))
                    start = hit.z + 0.00015
                if sum(enter for _, enter in cuts) > 1:
                    multiple += 1
                right = 0
                inside = False
                for k, z in enumerate(zs):
                    while right < len(cuts) and cuts[right][0] <= z:
                        inside = cuts[right][1]
                        right += 1
                    _, _, _, distance = tree.find_nearest((x, y, z), 1.0)
                    d = 1.0 if distance is None else min(1.0, distance)
                    out[f, k, j, i] = 128 + round(127 * (-d if inside else d))
        if f % 10 == 0:
            print(
                "Volume frame",
                frame,
                "liquid fraction",
                round(float(np.mean(out[f] < 128)), 4),
                flush=True,
            )
    target = (
        ROOT
        / "assets/models"
        / ("hydro-plunge-sdf-flood.bin.gz" if flood else "hydro-plunge-sdf.bin.gz")
    )
    target.parent.mkdir(parents=True, exist_ok=True)
    packed = gzip.compress(out.tobytes(), compresslevel=9, mtime=0)
    tmp = target.with_suffix(".part")
    tmp.write_bytes(packed)
    tmp.replace(target)
    values = out.astype(np.int16) - 128
    print(
        "SDF shape frames,height,downstream,width",
        out.shape,
        "range m",
        float(np.min(values)) / 127,
        float(np.max(values)) / 127,
        "detached/overhang column fraction",
        multiple / (nx * ny * len(FRAMES)),
        "water fraction 0,32,63",
        [(values[n] < 0).mean() for n in (0, 32, 63)],
        "compressed bytes",
        len(packed),
        flush=True,
    )


def spray_density():
    """Bin the detached FLIP spray into a time sequence of extinction fields."""
    import numpy as np
    from PIL import Image

    nx, ny, nz = 40, 40, 24
    bounds = ((XMIN, XMAX), (YMIN, YMAX), (0, 5.9))
    tile_width, tile_height = 6 * nx, 4 * ny
    film = np.zeros((8 * tile_height, 8 * tile_width), np.uint8)
    for i, frame in enumerate(FRAMES):
        points = np.load(WORK / "spray-samples" / f"{frame:03}.npy")
        counts, _ = np.histogramdd(points, bins=(nx, ny, nz), range=bounds)
        for axis in range(3):
            pad = [(0, 0)] * 3
            pad[axis] = (1, 1)
            taps = np.pad(counts, pad).swapaxes(0, axis)
            counts = ((taps[:-2] + 2 * taps[1:-1] + taps[2:]) * 0.25).swapaxes(0, axis)
        # Square-root compression keeps isolated spray visible. The shader
        # squares the sample to recover particle count up to 32 per voxel.
        values = np.rint(255 * np.sqrt(np.clip(counts / 32, 0, 1))).astype(np.uint8)
        for k in range(nz):
            x = (i % 8) * tile_width + (k % 6) * nx
            y = (i // 8) * tile_height + (k // 6) * ny
            film[y : y + ny, x : x + nx] = values[:, :, k].T
    Image.fromarray(film).save(
        ROOT / "assets/art/hydro-spray-density.png", optimize=True
    )


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
    if (
        not args
        or args[0] not in ("bake", "sample", "atlas", "volume", "density")
        or args[1:] not in ([], ["flood"])
    ):
        raise SystemExit(
            "usage: prepare_hydro_splash.py bake|sample|atlas|volume [flood], or density flood"
        )
    if "flood" in args:
        WORK = WORK / "flood"
        CACHE = WORK / "flip-cache"
    if args == ["density", "flood"]:
        spray_density()
    elif args[0] == "bake":
        bake("flood" in args)
    elif args[0] == "volume":
        volume("flood" in args)
    elif args[0] == "sample":
        sample("flood" in args)
    elif args[0] == "atlas":
        atlas("flood" in args)
        if "flood" in args:
            spray_atlas()
            spray_density()
    else:
        raise SystemExit("pass bake, sample or atlas, and optionally flood")
