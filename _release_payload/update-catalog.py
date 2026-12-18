import importlib.util
import json
from pathlib import Path
import sys

repo = "heisen16129/mono-plugin-store"
store, downloads = (Path(sys.argv[i]).resolve() for i in (1, 2))
commit = sys.argv[3]
plan = json.loads(Path(__file__).with_name("release-plan.json").read_text(encoding="utf-8"))
spec = importlib.util.spec_from_file_location("store_catalog", store / "tooling/catalog.py")
catalog = importlib.util.module_from_spec(spec)
spec.loader.exec_module(catalog)
path = store / "catalog.json"
document = json.loads(path.read_text(encoding="utf-8"))
existing = {(item["id"], item["channel"]): item for item in document["plugins"]}
versions = {item["id"]: item["version"] for item in plan}
before = {k:v for k,v in existing.items() if k[0] not in versions}
for release in plan:
    pid, version, file, plugin = (release[key] for key in ("id", "version", "file", "plugin"))
    record = {
        "package": file,
        "downloadUrl": f"https://github.com/{repo}/releases/download/{pid}-v{version}/{file}",
        "readmeUrl": f"https://raw.githubusercontent.com/{repo}/{commit}/plugins/{plugin}/README.md",
        "category": existing.get((pid, "stable"), {}).get("category", "appearance-tools"),
        "channel": "stable",
    }
    assert (store / "plugins" / plugin / "README.md").is_file()
    item = catalog.parse_release(record, downloads)
    assert item["id"] == pid and item["version"] == version
    existing[(pid, "stable")] = item
    if existing.get((pid, "experimental"), {}).get("version") == version:
        del existing[(pid, "experimental")]
assert {k:v for k,v in existing.items() if k[0] not in versions} == before
document["plugins"] = [existing[key] for key in sorted(existing)]
path.write_text(json.dumps(document, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
