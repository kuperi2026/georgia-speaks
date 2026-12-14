"""Export the offline, account-free version of the design preview on desktop."""
from base64 import b64encode
import json
from pathlib import Path
import re
import sys

root = Path(__file__).resolve().parents[1]
preview = root / "preview"
output = Path(sys.argv[1])
html = (preview / "index.html").read_text(encoding="utf-8")
css = (preview / "guide.css").read_text(encoding="utf-8")
html = html.replace('<link rel="stylesheet" href="guide.css">', '<style>'+css+'</style>')
photos = {p.stem:"data:image/jpeg;base64,"+b64encode(p.read_bytes()).decode() for p in (preview/"photos").glob("*.jpg")}
feed = json.loads((root/"feed"/"guide.json").read_text(encoding="utf-8"))
feed["images"]={key:b64encode((root/"feed"/(key+".jpg")).read_bytes()).decode() for key in feed["photos"]}
inline = '<script>window.PHOTOS='+json.dumps(photos)+';window.snapshot='+json.dumps(feed).replace("<",r"\u003c")+';window.TourAndroid={guideData:()=>JSON.stringify(window.snapshot)};</script>'
html = html.replace('<script src="stops.js"></script>',inline+'<script src="stops.js"></script>',1)
def inline_js(match):
    code=(preview/match[1]).read_text(encoding="utf-8")
    return "<script>"+re.sub("</script",r"<\\/script",code,flags=re.I)+"</script>"
html=re.sub(r'<script src="([a-z.-]+)"></script>',inline_js,html)
output.write_text(html,encoding="utf-8")
