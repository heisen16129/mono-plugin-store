import hashlib
import json
from pathlib import Path
import sys

payload = Path(__file__).resolve().parent
path = Path(sys.argv[1]) / "catalog.json"
document = json.loads(path.read_text(encoding="utf-8"))
entries = {(row["id"], row.get("channel", "stable")): row for row in document["plugins"]}
for item in json.loads((payload / "release-plan.json").read_text(encoding="utf-8")):
    plugin, version, file = (item[key] for key in ("id", "version", "file"))
    digest = hashlib.sha256((payload / file).read_bytes()).hexdigest()
    preview = entries.get((plugin, "experimental"))
    stable = entries.get((plugin, "stable"))
    if preview is None or preview["version"] != version:
        assert stable is not None and stable["version"] == version and stable["sha256"] == digest, plugin
        continue
    assert preview["sha256"] == digest and not preview.get("experimental"), plugin
    assert preview["downloadUrl"].endswith(f"/{plugin}-v{version}/{file}"), plugin
    entries[(plugin, "stable")] = {**preview, "channel": "stable"}
    del entries[(plugin, "experimental")]
document["plugins"] = [entries[key] for key in sorted(entries)]
path.write_text(json.dumps(document, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
