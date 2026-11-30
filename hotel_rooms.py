"""Account-owned Hotel rooms; one host simulates the existing two-seat engine."""
import json
from html import escape
import secrets
import time
from datetime import datetime, timezone
from flask import abort, current_app, g, redirect, render_template, request, session, url_for
from lobby_overview import render_overview
from lobby_view import lobby_player_profiles
from player_portrait import public_portrait

BUTTONS = {'roll', 'pass-turn', 'pause', 'local-buy', 'declare-build', 'roll-nights',
           'skip-reception', 'finish-reception', 'stay-no-bid', 'auction-sell',
           'auction-no-bid', 'facility', 'bay', 'purchase'}
FIELDS = {'build-hotel', 'build-count', 'auction-hotel', 'auction-bid', 'stay-hotel', 'stay-bid'}
SCHEMA = '''
CREATE TABLE IF NOT EXISTS hotel_rooms (
 id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL,
 host_user_id INTEGER NOT NULL REFERENCES users(id), status TEXT NOT NULL DEFAULT 'waiting',
 computer INTEGER NOT NULL DEFAULT 0, revision INTEGER NOT NULL DEFAULT 0,
 snapshot TEXT, snapshot_at TEXT, driver_token TEXT, driver_until REAL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS hotel_members (
 id INTEGER PRIMARY KEY AUTOINCREMENT, room_id INTEGER NOT NULL REFERENCES hotel_rooms(id),
 user_id INTEGER NOT NULL REFERENCES users(id), seat INTEGER NOT NULL CHECK(seat IN (1,2)),
 status TEXT NOT NULL DEFAULT 'active', joined_at TEXT NOT NULL,
 UNIQUE(room_id,user_id), UNIQUE(room_id,seat));
CREATE TABLE IF NOT EXISTS hotel_commands (
 id INTEGER PRIMARY KEY AUTOINCREMENT, room_id INTEGER NOT NULL REFERENCES hotel_rooms(id),
 user_id INTEGER NOT NULL REFERENCES users(id), nonce TEXT NOT NULL,
 payload TEXT NOT NULL, processed INTEGER NOT NULL DEFAULT 0,
 UNIQUE(room_id,user_id,nonce));
'''


