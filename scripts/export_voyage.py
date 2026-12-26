"""Export a single gallery with self-contained screens and local credits."""

import argparse

from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from buildlib import Builder, ROOT, SERIES, collection, load_registry


def export(output, standalone=None, *, series="voyage"):
    entries = [e for e in load_registry() if collection(e) == series]
    if not entries:
        raise ValueError(f"No {series} screens were registered")
    output = Path(output)
    output.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=output.parent) as folder:
        src = Path(folder)
        builder = Builder(src, "standalone")
        if standalone is None:
            for entry in entries:
                builder.screen(entry)
        builder.home(entries)
        files = {"home.html": src / "home.html", "LICENSE": ROOT / "LICENSE"}
        for entry in entries:
            name = entry["id"] + ".html"
            files[name] = (standalone or src) / name
        credits = [
            f"{series}-assets.txt",
            "chakra-petch-OFL.txt",
            "three-webgpu-MIT.txt",
        ]
        if series == "atelier":
            credits.append("barlow-condensed-OFL.txt")
        elif series == "prism":
            credits += ["prism-prompts.txt", "hydro-works-assets.txt"]
        elif series == "voyage":
            credits.append("falcon-flight-assets.txt")
        for name in credits:
            files["credits/" + name] = ROOT / "docs/licensing" / name
        files["README.txt"] = ROOT / f"docs/screens/{series}-offline.txt"
        archive = src / f"{series}.zip"
        with ZipFile(archive, "w") as stream:
            for name, path in files.items():
                info = ZipInfo(name, (2026, 1, 1, 0, 0, 0))
                info.compress_type = ZIP_DEFLATED
                info.external_attr = 0o644 << 16
                stream.writestr(info, path.read_bytes())
        archive.replace(output)
    print(f"Exported {len(entries)} offline screens and Home to {output}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--series", choices=tuple(SERIES), default="voyage")
    series = parser.parse_args().series
    export(ROOT / f"dist/{series}-offline.zip", series=series)
