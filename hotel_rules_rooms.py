"""Four-seat Hotel lobbies. The host simulates; the server orders actions."""
from datetime import datetime, timezone
from html import escape
import json
import re
import secrets
import time
from flask import abort,current_app,g,redirect,render_template,request,session,url_for
from lobby_overview import render_overview
from lobby_view import lobby_player_profiles
from player_portrait import public_portrait

LOBBY_SEATS = 4

MEMBERS='''CREATE TABLE hotel_members (
 id INTEGER PRIMARY KEY AUTOINCREMENT,room_id INTEGER NOT NULL REFERENCES hotel_rooms(id),
 user_id INTEGER NOT NULL REFERENCES users(id),seat INTEGER NOT NULL CHECK(seat BETWEEN 1 AND 4),
 status TEXT NOT NULL DEFAULT 'active',joined_at TEXT NOT NULL,
 UNIQUE(room_id,user_id),UNIQUE(room_id,seat))'''
SCHEMA='''CREATE TABLE IF NOT EXISTS hotel_rooms (
 id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL,host_user_id INTEGER NOT NULL REFERENCES users(id),
 status TEXT NOT NULL DEFAULT 'waiting',computer INTEGER NOT NULL DEFAULT 0,revision INTEGER NOT NULL DEFAULT 0,
 snapshot TEXT,snapshot_at TEXT,driver_token TEXT,driver_until REAL,created_at TEXT NOT NULL,
 capacity INTEGER NOT NULL DEFAULT 4,bots TEXT NOT NULL DEFAULT '[]',starter INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS hotel_commands (
 id INTEGER PRIMARY KEY AUTOINCREMENT,room_id INTEGER NOT NULL REFERENCES hotel_rooms(id),
 user_id INTEGER NOT NULL REFERENCES users(id),nonce TEXT NOT NULL,payload TEXT NOT NULL,
 processed INTEGER NOT NULL DEFAULT 0,UNIQUE(room_id,user_id,nonce));'''
HOTELS={'fujiyama','boomerang','president','royal','waikiki','tajMahal','safari','etoile'}
SHAPES={'roll':set(),'pause':set(),'end':set(),'skipBonus':set(),'claim':{'id'},'rights':set(),
        'buy':{'hotel'},'build':{'hotel','count'},'buildDie':set(),'facility':{'hotel'},
        'bay':{'hotel','field','kind'},'nights':set(),'finishStay':set(),'auction':{'hotel'},
        'bid':{'amount'},'passBid':set(),'forfeitClaims':set()}

def ensure_schema(db):
    db.executescript(SCHEMA)
    definition=db.execute("SELECT sql FROM sqlite_master WHERE type='table' AND name='hotel_members'").fetchone()
    db.execute('BEGIN IMMEDIATE')
    try:
        columns={row[1] for row in db.execute('PRAGMA table_info(hotel_rooms)')}
        if 'capacity' not in columns:db.execute('ALTER TABLE hotel_rooms ADD COLUMN capacity INTEGER NOT NULL DEFAULT 2')
        if 'bots' not in columns:db.execute("ALTER TABLE hotel_rooms ADD COLUMN bots TEXT NOT NULL DEFAULT '[]'")
        if 'starter' not in columns:db.execute('ALTER TABLE hotel_rooms ADD COLUMN starter INTEGER NOT NULL DEFAULT 0')
        if definition is None:db.execute(MEMBERS)
        elif 'CHECK(SEATIN(1,2))' in re.sub(r'\s+','',definition[0]).upper():
            before=[tuple(row) for row in db.execute('SELECT * FROM hotel_members ORDER BY id')]
            db.execute('ALTER TABLE hotel_members RENAME TO hotel_members_two_seat_migration')
            db.execute(MEMBERS)
            db.execute('INSERT INTO hotel_members SELECT * FROM hotel_members_two_seat_migration')
            assert before==[tuple(row) for row in db.execute('SELECT * FROM hotel_members ORDER BY id')]
            db.execute('DROP TABLE hotel_members_two_seat_migration')
        db.execute("UPDATE hotel_rooms SET bots='[1]' WHERE computer=1 AND bots='[]' AND capacity=2")
        db.execute(
            "UPDATE hotel_rooms SET capacity=?,revision=revision+1 WHERE status='waiting' AND capacity<>?",
            (LOBBY_SEATS,LOBBY_SEATS),
        )
        db.commit()
    except BaseException:db.rollback();raise

