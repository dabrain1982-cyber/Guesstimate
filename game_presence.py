"""Connection leases, separate from saved participation and game state."""
import time
from flask import abort, current_app, g, request

TTL = 90

# All seven storage models (the dice model serves three separate lobby types).
# Saved membership is deliberately independent of a browser connection.
LOBBY_TABLES = {
    'traders': ('pc_game_rooms', 'pc_game_members', 'room_id'),
    'conquest': ('conquest_lobbies', 'conquest_members', 'lobby_id'),
    'fugger': ('fugger_rooms', 'fugger_members', 'room_id'),
    'party': ('party_lobbies', 'party_members', 'lobby_id'),
    'perfect': ('nerd_lobbies', 'nerd_members', 'lobby_id'),
    'cards': ('card_table_lobbies', 'card_table_members', 'lobby_id'),
    'dice': ('dice_table_lobbies', 'dice_table_members', 'lobby_id'),
}
OVERVIEW_GAMES = {
    'party_index': 'party', 'nerd_index': 'perfect',
    'card_table_index': 'cards', 'dice_table_index': 'dice',
    'kniffel_index': 'dice', 'maexchen_index': 'dice',
    'fugger_index': 'fugger',
}
PAGE_GAMES = {
    'traders_lobby': 'traders', 'traders_room': 'traders', 'traders_status': 'traders',
    'conquest_lobby': 'conquest', 'conquest_room': 'conquest', 'conquest_status': 'conquest',
    'fugger_lobby': 'fugger', 'fugger_room': 'fugger', 'fugger_status': 'fugger',
    'party_lobby': 'party', 'party_status': 'party',
    'nerd_lobby': 'perfect', 'nerd_status': 'perfect',
    'card_table_lobby': 'cards', 'card_table_status': 'cards',
    'dice_table_lobby': 'dice', 'kniffel_lobby': 'dice', 'maexchen_lobby': 'dice',
    'dice_table_status': 'dice', 'blackjack_table': 'blackjack',
}

def member_exists(db, game, room, user):
    if game == 'blackjack':
        return room == 0 and bool(db.execute(
            'SELECT 1 FROM blackjack_seats WHERE user_id=?', (user,)).fetchone())
    if game not in LOBBY_TABLES:
        return False
    rooms, members, key = LOBBY_TABLES[game]
    return bool(db.execute(f'''SELECT 1 FROM {members} m JOIN {rooms} r ON r.id=m.{key}
        WHERE m.{key}=? AND m.user_id=? AND m.status='active'
        AND r.status IN ('waiting','countdown','playing','paused')''', (room, user)).fetchone())

def init_presence(db):
    db.execute("""CREATE TABLE IF NOT EXISTS game_presence (
        game TEXT NOT NULL, room_id INTEGER NOT NULL, user_id INTEGER NOT NULL,
        client TEXT NOT NULL, seen REAL NOT NULL,
        PRIMARY KEY(game,room_id,user_id,client))""")
    db.execute('CREATE INDEX IF NOT EXISTS game_presence_seen ON game_presence(game,room_id,user_id,seen)')

def touch(db, game, room, user, client='join', *, leaving=False):
    # A tab can release only its own lease; other open tabs remain present.
    if client != 'join':
        db.execute("DELETE FROM game_presence WHERE game=? AND room_id=? AND user_id=? AND client='join'", (game,room,user))
    if leaving:
        # Keep an expired lease: deleting the final tab must not resurrect the
        # joined_at grace period, especially immediately after a fresh join.
        db.execute('UPDATE game_presence SET seen=0 WHERE game=? AND room_id=? AND user_id=? AND client=?', (game,room,user,client))
    else:
        db.execute('INSERT INTO game_presence VALUES(?,?,?,?,?) ON CONFLICT(game,room_id,user_id,client) DO UPDATE SET seen=excluded.seen', (game,room,user,client,time.time()))

def release(db, game, room, user):
    db.execute('DELETE FROM game_presence WHERE game=? AND room_id=? AND user_id=?', (game,room,user))

def online(db, game, room, user, joined_at=None, *, now=None):
    now = time.time() if now is None else now
    row = db.execute('SELECT max(seen) FROM game_presence WHERE game=? AND room_id=? AND user_id=?', (game,room,user)).fetchone()
    if row[0] is not None:
        return row[0] > now-TTL
    # Fresh legacy joins survive a brief navigation before their first heartbeat.
    if joined_at:
        from datetime import datetime
        try:
            return datetime.fromisoformat(joined_at).timestamp() > now-TTL
        except (ValueError,TypeError):
            pass
    return False

