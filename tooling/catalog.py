"""Generate the installable catalog from real .mono-plugin release artifacts."""
import argparse
import hashlib
import json
import re
from pathlib import Path
from urllib.parse import unquote, urlparse
from zipfile import ZipFile

REPOSITORY = "heisen16129/mono-plugin-store"
MAX_MANIFEST = 256 * 1024

def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()

def parse_release(record, base):
    path = (base / record["package"]).resolve()
    if path.suffix != ".mono-plugin":
        raise ValueError("Expected a .mono-plugin file")
    with ZipFile(path) as archive:
        entry = archive.getinfo("manifest.json")
        if entry.file_size > MAX_MANIFEST:
            raise ValueError("Manifest too large")
        raw = archive.read(entry)
        integrity_entry = archive.getinfo("integrity.json")
        if integrity_entry.file_size > 1024 * 1024:
            raise ValueError("Integrity manifest too large")
        integrity = json.loads(archive.read(integrity_entry))
        if integrity.get("algorithm") != "sha256" or integrity["files"].get("manifest.json") != hashlib.sha256(raw).hexdigest():
            raise ValueError("Manifest does not match package integrity")
        manifest = json.loads(raw)
    plugin_id = manifest["id"]
    if not re.fullmatch(r"[a-z0-9][a-z0-9.-]{1,127}", plugin_id) or plugin_id.startswith("mono."):
        raise ValueError("Not an external plugin ID")
    version = manifest["version"]
    url = urlparse(record["downloadUrl"])
    prefix = f"/{REPOSITORY}/releases/download/{plugin_id}-v{version}/"
    if url.scheme != "https" or url.netloc != "github.com" or unquote(url.path) != prefix + path.name or url.query or url.fragment:
        raise ValueError("Release URL does not match the package ID, version and filename")
    channel = record.get("channel", "stable")
    if channel not in {"stable", "experimental"} or (channel == "stable" and (manifest.get("experimental") or "-" in version)):
        raise ValueError("Invalid release channel")
    item = {key: manifest[key] for key in ("id", "name", "version", "minHostVersion", "apiVersion", "permissions")}
    item.update({key: manifest[key] for key in ("author", "description", "iconWebp", "experimental") if key in manifest})
    item.update(category=record["category"], channel=channel, downloadUrl=record["downloadUrl"], sha256=digest(path), size=path.stat().st_size)
    if "readmeUrl" in record:
        readme = urlparse(record["readmeUrl"])
        readme_path = unquote(readme.path)
        pattern = f"/{re.escape(REPOSITORY)}/[a-f0-9]{{40}}/plugins/[a-z0-9-]+/README[.]md"
        if readme.scheme != "https" or readme.netloc != "raw.githubusercontent.com" or not re.fullmatch(pattern, readme_path) or readme.query or readme.fragment:
            raise ValueError("README URL must reference the store at a fixed commit")
        item["readmeUrl"] = record["readmeUrl"]
    return item

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("releases", type=Path)
    parser.add_argument("catalog", type=Path)
    args = parser.parse_args()
    records = json.loads(args.releases.read_text(encoding="utf-8-sig"))
    entries = [parse_release(record, args.releases.parent) for record in records]
    keys = {(entry["id"], entry["channel"]) for entry in entries}
    if len(keys) != len(entries):
        raise ValueError("Duplicate plugin and release channel")
    entries.sort(key=lambda row: (row["id"], row["channel"]))
    args.catalog.write_text(json.dumps({"schemaVersion": 1, "plugins": entries}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")

if __name__ == "__main__":
    main()
