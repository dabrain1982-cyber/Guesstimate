"""Preview opponents must use legal actions and leave human decisions untouched."""
import copy
import importlib.util
import json
from pathlib import Path
import random
import sys
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT / '.deps'), str(ROOT)]
from conquest import _prepare_automatic_state
from conquest_turns import apply_action, hydrate, public_game, reinforcement
from conquest_worlds import load_world

SPEC = importlib.util.spec_from_file_location('conquest_opponent_policy', ROOT / 'offline-preview/conquest-opponents/policy.py')
policy = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(policy)
WORLD = json.loads((ROOT / 'static/conquest/world.json').read_text(encoding='utf-8'))
MEMBERS = [dict(id=i, display_name=f'Player {i}') for i in range(6, 10)]


def new_state():
    with patch('conquest._first_player', return_value=(6, [])):
        return hydrate(_prepare_automatic_state(MEMBERS, 'world'), WORLD, MEMBERS, 'world')


def view(state):
    request = state.get('battle_request')
    member = request['defender'] if request else state['current_member_id']
    return public_game(state, WORLD, member, False)


class ConquestOpponentTests(unittest.TestCase):
    def test_human_setup_is_never_placed(self):
        state = new_state()
        before = copy.deepcopy(state)
        self.assertIsNone(policy.choose_action(view(state), WORLD, 6))
        self.assertEqual(state, before)

    def test_bots_place_exactly_one_own_initial_unit(self):
        state = new_state()
        member, action, fields = policy.choose_action(view(state), WORLD, 'other')
        self.assertEqual(action, 'place')
        self.assertEqual(fields['count'], 1)
        self.assertEqual(str(state['territories'][fields['to']]['owner']), member)
        apply_action(state, WORLD, action, fields, int(member), False)
        self.assertEqual(state['setup']['placed'], 1)

    def test_human_defense_waits_but_opponent_defense_is_automatic(self):
        state = new_state()
        state['phase'] = 'attack'
        board = state['territories']
        source = next(key for key, row in board.items() if str(row['owner']) == '6')
        target = next(key for key, row in board.items() if str(row['owner']) == '7')
        state['battle_request'] = {'from': source, 'to': target, 'defender': 7, 'dice': 1}
        member, action, fields = policy.choose_action(view(state), WORLD, 6)
        self.assertEqual((member, action, fields['dice']), ('7', 'defend', 1))
        state['battle_request'].update(to=source, defender=6)
        self.assertIsNone(policy.choose_action(view(state), WORLD, 6))

    def test_required_card_trade_is_accepted_by_game_rules(self):
        state = new_state()
        state.update(phase='reinforce', placement_started=False)
        hand = state['card_deck'][:5]
        state['hands']['6'] = hand
        state['card_deck'] = state['card_deck'][5:]
        member, action, fields = policy.choose_action(view(state), WORLD, 'other')
        self.assertEqual(action, 'trade')
        apply_action(state, WORLD, action, fields, int(member), False)
        self.assertEqual(len(state['hands']['6']), 2)
        self.assertEqual(state['trade_count'], 1)

    def test_new_world_bots_obey_setup_batches_and_spend_region_pools_locally(self):
        world = load_world('sturmreiche-60')
        with patch('conquest._first_player', return_value=(6, [])):
            state = hydrate(_prepare_automatic_state(MEMBERS, 'world', world), world, MEMBERS, 'world')
        state['setup']['batch'] = 3
        member, action, fields = policy.choose_action(public_game(state, world, 6, False), world, 'other')
        self.assertEqual(fields['count'], 3)
        apply_action(state, world, action, fields, member, False)
        # A player owns two whole regions, with some unrestricted points already spent.
        for row in world['territories']:
            state['territories'][row['id']]['owner'] = '6' if row['continent'] in ('wolfsteppe', 'westinseln') else '7'
        state.update(phase='reinforce', current_member_id=6, placement_started=True)
        state['reinforcement'] = reinforcement(state, world)
        state['reinforcement']['free_remaining'] = 0
        state['remaining'] = sum(r['remaining'] for r in state['reinforcement']['continents'])
        for _ in range(2):
            decision = policy.choose_action(public_game(state, world, 6, False), world, 'other')
            member, action, fields = decision
            apply_action(state, world, action, fields, member, False)
        self.assertEqual(state['remaining'], 0)
        self.assertEqual([r['remaining'] for r in state['reinforcement']['continents']], [0, 0])

    def test_occupation_obeys_mandatory_minimum(self):
        state = new_state()
        state.update(phase='attack', pending_conquest={'from':'alaska', 'to':'alberta', 'min':3, 'max':5, 'defeated_owner':7})
        state['territories']['alaska'] = {'owner':6,'armies':6}
        state['territories']['alberta'] = {'owner':6,'armies':0}
        member, action, fields = policy.choose_action(view(state), WORLD, 'other')
        self.assertEqual(action, 'occupy')
        self.assertGreaterEqual(fields['count'], 3)
        self.assertLessEqual(fields['count'], 5)
        apply_action(state, WORLD, action, fields, int(member), False)
        self.assertEqual(state['territories']['alaska']['armies'], 6 - fields['count'])
        self.assertEqual(state['territories']['alberta']['armies'], fields['count'])

    def test_complete_start_and_multiple_rounds_validate_every_move(self):
        state = new_state()
        counters = {}
        actions = set()
        choices = random.Random(42)
        dice = random.Random(53)
        with patch('conquest_turns.secrets.randbelow', side_effect=lambda maximum: dice.randrange(maximum)):
            for _ in range(1200):
                game = view(state)
                key = (state['turn_number'], str(state['current_member_id']))
                # A manual actor is only simulated inside this isolated rule test.
                if str(game.get('battle_request', {}).get('defender', game['current_member_id']) if game.get('battle_request') else game['current_member_id']) == '6':
                    self.assertIsNone(policy.choose_action(game, WORLD, 6))
                decision = policy.choose_action(game, WORLD, 'no-human-in-this-test', counters.get(key, 0), choices)
                if decision is None:
                    break
                member, action, fields = decision
                if action == 'attack':
                    counters[key] = counters.get(key, 0) + 1
                    self.assertLessEqual(counters[key], policy.MAX_ATTACKS)
                apply_action(state, WORLD, action, fields, int(member), False)
                actions.add(action)
                self.assertTrue(all(row['armies'] >= 1 or state.get('pending_conquest') and state['pending_conquest']['to'] == name
                                    for name, row in state['territories'].items()))
        self.assertTrue(state['setup']['complete'])
        self.assertGreater(state['turn_number'], 8)
        self.assertTrue({'place','advance','attack','occupy','fortify','pass'} <= actions, actions)

    def test_finished_game_and_reserved_absent_player_are_not_played(self):
        game = view(new_state())
        game['winner'] = {'name':'Player 6'}
        self.assertIsNone(policy.choose_action(game, WORLD, 'other'))
        game['winner'] = None
        game['waiting_for_member'] = 'Player 7'
        self.assertIsNone(policy.choose_action(game, WORLD, 'other'))


    def test_new_lobby_member_ids_leave_host_manual_and_play_only_other_seats(self):
        members=[dict(id=i,display_name=f'Player {i}') for i in range(17,21)]
        with patch('conquest._first_player',return_value=(17,[])):
            state=hydrate(_prepare_automatic_state(members,'world'),WORLD,members,'world')
        self.assertIsNone(policy.choose_action(public_game(state,WORLD,17,False),WORLD,17))
        target=next(key for key,row in state['territories'].items() if str(row['owner'])=='17')
        # Only this isolated unit test supplies the manual host action.
        apply_action(state,WORLD,'place',{'to':target,'count':1},17,False)
        self.assertEqual(str(state['current_member_id']),'18')
        decision=policy.choose_action(public_game(state,WORLD,18,False),WORLD,17)
        member,action,fields=decision
        self.assertEqual(member,'18')
        apply_action(state,WORLD,action,fields,18,False)
        self.assertEqual(str(state['current_member_id']),'19')