def overview(db, game, rows, viewer):
    result=[]
    _, table, column = LOBBY_TABLES[game]
    now = time.time()
    for source in rows:
        row=dict(source)
        members=db.execute(f'SELECT * FROM {table} WHERE {column}=?', (row['id'],)).fetchall()
        seats = [m for m in members if m['status'] in ('active', 'away')]
        row['reserved_count']=len(seats)
        row['seat_count']=len(seats)
        row['member_count']=sum(m['status']=='active' and online(
            db,game,row['id'],m['user_id'],
            m['last_seen_at'] if 'last_seen_at' in m.keys() and m['last_seen_at'] else m['joined_at'],
            now=now) for m in seats)
        row['saved_empty']=row['member_count']==0
        # Empty rooms are kept for their members; they are never advertised as open.
        if row['member_count'] or row.get('is_member') or row.get('is_reserved'):
            result.append(row)
    return result

def prune_waiting(db, game):
    # Only unstarted seats expire. Saved/started participants are never removed.
    rooms, members, key = ('pc_game_rooms','pc_game_members','room_id') if game=='traders' else ('conquest_lobbies','conquest_members','lobby_id')
    for row in db.execute(f"SELECT m.* FROM {members} m JOIN {rooms} r ON r.id=m.{key} WHERE r.status='waiting'").fetchall():
        if not online(db,game,row[key],row['user_id'],row['joined_at']):
            if game=='traders':
                db.execute(f'DELETE FROM {members} WHERE id=?',(row['id'],))
            else:
                db.execute(f"UPDATE {members} SET status='left' WHERE id=?",(row['id'],))
    for room in db.execute(f"SELECT * FROM {rooms} WHERE status='waiting'").fetchall():
        active=db.execute(f"SELECT user_id FROM {members} WHERE {key}=? AND status='active' ORDER BY id",(room['id'],)).fetchall()
        if not active:
            db.execute(f"UPDATE {rooms} SET status='closed',revision=revision+1 WHERE id=?",(room['id'],))
        elif room['host_user_id'] not in {m['user_id'] for m in active}:
            db.execute(f'UPDATE {rooms} SET host_user_id=?,revision=revision+1 WHERE id=?',(active[0]['user_id'],room['id']))

def free_idle_blackjack(db, state, *, now=None):
    changed=False
    # Never invoke leave_round: expiry must not forfeit a hand or book money.
    for row in db.execute('SELECT * FROM blackjack_seats').fetchall():
        uid=str(row['user_id'])
        if online(db,'blackjack',0,row['user_id'],row['joined_at'],now=now):
            continue
        if state['bets'].get(uid) or (state['phase'] in ('turn','insurance') and any(p['uid']==uid for p in state['players'])):
            continue
        db.execute('DELETE FROM blackjack_seats WHERE user_id=?',(row['user_id'],))
        release(db,'blackjack',0,row['user_id'])
        changed=True
    return changed

def register_presence(app, login_required, require_csrf):
    @app.context_processor
    def presence_context():
        return {'presence_game': PAGE_GAMES.get(request.endpoint)}

    @app.after_request
    def record_room_visit(response):
        # Existing tabs also renew through their normal status polling when a
        # patch is activated; they need not reload to gain the new script.
        game = PAGE_GAMES.get(request.endpoint)
        if game and game != 'blackjack' and request.method == 'GET' and response.status_code == 200 and getattr(g, 'user', None):
            room = (request.view_args or {}).get('lobby_id')
            db = current_app.get_db()
            if room and member_exists(db, game, room, g.user['id']):
                seen = db.execute('SELECT seen FROM game_presence WHERE game=? AND room_id=? AND user_id=? AND client=?',
                    (game, room, g.user['id'], 'visit')).fetchone()
                if seen is None or seen[0] < time.time()-3:
                    touch(db, game, room, g.user['id'], 'visit')
                    db.commit()
        return response

    @app.post('/karten/anwesenheit')
    @login_required
    def game_presence():
        require_csrf()
        game=request.form.get('game')
        client=request.form.get('client','')
        try: room=int(request.form.get('room','0'))
        except ValueError: abort(400)
        if len(client)<8 or len(client)>80: abort(400)
        db=current_app.get_db()
        if game not in LOBBY_TABLES and game != 'blackjack': abort(400)
        if game == 'blackjack' and room != 0: abort(400)
        member = member_exists(db, game, room, g.user['id'])
        if member:
            touch(db,game,room,g.user['id'],client,leaving=request.form.get('leaving')=='1')
            if game == 'party' and request.form.get('leaving') != '1':
                # Classic's existing cleanup uses this timestamp as well.
                from datetime import datetime
                db.execute('UPDATE party_members SET last_seen_at=? WHERE lobby_id=? AND user_id=?',
                    (datetime.now().isoformat(), room, g.user['id']))
            db.commit()
        return {'ok':True,'seated':bool(member)}
