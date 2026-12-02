"""Exercise local computer seats through the saved game's real HTTP routes."""
import json
import unittest
from unittest.mock import patch

import test_conquest as fixtures
from conquest_turns import public_game
from conquest_worlds import load_world
from deploy.audit_conquest_sturmreiche_60 import decision


class LocalBotTests(unittest.TestCase):
    setUp = fixtures.ConquestTests.setUp
    tearDown = fixtures.ConquestTests.tearDown
    create_lobby = fixtures.ConquestTests.create_lobby

    def start(self, enabled=True):
        self.app.config['CONQUEST_OFFLINE_BOTS'] = enabled
        self.clock = 1900000000
        self.room = self.create_lobby()
        self.client, self.token = self.clients[0]
        self.base = f'/karten/welteroberung/{self.room}'
        response = self.client.post(self.base + '/einstellungen', data={
            'csrf_token': self.token, 'world_id': 'sturmreiche-60',
            'name': 'Computerprüfung', 'setup_batch': '3'})
        self.assertEqual(response.status_code, 302)
        with patch('conquest._first_player', side_effect=lambda members: (members[0]['id'], [])):
            return self.client.post(self.base + '/starten', data={
                'csrf_token': self.token, 'offline_bots': '1'})

    def status(self):
        return self.client.get(self.base + '/status').get_json()

    def saved(self):
        with self.app.app_context():
            return json.loads(self.app.get_db().execute(
                'SELECT state_json FROM conquest_lobbies WHERE id=?', (self.room,)).fetchone()[0])

    def tick(self, revision):
        self.clock += 1
        with patch('conquest_bots.bot_time', return_value=self.clock):
            return self.client.post(self.base + '/computerzug', data={
                'csrf_token': self.token, 'revision': str(revision)})

    def test_solo_start_has_two_computers_sixty_territories_and_no_new_accounts(self):
        self.assertEqual(self.start().status_code, 302)
        game = self.status()['game']
        self.assertEqual(len(game['territories']), 60)
        self.assertEqual(game['offline_bots'], 2)
        self.assertEqual([a['name'] for a in game['armies'] if a['kind'] == 'bot'], ['Computer Rot', 'Computer Blau'])
        self.assertFalse(game['developer'])
        self.assertIsNone(game['waiting_for_member'])
        self.assertTrue(game['can_act'])
        with self.app.app_context():
            self.assertEqual(self.app.get_db().execute('SELECT count(*) FROM users').fetchone()[0], 3)
        page = self.client.get(self.base).get_data(as_text=True)
        self.assertIn('/computerzug', page)

    def test_disabled_bot_config_rejects_bots_and_keeps_normal_solo_start_disabled(self):
        self.assertEqual(self.start(enabled=False).status_code, 403)
        page = self.client.get(self.base).get_data(as_text=True)
        self.assertNotIn('mit 2 bots starten', page)
        self.assertEqual(self.tick(self.status()['revision']).status_code, 404)

    def test_bot_endpoint_never_plays_for_human_and_rejects_stale_revisions(self):
        self.start()
        before = self.status()
        response = self.tick(before['revision'])
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.status(), before)
        game = before['game']
        target = next(k for k, r in game['territories'].items() if str(r['owner']) == str(game['current_member_id']))
        self.client.post(self.base + '/aktion', data={'csrf_token': self.token,
            'revision': str(before['revision']), 'action': 'place', 'to': target, 'count': 3})
        bot_turn = self.status()
        self.assertTrue(bot_turn['game']['bot_turn'])
        forbidden = self.client.post(self.base + '/aktion', data={'csrf_token': self.token,
            'revision': str(bot_turn['revision']), 'action': 'place', 'to': target, 'count': 3})
        self.assertEqual(forbidden.status_code, 403)
        response = self.tick(bot_turn['revision'])
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()['revision'], bot_turn['revision'] + 1)
        self.assertEqual(self.tick(bot_turn['revision']).status_code, 409)
        self.assertEqual(self.status()['revision'], bot_turn['revision'] + 1)

    def test_saved_bot_game_finishes_setup_and_returns_to_human_after_real_bot_turns(self):
        self.start()
        world = load_world('sturmreiche-60')
        human = str(self.saved()['participants'][0]['id'])
        for step in range(500):
            status = self.status()
            game = status['game']
            self.assertIsNone(game['waiting_for_member'])
            if game['turn_number'] >= 4 and str(game['current_member_id']) == human:
                break
            if game['bot_turn']:
                result = self.tick(status['revision'])
                self.assertEqual(result.status_code, 200, result.get_data(as_text=True))
            else:
                state = self.saved()
                actor = (state.get('battle_request') or {}).get('defender', state['current_member_id'])
                self.assertEqual(str(actor), human)
                _, action, fields = decision(public_game(state, world, actor, False), world)
                result = self.client.post(self.base + '/aktion', data={
                    'csrf_token': self.token, 'revision': str(status['revision']), 'action': action, **fields})
                self.assertEqual(result.status_code, 200, result.get_data(as_text=True))
        else:
            self.fail('The computer round did not return to the human.')
        self.assertTrue(self.status()['game']['can_act'])
        self.assertEqual(self.status()['game']['offline_bots'], 2)
        # Loading the actual table retains the same saved bot game.
        self.assertIn('/computerzug', self.client.get(self.base).get_data(as_text=True))

    def test_computer_defends_human_attack_but_waits_for_human_defense(self):
        self.start()
        state = self.saved()
        human = state['participants'][0]['id']
        world = load_world('sturmreiche-60')
        source = world['territories'][0]['id']
        target = world['territories'][0]['neighbors'][0]
        state.update(phase='attack', dice_mode='manual', current_member_id=human)
        state['territories'][source] = {'owner': human, 'armies': 10}
        state['territories'][target] = {'owner': 'bot-rot', 'armies': 10}
        with self.app.app_context():
            db = self.app.get_db()
            db.execute('UPDATE conquest_lobbies SET state_json=? WHERE id=?', (json.dumps(state), self.room))
            db.commit()
        status = self.status()
        result = self.client.post(self.base + '/aktion', data={'csrf_token': self.token,
            'revision': str(status['revision']), 'action': 'attack', 'from': source, 'to': target, 'dice': 3})
        self.assertEqual(result.status_code, 200)
        pending = result.get_json()
        self.assertTrue(pending['game']['bot_turn'])
        response = self.tick(pending['revision'])
        self.assertEqual(response.status_code, 200)
        self.assertIsNone(response.get_json()['game']['battle_request'])
        self.assertTrue(response.get_json()['game']['last_battle'])
        # Reverse the seats in this isolated test so the real human must defend.
        state = self.saved()
        state['current_member_id'] = 'bot-rot'
        state['territories'][source] = {'owner': 'bot-rot', 'armies': 10}
        state['territories'][target] = {'owner': human, 'armies': 10}
        state['pending_conquest'] = None
        from conquest_turns import apply_action
        apply_action(state, world, 'attack', {'from': source, 'to': target, 'dice': 3}, 'bot-rot', False)
        with self.app.app_context():
            db = self.app.get_db()
            db.execute('UPDATE conquest_lobbies SET state_json=? WHERE id=?', (json.dumps(state), self.room))
            db.commit()
        before = self.status()
        self.assertTrue(before['game']['can_defend'])
        self.assertFalse(before['game']['bot_turn'])
        self.assertEqual(self.tick(before['revision']).get_json()['revision'], before['revision'])
        self.assertEqual(self.status(), before)

    def test_bot_tick_requires_csrf_and_a_game_member(self):
        self.start()
        revision = self.status()['revision']
        self.assertEqual(self.client.post(self.base + '/computerzug', data={'revision': revision}).status_code, 400)
        guest, token = self.clients[1]
        self.assertEqual(guest.post(self.base + '/computerzug', data={'csrf_token': token, 'revision': revision}).status_code, 404)
        self.assertEqual(self.status()['revision'], revision)