def valid_action(action):
    if not isinstance(action,dict) or not isinstance(action.get('type'),str) or action['type'] not in SHAPES:return False
    fields=SHAPES[action['type']]
    if set(action)!={'type'}|fields:return False
    if 'hotel' in fields and (not isinstance(action['hotel'],str) or action['hotel'] not in HOTELS):return False
    for key,maximum in [('id',10**9),('count',5),('field',100),('amount',10**12)]:
        if key in fields and (type(action[key]) is not int or not 0<=action[key]<=maximum):return False
    return 'kind' not in fields or action['kind'] in ('free','townHall')

def register_hotel_rooms(app,hotel,login_required,deliver):
    def db():return current_app.get_db()
    def now():return datetime.now(timezone.utc).isoformat()
    def room(room_id):
        row=db().execute('SELECT * FROM hotel_rooms WHERE id=?',(room_id,)).fetchone()
        if row is None:abort(404)
        return row
    def member(room_id):
        row=db().execute('SELECT * FROM hotel_members WHERE room_id=? AND user_id=?',(room_id,g.user['id'])).fetchone()
        if row is None:abort(403)
        return row
    def host(row):
        if row['host_user_id']!=g.user['id']:abort(403)
    def csrf():
        token=request.form.get('csrf_token') or request.headers.get('X-CSRF-Token','')
        if not token or not secrets.compare_digest(token,session.get('csrf_token','')):abort(400)
    def bots(row):return json.loads(row['bots'])
    def players(room_id):
        return lobby_player_profiles(db().execute('''SELECT m.*,m.room_id AS lobby_id,u.display_name
          FROM hotel_members m JOIN users u ON u.id=m.user_id WHERE room_id=? ORDER BY seat''',(room_id,)).fetchall())
    def occupied(room_id,row):return {p['seat']-1 for p in players(room_id)}|set(bots(row))
    def transaction():csrf();db().execute('BEGIN IMMEDIATE')

    @hotel.before_request
    def schema():
        if not app.extensions.get('hotel_rules_schema_ready'):
            ensure_schema(db());app.extensions['hotel_rules_schema_ready']=True

    @hotel.get('/')
    @login_required
    def index():
        rows=[]
        for row in db().execute('''SELECT r.*,u.display_name AS host_name,
          (SELECT count(*) FROM hotel_members m WHERE m.room_id=r.id) AS human_count,
          EXISTS(SELECT 1 FROM hotel_members m WHERE m.room_id=r.id AND m.user_id=?) AS is_member
          FROM hotel_rooms r JOIN users u ON u.id=r.host_user_id WHERE r.status!='closed' ORDER BY r.id DESC''',(g.user['id'],)):
            item=dict(row);item.update(member_count=row['human_count']+len(bots(row)),player_limit=row['capacity'],computer_count=len(bots(row)));rows.append(item)
        return render_overview('hotel_index.html',rows)

    @hotel.post('/erstellen')
    @login_required
    def create():
        transaction()
        existing=db().execute("SELECT id FROM hotel_rooms WHERE host_user_id=? AND status!='closed' ORDER BY id DESC LIMIT 1",(g.user['id'],)).fetchone()
        if existing:db().rollback();return redirect(url_for('hotel.lobby',lobby_id=existing['id']))
        room_id=db().execute('INSERT INTO hotel_rooms(name,host_user_id,created_at,capacity) VALUES(?,?,?,?)',((request.form.get('name') or g.user['display_name']+'s Hotelrunde').strip()[:64],g.user['id'],now(),LOBBY_SEATS)).lastrowid
        db().execute('INSERT INTO hotel_members(room_id,user_id,seat,joined_at) VALUES(?,?,1,?)',(room_id,g.user['id'],now()));db().commit()
        return redirect(url_for('hotel.lobby',lobby_id=room_id))

    @hotel.post('/raum/<int:lobby_id>/beitreten')
    @login_required
    def join(lobby_id):
        transaction();row=room(lobby_id)
        existing=db().execute('SELECT id FROM hotel_members WHERE room_id=? AND user_id=?',(lobby_id,g.user['id'])).fetchone()
        if existing:db().rollback();return redirect(url_for('hotel.lobby',lobby_id=lobby_id))
        free=sorted(set(range(row['capacity']))-occupied(lobby_id,row))
        if row['status']!='waiting' or not free:abort(409,'Die Lobby ist bereits voll oder gestartet.')
        db().execute('INSERT INTO hotel_members(room_id,user_id,seat,joined_at) VALUES(?,?,?,?)',(lobby_id,g.user['id'],free[0]+1,now()))
        db().execute('UPDATE hotel_rooms SET revision=revision+1 WHERE id=?',(lobby_id,));db().commit()
        return redirect(url_for('hotel.lobby',lobby_id=lobby_id))

    @hotel.get('/raum/<int:lobby_id>')
    @login_required
    def lobby(lobby_id):
        row=room(lobby_id);roster=players(lobby_id)
        return render_template('hotel_lobby.html',lobby=row,players=roster,capacity=row['capacity'],
            is_host=row['host_user_id']==g.user['id'],is_member=any(p['user_id']==g.user['id'] for p in roster),
            active_count=len(occupied(lobby_id,row)),bots=bots(row),free_seats=sorted(set(range(row['capacity']))-occupied(lobby_id,row)))

    @hotel.post('/raum/<int:lobby_id>/startspieler')
    @login_required
    def starter(lobby_id):
        transaction();row=room(lobby_id);host(row)
        try:seat=int(request.form.get('seat',''))
        except ValueError:abort(400)
        if row['status']!='waiting' or not 0<=seat<row['capacity']:abort(409)
        db().execute('UPDATE hotel_rooms SET starter=?,revision=revision+1 WHERE id=?',(seat,lobby_id));db().commit()
        return redirect(url_for('hotel.lobby',lobby_id=lobby_id))

    @hotel.post('/raum/<int:lobby_id>/computer')
    @login_required
    def computer(lobby_id):
        transaction();row=room(lobby_id);host(row)
        try:seat=int(request.form.get('seat','1'))
        except ValueError:abort(400)
        if row['status']!='waiting' or not 0<=seat<row['capacity'] or seat in {p['seat']-1 for p in players(lobby_id)}:abort(409)
        seats=set(bots(row))
        if request.form.get('enabled')=='1':seats.add(seat)
        else:seats.discard(seat)
        db().execute('UPDATE hotel_rooms SET bots=?,computer=?,revision=revision+1 WHERE id=?',(json.dumps(sorted(seats)),int(1 in seats),lobby_id));db().commit()
        return redirect(url_for('hotel.lobby',lobby_id=lobby_id))

    @hotel.post('/raum/<int:lobby_id>/starten')
    @login_required
    def start(lobby_id):
        transaction();row=room(lobby_id);host(row)
        if row['status']!='waiting' or row['capacity']!=LOBBY_SEATS or len(occupied(lobby_id,row))!=LOBBY_SEATS:abort(409,'Bitte alle vier Plätze mit Mitspielern oder Computern besetzen.')
        db().execute("UPDATE hotel_rooms SET status='playing',revision=revision+1 WHERE id=?",(lobby_id,));db().commit()
        return redirect(url_for('hotel.play',lobby_id=lobby_id))

    @hotel.get('/spiel/<int:lobby_id>/')
    @login_required
    def play(lobby_id):
        row=room(lobby_id);m=member(lobby_id)
        if row['status'] not in ('playing','completed'):return redirect(url_for('hotel.lobby',lobby_id=lobby_id))
        config=dict(roomId=lobby_id,seat=m['seat']-1,host=row['host_user_id']==g.user['id'],capacity=row['capacity'],startSeat=row['starter'],computerSeats=bots(row),
                    statusUrl=url_for('hotel.status',lobby_id=lobby_id),snapshotUrl=url_for('hotel.snapshot',lobby_id=lobby_id),
                    actionUrl=url_for('hotel.action',lobby_id=lobby_id),roomUrl=url_for('hotel.lobby',lobby_id=lobby_id),gamesUrl=url_for('board_games'),csrf=session.get('csrf_token',''))
        config['players']=[dict(seat=p['seat']-1,name=p['display_name'],portrait=public_portrait(p['cosmetics']['avatar_id'],is_self=p['user_id']==g.user['id'])) for p in players(lobby_id)]
        for seat in bots(row):config['players'].append(dict(seat=seat,name='Computer '+str(seat+1),computer=True))
        config['players'].sort(key=lambda p:p['seat'])
        response=deliver('rules.html');response.direct_passthrough=False;text=response.get_data(as_text=True)
        text=text.replace('href="#hotel-lobby"','href="'+escape(config['roomUrl'],quote=True)+'"').replace('href="#hotel-games"','href="'+escape(config['gamesUrl'],quote=True)+'"')
        exit_url=url_for('hotel.close' if config['host'] else 'hotel.leave',lobby_id=lobby_id)
        text=text.replace('action="#hotel-exit"','action="'+escape(exit_url,quote=True)+'"').replace('value="#hotel-csrf"','value="'+escape(config['csrf'],quote=True)+'"')
        text=text.replace('>Partie beenden</button>',('>Partie beenden' if config['host'] else '>Partie verlassen')+'</button>')
        bootstrap='<script>window.HOTEL_ROOM='+json.dumps(config).replace('<','\\u003c')+';</script>'
        response.set_data(text.replace('<script type="module">',bootstrap+'<script type="module">',1));return response

    @hotel.get('/spiel/<int:lobby_id>/<path:filename>')
    @login_required
    def play_asset(lobby_id,filename):member(lobby_id);return deliver(filename)

    @hotel.get('/raum/<int:lobby_id>/status')
    @login_required
    def status(lobby_id):
        row=room(lobby_id);member(lobby_id)
        data=dict(status=row['status'],revision=row['revision'],computer=bool(row['computer']),capacity=row['capacity'],
                  member_count=len(players(lobby_id)),playUrl=url_for('hotel.play',lobby_id=lobby_id),snapshot_at=row['snapshot_at'])
        if row['status'] in ('playing','completed'):
            data['snapshot']=json.loads(row['snapshot']) if row['snapshot'] else None
            if row['host_user_id']==g.user['id']:
                data['commands']=[dict(id=c['id'],seat=c['seat']-1,payload=json.loads(c['payload'])) for c in db().execute('''SELECT c.*,m.seat FROM hotel_commands c JOIN hotel_members m
                  ON c.user_id=m.user_id AND c.room_id=m.room_id WHERE c.room_id=? AND c.processed=0 ORDER BY c.id LIMIT 60''',(lobby_id,))]
        response=current_app.json.response(data);response.headers['Cache-Control']='no-store';return response

    @hotel.post('/raum/<int:lobby_id>/snapshot')
    @login_required
    def snapshot(lobby_id):
        transaction();row=room(lobby_id);host(row);data=request.get_json(silent=True) or {}
        if not isinstance(data,dict):abort(400)
        driver=data.get('driver','')
        if not isinstance(driver,str) or not 1<=len(driver)<=80:abort(400)
        if row['driver_token'] and row['driver_token']!=driver and (row['driver_until'] or 0)>time.time():abort(409,'Ein anderes Hostfenster ist noch verbunden. Bitte dieses schließen und kurz warten.')
        if row['status'] not in ('playing','completed') or data.get('revision')!=row['revision']:abort(409)
        snap=data.get('snapshot');state=snap.get('state') if isinstance(snap,dict) else None
        if not isinstance(snap,dict) or snap.get('format')!='hotel-3d-rules' or snap.get('version')!=2 or not isinstance(state,dict):abort(400)
        if state.get('count')!=row['capacity'] or type(state.get('active')) is not int or not 0<=state['active']<row['capacity']:abort(400)
        cash=state.get('cash');out=state.get('out')
        if not isinstance(cash,list) or len(cash)!=row['capacity'] or any(type(v) is not int or not 0<=v<=10**12 for v in cash):abort(400)
        if not isinstance(out,list) or len(out)!=row['capacity'] or any(type(v) is not bool for v in out):abort(400)
        try:raw=json.dumps(snap,separators=(',',':'),allow_nan=False)
        except (ValueError,TypeError):abort(400)
        if len(raw)>600000:abort(413)
        ack=data.get('ack',[])
        if not isinstance(ack,list) or len(ack)>60 or any(type(v) is not int for v in ack):abort(400)
        finished=state.get('phase')=='gameover' and type(state.get('winner')) is int and 0<=state['winner']<row['capacity'] and not out[state['winner']]
        if row['status']=='completed' and not finished:abort(409)
        db().execute('UPDATE hotel_rooms SET snapshot=?,snapshot_at=?,status=?,revision=revision+1,driver_token=?,driver_until=? WHERE id=?',(raw,now(),'completed' if finished else 'playing',driver,time.time()+10,lobby_id))
        if finished:
            from profile_achievements import record_hotel_result
            record_hotel_result(db(), row, snap)
        for command in ack:db().execute('UPDATE hotel_commands SET processed=1 WHERE id=? AND room_id=?',(command,lobby_id))
        db().commit();return {'revision':row['revision']+1}

    @hotel.post('/raum/<int:lobby_id>/aktion')
    @login_required
    def action(lobby_id):
        transaction();row=room(lobby_id);m=member(lobby_id);data=request.get_json(silent=True) or {}
        if row['status']!='playing' or not isinstance(data,dict):abort(409)
        action=data.get('action');nonce=data.get('nonce','');bot=data.get('botSeat');roll=data.get('roll')
        if not valid_action(action) or not isinstance(nonce,str) or not 1<=len(nonce)<=80:abort(400)
        if type(roll) is not int or not 0<=roll<=10**9:abort(400)
        if bot is not None:
            host(row)
            if type(bot) is not int or bot not in bots(row):abort(403)
        if db().execute('SELECT count(*) FROM hotel_commands WHERE room_id=? AND processed=0',(lobby_id,)).fetchone()[0]>=100:abort(429)
        payload={'action':action,'actor':m['seat']-1 if bot is None else bot,'roll':roll}
        db().execute('INSERT OR IGNORE INTO hotel_commands(room_id,user_id,nonce,payload) VALUES(?,?,?,?)',(lobby_id,g.user['id'],nonce,json.dumps(payload)))
        queued=db().execute('SELECT id FROM hotel_commands WHERE room_id=? AND user_id=? AND nonce=?',(lobby_id,g.user['id'],nonce)).fetchone()[0]
        db().commit();return {'queued':True,'id':queued}

    @hotel.post('/raum/<int:lobby_id>/verlassen')
    @login_required
    def leave(lobby_id):
        transaction();row=room(lobby_id);m=member(lobby_id)
        if row['host_user_id']==g.user['id']:db().execute("UPDATE hotel_rooms SET status='closed',revision=revision+1 WHERE id=?",(lobby_id,))
        elif row['status']=='waiting':db().execute('DELETE FROM hotel_members WHERE id=?',(m['id'],));db().execute('UPDATE hotel_rooms SET revision=revision+1 WHERE id=?',(lobby_id,))
        else:db().execute("UPDATE hotel_members SET status='away' WHERE id=?",(m['id'],))
        db().commit();return redirect(url_for('hotel.index'))

    @hotel.post('/raum/<int:lobby_id>/beenden')
    @login_required
    def close(lobby_id):
        transaction();row=room(lobby_id);host(row)
        db().execute("UPDATE hotel_rooms SET status='closed',revision=revision+1 WHERE id=?",(lobby_id,));db().commit()
        return redirect(url_for('hotel.index'))
