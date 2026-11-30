import copy
import json
import unittest
from pathlib import Path
from unittest.mock import patch

from conquest import _prepare_automatic_state, INITIAL_ARMIES
from conquest_setup import public_setup
from conquest_turns import apply_action, hydrate, public_game
import test_conquest as fixtures
from jinja2 import ChoiceLoader, FileSystemLoader


class LobbyBatchTests(unittest.TestCase):
    setUp = fixtures.ConquestTests.setUp
    tearDown = fixtures.ConquestTests.tearDown
    create_lobby = fixtures.ConquestTests.create_lobby

    def test_host_choice_is_validated_shared_and_copied_only_into_new_games(self):
        self.app.jinja_loader = ChoiceLoader([FileSystemLoader(str(Path(__file__).parents[1] / 'templates')), self.app.jinja_loader])
        lobby = self.create_lobby()
        guest, token = self.clients[1]
        guest.post(f'/karten/welteroberung/{lobby}/beitreten', data={'csrf_token':token})
        host, token = self.clients[0]
        url = f'/karten/welteroberung/{lobby}/einstellungen'
        for bad in ('0','4','2.0','bad'):
            self.assertEqual(host.post(url,data={'csrf_token':token,'setup_batch':bad}).status_code,400)
        self.assertEqual(guest.post(url,data={'csrf_token':self.clients[1][1],'setup_batch':'3'}).status_code,403)
        self.assertEqual(host.post(url,data={'csrf_token':token,'setup_batch':'3'}).status_code,302)
        page=host.get(f'/karten/welteroberung/{lobby}/lobby').get_data(as_text=True)
        self.assertIn('name="setup_batch" value="3" checked',page)
        other=guest.get(f'/karten/welteroberung/{lobby}/lobby').get_data(as_text=True)
        self.assertIn('Starttruppen pro Klick</dt><dd>3',other)
        host.post(f'/karten/welteroberung/{lobby}/starten',data={'csrf_token':token})
        with self.app.app_context():
            row=self.app.get_db().execute('SELECT * FROM conquest_lobbies WHERE id=?',(lobby,)).fetchone()
            state=json.loads(row['state_json'])
            self.assertEqual(state['setup']['batch'],3)
        self.assertEqual(host.post(url,data={'csrf_token':token,'setup_batch':'1'}).status_code,403)


class SetupBatchTests(unittest.TestCase):
    def test_every_batch_finishes_for_two_to_six_players_without_changing_totals(self):
        world = json.loads((Path(__file__).parents[1] / 'static/conquest/world.json').read_text(encoding='utf8'))
        for players in range(2, 7):
            for batch in (1, 2, 3):
                with self.subTest(players=players, batch=batch):
                    members = [{'id': i, 'display_name': str(i)} for i in range(1, players + 1)]
                    state = hydrate(_prepare_automatic_state(members, 'world', world), world, members)
                    state['setup']['batch'] = batch
                    first = str(state['current_member_id'])
                    owners = {k: v['owner'] for k, v in state['territories'].items()}
                    steps = 0
                    while state['phase'] == 'setup':
                        info = public_setup(state)
                        target = next(k for k, v in state['territories'].items() if str(v['owner']) == info['target_owner'])
                        actor = str(state['current_member_id'])
                        count = info['placement_count']
                        self.assertTrue(1 <= count <= batch)
                        before = state['territories'][target]['armies']
                        apply_action(state, world, 'place', {'to': target, 'count': count}, 1, True)
                        self.assertEqual(state['territories'][target]['armies'], before + count)
                        if players > 2 and state['phase'] == 'setup' and sum(n > 0 for n in state['setup']['remaining'].values()) > 1:
                            self.assertNotEqual(str(state['current_member_id']), actor)
                        steps += 1
                        self.assertLess(steps, 250)
                    self.assertEqual(str(state['current_member_id']), first)
                    self.assertEqual({k: v['owner'] for k, v in state['territories'].items()}, owners)
                    for owner in set(str(v['owner']) for v in state['territories'].values()):
                        self.assertEqual(sum(v['armies'] for v in state['territories'].values() if str(v['owner']) == owner), INITIAL_ARMIES[players])

    def test_batch_is_exact_and_a_saved_setup_keeps_its_old_default(self):
        world = json.loads((Path(__file__).parents[1] / 'static/conquest/world.json').read_text(encoding='utf8'))
        members = [{'id': i, 'display_name': str(i)} for i in (1, 2, 3)]
        state = hydrate(_prepare_automatic_state(members, 'world', world), world, members)
        actor = str(state['current_member_id'])
        own = next(k for k, v in state['territories'].items() if str(v['owner']) == actor)
        self.assertEqual(public_setup(state)['placement_count'], 1)
        state['setup']['batch'] = 3
        for count in (1, 2, 4):
            work = copy.deepcopy(state)
            with self.assertRaises(ValueError): apply_action(work, world, 'place', {'to': own, 'count': count}, 1, True)
            self.assertEqual(work, state)
        state['setup']['remaining'][actor] = 2
        self.assertEqual(public_setup(state)['placement_count'], 2)


class DiceIntegrityTests(unittest.TestCase):
    def test_every_face_is_used_unchanged_in_both_modes_and_attack_flag_resets(self):
        world = json.loads((Path(__file__).parents[1] / 'static/conquest/world.json').read_text(encoding='utf8'))
        for mode in ('fast', 'manual'):
            for face in range(1, 7):
                with self.subTest(mode=mode, face=face):
                    state = dict(participants=[{'id':'1','name':'A'},{'id':'2','name':'B'}],
                        territories={t['id']:{'owner':'1','armies':5} for t in world['territories']},
                        current_member_id='1',phase='attack',round=1,opening_rolls=[],dice_mode=mode)
                    state['territories']['ontario']={'owner':'2','armies':10}
                    hydrate(state,world,[],'world')
                    self.assertFalse(public_game(state,world,1,False)['has_attacked'])
                    with patch('conquest_turns.secrets.randbelow',return_value=face-1) as random:
                        result=apply_action(state,world,'attack',{'from':'alberta','to':'ontario','dice':3},1,False)
                        if mode == 'manual':
                            self.assertEqual(random.call_count,3)
                            self.assertTrue(public_game(state,world,1,False)['has_attacked'])
                            result=apply_action(state,world,'defend',{},2,False)
                        self.assertEqual(random.call_count,5)
                    self.assertEqual(result['attackRolls'],[face]*3)
                    self.assertEqual(result['defenseRolls'],[face]*2)
                    self.assertTrue(public_game(json.loads(json.dumps(state)),world,1,False)['has_attacked'])
                    apply_action(state,world,'advance',{},1,False)
                    apply_action(state,world,'finish',{},1,False)
                    self.assertFalse(public_game(state,world,2,False)['has_attacked'])


if __name__ == '__main__': unittest.main()
