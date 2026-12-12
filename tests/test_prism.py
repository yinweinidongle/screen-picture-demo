"""Prism screenshots, dashboard licensing and portable gallery contracts."""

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
from buildlib import ROOT, is_prism, load_registry
from export_voyage import export


class PrismTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.entries = [e for e in load_registry() if is_prism(e)]
        cls.media = ROOT / "docs/media"
        cls.captures = json.loads((cls.media / "capture-manifest.json").read_text())

    def test_standalone_package_keeps_navigation_and_credits_local(self):
        pages = [row["id"] + ".html" for row in self.entries]
        self.assertEqual(len(pages), 12)
        with tempfile.TemporaryDirectory() as tmp:
            target = Path(tmp) / "prism.zip"
            export(target, series="prism")
            with ZipFile(target) as archive:
                self.assertIsNone(archive.testzip())
                index = archive.read("home.html").decode()
                self.assertEqual(re.findall(r'data-page="([^"]+)"', index), pages)
                self.assertNotIn('data-filter="prism"', index)
                self.assertEqual(
                    sorted(n for n in archive.namelist() if n.endswith(".html")),
                    sorted(["home.html", *pages]),
                )
                for name in [
                    "credits/prism-assets.txt",
                    "credits/prism-prompts.txt",
                    "credits/hydro-works-assets.txt",
                    "credits/chakra-petch-OFL.txt",
                    "credits/three-webgpu-MIT.txt",
                    "README.txt",
                    "LICENSE",
                ]:
                    self.assertGreater(len(archive.read(name)), 100)
                for name in pages:
                    with self.subTest(page=name):
                        page = archive.read(name).decode()
                        self.assertIn("vizlab:ready", page)
                        self.assertIn('data-stills="data:image/webp;base64,', page)
                        self.assertNotRegex(page, r"<script[^>]*\bsrc=")
                        self.assertNotIn("/*__PRISM_", page)
                        self.assertIn("Prism collection", page)
                        self.assertIn("Three.js", page)

    def test_each_card_has_a_real_cover_five_view_pairs_and_a_looping_recording(self):
        for entry in self.entries:
            key = entry["id"]
            with self.subTest(scene=key):
                preview = ROOT / entry["preview"]
                self.assertEqual(
                    hashlib.sha256(preview.read_bytes()).hexdigest(),
                    self.captures["previewFiles"][entry["preview"]],
                )
                with Image.open(preview) as cover:
                    self.assertEqual(cover.size, (1920, 1080))
                with Image.open(ROOT / f"assets/art/{key}-views.webp") as atlas:
                    self.assertEqual(atlas.size, (960 + 324, 540 * 5))
                    for x1, x2 in [(0, 960), (960, 1284)]:
                        views = set()
                        for row in range(5):
                            thumbnail = (
                                atlas.crop((x1, 540 * row, x2, 540 * (row + 1)))
                                .resize((48, 32))
                                .convert("L")
                            )
                            lo, hi = thumbnail.getextrema()
                            self.assertGreater(hi - lo, 10)
                            views.add(thumbnail.tobytes())
                        self.assertEqual(len(views), 5)
                path = f"prism/{key}-demo.gif"
                gif = self.media / path
                self.assertEqual(
                    hashlib.sha256(gif.read_bytes()).hexdigest(),
                    self.captures["files"][path],
                )
                with Image.open(gif) as recording:
                    self.assertEqual(recording.size, (736, 414))
                    self.assertGreater(recording.n_frames, 60)
                    self.assertEqual(recording.info.get("loop"), 0)

    def test_overviews_show_the_desktop_and_phone_controls(self):
        for name, size in [
            ("overview", (1960, 1490)),
            ("portrait", (2424, 1724)),
            ("landscape", (2580, 1620)),
        ]:
            path = f"prism/{name}.webp"
            file = self.media / path
            self.assertEqual(
                hashlib.sha256(file.read_bytes()).hexdigest(),
                self.captures["files"][path],
            )
            with Image.open(file) as image:
                self.assertEqual(image.size, size)
