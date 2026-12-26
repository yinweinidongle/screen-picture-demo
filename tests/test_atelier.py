"""Atelier release assets stay in sync with the registry and the offline pack."""

import hashlib
import json
from pathlib import Path
import re
import sys
from tempfile import TemporaryDirectory
import unittest
from zipfile import ZipFile

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from buildlib import ROOT, collection, load_registry
from export_voyage import export


class AtelierTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.entries = [e for e in load_registry() if collection(e) == "atelier"]
        cls.media = ROOT / "docs/media"
        cls.inventory = json.loads((cls.media / "capture-manifest.json").read_text())

    def test_home_and_credits_are_in_the_offline_download(self):
        pages = [entry["id"] + ".html" for entry in self.entries]
        self.assertEqual(len(pages), 6)
        with TemporaryDirectory() as tmp:
            target = Path(tmp) / "atelier.zip"
            export(target, series="atelier")
            with ZipFile(target) as z:
                self.assertIsNone(z.testzip())
                home = z.read("home.html").decode()
                self.assertEqual(re.findall(r'data-page="([^"]+)"', home), pages)
                for credit in (
                    "atelier-assets",
                    "barlow-condensed-OFL",
                    "chakra-petch-OFL",
                    "three-webgpu-MIT",
                ):
                    self.assertGreater(len(z.read(f"credits/{credit}.txt")), 100)
                for name in pages:
                    with self.subTest(name=name):
                        text = z.read(name).decode()
                        self.assertNotRegex(text, r"<script[^>]*\bsrc=|/\*__\w+__\*/")
                        self.assertIn('data-stills="data:image/webp;base64,', text)
                        self.assertIn("home.html?filter=atelier", text)
                        self.assertIn("Atelier", text)

    def test_captures_are_complete(self):
        def verify(path, table="files"):
            src = (ROOT if table == "previewFiles" else self.media) / path
            self.assertEqual(
                hashlib.sha256(src.read_bytes()).hexdigest(),
                self.inventory[table][path],
            )
            return src

        for entry in self.entries:
            key = entry["id"]
            with self.subTest(key=key):
                with Image.open(verify(entry["preview"], "previewFiles")) as image:
                    self.assertEqual(image.size, (1920, 1080))
                with Image.open(ROOT / f"assets/art/{key}-views.webp") as atlas:
                    self.assertEqual(atlas.size, (1284, 2700))
                    for a, b in ((0, 960), (960, 1284)):
                        views = set()
                        for y in range(0, 2700, 540):
                            patch = atlas.crop((a, y, b, y + 540)).resize((42, 32))
                            lo, hi = patch.convert("L").getextrema()
                            self.assertGreater(hi - lo, 15)
                            views.add(patch.tobytes())
                        self.assertEqual(len(views), 5)
                with Image.open(verify(f"atelier/{key}-demo.webp")) as movie:
                    self.assertEqual(movie.size, (736, 414))
                    self.assertGreater(movie.n_frames, 60)
                    self.assertEqual(movie.info["loop"], 0)
                    frames = set()
                    for i in range(0, movie.n_frames, 10):
                        movie.seek(i)
                        frames.add(movie.resize((36, 24)).tobytes())
                    self.assertGreaterEqual(len(frames), 6)

        for name, size in (
            ("overview", (1960, 750)),
            ("portrait", (2424, 868)),
            ("landscape", (2580, 816)),
        ):
            with Image.open(verify(f"atelier/{name}.webp")) as sheet:
                self.assertEqual(sheet.size, size)
