"""Package the checked, public data snapshot so the first launch works offline."""
from base64 import b64encode
from hashlib import sha256
import json
from pathlib import Path
import sys

target = Path(sys.argv[1])
feed = Path(__file__).resolve().parents[1] / "feed"
snapshot = json.loads((feed / "guide.json").read_text(encoding="utf-8"))
snapshot["images"] = {}
for digest in snapshot["photos"]:
    data = (feed / f"{digest}.jpg").read_bytes()
    if sha256(data).hexdigest() != digest or not data.startswith(b"\xff\xd8"):
        raise ValueError(f"Invalid image asset: {digest}")
    snapshot["images"][digest] = b64encode(data).decode("ascii")
(target / "bundled-guide.js").write_text("window.BUNDLED_GUIDE="+json.dumps(snapshot,ensure_ascii=True)+";\n",encoding="utf-8")
index = target / "index.html"
html = index.read_text(encoding="utf-8")
index.write_text(html.replace('<script src="sync.js">','<script src="bundled-guide.js"></script><script src="sync.js">',1),encoding="utf-8")
