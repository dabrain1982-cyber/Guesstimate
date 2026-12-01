"""Completed outcomes, record persistence, and correct account/seat mapping."""
import json
from pathlib import Path
import tempfile
import unittest

from app import create_app
from dice_table import KNIFFEL_CATEGORIES
from profile_achievements import (game_totals, record_kniffel_result,
                                  record_perfect_result, record_conquest_result,
                                  record_hotel_result)


class AchievementTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.app = create_app({'TESTING': True, 'SECRET_KEY': 'achievement-fixture',
                               'DATABASE': str(Path(self.temp.name) / 'fixture.sqlite3')})
        self.context = self.app.app_context()
        self.context.push()
        self.db = self.app.get_db()
        for i in range(1, 4):
            self.db.execute('INSERT INTO users(id,username,display_name,pin_hash,created_at) VALUES(?,?,?,?,?)',
                            (i, 'fixture'+str(i), 'Spieler '+str(i), 'test-only', '2026-01-01'))
        self.db.commit()

    def tearDown(self):
        self.context.pop()
        self.temp.cleanup()

    def test_completed_kniffel_includes_bonus_and_is_recorded_once(self):
        self.db.execute("INSERT INTO dice_table_lobbies(id,name,host_user_id,game_type,created_at,started_at) VALUES(1,'fixture',1,'kniffel','2026-01-01','2026-01-01')")
        self.db.execute("INSERT INTO dice_table_members(id,lobby_id,user_id,joined_at) VALUES(10,1,1,'2026-01-01')")
        scores = {key: 0 for key, label in KNIFFEL_CATEGORIES}
        scores.update(ones=3, twos=6, threes=9, fours=12, fives=15, sixes=18, chance=24, five_kind=50)
        state = {'kniffel': {'completed': True, 'scores': {'10': scores}}}
        record_kniffel_result(self.db, 1, state)
        record_kniffel_result(self.db, 1, state)
        self.assertEqual(game_totals(self.db, 1)['kniffel_best'], 172)
        self.assertEqual(self.db.execute('SELECT COUNT(*) FROM profile_game_records').fetchone()[0], 1)
        self.db.execute("UPDATE dice_table_members SET status='left'")
        self.db.execute("UPDATE dice_table_lobbies SET status='abandoned',state_json=NULL")
        self.assertEqual(game_totals(self.db, 1)['kniffel_best'], 172)

    def test_incomplete_kniffel_and_unknown_scores_are_not_records(self):
        self.db.execute("INSERT INTO dice_table_lobbies(id,name,host_user_id,game_type,created_at,started_at) VALUES(1,'fixture',1,'kniffel','2026-01-01','2026-01-01')")
        self.db.execute("INSERT INTO dice_table_members(id,lobby_id,user_id,joined_at) VALUES(10,1,1,'2026-01-01')")
        record_kniffel_result(self.db, 1, {'kniffel': {'completed': True, 'scores': {'10': {'chance': 999}}}})
        self.assertIsNone(game_totals(self.db, 1)['kniffel_best'])
        self.assertEqual(game_totals(self.db, 1)['perfect'], 0)

    def test_perfect_shared_first_place_survives_leaving_and_never_doubles(self):
        self.db.execute("INSERT INTO nerd_lobbies(id,name,host_user_id,status,created_at,started_at) VALUES(1,'fixture',1,'completed','2026-01-01','2026-01-01')")
        for uid, score in ((1, 1000), (2, 1000), (3, 200)):
            self.db.execute('INSERT INTO nerd_members(lobby_id,user_id,score,joined_at) VALUES(1,?,?,?)', (uid, score, '2026-01-01'))
        record_perfect_result(self.db, 1)
        record_perfect_result(self.db, 1)
        self.db.execute("UPDATE nerd_members SET status='left'")
        self.db.execute("UPDATE nerd_lobbies SET status='abandoned'")
        self.assertEqual(game_totals(self.db, 1)['perfect'], 1)
        self.assertEqual(game_totals(self.db, 2)['perfect'], 1)
        self.assertEqual(game_totals(self.db, 3)['perfect'], 0)

    def test_conquest_current_and_archive_are_one_win_and_tests_do_not_count(self):
        state = {'phase': 'completed', 'winner': {'member_id': 10}}
        self.db.execute("INSERT INTO conquest_lobbies(id,name,host_user_id,status,created_at,started_at,state_json) VALUES(1,'fixture',1,'completed','2026-01-01','2026-01-01',?)", (json.dumps(state),))
        self.db.execute("INSERT INTO conquest_members(id,lobby_id,user_id,joined_at) VALUES(10,1,2,'2026-01-01')")
        self.db.execute("INSERT INTO conquest_game_history(lobby_id,completed_revision,state_json,started_at) VALUES(1,5,?,'2026-01-01')", (json.dumps(state),))
        self.assertEqual(game_totals(self.db, 2)['conquest'], 1)
        record_conquest_result(self.db, self.db.execute('SELECT * FROM conquest_lobbies WHERE id=1').fetchone())
        self.assertEqual(game_totals(self.db, 2)['conquest'], 1)
        state['developer_test'] = True
        self.db.execute("UPDATE conquest_lobbies SET started_at='2026-01-02',state_json=?", (json.dumps(state),))
        self.assertEqual(game_totals(self.db, 2)['conquest'], 1)

    def hotel_fixture(self):
        from hotel_rules_rooms import SCHEMA, MEMBERS
        self.db.executescript(SCHEMA)
        self.db.execute(MEMBERS)
        self.db.execute("INSERT INTO hotel_rooms(id,name,host_user_id,created_at) VALUES(1,'fixture',1,'2026-01-01')")
        self.db.execute("INSERT INTO hotel_members(room_id,user_id,seat,joined_at) VALUES(1,2,1,'2026-01-01')")

    def test_hotel_seat_zero_is_real_winner_and_repeated_snapshot_counts_once(self):
        self.hotel_fixture()
        snap = {'format': 'hotel-3d-rules', 'state': {'phase': 'gameover', 'winner': 0, 'out': [False, True, True, True]}}
        room = self.db.execute('SELECT * FROM hotel_rooms WHERE id=1').fetchone()
        record_hotel_result(self.db, room, snap)
        record_hotel_result(self.db, room, snap)
        self.assertEqual(game_totals(self.db, 2)['hotel'], 1)
        self.assertEqual(game_totals(self.db, 1)['hotel'], 0)

    def test_computer_hotel_victory_is_not_assigned_to_host(self):
        self.hotel_fixture()
        snap = {'format': 'hotel-3d-rules', 'state': {'phase': 'gameover', 'winner': 1, 'out': [True, False, True, True]}}
        room = self.db.execute('SELECT * FROM hotel_rooms WHERE id=1').fetchone()
        record_hotel_result(self.db, room, snap)
        self.assertEqual(game_totals(self.db, 1)['hotel'], 0)
        self.assertEqual(game_totals(self.db, 2)['hotel'], 0)

    def test_profile_count_reads_do_not_write(self):
        before = '\n'.join(self.db.iterdump())
        game_totals(self.db, 1)
        game_totals(self.db, 2)
        self.assertEqual(before, '\n'.join(self.db.iterdump()))


if __name__ == '__main__':
    unittest.main()
