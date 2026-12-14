from pathlib import Path
import json, subprocess, tempfile
p=Path('preview')
data=[]
for line in (p/'stops.tsv').read_text().splitlines():
    id,lat,lon,rad,km,*rest=line.split('\t')
    naz=dict(zip(('en','ka','ru'),rest[:3]))
    track=f'audio/{id}.mp3'
    data.append(dict(id=id,lat=float(lat),lon=float(lon),radius=int(rad),km=int(km),name=naz,title=rest[3],story=dict(zip(('en','ka','ru'),rest[4:])),audio=track))
    with tempfile.NamedTemporaryFile('w') as f:
        adjusted=rest[4].replace('Mtskheta','Mts-khe-ta').replace('Mtkvari','Mut-kvah-ree').replace('Svetitskhoveli','Sve-tits-kho-veh-lee').replace('Jvari','Jva-ree')
        f.write(adjusted);f.flush()
        subprocess.run(['ffmpeg','-v','error','-y','-f','lavfi','-i',f'flite=textfile={f.name}:voice=slt','-af','loudnorm=I=-18:TP=-1.5:LRA=7','-codec:a','libmp3lame','-b:a','48k',str(p/track)],check=True)
(p/'stops.js').write_text('window.STOPS = '+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n')
