"""Public attack previews and surrender through independent authenticated seats."""
import json
import unittest
from unittest.mock import patch

import test_conquest as fixtures


class ConquestClarityTests(unittest.TestCase):
    setUp = fixtures.ConquestTests.setUp
    tearDown = fixtures.ConquestTests.tearDown
    create_lobby = fixtures.ConquestTests.create_lobby
    action = fixtures.ConquestTests.action

    def status(self, lobby, player=0):
        return self.clients[player][0].get(f'/karten/welteroberung/{lobby}/status').get_json()

    def stored(self, lobby):
        with self.app.app_context():
            row = self.app.get_db().execute('SELECT * FROM conquest_lobbies WHERE id=?', (lobby,)).fetchone()
            return dict(row), json.loads(row['state_json'])

    def save(self, lobby, state):
        with self.app.app_context():
            db = self.app.get_db()
            db.execute('UPDATE conquest_lobbies SET state_json=? WHERE id=?', (json.dumps(state), lobby))
            db.commit()

    def playing(self, count=3, setup=False):
        lobby = self.create_lobby()
        for client, token in self.clients[1:count]:
            client.post(f'/karten/welteroberung/{lobby}/beitreten', data={'csrf_token': token})
        client, token = self.clients[0]
        client.post(f'/karten/welteroberung/{lobby}/starten', data={'csrf_token': token})
        _, state = self.stored(lobby)
        ids = [str(p['id']) for p in state['participants']]
        state.update(current_member_id=ids[0], victory_mode='world')
        if not setup:
            state.update(phase='attack', remaining=0)
        for i, row in enumerate(state['territories'].values()):
            row.update(owner=ids[i % count], armies=3)
        state['territories']['alaska'].update(owner=ids[0], armies=7)
        state['territories']['kamtschatka'].update(owner=ids[1], armies=4)
        self.save(lobby, state)
        return lobby, ids

    def select(self, lobby, player=0, **values):
        client, token = self.clients[player]
        revision = values.pop('revision', self.status(lobby, player)['revision'])
        return client.post(f'/karten/welteroberung/{lobby}/angriffsauswahl',
                           data={'csrf_token': token, 'revision': revision, **values})

    def test_all_viewers_share_source_targets_and_clear_without_a_game_move(self):
        lobby, _ = self.playing()
        before, state = self.stored(lobby)
        self.assertEqual(self.select(lobby, **{'from': 'alaska', 'to': 'kamtschatka'}).status_code, 200)
        previews = [self.status(lobby, i)['game']['attack_intent'] for i in range(3)]
        self.assertEqual(previews[0], previews[1])
        self.assertEqual(previews[1], previews[2])
        self.assertIn('kamtschatka', previews[0]['targets'])
        self.assertEqual(previews[0]['to'], 'kamtschatka')
        after, stored = self.stored(lobby)
        self.assertEqual(after['revision'], before['revision'])
        self.assertEqual(stored, state)
        self.assertEqual(self.select(lobby).status_code, 200)
        self.assertIsNone(self.status(lobby, 2)['game']['attack_intent'])

    def test_preview_rejects_other_players_stale_revision_invalid_source_and_friendly_target(self):
        lobby, ids = self.playing()
        self.assertEqual(self.select(lobby, player=1, **{'from': 'alaska'}).status_code, 403)
        self.assertEqual(self.select(lobby, revision=-1, **{'from': 'alaska'}).status_code, 409)
        self.assertEqual(self.select(lobby, **{'from': 'kamtschatka'}).status_code, 400)
        self.assertEqual(self.select(lobby, **{'from': 'alaska', 'to': 'brasilien'}).status_code, 400)
        _, state = self.stored(lobby)
        state['territories']['kamtschatka']['owner'] = ids[0]
        self.save(lobby, state)
        self.assertEqual(self.select(lobby, **{'from': 'alaska', 'to': 'kamtschatka'}).status_code, 400)
        client, _ = self.clients[0]
        self.assertEqual(client.post(f'/karten/welteroberung/{lobby}/angriffsauswahl', data={'revision': 1}).status_code, 400)

    def test_preview_does_not_survive_a_game_revision_or_phase_change(self):
        lobby, _ = self.playing()
        self.select(lobby, **{'from': 'alaska', 'to': 'kamtschatka'})
        self.assertEqual(self.action(lobby, 'advance').status_code, 200)
        self.assertIsNone(self.status(lobby, 1)['game']['attack_intent'])
        self.assertEqual(self.select(lobby, **{'from': 'alaska'}).status_code, 409)

    def test_active_player_surrenders_without_losing_or_adding_troops_and_next_player_takes_over(self):
        lobby, ids = self.playing()
        _, state = self.stored(lobby)
        state['hands'][ids[0]] = [state['card_deck'].pop()]
        self.save(lobby, state)
        old = {key: row.copy() for key, row in state['territories'].items()}
        self.assertEqual(self.action(lobby, 'surrender').status_code, 200)
        game = self.status(lobby)['game']
        self.assertEqual(str(game['current_member_id']), ids[1])
        self.assertEqual(game['phase'], 'reinforce')
        self.assertFalse(game['can_surrender'])
        self.assertFalse(game['can_act'])
        self.assertTrue(game['armies'][0]['surrendered'])
        for key, row in game['territories'].items():
            self.assertEqual(row['armies'], old[key]['armies'])
            self.assertEqual(str(row['owner']), 'neutral' if str(old[key]['owner']) == ids[0] else str(old[key]['owner']))
        _, stored = self.stored(lobby)
        self.assertEqual(stored['hands'][ids[0]], [])
        self.assertIn(state['hands'][ids[0]][0], stored['card_discard'])
        self.assertEqual(self.action(lobby, 'surrender').status_code, 403)
        self.assertEqual(self.action(lobby, 'place', to='alaska', count=1).status_code, 403)

    def test_waiting_player_can_surrender_and_last_active_player_wins_immediately(self):
        lobby, ids = self.playing()
        self.assertEqual(self.action(lobby, 'surrender', client_index=1).status_code, 200)
        self.assertEqual(str(self.status(lobby)['game']['current_member_id']), ids[0])
        self.assertEqual(self.action(lobby, 'surrender', client_index=2).status_code, 200)
        payload = self.status(lobby)
        self.assertEqual(payload['status'], 'completed')
        self.assertEqual(payload['game']['winner']['member_id'], ids[0])
        self.assertFalse(payload['game']['can_surrender'])
        self.assertTrue(any(row['owner'] == 'neutral' for row in payload['game']['territories'].values()))

    def test_surrender_during_setup_ends_duel_immediately(self):
        lobby, ids = self.playing(count=2, setup=True)
        self.assertEqual(self.action(lobby, 'surrender', client_index=0).status_code, 200)
        self.assertEqual(self.status(lobby, 1)['game']['winner']['member_id'], ids[1])

    def test_surrendered_armies_can_be_attacked_and_only_defend_existing_units(self):
        lobby, ids = self.playing()
        self.action(lobby, 'surrender', client_index=1)
        with patch('conquest_turns.secrets.randbelow', side_effect=[5, 5, 5, 0, 0]):
            response = self.action(lobby, 'attack', **{'from': 'alaska', 'to': 'kamtschatka', 'dice': 3})
        self.assertEqual(response.status_code, 200)
        game = self.status(lobby)['game']
        self.assertEqual(game['territories']['kamtschatka']['armies'], 2)
        self.assertEqual(game['territories']['kamtschatka']['owner'], 'neutral')
        self.assertIsNone(game['battle_request'])
        self.assertEqual(game['last_battle']['defenderId'], 'neutral')

    def test_surrender_with_pending_occupation_moves_minimum_existing_troops_then_neutralises(self):
        lobby, ids = self.playing()
        _, state = self.stored(lobby)
        state['territories']['kamtschatka'].update(owner=ids[0], armies=0)
        state['pending_conquest'] = {'from': 'alaska', 'to': 'kamtschatka', 'min': 3, 'max': 6, 'defeated_owner': ids[1]}
        total = sum(row['armies'] for row in state['territories'].values())
        self.save(lobby, state)
        self.assertEqual(self.action(lobby, 'surrender').status_code, 200)
        game = self.status(lobby)['game']
        self.assertEqual(sum(row['armies'] for row in game['territories'].values()), total)
        self.assertEqual(game['territories']['alaska']['armies'], 4)
        self.assertEqual(game['territories']['kamtschatka']['armies'], 3)
        self.assertIsNone(game['pending_conquest'])

    def test_last_active_player_also_wins_after_a_later_elimination_with_neutral_survivors(self):
        lobby, ids = self.playing()
        _, state = self.stored(lobby)
        state['surrendered'] = [ids[2]]
        for row in state['territories'].values():
            if str(row['owner']) == ids[2]:
                row.update(owner='neutral', neutral_from=ids[2])
            else:
                row['owner'] = ids[0]
        state['territories']['kamtschatka'].update(owner=ids[1], armies=1)
        self.save(lobby, state)
        with patch('conquest_turns.secrets.randbelow', side_effect=[5, 5, 5, 0]):
            self.assertEqual(self.action(lobby, 'attack', **{'from':'alaska','to':'kamtschatka','dice':3}).status_code, 200)
        self.assertIsNone(self.status(lobby)['game']['winner'])
        self.assertEqual(self.action(lobby, 'occupy', count=3).status_code, 200)
        self.assertEqual(self.status(lobby)['game']['winner']['member_id'], ids[0])

    def test_surrender_in_three_player_setup_skips_unused_units_and_preserves_turn_order(self):
        lobby, ids = self.playing(setup=True)
        self.assertEqual(self.action(lobby, 'surrender').status_code, 200)
        game = self.status(lobby, 1)['game']
        self.assertEqual(game['phase'], 'setup')
        self.assertEqual(str(game['current_member_id']), ids[1])
        self.assertEqual(game['setup']['remaining'][ids[0]], 0)
        target = next(key for key,row in game['territories'].items() if str(row['owner']) == ids[1])
        self.assertEqual(self.action(lobby, 'place', client_index=1, to=target, count=1).status_code, 200)
        self.assertEqual(str(self.status(lobby)['game']['current_member_id']), ids[2])

    def test_legacy_pending_defense_is_resolved_for_a_neutral_defender_or_cancelled_for_a_surrendered_attacker(self):
        for resigning in (0, 1):
            with self.subTest(resigning=resigning):
                lobby, ids = self.playing()
                _, state = self.stored(lobby)
                state['battle_request'] = {'from':'alaska','to':'kamtschatka','dice':3,'defender':ids[1]}
                self.save(lobby, state)
                total = sum(row['armies'] for row in state['territories'].values())
                rolls = [5,5,5,0,0] if resigning == 1 else AssertionError('A cancelled attack must not roll')
                with patch('conquest_turns.secrets.randbelow', side_effect=rolls):
                    self.assertEqual(self.action(lobby, 'surrender', client_index=resigning).status_code, 200)
                game = self.status(lobby)['game']
                self.assertIsNone(game['battle_request'])
                if resigning == 1:
                    self.assertEqual(game['last_battle']['defenderId'], 'neutral')
                    self.assertEqual(game['territories']['kamtschatka']['armies'], 2)
                else:
                    self.assertIsNone(game['last_battle'])
                    self.assertEqual(sum(row['armies'] for row in game['territories'].values()), total)


if __name__ == '__main__':
    unittest.main()
