"""Build only the Voyage gallery, with self-contained screens and local credits."""

from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from buildlib import Builder, ROOT, is_voyage, load_registry


def export(output, standalone=None):
    entries = [e for e in load_registry() if is_voyage(e)]
    if not entries:
        raise ValueError("No Voyage screens were registered")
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
        for name in [
            "voyage-assets.txt",
            "chakra-petch-OFL.txt",
            "three-webgpu-MIT.txt",
            "falcon-flight-assets.txt",
        ]:
            files["credits/" + name] = ROOT / "docs/licensing" / name
        files["README.txt"] = ROOT / "docs/screens/voyage-offline.txt"
        archive = src / "voyage.zip"
        with ZipFile(archive, "w") as stream:
            for name, path in files.items():
                info = ZipInfo(name, (2026, 1, 1, 0, 0, 0))
                info.compress_type = ZIP_DEFLATED
                info.external_attr = 0o644 << 16
                stream.writestr(info, path.read_bytes())
        archive.replace(output)
    print(f"Exported {len(entries)} offline screens and Home to {output}")


if __name__ == "__main__":
    export(ROOT / "dist/voyage-offline.zip")
