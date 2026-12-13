"""Online code sharing and portability checks for the Dimensions gallery."""

import hashlib
import json
from pathlib import Path
import re
import sys
import tempfile
import unittest
from zipfile import ZipFile

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from buildlib import Builder, ROOT, collection, load_registry
from export_voyage import export


class DimensionsTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.entries = [e for e in load_registry() if collection(e) == "dimensions"]

    def test_online_modules_reuse_the_same_dependencies(self):
        with tempfile.TemporaryDirectory() as tmp:
            builder = Builder(tmp, "web")
            builder.bundle_series(self.entries)
            dependencies = []
            for entry in self.entries:
                key = entry["id"]
                builder.screen(entry)
                page = (Path(tmp) / (key + ".html")).read_text()
                module = "_assets/" + builder.modules[key]
                self.assertIn(f'<script type="module" src="{module}">', page)
                imports = set(
                    re.findall(
                        r'"\./(shared\.[\w-]+\.js)"', (Path(tmp) / module).read_text()
                    )
                )
                self.assertTrue(imports)
                for file in imports:
                    self.assertTrue((Path(tmp) / "_assets" / file).is_file())
                dependencies.append(imports)
            self.assertTrue(set.intersection(*dependencies))

    def test_complete_portable_collection(self):
        pages = [e["id"] + ".html" for e in self.entries]
        self.assertEqual(len(pages), 12)
        with tempfile.TemporaryDirectory() as tmp:
            archive = Path(tmp) / "dimensions.zip"
            export(archive, series="dimensions")
            with ZipFile(archive) as package:
                self.assertIsNone(package.testzip())
                home = package.read("home.html").decode()
                self.assertEqual(re.findall(r'data-page="([^"]+)"', home), pages)
                for name in [
                    "dimensions-assets",
                    "chakra-petch-OFL",
                    "three-webgpu-MIT",
                ]:
                    self.assertGreater(len(package.read(f"credits/{name}.txt")), 100)
                for name in pages:
                    with self.subTest(page=name):
                        html = package.read(name).decode()
                        self.assertNotRegex(
                            html, r"<script[^>]*\bsrc=|/\*__DIMENSIONS_"
                        )
                        self.assertIn('data-stills="data:image/webp;base64,', html)
                        self.assertIn("home.html?filter=dimensions", html)
                        self.assertIn("Dimensions collection", html)

    def test_captures_and_recordings(self):
        media = ROOT / "docs/media"
        index = json.loads((media / "capture-manifest.json").read_text())
        for entry in self.entries:
            key = entry["id"]
            with self.subTest(scene=key):
                preview = ROOT / entry["preview"]
                self.assertEqual(
                    hashlib.sha256(preview.read_bytes()).hexdigest(),
                    index["previewFiles"][entry["preview"]],
                )
                with Image.open(preview) as cover:
                    self.assertEqual(cover.size, (1920, 1080))
                with Image.open(ROOT / f"assets/art/{key}-views.webp") as atlas:
                    self.assertEqual(atlas.size, (1284, 2700))
                    for left, right in [(0, 960), (960, 1284)]:
                        rows = {
                            atlas.crop((left, y, right, y + 540))
                            .resize((32, 18))
                            .tobytes()
                            for y in range(0, 2700, 540)
                        }
                        self.assertEqual(len(rows), 5)
                clip = f"dimensions/{key}-demo.webp"
                self.assertEqual(
                    hashlib.sha256((media / clip).read_bytes()).hexdigest(),
                    index["files"][clip],
                )
                with Image.open(media / clip) as movie:
                    self.assertEqual(movie.size, (736, 414))
                    self.assertGreater(movie.n_frames, 60)
                    self.assertEqual(movie.info["loop"], 0)
                    samples = set()
                    for frame in range(0, movie.n_frames, 10):
                        movie.seek(frame)
                        samples.add(movie.resize((32, 18)).tobytes())
                    self.assertGreaterEqual(len(samples), 6)
