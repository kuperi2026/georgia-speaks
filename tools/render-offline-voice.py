"""Render the Georgian and Russian pilot tracks locally with eSpeak NG + FFmpeg."""
from pathlib import Path
import json
import os
import subprocess
from tempfile import TemporaryDirectory

root = Path(__file__).resolve().parents[1]
preview = root / "preview"
espeak = os.environ.get("ESPEAK", "espeak-ng")
espeak_data = os.environ.get("ESPEAK_DATA_PARENT")
flags = [f"--path={espeak_data}"] if espeak_data else []
languages = ("en", "ka", "ru")
data = []

with TemporaryDirectory() as temp:
    wave = Path(temp) / "voice.wav"
    for row in (preview / "stops.tsv").read_text(encoding="utf-8").splitlines():
        id, lat, lon, radius, km, en, ka, ru, title, *script = row.split("\t")
        story = dict(zip(languages, script, strict=True))
        assert all(story.values()), id
        audio = {"en": f"audio/{id}.mp3", "ka": f"audio/ka/{id}.mp3", "ru": f"audio/ru/{id}.mp3"}
        assert (preview / audio["en"]).stat().st_size > 0
        for lang, speed in (("ka", "139"), ("ru", "145")):
            dst = preview / audio[lang]
            dst.parent.mkdir(parents=True, exist_ok=True)
            subprocess.run([espeak, *flags, "-v", lang, "-s", speed, "-p", "47", "-w", str(wave), "--stdin"],
                           input=story[lang], text=True, encoding="utf-8", check=True)
            subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", str(wave),
                            "-af", "loudnorm=I=-18:TP=-1.5:LRA=7", "-ac", "1", "-ar", "22050",
                            "-codec:a", "libmp3lame", "-b:a", "32k", str(dst)], check=True)
        data.append({"id":id,"lat":float(lat),"lon":float(lon),"radius":int(radius),"km":int(km),
                     "name":dict(zip(languages,(en,ka,ru),strict=True)),"title":title,"story":story,
                     "audio":audio["en"],"recordings":audio})

(preview / "stops.js").write_text("window.STOPS = "+json.dumps(data,ensure_ascii=False,separators=(",",":"))+";\n",encoding="utf-8")
print(f"{len(data)} stops, {len(data)*len(languages)} bundled tracks")
