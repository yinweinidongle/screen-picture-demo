"""Atlas distribution, camera fallbacks and linked README recordings."""

from hashlib import sha256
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


class AtlasTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        entries = load_registry()
        cls.maps = [item["id"] for item in entries if collection(item) == "atlas"]
        cls.cards = (
            cls.maps
            + ["earth-link", "inspection"]
            + [item["id"] for item in entries if collection(item) == "atelier"]
        )
        cls.media = ROOT / "docs/media"
        cls.manifest = json.loads((cls.media / "capture-manifest.json").read_text())

    def verified(self, name, table="files"):
        path = (ROOT if table == "previewFiles" else self.media) / name
        self.assertEqual(
            sha256(path.read_bytes()).hexdigest(), self.manifest[table][name]
        )
        return path

    def test_archive_is_self_contained_and_credited(self):
        self.assertEqual(self.maps, ["manhattan", "rainier"])
        with TemporaryDirectory() as tmp:
            dest = Path(tmp) / "atlas.zip"
            export(dest, series="atlas")
            with ZipFile(dest) as archive:
                self.assertIsNone(archive.testzip())
                pages = [name + ".html" for name in self.maps]
                home = archive.read("home.html").decode()
                self.assertEqual(re.findall(r'data-page="([^"]+)"', home), pages)
                for credit in ["atlas-assets", "three-webgpu-MIT", "chakra-petch-OFL"]:
                    self.assertGreater(len(archive.read(f"credits/{credit}.txt")), 100)
                for name in pages:
                    with self.subTest(page=name):
                        html = archive.read(name).decode()
                        self.assertNotRegex(html, r"<script[^>]*\bsrc=|/\*__\w+__\*/")
                        self.assertIn('data-stills="data:image/webp;base64,', html)
                        self.assertIn("home.html?filter=atlas", html)
                        self.assertIn("NYC Open Data", html)
                        self.assertIn("USGS", html)

    def test_both_readmes_link_animated_cards_with_still_alternatives(self):
        self.assertEqual(len(self.cards), 10)
        for source, media, previews in [
            ("README.md", "docs/media/", "assets/previews/"),
            ("docs/README.en.md", "media/", "../assets/previews/"),
        ]:
            readme = (ROOT / source).read_text().split("<details", 1)[0]
            for name in self.cards:
                with self.subTest(readme=source, name=name):
                    links = re.findall(
                        r'<a href="[^"]+/'
                        + re.escape(name)
                        + r'\.html"><picture>(.*?)</picture></a>',
                        readme,
                        re.S,
                    )
                    self.assertEqual(len(links), 1)
                    self.assertIn(f'<img src="{media}gallery/{name}.webp"', links[0])
                    self.assertIn("prefers-reduced-motion: reduce", links[0])
                    self.assertIn(f'srcset="{previews}{name}.webp"', links[0])

    def test_cards_and_recordings_animate_in_the_scene_area(self):
        for name in self.cards:
            with self.subTest(name=name):
                with Image.open(self.verified(f"gallery/{name}.webp")) as card:
                    self.assertEqual(card.size, (464, 316))
                    self.assertEqual(card.info["loop"], 0)
                    self.assertGreaterEqual(card.n_frames, 30)
                    scenes = set()
                    for i in range(card.n_frames):
                        card.seek(i)
                        scene = card.crop((0, 0, 464, 261))
                        scenes.add(scene.resize((48, 27)).tobytes())
                    self.assertGreaterEqual(len(scenes), 8)
        for name in self.maps:
            with self.subTest(name=name):
                with Image.open(self.verified(f"atlas/{name}-demo.webp")) as clip:
                    self.assertEqual(clip.size, (736, 414))
                    self.assertEqual(clip.info["loop"], 0)
                    self.assertGreater(clip.n_frames, 60)
                    clip.seek(clip.n_frames - 1)
                    clip.load()

    def test_five_distinct_views_in_landscape_and_portrait(self):
        for name in self.maps:
            with self.subTest(name=name):
                preview = self.verified(f"assets/previews/{name}.webp", "previewFiles")
                with Image.open(preview) as poster:
                    self.assertEqual(poster.size, (1920, 1080))
                with Image.open(ROOT / f"assets/art/{name}-views.webp") as views:
                    self.assertEqual(views.size, (1284, 2700))
                    for a, b in ((0, 960), (960, 1284)):
                        frames = set()
                        for y in range(0, 2700, 540):
                            patch = (
                                views.crop((a, y, b, y + 540))
                                .resize((40, 30))
                                .convert("L")
                            )
                            low, high = patch.getextrema()
                            self.assertGreater(high - low, 24)
                            frames.add(patch.tobytes())
                        self.assertEqual(len(frames), 5)
        for name, shape in [
            ("overview", (1310, 380)),
            ("portrait", (816, 868)),
            ("landscape", (1724, 414)),
        ]:
            with Image.open(self.verified(f"atlas/{name}.webp")) as sheet:
                self.assertEqual(sheet.size, shape)
