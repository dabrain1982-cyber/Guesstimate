"""Account-owned Fugger II lobbies. The isolated emulator owns DOS execution."""
import base64
from datetime import datetime
import hashlib
import hmac
import json
from pathlib import Path
import time
from urllib.request import Request, ProxyHandler, build_opener
from urllib.error import HTTPError, URLError
from flask import abort, current_app, flash, g, redirect, render_template, request, url_for
from lobby_overview import render_overview
from lobby_view import lobby_player_profiles

CAPACITY = 6
BASE = '/karten/pc-spiele/fugger-ii'
OPENER = build_opener(ProxyHandler({}))

def init_fugger(db):
    db.executescript('''
      CREATE TABLE IF NOT EXISTS fugger_rooms (
        id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL,
        host_user_id INTEGER NOT NULL REFERENCES users(id), status TEXT NOT NULL DEFAULT 'waiting',
        created_at TEXT NOT NULL, started_at TEXT, revision INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS fugger_members (
        id INTEGER PRIMARY KEY AUTOINCREMENT, room_id INTEGER NOT NULL REFERENCES fugger_rooms(id),
        user_id INTEGER NOT NULL REFERENCES users(id), seat INTEGER NOT NULL CHECK(seat BETWEEN 1 AND 6),
        status TEXT NOT NULL DEFAULT 'active', joined_at TEXT NOT NULL,
        UNIQUE(room_id,user_id), UNIQUE(room_id,seat));
    ''')
    db.commit()

def _db(): return current_app.get_db()
def _room(rid):
    row = _db().execute('SELECT * FROM fugger_rooms WHERE id=?', (rid,)).fetchone()
    if row is None: abort(404)
    return row
def _member(rid):
    row = _db().execute('SELECT * FROM fugger_members WHERE room_id=? AND user_id=?', (rid,g.user['id'])).fetchone()
    if row is None or row['status'] != 'active': abort(403)
    return row
def _host(room):
    if room['host_user_id'] != g.user['id']: abort(403)
def _members(rid):
    return lobby_player_profiles(_db().execute('''SELECT m.*, m.room_id AS lobby_id,u.display_name
      FROM fugger_members m JOIN users u ON u.id=m.user_id WHERE room_id=? ORDER BY seat''',(rid,)).fetchall())
def _secret():
    path=current_app.config.get('FUGGER_SECRET_FILE')
    if not path or not Path(path).is_file(): raise RuntimeError('Die Fugger-Spielumgebung ist noch nicht gestartet.')
    return Path(path).read_text(encoding='utf-8').strip()
def _service(path, data=None):
    payload=json.dumps(data).encode() if data is not None else None
    req=Request(current_app.config.get('FUGGER_SERVICE_URL','http://127.0.0.1:8797')+path,
      data=payload,headers={'Authorization':'Bearer '+_secret(),'Content-Type':'application/json'},method='POST' if data is not None else 'GET')
    try:
        with OPENER.open(req,timeout=90 if path.endswith('/restore') else 30) as response: return json.load(response)
    except HTTPError as error:
        try: detail=json.load(error).get('error','Die Spielaktion ist fehlgeschlagen.')
        except (ValueError,AttributeError): detail='Die Spielaktion ist fehlgeschlagen.'
        raise RuntimeError(detail) from error
    except (URLError,TimeoutError,OSError) as error:
        raise RuntimeError('Die Fugger-Spielumgebung ist gerade nicht erreichbar.') from error
def _ticket(room,member):
    claims={'game':'fugger-ii','room':room['id'],'uid':g.user['id'],'seat':member['seat'],
      'host':room['host_user_id']==g.user['id'],'exp':int(time.time())+300}
    body=base64.urlsafe_b64encode(json.dumps(claims,separators=(',',':')).encode()).rstrip(b'=')
    signature=hmac.new(_secret().encode(),body,hashlib.sha256).digest()
    return body.decode()+'.'+base64.urlsafe_b64encode(signature).rstrip(b'=').decode()
def _seats(rid):
    return [{'uid':p['user_id'],'seat':p['seat'],'active':p['status']=='active'} for p in _members(rid)]

