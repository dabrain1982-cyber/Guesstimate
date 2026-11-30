"""Runtime of the single offline Guesstimate workspace, including Traders."""
from __future__ import annotations
import hmac
import json
import os
from pathlib import Path
import secrets
import shutil
import socket
import subprocess
from threading import Event,Thread,Timer
import time
from urllib.request import ProxyHandler,Request,build_opener

ROOT=Path(__file__).resolve().parents[1]
OPENER=build_opener(ProxyHandler({}))

def secret_file(path):
    path.parent.mkdir(parents=True,exist_ok=True)
    try:
        with path.open('x',encoding='utf-8') as handle:handle.write(secrets.token_urlsafe(48))
    except FileExistsError:pass
    return path

class TradersRuntime:
    def __init__(self,app,port):
        self.app=app;self.directory=ROOT/'runtime/traders';self.process=None;self.log=None
        self.secret=secret_file(self.directory/'gateway.secret').read_text(encoding='utf-8').strip()
        self.url='http://127.0.0.1:8792'
        app.config.update(TRADERS_SECRET_FILE=str(self.directory/'gateway.secret'),
            TRADERS_SERVICE_URL=self.url,TRADERS_WEBSOCKET_URL='ws://127.0.0.1:8792/stream')
        self.origins=f'http://127.0.0.1:{port},http://localhost:{port}'

    def api(self,path,data=None):
        request=Request(self.url+path,data=json.dumps(data).encode() if data is not None else None,
            headers={'Authorization':'Bearer '+self.secret,'Content-Type':'application/json'})
        with OPENER.open(request,timeout=8) as response:return json.load(response)

    def health(self):
        try:
            result=self.api('/health')
            return result if result.get('ok') and Path(result.get('workspace','')).resolve()==ROOT else None
        except (OSError,ValueError):return None

    def start(self):
        current=self.health()
        if not current:
            with socket.socket() as probe:
                probe.settimeout(.4)
                if probe.connect_ex(('127.0.0.1',8792))==0:
                    raise RuntimeError('Eine andere Traders-Spielumgebung belegt Port 8792. Es wurde keine zweite gestartet.')
            node=shutil.which('node')
            if not node:raise RuntimeError('Node.js wurde nicht gefunden.')
            self.log=(self.directory/'emulator.log').open('ab')
            env={**os.environ,'TRADERS_RUNTIME':str(self.directory),'TRADERS_ORIGINS':self.origins}
            self.process=subprocess.Popen([node,str(ROOT/'traders-service/server.mjs')],cwd=ROOT/'traders-service',
                env=env,stdout=self.log,stderr=subprocess.STDOUT,
                creationflags=subprocess.CREATE_NO_WINDOW if os.name=='nt' else 0)
            deadline=time.monotonic()+10
            while not (current:=self.health()):
                if self.process.poll() is not None or time.monotonic()>deadline:
                    raise RuntimeError('Traders konnte nicht starten. Hinweise: '+str(self.directory/'emulator.log'))
                time.sleep(.15)
        running={room['id'] for room in current['rooms']}
        with self.app.app_context():
            db=self.app.get_db()
            db.execute("UPDATE pc_game_rooms SET status='waiting',revision=revision+1 WHERE status='countdown'")
            for room in db.execute("SELECT id FROM pc_game_rooms WHERE status IN ('playing','paused')").fetchall():
                room_id=room['id']
                if room_id in running:continue
                if (self.directory/'rooms'/str(room_id)/'room.sav').is_file():
                    members=db.execute('SELECT seat,status FROM pc_game_members WHERE room_id=? ORDER BY seat',(room_id,)).fetchall()
                    self.api(f'/rooms/{room_id}/start',{'seats':[m['seat'] for m in members]})
                    for member in members:
                        if member['status']=='away':self.api(f'/rooms/{room_id}/release',{'seat':member['seat']})
                    db.execute("UPDATE pc_game_rooms SET status='paused',revision=revision+1 WHERE id=?",(room_id,))
                else:db.execute("UPDATE pc_game_rooms SET status='waiting',started_at=NULL,revision=revision+1 WHERE id=?",(room_id,))
            db.commit()

    def close(self):
        try:self.api('/shutdown',{})
        except OSError:pass
        deadline=time.monotonic()+25
        while self.health() and time.monotonic()<deadline:time.sleep(.15)
        if self.process:
            try:self.process.wait(timeout=5)
            except subprocess.TimeoutExpired:raise RuntimeError('Traders beendet die Sicherung noch.')
        if self.log:self.log.close()

def serve_offline(app,port):
    from flask import abort,request
    from waitress import create_server
    stopped=Event()
    controller=secret_file(Path(os.environ.get('QUIZ_OFFLINE_CONTROL_FILE',str(ROOT/'runtime/offline-launcher/control.secret'))))
    runtime=TradersRuntime(app,port)
    runtime.start()
    from deploy.fugger_runtime import FuggerRuntime
    fugger=FuggerRuntime(app,port)
    try:fugger.start()
    except Exception:
        runtime.close()
        raise
    @app.get('/_offline/status')
    def offline_status():
        return {'version':app.config['OFFLINE_VERSION'],'workspace':str(ROOT),'pid':os.getpid(),
            'source_signature':os.environ.get('QUIZ_OFFLINE_SOURCE_SIGNATURE','direct-start'),
            'database':app.config['DATABASE'],'cookie_name':app.config['SESSION_COOKIE_NAME'],
            'traders_ready':bool(runtime.health()),'fugger_ready':bool(fugger.health())}
    @app.post('/_offline/stop')
    def offline_stop():
        if not hmac.compare_digest(request.headers.get('Authorization',''),'Bearer '+controller.read_text(encoding='utf-8').strip()):abort(403)
        Timer(.15,stopped.set).start()
        return {'ok':True}
    server=create_server(app,host='127.0.0.1',port=port,threads=8)
    thread=Thread(target=server.run,daemon=True,name='guesstimate-offline-http');thread.start()
    try:
        while not stopped.wait(.5):
            if not thread.is_alive():raise RuntimeError('Der lokale Webdienst wurde beendet.')
    except KeyboardInterrupt:pass
    finally:
        server.close()
        server.task_dispatcher.shutdown(cancel_pending=False,timeout=15)
        try:fugger.close()
        finally:runtime.close()
