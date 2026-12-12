"""Frontier gallery, offline archive and real-page preview contracts."""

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
from buildlib import ROOT, is_frontier, load_registry
from export_voyage import export


class FrontierTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.screens = [row for row in load_registry() if is_frontier(row)]
        cls.media = ROOT / "docs/media"
        cls.index = json.loads((cls.media / "capture-manifest.json").read_text())

    def test_portable_gallery_embeds_required_materials(self):
        pages = [s["id"] + ".html" for s in self.screens]
        self.assertEqual(len(pages), 12)
        with tempfile.TemporaryDirectory() as tmp:
            target = Path(tmp) / "frontier.zip"
            export(target, series="frontier")
            with ZipFile(target) as bundle:
                self.assertIsNone(bundle.testzip())
                home = bundle.read("home.html").decode()
                self.assertEqual(re.findall(r'data-page="([^"]+)"', home), pages)
                self.assertNotIn('data-filter="frontier"', home)
                self.assertCountEqual(
                    [f for f in bundle.namelist() if f.endswith(".html")],
                    ["home.html", *pages],
                )
                for path in [
                    "credits/frontier-assets.txt",
                    "credits/chakra-petch-OFL.txt",
                    "credits/three-webgpu-MIT.txt",
                    "LICENSE",
                    "README.txt",
                ]:
                    self.assertGreater(len(bundle.read(path)), 100)
                for path in pages:
                    with self.subTest(page=path):
                        html = bundle.read(path).decode()
                        self.assertNotRegex(html, r"<script[^>]*\bsrc=|/\*__FRONTIER_")
                        self.assertIn("vizlab:ready", html)
                        self.assertIn("Frontier collection", html)
                        self.assertIn('data-stills="data:image/webp;base64,', html)
                        self.assertIn("home.html?filter=frontier", html)

    def assert_media(self, name):
        file = self.media / name
        self.assertEqual(
            hashlib.sha256(file.read_bytes()).hexdigest(), self.index["files"][name]
        )
        return file

    def test_covers_atlases_and_recordings(self):
        for row in self.screens:
            key = row["id"]
            with self.subTest(screen=key):
                cover = ROOT / row["preview"]
                self.assertEqual(
                    hashlib.sha256(cover.read_bytes()).hexdigest(),
                    self.index["previewFiles"][row["preview"]],
                )
                with Image.open(cover) as photo:
                    self.assertEqual(photo.size, (1920, 1080))
                with Image.open(ROOT / f"assets/art/{key}-views.webp") as atlas:
                    self.assertEqual(atlas.size, (1284, 2700))
                    for left, right in [(0, 960), (960, 1284)]:
                        views = set()
                        for i in range(5):
                            view = (
                                atlas.crop((left, i * 540, right, (i + 1) * 540))
                                .resize((48, 32))
                                .convert("L")
                            )
                            lo, hi = view.getextrema()
                            self.assertGreater(hi - lo, 15)
                            views.add(view.tobytes())
                        self.assertEqual(len(views), 5)
                recording = self.assert_media(f"frontier/{key}-demo.webp")
                with Image.open(recording) as film:
                    self.assertEqual(film.size, (736, 414))
                    self.assertGreater(film.n_frames, 60)
                    self.assertEqual(film.info.get("loop"), 0)
                    selected = set()
                    for i in range(0, film.n_frames, 10):
                        film.seek(i)
                        selected.add(film.resize((64, 36)).tobytes())
                    self.assertGreaterEqual(len(selected), 6)

    def test_home_captures_do_not_repeat_the_first_rows(self):
        for name in ("home-preview.png", "home-mobile-preview.png"):
            with self.subTest(name=name), Image.open(self.assert_media(name)) as photo:
                for edge in (8192, 16384, 32768):
                    rows = min(photo.height - edge, 640)
                    if rows <= 0:
                        break
                    head = photo.crop((0, 0, photo.width, rows))
                    tail = photo.crop((0, edge, photo.width, edge + rows))
                    self.assertNotEqual(
                        hashlib.sha256(head.tobytes()).digest(),
                        hashlib.sha256(tail.tobytes()).digest(),
                        f"Capture wrapped at row {edge}",
                    )

    def test_contact_sheets_include_all_twelve_screens(self):
        for name, size in [
            ("overview", (1960, 1490)),
            ("portrait", (2424, 1724)),
            ("landscape", (2580, 1620)),
        ]:
            with self.subTest(sheet=name):
                with Image.open(self.assert_media(f"frontier/{name}.webp")) as sheet:
                    self.assertEqual(sheet.size, size)