class TacticalPolicyTests(unittest.TestCase):
    def position(self, edges, units, continents=None):
        regions = continents or {key: 'r' for key in units}
        world = {'territories': [{'id': key, 'continent': regions[key],
                  'neighbors': [b if a == key else a for a, b in edges if key in (a, b)]} for key in units],
                 'continents': [{'id': c, 'bonus': 3} for c in sorted(set(regions.values()))]}
        game = {'phase': 'attack', 'current_member_id': 'bot',
                'territories': {k: {'owner': owner, 'armies': n} for k, (owner, n) in units.items()},
                'inventory': {'mission': None, 'territory_cards': []}, 'armies': [],
                'fortified': False, 'conquered_count': 0}
        return game, world

    def test_exact_dice_odds_and_stronger_attacks(self):
        self.assertAlmostEqual(policy.win_probability(1, 1), 15 / 36)
        self.assertLess(policy.win_probability(2, 6), .1)
        self.assertGreater(policy.win_probability(8, 2), .95)
        self.assertGreater(policy.win_probability(81, 10), .99)
        self.assertLess(policy.win_probability(10, 81), .01)

    def test_attacks_weak_neighbor_and_continues_after_two_rolls(self):
        game, world = self.position([('a','b'),('a','c')],
                                   {'a':('bot',8),'b':('enemy',1),'c':('enemy',14)})
        actor, action, fields = policy.choose_action(game, world, 'human', attacks=2)
        self.assertEqual((actor, action, fields['to']), ('bot','attack','b'))
        self.assertEqual(policy.choose_action(game, world, 'human', attacks=policy.MAX_ATTACKS)[1], 'advance')
        game['territories']['a']['armies'] = 2
        game['territories']['b']['armies'] = 6
        self.assertEqual(policy.choose_action(game, world, 'human')[1], 'advance')

    def test_finishes_a_continent_when_battles_are_equally_favorable(self):
        game, world = self.position([('a','b'),('a','c'),('c','d')],
            {'a':('bot',8),'b':('enemy',1),'c':('enemy',1),'d':('enemy',2)},
            {'a':'home','b':'home','c':'other','d':'other'})
        self.assertEqual(policy.choose_action(game, world, 'human')[2]['to'], 'b')

    def test_reinforces_exposed_border_instead_of_safe_hinterland(self):
        game, world = self.position([('a','b'),('b','c')],
            {'a':('bot',1),'b':('bot',2),'c':('enemy',5)})
        game.update(phase='reinforce', remaining=5, reinforcement_available={'a':5,'b':5},
                    trade={'mandatory':False,'can_trade':False})
        self.assertEqual(policy.choose_action(game, world, 'human')[2], {'to':'b','count':5})
        game['reinforcement_available'] = {'a':3,'b':0}
        game['remaining'] = 3
        self.assertEqual(policy.choose_action(game, world, 'human')[2], {'to':'a','count':3})

    def test_moves_surplus_one_legal_step_toward_front_without_emptying_source(self):
        game, world = self.position([('i','m'),('m','f'),('f','e')],
            {'i':('bot',8),'m':('bot',2),'f':('bot',2),'e':('enemy',5)})
        game['phase'] = 'fortify'
        self.assertEqual(policy.choose_action(game, world, 'human')[1:],
                         ('fortify', {'from':'i','to':'m','count':7}))
        game['fortified'] = True
        self.assertEqual(policy.choose_action(game, world, 'human')[1], 'advance')

    def test_occupation_brings_surplus_forward_and_respects_limits(self):
        game, world = self.position([('a','b'),('b','c')],
            {'a':('bot',9),'b':('bot',0),'c':('enemy',3)})
        game['pending_conquest'] = {'from':'a','to':'b','min':3,'max':8}
        self.assertEqual(policy.choose_action(game, world, 'human')[2]['count'], 8)
        game['territories']['c']['owner'] = 'bot'
        self.assertEqual(policy.choose_action(game, world, 'human')[2]['count'], 3)

    def test_own_doubled_territory_mission_is_considered(self):
        game, world = self.position([('a','b'),('b','c')],
            {'a':('bot',1),'b':('bot',3),'c':('enemy',4)})
        game.update(phase='reinforce', remaining=4, reinforcement_available={'a':4,'b':4},
                    trade={'mandatory':False,'can_trade':False})
        game['inventory']['mission'] = {'id':'double','territories':2,'minimumArmies':2}
        self.assertEqual(policy.choose_action(game, world, 'human')[2], {'to':'a','count':1})


if __name__ == '__main__':
    unittest.main()
