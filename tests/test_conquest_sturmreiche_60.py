"""Exercise the new board through the same rules and saved lobby as older maps."""
from collections import Counter
import json
import unittest
from unittest.mock import patch

from conquest import _prepare_automatic_state
from conquest_cards import catalog
from conquest_setup import setup_remaining, setup_target
from conquest_turns import apply_action, hydrate, reinforcement
from conquest_victory import mission_complete, check_victory
from conquest_worlds import load_world
import test_conquest as fixtures


class SturmreicheRulesTests(unittest.TestCase):
    def setUp(self):
        self.world = load_world('sturmreiche-60')
        self.rows = {row['id']: row for row in self.world['territories']}

    def state(self, phase='attack'):
        state = {'participants': [{'id': '1', 'name': 'A'}, {'id': '2', 'name': 'B'}, {'id': '3', 'name': 'C'}],
                 'current_member_id': '1', 'phase': phase, 'world_id': self.world['id'],
                 'territories': {key: {'owner': '2', 'armies': 3} for key in self.rows}}
        hydrate(state, self.world, [], 'world')
        return state

    def test_exact_plan_graph_has_60_cells_104_routes_and_39_closed_borders(self):
        self.assertEqual(len(self.rows), 60)
        self.assertEqual(len({r['name'] for r in self.rows.values()}), 60)
        routes = self.world['presentation']['routes']
        route_pairs = {frozenset(r['ends']) for r in routes}
        graph_pairs = {frozenset((key, other)) for key, row in self.rows.items() for other in row['neighbors']}
        self.assertEqual(len(routes), 104)
        self.assertEqual(len(self.world['seaConnections']), 8)
        # The northern island pair now shares a land neck; its existing edge remains.
        self.assertEqual(next(r for r in routes if r.get('id')=='S1')['type'], 'road')
        self.assertEqual(route_pairs, graph_pairs)
        self.assertEqual(sum(not b['crossing'] for b in self.world['presentation']['blockades']), 39)
        self.assertNotIn('knochenmulde', self.rows['steinfaust']['neighbors'])
        self.assertIn('bernsteinwacht', self.rows['hirschfurt']['neighbors'])
        for removed in [None, *self.rows]:
            remaining = set(self.rows) - {removed}
            todo = [next(iter(remaining))]; seen = set()
            while todo:
                key = todo.pop()
                if key in seen: continue
                seen.add(key)
                todo.extend(n for n in self.rows[key]['neighbors'] if n != removed)
            self.assertEqual(seen, remaining, removed)

    def test_every_closed_border_rejects_attack_and_fortify_in_both_directions(self):
        for barrier in self.world['presentation']['blockades']:
            if barrier['crossing']: continue
            a, b = barrier['ends']
            for source, target in [(a, b), (b, a)]:
                for action, phase in [('attack', 'attack'), ('fortify', 'fortify')]:
                    with self.subTest(border=(source, target), action=action):
                        state = self.state(phase)
                        state['territories'][source] = {'owner': '1', 'armies': 8}
                        state['territories'][target]['owner'] = '1' if action == 'fortify' else '2'
                        before = json.dumps(state, sort_keys=True)
                        with self.assertRaisesRegex(ValueError, 'direkte Nachbarn'):
                            apply_action(state, self.world, action, {'from': source, 'to': target, 'count': 2, 'dice': 3}, 1, False)
                        self.assertEqual(json.dumps(state, sort_keys=True), before)

    def test_every_drawn_route_allows_attack_and_friendly_movement_both_ways(self):
        for route in self.world['presentation']['routes']:
            a, b = route['ends']
            for source, target in [(a, b), (b, a)]:
                with self.subTest(route=(source, target)):
                    state = self.state()
                    state['territories'][source] = {'owner': '1', 'armies': 8}
                    with patch('conquest_turns.secrets.randbelow', return_value=5):
                        result = apply_action(state, self.world, 'attack', {'from': source, 'to': target, 'dice': 3}, 1, False)
                    self.assertEqual((result['from'], result['to']), (source, target))
                    self.assertEqual(state['territories'][source]['armies'], 6)
                    state = self.state('fortify')
                    state['territories'][source] = {'owner': '1', 'armies': 8}
                    state['territories'][target] = {'owner': '1', 'armies': 3}
                    apply_action(state, self.world, 'fortify', {'from': source, 'to': target, 'count': 2}, 1, False)
                    self.assertEqual(state['territories'][source]['armies'], 6)
                    self.assertEqual(state['territories'][target]['armies'], 5)

    def test_two_to_six_players_finish_setup_with_scaled_armies_and_62_cards(self):
        for count, total in [(2, 60), (3, 50), (4, 45), (5, 40), (6, 30)]:
            members = [{'id': str(i), 'display_name': f'Test {i}'} for i in range(1, count+1)]
            with patch('conquest._first_player', return_value=('1', [])):
                state = _prepare_automatic_state(members, 'missions', self.world)
            hydrate(state, self.world, members)
            state['setup']['batch'] = 3
            self.assertEqual(len(state['missions']), count)
            self.assertEqual(len(set(state['missions'].values())), count)
            for step in range(200):
                if state['phase'] != 'setup': break
                owner = setup_target(state)
                key = next(k for k, row in state['territories'].items() if str(row['owner']) == owner)
                apply_action(state, self.world, 'place', {'to': key, 'count': min(3, setup_remaining(state))}, state['current_member_id'], False)
            self.assertEqual(state['phase'], 'reinforce', count)
            self.assertTrue(state['setup']['complete'])
            deployed = Counter()
            for row in state['territories'].values(): deployed[str(row['owner'])] += row['armies']
            self.assertEqual(set(deployed.values()), {total})
            self.assertEqual(sum(deployed.values()), total * (3 if count == 2 else count))
            self.assertEqual(len(catalog(self.world)), 62)
            self.assertEqual(len(state['card_deck']), 62)

    def test_new_mission_thresholds_bonuses_and_dynamic_world_win(self):
        keys = list(self.rows)
        state = self.state()
        for key in keys[:34]: state['territories'][key] = {'owner': '1', 'armies': 2}
        self.assertFalse(mission_complete(state, self.world, '1', 'mission-35-laender'))
        state['territories'][keys[34]]['owner'] = '1'
        self.assertTrue(mission_complete(state, self.world, '1', 'mission-35-laender'))
        self.assertTrue(mission_complete(state, self.world, '1', 'mission-gelb'))
        for key in keys[25:]: state['territories'][key]['owner'] = '2'
        self.assertFalse(mission_complete(state, self.world, '1', 'mission-26-doppelt'))
        state['territories'][keys[25]] = {'owner': '1', 'armies': 2}
        self.assertTrue(mission_complete(state, self.world, '1', 'mission-26-doppelt'))
        state['territories'][keys[25]]['armies'] = 1
        self.assertFalse(mission_complete(state, self.world, '1', 'mission-26-doppelt'))
        for region in self.world['continents']:
            state = self.state()
            own = [key for key, row in self.rows.items() if row['continent'] == region['id']]
            for key in own: state['territories'][key]['owner'] = '1'
            earned = reinforcement(state, self.world)
            self.assertEqual(earned['total'], max(3, len(own)//3) + region['bonus'])
            self.assertEqual([r['id'] for r in earned['continents']], [region['id']])
        for mission in self.world['missions']:
            if not mission.get('continents'): continue
            state = self.state()
            own = [key for key, row in self.rows.items() if row['continent'] in mission['continents']]
            for key in own: state['territories'][key]['owner'] = '1'
            self.assertTrue(mission_complete(state, self.world, '1', mission['id']))
            state['territories'][own[0]]['owner'] = '2'
            self.assertFalse(mission_complete(state, self.world, '1', mission['id']))
        state = self.state()
        for row in state['territories'].values(): row['owner'] = '1'
        self.assertEqual(check_victory(state, self.world)['reason'], 'Alle 60 Länder erobert.')


class SturmreicheLobbyTests(unittest.TestCase):
    setUp = fixtures.ConquestTests.setUp
    tearDown = fixtures.ConquestTests.tearDown
    create_lobby = fixtures.ConquestTests.create_lobby

    def test_host_can_start_60_world_both_players_reload_same_save_and_world_stays_frozen(self):
        lobby = self.create_lobby(); host, token = self.clients[0]; guest, guesttoken = self.clients[1]
        guest.post(f'/karten/welteroberung/{lobby}/beitreten', data={'csrf_token': guesttoken})
        endpoint = f'/karten/welteroberung/{lobby}/einstellungen'
        self.assertEqual(guest.post(endpoint, data={'csrf_token': guesttoken, 'world_id': 'sturmreiche-60'}).status_code, 403)
        self.assertEqual(host.post(endpoint, data={'csrf_token': token, 'world_id': 'sturmreiche-60'}).status_code, 302)
        guest_page = guest.get(f'/karten/welteroberung/{lobby}').get_data(as_text=True)
        self.assertIn('60 Gebiete', guest_page)
        self.assertEqual(host.post(f'/karten/welteroberung/{lobby}/starten', data={'csrf_token': token}).status_code, 302)
        for client, _ in self.clients[:2]:
            for reload in range(2):
                response = client.get(f'/karten/welteroberung/{lobby}/status').get_json()
                game = response['game']
                self.assertEqual(game['world_id'], 'sturmreiche-60')
                self.assertEqual(len(game['territories']), 60)
                self.assertEqual(game['setup']['initial_armies'], 60)
                self.assertNotIn('missions', game)
                self.assertTrue(game['inventory']['mission'])
                self.assertIn('conquest/worlds/sturmreiche-60.json', client.get(f'/karten/welteroberung/{lobby}').get_data(as_text=True))
        self.assertEqual(host.post(endpoint, data={'csrf_token': token, 'world_id': 'world'}).status_code, 403)

    def test_api_uses_saved_route_graph_and_rolls_back_a_blocked_attack(self):
        lobby = self.create_lobby(); host, token = self.clients[0]; guest, guesttoken = self.clients[1]
        guest.post(f'/karten/welteroberung/{lobby}/beitreten', data={'csrf_token': guesttoken})
        host.post(f'/karten/welteroberung/{lobby}/einstellungen', data={'csrf_token': token, 'world_id': 'sturmreiche-60', 'victory_mode': 'world'})
        host.post(f'/karten/welteroberung/{lobby}/starten', data={'csrf_token': token})
        with self.app.app_context():
            db = self.app.get_db()
            member = str(db.execute('SELECT id FROM conquest_members WHERE lobby_id=? AND user_id=(SELECT host_user_id FROM conquest_lobbies WHERE id=?)', (lobby, lobby)).fetchone()[0])
            stored = json.loads(db.execute('SELECT state_json FROM conquest_lobbies WHERE id=?', (lobby,)).fetchone()[0])
            stored.update(phase='attack', current_member_id=member)
            for row in stored['territories'].values(): row.update(owner='neutral', armies=3)
            stored['territories']['steinfaust'] = {'owner': member, 'armies': 8}
            stored['territories']['hirschfurt'] = {'owner': member, 'armies': 8}
            db.execute('UPDATE conquest_lobbies SET state_json=? WHERE id=?', (json.dumps(stored), lobby)); db.commit()
        before = host.get(f'/karten/welteroberung/{lobby}/status').get_json()
        response = host.post(f'/karten/welteroberung/{lobby}/aktion', data={'csrf_token': token, 'revision': before['revision'], 'action': 'attack', 'from': 'steinfaust', 'to': 'knochenmulde', 'dice': 3})
        self.assertEqual(response.status_code, 400)
        after = host.get(f'/karten/welteroberung/{lobby}/status').get_json()
        self.assertEqual(before['revision'], after['revision'])
        self.assertEqual(before['game']['territories'], after['game']['territories'])
        with patch('conquest_turns.secrets.randbelow', return_value=5):
            response = host.post(f'/karten/welteroberung/{lobby}/aktion', data={'csrf_token': token, 'revision': after['revision'], 'action': 'attack', 'from': 'hirschfurt', 'to': 'bernsteinwacht', 'dice': 3})
        self.assertEqual(response.status_code, 200)
        fresh = guest.get(f'/karten/welteroberung/{lobby}/status').get_json()
        self.assertEqual(fresh['game']['world_id'], 'sturmreiche-60')
        self.assertEqual(fresh['game']['territories']['hirschfurt']['armies'], 6)
        self.assertEqual(fresh['revision'], before['revision']+1)