class BotSeatTests(unittest.TestCase):
    tearDown = fixtures.ConquestTests.tearDown
    create_lobby = fixtures.ConquestTests.create_lobby

    def setUp(self):
        fixtures.ConquestTests.setUp(self)
        self.app.config['CONQUEST_OFFLINE_BOTS'] = True
        self.room = self.create_lobby()
        self.client, self.token = self.clients[0]
        self.base = f'/karten/welteroberung/{self.room}'

    def post(self, path, **fields):
        return self.client.post(self.base + path, data={'csrf_token': self.token, **fields})

    def status(self):
        return self.client.get(self.base + '/status').get_json()

    def test_fill_remove_refill_and_start_six_seats_without_creating_accounts(self):
        from conquest import _lobby_rows
        for count in range(1, 6):
            self.assertEqual(self.post('/bot-hinzufuegen').status_code, 302)
            members = self.status()['members']
            self.assertEqual(len(members), count + 1)
            self.assertEqual(len({m['color'] for m in members}), count + 1)
        full = self.status()
        page = self.client.get(self.base).get_data(as_text=True)
        self.assertIn('6/6 Plätze belegt', page)
        self.assertIn('disabled>Lobby voll</button>', page)
        self.assertEqual(page.count('>Bot entfernen</button>'), 5)
        self.assertNotIn('mit 2 bots starten', page)
        self.assertEqual(self.post('/bot-hinzufuegen').status_code, 409)
        self.assertEqual(self.status(), full)
        with self.app.app_context():
            rows = _lobby_rows(1)
            self.assertEqual(rows[0]['member_count'], 6)
            self.assertEqual(rows[0]['seat_count'], 6)
            self.assertEqual(self.app.get_db().execute('SELECT COUNT(*) FROM users').fetchone()[0], 3)
        guest, token = self.clients[1]
        guest.post(self.base + '/beitreten', data={'csrf_token': token})
        self.assertEqual(len(self.status()['members']), 6)
        self.assertEqual(self.post('/bot-entfernen', bot_id='bot-3').status_code, 302)
        self.assertEqual(len(self.status()['members']), 5)
        self.assertEqual(self.post('/bot-hinzufuegen').status_code, 302)
        self.assertEqual(self.post('/einstellungen', world_id='sturmreiche-54', dice_mode='manual').status_code, 302)
        self.assertEqual(self.post('/starten').status_code, 302)
        game = self.status()['game']
        self.assertEqual(game['offline_bots'], 5)
        self.assertEqual(len(game['armies']), 6)
        self.assertEqual(len(game['territories']), 54)
        self.assertEqual(game['dice_mode'], 'manual')
        self.assertIsNone(game['waiting_for_member'])
        self.assertEqual(self.post('/bot-entfernen', bot_id='bot-1').status_code, 403)
        self.assertEqual(self.post('/bot-hinzufuegen').status_code, 403)

    def test_mixed_players_and_bots_share_colors_and_keep_seats_in_rematch(self):
        guest, token = self.clients[1]
        self.assertEqual(self.post('/bot-hinzufuegen').status_code, 302)
        self.assertEqual(guest.post(self.base + '/beitreten', data={'csrf_token': token}).status_code, 302)
        self.assertEqual(self.post('/bot-hinzufuegen').status_code, 302)
        members = self.status()['members']
        self.assertEqual(self.post('/einstellungen', own_color=3).status_code, 302)
        self.assertEqual(guest.post(self.base + '/einstellungen', data={'csrf_token': token, 'own_color': 1}).status_code, 302)
        self.assertEqual(guest.post(self.base + '/bot-hinzufuegen', data={'csrf_token': token}).status_code, 403)
        self.assertEqual(guest.post(self.base + '/bot-entfernen', data={'csrf_token': token, 'bot_id': 'bot-1'}).status_code, 403)
        self.assertEqual(self.post('/starten').status_code, 302)
        status = self.status()
        game = status['game']
        self.assertEqual(game['offline_bots'], 2)
        self.assertEqual(len(game['armies']), 4)
        self.assertEqual([a['color_index'] for a in game['armies']], [3, 1, 2, 0])
        self.assertEqual(guest.post(self.base + '/computerzug', data={'csrf_token': token, 'revision': status['revision']}).status_code, 403)
        with self.app.app_context():
            db = self.app.get_db()
            state = json.loads(db.execute('SELECT state_json FROM conquest_lobbies WHERE id=?', (self.room,)).fetchone()[0])
            state.update(phase='completed', winner=None)
            db.execute("UPDATE conquest_lobbies SET status='completed',state_json=? WHERE id=?", (json.dumps(state), self.room))
            db.commit()
        self.assertEqual(self.post('/nochmal', revision=status['revision']).status_code, 302)
        self.assertEqual(len(self.status()['members']), 4)
        self.assertEqual(self.post('/starten').status_code, 302)
        self.assertEqual(self.status()['game']['offline_bots'], 2)

    def test_single_bot_is_enough_to_start_and_bot_seats_require_csrf_and_enabled_feature(self):
        self.assertEqual(self.client.post(self.base + '/bot-hinzufuegen').status_code, 400)
        self.assertEqual(self.post('/starten').status_code, 302)
        self.assertEqual(self.status()['status'], 'waiting')
        self.app.config['CONQUEST_OFFLINE_BOTS'] = False
        self.assertEqual(self.post('/bot-hinzufuegen').status_code, 403)
        self.app.config['CONQUEST_OFFLINE_BOTS'] = True
        self.assertEqual(self.post('/bot-hinzufuegen').status_code, 302)
        self.assertEqual(self.post('/starten').status_code, 302)
        game = self.status()['game']
        self.assertEqual(game['offline_bots'], 1)
        self.assertIn('neutral', [a['id'] for a in game['armies']])
        self.assertEqual(len(game['territories']), 42)
        self.assertIsNone(game['waiting_for_member'])


if __name__ == '__main__':
    unittest.main()
