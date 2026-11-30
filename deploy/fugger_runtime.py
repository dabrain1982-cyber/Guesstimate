"""Managed loopback helper for the single Guesstimate offline workspace."""
import json
import os
from pathlib import Path
import shutil
import socket
import subprocess
import time
from urllib.request import Request,ProxyHandler,build_opener

ROOT=Path(__file__).resolve().parents[1]
OPENER=build_opener(ProxyHandler({}))

class FuggerRuntime:
    def __init__(self,app,port):
        from deploy.offline_runtime import secret_file
        self.app=app;self.directory=ROOT/'runtime/fugger';self.process=None;self.log=None
        path=secret_file(self.directory/'gateway.secret');self.secret=path.read_text(encoding='utf-8').strip()
        self.url='http://127.0.0.1:8797';self.origins=f'http://127.0.0.1:{port},http://localhost:{port}'
        app.config.update(FUGGER_SECRET_FILE=str(path),FUGGER_SERVICE_URL=self.url,FUGGER_WEBSOCKET_URL='ws://127.0.0.1:8797/stream')
    def api(self,path,data=None):
        req=Request(self.url+path,data=json.dumps(data).encode() if data is not None else None,headers={'Authorization':'Bearer '+self.secret,'Content-Type':'application/json'})
        with OPENER.open(req,timeout=35) as response:return json.load(response)
    def health(self):
        try:
            result=self.api('/health')
            return result if result.get('ok') and result.get('game')=='fugger-ii' and Path(result.get('workspace','')).resolve()==ROOT else None
        except (OSError,ValueError):return None
    def start(self):
        current=self.health()
        if not current:
            with socket.socket() as probe:
                probe.settimeout(.4)
                if probe.connect_ex(('127.0.0.1',8797))==0:raise RuntimeError('Port8797 wird von einer anderen Spielumgebung verwendet.')
            node=shutil.which('node')
            if not node:raise RuntimeError('Node.js wurde nicht gefunden.')
            if not (self.directory/'fugger2.jsdos').is_file():raise RuntimeError('Die private Fugger-Spielkopie fehlt.')
            self.log=(self.directory/'emulator.log').open('ab')
            env={**os.environ,'FUGGER_RUNTIME':str(self.directory),'FUGGER_ORIGINS':self.origins,'FUGGER_PORT':'8797'}
            self.process=subprocess.Popen([node,str(ROOT/'fugger-service/server.mjs')],cwd=ROOT/'fugger-service',env=env,stdout=self.log,stderr=subprocess.STDOUT,creationflags=subprocess.CREATE_NO_WINDOW if os.name=='nt' else 0)
            deadline=time.monotonic()+12
            while not (current:=self.health()):
                if self.process.poll() is not None or time.monotonic()>deadline:raise RuntimeError('Die Fugger-Spielumgebung konnte nicht starten. Siehe runtime/fugger/emulator.log.')
                time.sleep(.15)
        running={room['id'] for room in current['rooms']}
        with self.app.app_context():
            db=self.app.get_db()
            db.execute("UPDATE fugger_rooms SET status='waiting',revision=revision+1 WHERE status='countdown'")
            for room in db.execute("SELECT * FROM fugger_rooms WHERE status IN ('playing','paused')").fetchall():
                if room['id'] in running:continue
                if (self.directory/'rooms'/str(room['id'])/'room.sav').is_file():
                    members=[{'uid':m['user_id'],'seat':m['seat'],'active':m['status']=='active'} for m in db.execute('SELECT * FROM fugger_members WHERE room_id=? ORDER BY seat',(room['id'],))]
                    self.api(f"/rooms/{room['id']}/start",{'host':room['host_user_id'],'members':members})
                    db.execute("UPDATE fugger_rooms SET status='paused',revision=revision+1 WHERE id=?",(room['id'],))
                else:db.execute("UPDATE fugger_rooms SET status='waiting',started_at=NULL,revision=revision+1 WHERE id=?",(room['id'],))
            db.commit()
    def close(self):
        try:self.api('/shutdown',{})
        except OSError:pass
        deadline=time.monotonic()+45
        while self.health() and time.monotonic()<deadline:time.sleep(.15)
        if self.process:
            try:self.process.wait(timeout=5)
            except subprocess.TimeoutExpired:raise RuntimeError('Fugger beendet die Sicherung noch.')
        if self.log:self.log.close()
