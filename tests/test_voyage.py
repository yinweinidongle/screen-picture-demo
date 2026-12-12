"""Distribution contracts for the interactive tour and its offline gallery."""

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
from buildlib import ROOT, is_voyage, load_registry
from export_voyage import export


class VoyageTests(unittest.TestCase):
    def test_offline_gallery_links_only_to_packaged_screens(self):
        entries = [row for row in load_registry() if is_voyage(row)]
        self.assertGreater(len(entries), 0)
        pages = [row["id"] + ".html" for row in entries]
        with tempfile.TemporaryDirectory() as tmp:
            target = Path(tmp) / "voyage.zip"
            export(target)
            with ZipFile(target) as archive:
                index = archive.read("home.html").decode()
                self.assertEqual(re.findall(r'data-page="([^"]+)"', index), pages)
                self.assertNotIn('data-filter="voyage"', index)
                self.assertIn("credits/voyage-assets.txt", archive.namelist())
                self.assertIn("LICENSE", archive.namelist())
                for name in pages:
                    page = archive.read(name).decode()
                    self.assertIn("vizlab:ready", page)
                    self.assertIn('data-stills="data:image/webp;base64,', page)
                    self.assertNotRegex(page, r"<script[^>]*\bsrc=")
                    self.assertIn("Solar System Scope", page)
                    self.assertIn("Three.js", page)

    def test_five_camera_pairs_and_gallery_media(self):
        files = json.loads((ROOT / "docs/media/capture-manifest.json").read_text())[
            "files"
        ]
        for entry in filter(is_voyage, load_registry()):
            key = entry["id"]
            with self.subTest(scene=key):
                with Image.open(ROOT / entry["preview"]) as img:
                    self.assertEqual(img.size, (1920, 1080))
                with Image.open(ROOT / "assets/art" / f"{key}-views.webp") as img:
                    self.assertEqual(img.size, (960 + 324, 540 * 5))
                path = f"voyage/{key}-demo.gif"
                source = ROOT / "docs/media" / path
                self.assertEqual(
                    hashlib.sha256(source.read_bytes()).hexdigest(), files[path]
                )
                with Image.open(source) as gif:
                    self.assertTrue(gif.is_animated)
                    self.assertEqual(gif.info.get("loop"), 0)
