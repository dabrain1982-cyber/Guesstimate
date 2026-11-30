"""Reconnect persisted Traders rooms when the single Linux emulator service starts."""
import json
import os
from pathlib import Path
import sqlite3
import time
from urllib.request import Request,urlopen

ROOT=Path(__file__).resolve().parents[1]
runtime=Path(os.environ.get('TRADERS_RUNTIME',str(ROOT/'runtime/traders')))
secret=(runtime/'gateway.secret').read_text(encoding='utf-8').strip()

def api(path,data=None):
    request=Request('http://127.0.0.1:8792'+path,
        data=json.dumps(data).encode() if data is not None else None,
        headers={'Authorization':'Bearer '+secret,'Content-Type':'application/json'})
    with urlopen(request,timeout=8) as result:return json.load(result)

for attempt in range(60):
    try:
        api('/health');break
    except OSError:
        if attempt==59:raise
        time.sleep(.25)

database=Path(os.environ.get('QUIZ_DATABASE',str(ROOT/'runtime/quiz.sqlite3')))
with sqlite3.connect(database.resolve().as_uri()+'?mode=ro',uri=True) as db:
    tables={r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
    recovered=0
    if 'pc_game_rooms' in tables:
        for room_id, in db.execute("SELECT id FROM pc_game_rooms WHERE status IN ('playing','paused')"):
            members=list(db.execute('SELECT seat,status FROM pc_game_members WHERE room_id=? ORDER BY seat',(room_id,)))
            if not members:continue
            api(f'/rooms/{room_id}/start',{'seats':[row[0] for row in members]})
            for seat,status in members:
                if status=='away':api(f'/rooms/{room_id}/release',{'seat':seat})
            recovered+=1
print(f'Traders ready; {recovered} persisted room(s) recovered. Account database read only.')
