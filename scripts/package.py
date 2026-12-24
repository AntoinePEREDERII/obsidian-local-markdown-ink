"""Build two local test archives from an already compiled plugin."""
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

root = Path(__file__).resolve().parents[1]
manifest = json.loads((root / "manifest.json").read_text())
version = manifest["version"]
folder = manifest["id"]
if folder != "local-markdown-ink" or version != json.loads((root / "package.json").read_text())["version"]:
    raise ValueError("Check plugin ID and version")
output = root / "dist"
output.mkdir(exist_ok=True)
for kind in ("Ink", "Plugin"):
    archive = output / f"{kind}-{version}.zip"
    files = {}
    prefix = folder
    if kind == "Ink":
        files["observatoire.md"] = root / "fixtures/observatoire.md"
        prefix = f".obsidian/plugins/{folder}"
    for name in ("manifest.json", "main.js", "styles.css"):
        files[f"{prefix}/{name}"] = root / name
    with ZipFile(archive, "w", ZIP_DEFLATED) as bundle:
        for path, source in files.items():
            bundle.write(source, path)
    with ZipFile(archive) as bundle:
        if bundle.testzip() or sorted(bundle.namelist()) != sorted(files):
            raise ValueError("Invalid archive")
        for path, source in files.items():
            if bundle.read(path) != source.read_bytes():
                raise ValueError(path)
    print(archive)