def register_hotel_rooms(app, hotel, login_required, deliver):
    def db(): return current_app.get_db()
    def now(): return datetime.now(timezone.utc).isoformat()
    def room(lobby_id):
        result = db().execute('SELECT * FROM hotel_rooms WHERE id=?', (lobby_id,)).fetchone()
        if result is None: abort(404)
        return result
    def member(lobby_id):
        result = db().execute('SELECT * FROM hotel_members WHERE room_id=? AND user_id=?', (lobby_id, g.user['id'])).fetchone()
        if result is None: abort(403)
        return result
    def host(r):
        if r['host_user_id'] != g.user['id']: abort(403)
    def csrf():
        token = request.form.get('csrf_token') or request.headers.get('X-CSRF-Token', '')
        if not token or not secrets.compare_digest(token, session.get('csrf_token', '')): abort(400)
    def players(lobby_id):
        return lobby_player_profiles(db().execute('''SELECT m.*,m.room_id AS lobby_id,u.display_name
          FROM hotel_members m JOIN users u ON u.id=m.user_id WHERE room_id=? ORDER BY seat''', (lobby_id,)).fetchall())

    @hotel.before_request
    def schema():
        if not app.extensions.get('hotel_schema_ready'):
            db().executescript(SCHEMA)
            app.extensions['hotel_schema_ready'] = True

    @hotel.get('/')
    @login_required
    def index():
        rows = db().execute('''SELECT r.*,u.display_name AS host_name,
          (SELECT count(*) FROM hotel_members m WHERE m.room_id=r.id)+r.computer AS member_count,
          EXISTS(SELECT 1 FROM hotel_members m WHERE m.room_id=r.id AND m.user_id=?) AS is_member
          FROM hotel_rooms r JOIN users u ON u.id=r.host_user_id WHERE r.status!='closed'
          ORDER BY r.id DESC''', (g.user['id'],)).fetchall()
        return render_overview('hotel_index.html', rows)

    @hotel.post('/erstellen')
    @login_required
    def create():
        csrf(); database = db(); database.execute('BEGIN IMMEDIATE')
        old = database.execute("SELECT id FROM hotel_rooms WHERE host_user_id=? AND status!='closed' ORDER BY id DESC LIMIT 1", (g.user['id'],)).fetchone()
        if old:
            database.rollback(); return redirect(url_for('hotel.lobby', lobby_id=old['id']))
        lobby_id = database.execute('INSERT INTO hotel_rooms(name,host_user_id,created_at) VALUES(?,?,?)',
            ((request.form.get('name') or g.user['display_name'] + 's Hotelrunde').strip()[:64], g.user['id'], now())).lastrowid
        database.execute('INSERT INTO hotel_members(room_id,user_id,seat,joined_at) VALUES(?,?,1,?)', (lobby_id,g.user['id'],now()))
        database.commit(); return redirect(url_for('hotel.lobby', lobby_id=lobby_id))

    @hotel.post('/raum/<int:lobby_id>/beitreten')
    @login_required
    def join(lobby_id):
        csrf(); database = db(); database.execute('BEGIN IMMEDIATE'); r = room(lobby_id)
        old = database.execute('SELECT * FROM hotel_members WHERE room_id=? AND user_id=?', (lobby_id,g.user['id'])).fetchone()
        if old:
            if r['status']=='closed': abort(409)
            database.execute("UPDATE hotel_members SET status='active' WHERE id=?", (old['id'],));database.commit()
            return redirect(url_for('hotel.lobby', lobby_id=lobby_id))
        if r['status']!='waiting' or r['computer']: abort(409, 'Dieser Platz ist nicht frei.')
        if database.execute('SELECT count(*) FROM hotel_members WHERE room_id=?', (lobby_id,)).fetchone()[0]>=2: abort(409,'Die Hotelrunde ist voll.')
        database.execute('INSERT INTO hotel_members(room_id,user_id,seat,joined_at) VALUES(?,?,2,?)', (lobby_id,g.user['id'],now()))
        database.commit(); return redirect(url_for('hotel.lobby', lobby_id=lobby_id))

    @hotel.get('/raum/<int:lobby_id>')
    @login_required
    def lobby(lobby_id):
        r = room(lobby_id); roster = players(lobby_id)
        return render_template('hotel_lobby.html', lobby=r, players=roster, capacity=2,
            is_host=r['host_user_id']==g.user['id'], is_member=any(p['user_id']==g.user['id'] for p in roster),
            active_count=len(roster)+int(bool(r['computer'])))

    @hotel.post('/raum/<int:lobby_id>/computer')
    @login_required
    def computer(lobby_id):
        csrf(); database=db(); database.execute('BEGIN IMMEDIATE');r=room(lobby_id);host(r)
        if r['status']!='waiting': abort(409)
        enabled=request.form.get('enabled')=='1'
        if enabled and database.execute('SELECT count(*) FROM hotel_members WHERE room_id=?',(lobby_id,)).fetchone()[0]!=1: abort(409)
        database.execute('UPDATE hotel_rooms SET computer=?,revision=revision+1 WHERE id=?',(int(enabled),lobby_id));database.commit()
        return redirect(url_for('hotel.lobby', lobby_id=lobby_id))

    @hotel.post('/raum/<int:lobby_id>/starten')
    @login_required
    def start(lobby_id):
        csrf();database=db();database.execute('BEGIN IMMEDIATE');r=room(lobby_id);host(r)
        count=database.execute('SELECT count(*) FROM hotel_members WHERE room_id=?',(lobby_id,)).fetchone()[0]
        if r['status']!='waiting' or count+int(bool(r['computer']))!=2: abort(409,'Ein Freund oder ein Computerplatz fehlt noch.')
        database.execute("UPDATE hotel_rooms SET status='playing',revision=revision+1 WHERE id=?",(lobby_id,));database.commit()
        return redirect(url_for('hotel.play', lobby_id=lobby_id))

    @hotel.get('/spiel/<int:lobby_id>/')
    @login_required
    def play(lobby_id):
        r=room(lobby_id);m=member(lobby_id)
        if r['status']!='playing': return redirect(url_for('hotel.lobby',lobby_id=lobby_id))
        config=dict(roomId=lobby_id,seat=m['seat']-1,host=r['host_user_id']==g.user['id'],computer=bool(r['computer']),
            statusUrl=url_for('hotel.status',lobby_id=lobby_id),snapshotUrl=url_for('hotel.snapshot',lobby_id=lobby_id),
            actionUrl=url_for('hotel.action',lobby_id=lobby_id),roomUrl=url_for('hotel.lobby',lobby_id=lobby_id),csrf=session.get('csrf_token',''))
        config['gamesUrl'] = url_for('board_games')
        config['players'] = [dict(seat=p['seat']-1, name=p['display_name'],
            portrait=public_portrait(p['cosmetics']['avatar_id'], is_self=p['user_id']==g.user['id']))
            for p in players(lobby_id)]
        if r['computer']:
            config['players'].append(dict(seat=1, name='Computer', computer=True))
        response=deliver('index.html');response.direct_passthrough=False
        text=response.get_data(as_text=True)
        text=text.replace('id="hotel-back" href="../karten/brettspiele"',
            'id="hotel-back" href="'+escape(config['roomUrl'], quote=True)+'"')
        text=text.replace('id="hotel-games" href="../karten/brettspiele"',
            'id="hotel-games" href="'+escape(config['gamesUrl'], quote=True)+'"')
        exit_url=url_for('hotel.close' if config['host'] else 'hotel.leave', lobby_id=lobby_id)
        exit_label='Partie beenden' if config['host'] else 'Partie verlassen'
        exit_form=('<form id="hotel-exit" class="hotel-exit" method="post" action="'+escape(exit_url,quote=True)+'">'
            '<input type="hidden" name="csrf_token" value="'+escape(config['csrf'],quote=True)+'">'
            '<button id="hotel-end" type="submit">'+exit_label+'</button></form>')
        text=text.replace('<nav aria-label="Ansicht und Navigation">',
            '<nav aria-label="Ansicht und Navigation">'+exit_form)
        # The room is already configured in the account lobby. Never flash the
        # old local opponent chooser while the 3D world is loading.
        text=text.replace('KAUFEN UND BAUEN · ROT UND BLAU', 'EURE HOTELRUNDE')
        text=text.replace('class="welcome-opponent"', 'class="welcome-opponent" hidden')
        text=text.replace('id="continue-saved"', 'id="continue-saved" hidden')
        text=text.replace('id="enter-drag"', 'id="enter-drag" hidden')
        text=text.replace('<p>Kauffeld:', '<p hidden>Kauffeld:')
        text=text.replace('<p class="small">Du spielst Rot.', '<p class="small" hidden>Du spielst Rot.')
        text=text.replace('<h2 id="welcome-title">Hotel 3D</h2>',
                          '''<h2 id="welcome-title">Willkommen bei Hotel 3D</h2>
                          <p id="welcome-greeting">Schön, dass du da bist.</p>
                          <p id="welcome-status" role="status">Deine Hotelrunde wird vorbereitet.</p>''')
        text=text.replace('class="welcome"', 'class="welcome room-welcome"')
        text=text.replace('KAUFEN UND BAUEN · ROT UND BLAU', 'EURE HOTELRUNDE')
        bootstrap='<script>window.HOTEL_ROOM='+json.dumps(config).replace('<','\\u003c')+';</script>'
        response.set_data(text.replace('<script type="module">',bootstrap+'<script type="module">',1))
        return response

    @hotel.get('/spiel/<int:lobby_id>/<path:filename>')
    @login_required
    def play_asset(lobby_id,filename):
        member(lobby_id);return deliver(filename)

    @hotel.get('/raum/<int:lobby_id>/status')
    @login_required
    def status(lobby_id):
        r=room(lobby_id);m=member(lobby_id)
        data=dict(status=r['status'],revision=r['revision'],computer=bool(r['computer']),
            member_count=len(players(lobby_id)),playUrl=url_for('hotel.play',lobby_id=lobby_id),snapshot_at=r['snapshot_at'])
        if r['status']=='playing':
            data['snapshot']=json.loads(r['snapshot']) if r['snapshot'] else None
            if r['host_user_id']==g.user['id']:
                data['commands']=[dict(id=c['id'],seat=1,payload=json.loads(c['payload'])) for c in db().execute(
                    'SELECT * FROM hotel_commands WHERE room_id=? AND processed=0 ORDER BY id LIMIT 30',(lobby_id,))]
        response=current_app.json.response(data);response.headers['Cache-Control']='no-store';return response

    @hotel.post('/raum/<int:lobby_id>/snapshot')
    @login_required
    def snapshot(lobby_id):
        csrf();database=db();database.execute('BEGIN IMMEDIATE');r=room(lobby_id);host(r)
        data=request.get_json(silent=True) or {}
        if not isinstance(data,dict): abort(400)
        snap=data.get('snapshot');expected=data.get('revision');driver=data.get('driver','')
        if not isinstance(driver,str) or not 1<=len(driver)<=80: abort(400)
        if r['driver_token'] and r['driver_token']!=driver and (r['driver_until'] or 0)>time.time():
            abort(409,'Die Partie laeuft bereits in einem anderen Host-Fenster.')
        if r['status']!='playing' or expected!=r['revision']: abort(409)
        if not isinstance(snap,dict) or snap.get('format')!='hotel-3d-offline' or not isinstance(snap.get('game'),dict): abort(400)
        if not isinstance(snap.get('cars'),list) or len(snap['cars'])!=2 or snap['game'].get('active') not in (0,1): abort(400)
        raw=json.dumps(snap,separators=(',',':'))
        if len(raw)>100000: abort(413)
        acknowledgements=data.get('ack',[])
        if not isinstance(acknowledgements,list) or len(acknowledgements)>30 or not all(type(i) is int for i in acknowledgements): abort(400)
        database.execute('UPDATE hotel_rooms SET snapshot=?,snapshot_at=?,revision=revision+1,driver_token=?,driver_until=? WHERE id=?',(raw,now(),driver,time.time()+10,lobby_id))
        for cid in acknowledgements: database.execute('UPDATE hotel_commands SET processed=1 WHERE id=? AND room_id=?',(cid,lobby_id))
        database.commit();return {'revision':r['revision']+1}

    @hotel.post('/raum/<int:lobby_id>/aktion')
    @login_required
    def action(lobby_id):
        csrf();database=db();database.execute('BEGIN IMMEDIATE');r=room(lobby_id);m=member(lobby_id)
        if r['status']!='playing' or m['seat']!=2 or r['computer'] or not r['snapshot']: abort(409)
        data=request.get_json(silent=True) or {}
        if not isinstance(data,dict): abort(400)
        payload=data.get('action',{});nonce=data.get('nonce','')
        if not isinstance(payload,dict) or not isinstance(payload.get('id'),str): abort(400)
        snap=json.loads(r['snapshot']);phase=snap['game'].get('phase')
        if payload.get('turn')!=snap['game'].get('turnNumber'): abort(409,'Der Zug hat sich inzwischen geaendert.')
        if snap['game']['active']!=1 and phase not in ('funding','reception'): abort(403,'Du bist nicht am Zug.')
        if payload.get('kind') not in ('click','submit') or payload.get('id') not in BUTTONS|{'stay-auction','build-form','auction-form'}: abort(400)
        fields=payload.get('fields',{})
        if not isinstance(fields,dict) or set(fields)-FIELDS or any(not isinstance(v,str) or len(v)>100 for v in fields.values()): abort(400)
        if len(json.dumps(payload))>2500 or not isinstance(nonce,str) or not 1<=len(nonce)<=80: abort(400)
        if database.execute('SELECT count(*) FROM hotel_commands WHERE room_id=? AND processed=0',(lobby_id,)).fetchone()[0]>=30: abort(429)
        database.execute('INSERT OR IGNORE INTO hotel_commands(room_id,user_id,nonce,payload) VALUES(?,?,?,?)',(lobby_id,g.user['id'],nonce,json.dumps(payload)))
        database.commit();return {'queued':True}

    @hotel.post('/raum/<int:lobby_id>/verlassen')
    @login_required
    def leave(lobby_id):
        csrf();database=db();database.execute('BEGIN IMMEDIATE');r=room(lobby_id);m=member(lobby_id)
        if r['host_user_id']==g.user['id']:
            database.execute("UPDATE hotel_rooms SET status='closed',revision=revision+1 WHERE id=?",(lobby_id,))
        elif r['status']=='waiting': database.execute('DELETE FROM hotel_members WHERE id=?',(m['id'],))
        else: database.execute("UPDATE hotel_members SET status='away' WHERE id=?",(m['id'],))
        database.commit();return redirect(url_for('hotel.index'))

    @hotel.post('/raum/<int:lobby_id>/beenden')
    @login_required
    def close(lobby_id):
        csrf();database=db();database.execute('BEGIN IMMEDIATE');r=room(lobby_id);host(r)
        database.execute("UPDATE hotel_rooms SET status='closed',revision=revision+1 WHERE id=?",(lobby_id,));database.commit()
        return redirect(url_for('hotel.index'))
