"""Reconcile only Fugger rooms after a future Linux helper restart."""
import json,os,sqlite3,time
from pathlib import Path
from urllib.request import Request,ProxyHandler,build_opener
ROOT=Path(__file__).resolve().parents[1]
runtime=Path(os.environ.get('FUGGER_RUNTIME',str(ROOT/'runtime/fugger')))
database=Path(os.environ.get('QUIZ_DATABASE',str(ROOT/'runtime/quiz.sqlite3')))
secret=(runtime/'gateway.secret').read_text(encoding='utf-8').strip()
opener=build_opener(ProxyHandler({}))
def api(path,data=None):
    req=Request('http://127.0.0.1:8797'+path,data=json.dumps(data).encode() if data is not None else None,headers={'Authorization':'Bearer '+secret,'Content-Type':'application/json'})
    with opener.open(req,timeout=30) as result:return json.load(result)
for attempt in range(60):
    db=None
    try:
        health=api('/health')
        if health.get('game')!='fugger-ii' or Path(health['workspace']).resolve()!=ROOT:raise RuntimeError('Wrong Fugger workspace')
        db=sqlite3.connect(f'file:{database}?mode=rw',uri=True);db.row_factory=sqlite3.Row
        rooms=db.execute("SELECT * FROM fugger_rooms WHERE status IN ('playing','paused')").fetchall()
        break
    except (OSError,sqlite3.OperationalError):
        if db is not None:db.close()
        if attempt==59:raise
        time.sleep(1)
db.execute("UPDATE fugger_rooms SET status='waiting',revision=revision+1 WHERE status='countdown'")
running={r['id'] for r in health['rooms']}
for room in rooms:
    if room['id'] in running:continue
    if (runtime/'rooms'/str(room['id'])/'room.sav').is_file():
        members=[{'uid':m['user_id'],'seat':m['seat'],'active':m['status']=='active'} for m in db.execute('SELECT * FROM fugger_members WHERE room_id=? ORDER BY seat',(room['id'],))]
        api(f"/rooms/{room['id']}/start",{'host':room['host_user_id'],'members':members})
        db.execute("UPDATE fugger_rooms SET status='paused',revision=revision+1 WHERE id=?",(room['id'],))
    else:db.execute("UPDATE fugger_rooms SET status='waiting',started_at=NULL,revision=revision+1 WHERE id=?",(room['id'],))
db.commit();db.close()