def register_fugger(app,login_required,require_csrf):
    @app.get('/GamesCollection/Pc-Spiele/FuggerII')
    @login_required
    def fugger_shortcut(): return redirect(url_for('fugger_index'))

    @app.get(BASE)
    @login_required
    def fugger_index():
        rows=_db().execute('''SELECT r.*,u.display_name AS host_name,
          (SELECT count(*) FROM fugger_members m WHERE m.room_id=r.id) AS member_count,
          EXISTS(SELECT 1 FROM fugger_members m WHERE m.room_id=r.id AND m.user_id=? AND m.status='active') AS is_member,
          EXISTS(SELECT 1 FROM fugger_members m WHERE m.room_id=r.id AND m.user_id=? AND m.status='away') AS is_reserved
          FROM fugger_rooms r JOIN users u ON u.id=r.host_user_id WHERE r.status!='closed' ORDER BY r.created_at DESC''',(g.user['id'],g.user['id'])).fetchall()
        return render_overview('fugger_index.html',rows)

    @app.post(BASE+'/erstellen')
    @login_required
    def fugger_create():
        require_csrf();db=_db();db.execute('BEGIN IMMEDIATE')
        old=db.execute('''SELECT r.id FROM fugger_rooms r JOIN fugger_members m ON m.room_id=r.id
          WHERE m.user_id=? AND r.status!='closed' ORDER BY r.id DESC LIMIT 1''',(g.user['id'],)).fetchone()
        if old: db.rollback();return redirect(url_for('fugger_lobby',lobby_id=old['id']))
        if db.execute("SELECT count(*) FROM fugger_rooms WHERE status!='closed'").fetchone()[0]>=4: abort(409,'Vier Fugger-Lobbys sind bereits geöffnet.')
        now=datetime.now().isoformat()
        rid=db.execute('INSERT INTO fugger_rooms(name,host_user_id,created_at) VALUES(?,?,?)',(g.user['display_name']+'s Fugger-Runde',g.user['id'],now)).lastrowid
        db.execute('INSERT INTO fugger_members(room_id,user_id,seat,joined_at) VALUES(?,?,1,?)',(rid,g.user['id'],now));db.commit()
        return redirect(url_for('fugger_lobby',lobby_id=rid))

    @app.post(BASE+'/<int:lobby_id>/beitreten')
    @login_required
    def fugger_join(lobby_id):
        require_csrf();db=_db();db.execute('BEGIN IMMEDIATE');room=_room(lobby_id)
        if room['status'] in ('closed','countdown'): abort(409)
        member=db.execute('SELECT * FROM fugger_members WHERE room_id=? AND user_id=?',(lobby_id,g.user['id'])).fetchone()
        if member:
            if room['status'] in ('playing','paused'):
                try: _service(f'/rooms/{lobby_id}/allow',{'seat':member['seat'],'uid':g.user['id']})
                except RuntimeError as e: db.rollback();flash(str(e),'error');return redirect(url_for('fugger_index'))
            db.execute("UPDATE fugger_members SET status='active' WHERE id=?",(member['id'],))
        else:
            if room['status']!='waiting': abort(409,'Neue Spieler können vor dem Start beitreten.')
            elsewhere=db.execute("SELECT r.id FROM fugger_members m JOIN fugger_rooms r ON r.id=m.room_id WHERE m.user_id=? AND r.status!='closed'",(g.user['id'],)).fetchone()
            if elsewhere: db.rollback();return redirect(url_for('fugger_lobby',lobby_id=elsewhere['id']))
            used={r[0] for r in db.execute('SELECT seat FROM fugger_members WHERE room_id=?',(lobby_id,))}
            seat=next((s for s in range(1,CAPACITY+1) if s not in used),None)
            if seat is None: abort(409,'Diese Lobby ist voll.')
            db.execute('INSERT INTO fugger_members(room_id,user_id,seat,joined_at) VALUES(?,?,?,?)',(lobby_id,g.user['id'],seat,datetime.now().isoformat()))
        db.execute('UPDATE fugger_rooms SET revision=revision+1 WHERE id=?',(lobby_id,));db.commit()
        return redirect(url_for('fugger_room' if room['status'] in ('playing','paused') else 'fugger_lobby',lobby_id=lobby_id))

    @app.get(BASE+'/<int:lobby_id>')
    @login_required
    def fugger_lobby(lobby_id):
        room=_room(lobby_id);_member(lobby_id);players=_members(lobby_id)
        return render_template('fugger_lobby.html',lobby=dict(room),players=players,capacity=CAPACITY,
          active_count=sum(p['status']=='active' for p in players),is_host=room['host_user_id']==g.user['id'])

    @app.get(BASE+'/<int:lobby_id>/status')
    @login_required
    def fugger_status(lobby_id):
        room=_room(lobby_id);_member(lobby_id)
        return {'revision':room['revision'],'status':room['status'],'players':[{'uid':p['user_id'],'seat':p['seat'],'name':p['display_name'],'status':p['status']} for p in _members(lobby_id)]}

    @app.post(BASE+'/<int:lobby_id>/starten')
    @login_required
    def fugger_start(lobby_id):
        require_csrf();db=_db();db.execute('BEGIN IMMEDIATE');room=_room(lobby_id);_host(room);_member(lobby_id)
        if room['status']=='closed': abort(409)
        if room['status'] in ('playing','paused'):
            db.rollback();return redirect(url_for('fugger_room',lobby_id=lobby_id))
        if room['status']=='countdown':
            db.rollback();return redirect(url_for('fugger_lobby',lobby_id=lobby_id))
        members=_seats(lobby_id)
        db.execute("UPDATE fugger_rooms SET status='countdown',revision=revision+1 WHERE id=?",(lobby_id,));db.commit()
        try: result=_service(f'/rooms/{lobby_id}/start',{'host':room['host_user_id'],'members':members})
        except RuntimeError as e:
            db.execute("UPDATE fugger_rooms SET status='waiting',revision=revision+1 WHERE id=? AND status='countdown'",(lobby_id,));db.commit()
            flash(str(e),'error');return redirect(url_for('fugger_lobby',lobby_id=lobby_id))
        started=db.execute("UPDATE fugger_rooms SET status=?,started_at=coalesce(started_at,?),revision=revision+1 WHERE id=? AND status='countdown'",('paused' if result.get('hasSave') else 'playing',datetime.now().isoformat(),lobby_id)).rowcount;db.commit()
        if not started:
            try:_service(f'/rooms/{lobby_id}/close',{})
            except RuntimeError:pass
            return redirect(url_for('fugger_index'))
        return redirect(url_for('fugger_room',lobby_id=lobby_id))

    @app.get(BASE+'/<int:lobby_id>/spiel')
    @login_required
    def fugger_room(lobby_id):
        room=_room(lobby_id);member=_member(lobby_id)
        if room['status'] not in ('playing','paused'): return redirect(url_for('fugger_lobby',lobby_id=lobby_id))
        try: token=_ticket(room,member)
        except RuntimeError as e: abort(503,str(e))
        return render_template('fugger_room.html',lobby=dict(room),players=_members(lobby_id),is_host=room['host_user_id']==g.user['id'],seat=member['seat'],
          connection={'url':app.config.get('FUGGER_WEBSOCKET_URL','ws://127.0.0.1:8797/stream'),'token':token,'seat':member['seat'],'room':lobby_id})

    @app.post(BASE+'/<int:lobby_id>/sitzung')
    @login_required
    def fugger_ticket(lobby_id):
        require_csrf();room=_room(lobby_id);member=_member(lobby_id)
        if room['status'] not in ('playing','paused'): abort(409)
        return {'token':_ticket(room,member)}

    @app.post(BASE+'/<int:lobby_id>/aktion')
    @login_required
    def fugger_action(lobby_id):
        require_csrf();room=_room(lobby_id);_host(room);_member(lobby_id)
        command=request.form.get('command')
        if command not in ('pause','resume','save','restore','restart','close'): abort(400)
        if room['status']=='closed': abort(409)
        if room['status']=='waiting' and command!='close': abort(409)
        try:
            result=_service(f'/rooms/{lobby_id}/'+('reset' if command=='restart' else command),{}) if room['status']!='waiting' else {'ok':True}
        except RuntimeError as e: return {'error':str(e)},503
        status={'pause':'paused','resume':'playing','save':'paused','restore':'paused','restart':'waiting','close':'closed'}[command]
        _db().execute('UPDATE fugger_rooms SET status=?,revision=revision+1 WHERE id=?',(status,lobby_id));_db().commit()
        if command in ('restart','close'): result['redirect']=url_for('fugger_lobby' if command=='restart' else 'fugger_index',**({'lobby_id':lobby_id} if command=='restart' else {}))
        return result

    @app.post(BASE+'/<int:lobby_id>/verlassen')
    @login_required
    def fugger_leave(lobby_id):
        require_csrf();room=_room(lobby_id);member=_member(lobby_id);db=_db()
        if room['status']=='countdown':abort(409,'Die Partie startet gerade. Bitte kurz warten.')
        if room['status'] in ('playing','paused'):
            try: _service(f'/rooms/{lobby_id}/release',{'seat':member['seat']})
            except RuntimeError as e: return {'error':str(e)},503
            db.execute("UPDATE fugger_members SET status='away' WHERE id=?",(member['id'],))
        else:
            db.execute('DELETE FROM fugger_members WHERE id=?',(member['id'],))
            if room['host_user_id']==g.user['id']:
                nxt=db.execute('SELECT user_id FROM fugger_members WHERE room_id=? ORDER BY seat LIMIT 1',(lobby_id,)).fetchone()
                if nxt: db.execute('UPDATE fugger_rooms SET host_user_id=? WHERE id=?',(nxt['user_id'],lobby_id))
                else: db.execute("UPDATE fugger_rooms SET status='closed' WHERE id=?",(lobby_id,))
        db.execute('UPDATE fugger_rooms SET revision=revision+1 WHERE id=?',(lobby_id,));db.commit()
        return redirect(url_for('fugger_index'))
