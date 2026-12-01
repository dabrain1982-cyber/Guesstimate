"""Read-only profile summaries and durable records of completed games."""
from __future__ import annotations

import json


def init_achievement_records(db):
    db.execute('''CREATE TABLE IF NOT EXISTS profile_game_records (
        game TEXT NOT NULL, match_key TEXT NOT NULL, user_id INTEGER NOT NULL REFERENCES users(id),
        score INTEGER NOT NULL DEFAULT 0, won INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY(game, match_key, user_id))''')


def profile_statistics(db, user_id, points_for, balance_for, ranks):
    row = db.execute('''SELECT COUNT(*) AS rounds, COALESCE(MAX(score),0) AS best,
        COALESCE(AVG(score),0) AS average FROM attempts WHERE user_id=? AND status='completed' ''',
        (user_id,)).fetchone()
    return dict(points=points_for(user_id), balance=balance_for(user_id),
                rank=next((p['rank'] for p in ranks('all') if p['id'] == user_id), None),
                stats=dict(rounds=row['rounds'], best=int(row['best']), average=round(row['average'])))


def _object(raw):
    if isinstance(raw, dict):
        return raw
    try:
        value = json.loads(raw or '{}')
        return value if isinstance(value, dict) else {}
    except (ValueError, TypeError):
        return {}


def _key(lobby):
    return str(lobby['id']) + ':' + str(lobby['started_at'] or '')


def _kniffel_records(db, lobby, state):
    game = state.get('kniffel')
    if not isinstance(game, dict) or game.get('completed') is not True:
        return []
    from dice_table import KNIFFEL_CATEGORIES, _kniffel_totals
    categories = {key for key, label in KNIFFEL_CATEGORIES}
    sheets = game.get('scores', {})
    if not isinstance(sheets, dict):
        return []
    records = []
    for member in db.execute('SELECT id,user_id FROM dice_table_members WHERE lobby_id=?', (lobby['id'],)):
        scores = sheets.get(str(member['id']))
        if (isinstance(scores, dict) and set(scores) == categories
                and all(type(value) is int and value >= 0 for value in scores.values())):
            records.append(('kniffel', _key(lobby), member['user_id'], _kniffel_totals(scores)['total'], 0))
    return records


def _perfect_records(db, lobby):
    if lobby['status'] != 'completed':
        return []
    members = db.execute("SELECT user_id,score FROM nerd_members WHERE lobby_id=? AND status='active'",
                         (lobby['id'],)).fetchall()
    if not members:
        return []
    best = max(int(member['score']) for member in members)
    return [('perfect', _key(lobby), member['user_id'], int(member['score']), 1)
            for member in members if int(member['score']) == best]


def _conquest_records(db, lobby, state):
    winner = state.get('winner')
    if state.get('developer_test') or state.get('phase') != 'completed' or not isinstance(winner, dict):
        return []
    member = db.execute('SELECT user_id FROM conquest_members WHERE id=? AND lobby_id=?',
                        (winner.get('member_id'), lobby['id'])).fetchone()
    return [('conquest', _key(lobby), member['user_id'], 0, 1)] if member else []


def _hotel_records(db, room, snapshot):
    if snapshot.get('format') != 'hotel-3d-rules':
        return []
    state = snapshot.get('state', {})
    if not isinstance(state, dict):
        return []
    winner = state.get('winner')
    out = state.get('out')
    if (state.get('phase') != 'gameover' or type(winner) is not int
            or not isinstance(out, list) or not 0 <= winner < len(out) or out[winner]):
        return []
    member = db.execute('SELECT user_id FROM hotel_members WHERE room_id=? AND seat=?',
                        (room['id'], winner + 1)).fetchone()
    # Computer seats have no account and never receive a player's trophy.
    return [('hotel', str(room['id']), member['user_id'], 0, 1)] if member else []


def _store(db, records):
    if records:
        init_achievement_records(db)
        db.executemany('INSERT OR IGNORE INTO profile_game_records(game,match_key,user_id,score,won) VALUES(?,?,?,?,?)', records)


def record_kniffel_result(db, lobby_id, state):
    game = state.get('kniffel')
    if not isinstance(game, dict) or game.get('completed') is not True:
        return
    lobby = db.execute('SELECT id,started_at FROM dice_table_lobbies WHERE id=?', (lobby_id,)).fetchone()
    if lobby:
        _store(db, _kniffel_records(db, lobby, state))


def record_perfect_result(db, lobby_id):
    lobby = db.execute('SELECT id,status,started_at FROM nerd_lobbies WHERE id=?', (lobby_id,)).fetchone()
    if lobby:
        _store(db, _perfect_records(db, lobby))


def record_conquest_result(db, lobby):
    _store(db, _conquest_records(db, lobby, _object(lobby['state_json'])))


def record_hotel_result(db, room, snapshot):
    _store(db, _hotel_records(db, room, snapshot))


def _available_records(db):
    tables = {row[0] for row in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
    records = []
    if {'dice_table_lobbies', 'dice_table_members'} <= tables:
        for lobby in db.execute("SELECT id,started_at,state_json FROM dice_table_lobbies WHERE game_type='kniffel' AND state_json IS NOT NULL").fetchall():
            records.extend(_kniffel_records(db, lobby, _object(lobby['state_json'])))
    if {'nerd_lobbies', 'nerd_members'} <= tables:
        for lobby in db.execute("SELECT id,status,started_at FROM nerd_lobbies WHERE status='completed'").fetchall():
            records.extend(_perfect_records(db, lobby))
    if {'conquest_lobbies', 'conquest_members'} <= tables:
        for lobby in db.execute('SELECT id,started_at,state_json FROM conquest_lobbies WHERE state_json IS NOT NULL').fetchall():
            records.extend(_conquest_records(db, lobby, _object(lobby['state_json'])))
        if 'conquest_game_history' in tables:
            for row in db.execute('SELECT lobby_id AS id,started_at,state_json FROM conquest_game_history').fetchall():
                records.extend(_conquest_records(db, row, _object(row['state_json'])))
    if {'hotel_rooms', 'hotel_members'} <= tables:
        for room in db.execute('SELECT id,snapshot FROM hotel_rooms WHERE snapshot IS NOT NULL').fetchall():
            records.extend(_hotel_records(db, room, _object(room['snapshot'])))
    return records


def _all_records(db):
    init_rows = db.execute('SELECT game,match_key,user_id,score,won FROM profile_game_records').fetchall()
    result = {(row['game'], row['match_key'], row['user_id']): tuple(row) for row in init_rows}
    frozen_matches = {(row['game'], row['match_key']) for row in init_rows}
    for record in _available_records(db):
        if record[:2] not in frozen_matches:
            result[record[:3]] = record
    return list(result.values())


def backfill_achievement_records(db):
    init_achievement_records(db)
    _store(db, _all_records(db))


def game_totals(db, user_id):
    totals = dict(kniffel_best=None, perfect=0, conquest=0, hotel=0)
    for game, match_key, owner, score, won in _all_records(db):
        if owner != user_id:
            continue
        if game == 'kniffel':
            totals['kniffel_best'] = max(score, totals['kniffel_best'] if totals['kniffel_best'] is not None else score)
        elif game in totals:
            totals[game] += won
    return totals
