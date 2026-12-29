import subprocess,sys,json
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
root=Path(__file__).resolve().parent
script=Path.home()/'.codex/plugins/cache/openai-curated-remote/audiogen/1.0.25/skills/generate-audio/scripts/save_track.py'
data=(root.parent/'tooling'/sys.argv[1]).read_bytes()
def receive(item):
    key,link=item
    dest=root/(key+('.wav' if link['mimeType']=='audio/wav' else '.dat'))
    if not dest.exists():
        p=subprocess.run([sys.executable,'-I',str(script)],input=json.dumps(link).encode(),cwd=root,capture_output=True)
        if p.returncode: print(key,'save failed');return
        (root/link['name']).rename(dest)
    assert dest.stat().st_size==link['size']
    print(dest.name,dest.stat().st_size)
with ThreadPoolExecutor(4) as pool:list(pool.map(receive,json.loads(data)))
