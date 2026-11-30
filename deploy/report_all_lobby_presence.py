"""Read-only inventory of every lobby store, including all dice variants."""
import argparse
from contextlib import closing
from datetime import datetime, timezone
import json
from pathlib import Path
import sqlite3
import sys
import time

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from game_presence import LOBBY_TABLES, online


def report(database):
    with closing(sqlite3.connect(Path(database).resolve().as_uri()+'?mode=ro', uri=True)) as db:
        db.row_factory = sqlite3.Row
        db.execute('BEGIN')
        now = time.time()
        result = {'checked_at':datetime.now(timezone.utc).isoformat(), 'read_only':True, 'games':{}}
        for game, (rooms, members, key) in LOBBY_TABLES.items():
            groups = ('sandbox','kniffel','maexchen') if game == 'dice' else (None,)
            for variant in groups:
                name = variant if variant else game
                values = []
                where = "status IN ('waiting','countdown','playing','paused')"
                args = ()
                if variant:
                    where += ' AND game_type=?'
                    args = (variant,)
                for room in db.execute(f'SELECT id,status,host_user_id FROM {rooms} WHERE {where} ORDER BY id', args):
                    seats = db.execute(f"SELECT * FROM {members} WHERE {key}=? AND status IN ('active','away')", (room['id'],)).fetchall()
                    present = [m['user_id'] for m in seats if m['status']=='active' and online(
                        db,game,room['id'],m['user_id'],
                        m['last_seen_at'] if 'last_seen_at' in m.keys() and m['last_seen_at'] else m['joined_at'], now=now)]
                    values.append({**dict(room), 'reserved_seats':len(seats), 'present_users':present,
                                   'empty':not present, 'publicly_advertised_after_patch':bool(present)})
                result['games'][name] = values
        result['blackjack'] = [
            {'user_id':r['user_id'], 'online':online(db,'blackjack',0,r['user_id'],r['joined_at'],now=now)}
            for r in db.execute('SELECT user_id,joined_at FROM blackjack_seats')]
        db.rollback()
        return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--database', default='/srv/guesstimate/runtime/quiz.sqlite3')
    args = parser.parse_args()
    print(json.dumps(report(args.database), ensure_ascii=False, indent=2))
