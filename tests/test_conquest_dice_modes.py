"""Manual actions use server values once and preserve the old fast default."""
import copy,json,sys,unittest
from pathlib import Path
from unittest.mock import patch
from conquest_turns import hydrate,apply_action,public_game

class ConquestDiceModeTests(unittest.TestCase):
    def setUp(self):
        self.world=json.loads((Path(__file__).resolve().parents[1]/'static/conquest/world.json').read_text(encoding='utf-8'))
        self.state=dict(participants=[{'id':'1','name':'A'},{'id':'2','name':'B'}],
            territories={t['id']:{'owner':'1','armies':3} for t in self.world['territories']},
            current_member_id='1',phase='attack',round=1,opening_rolls=[])
        self.state['territories']['ontario']={'owner':'2','armies':3}
        self.state['territories']['alberta']['armies']=6
        hydrate(self.state,self.world,[],'world')
    def test_fast_remains_default_and_resolves_both_sides_once(self):
        with patch('conquest_turns.secrets.randbelow',side_effect=[5,4,3,0,0]) as random:
            result=apply_action(self.state,self.world,'attack',{'from':'alberta','to':'ontario','dice':'3'},1,False)
        self.assertFalse(self.state['battle_request']);self.assertEqual(random.call_count,5)
        self.assertEqual(result['attackRolls'],[6,5,4]);self.assertEqual(self.state['battle_events'],[result])
    def test_manual_attacker_waits_then_only_defender_dice_are_generated(self):
        self.state['dice_mode']='manual';before=copy.deepcopy(self.state['territories'])
        with patch('conquest_turns.secrets.randbelow',side_effect=[5,4,3]) as random:
            self.assertEqual(apply_action(self.state,self.world,'attack',{'from':'alberta','to':'ontario','dice':'2'},1,False),{'pendingDefense':True})
        self.assertEqual(random.call_count,2);self.assertEqual(before,self.state['territories'])
        self.assertFalse(public_game(self.state,self.world,1,False)['can_defend'])
        self.assertTrue(public_game(self.state,self.world,2,False)['can_defend'])
        with self.assertRaises(PermissionError):apply_action(self.state,self.world,'defend',{},1,False)
        with patch('conquest_turns.secrets.randbelow',side_effect=[1,0]) as random:
            result=apply_action(self.state,self.world,'defend',{},2,False)
        self.assertEqual(random.call_count,2);self.assertEqual(result['attackRolls'],[6,5]);self.assertEqual(result['defenseRolls'],[2,1])
        with self.assertRaises(PermissionError):apply_action(self.state,self.world,'defend',{},2,False)
    def test_manual_pending_attack_blocks_other_actions_and_survives_reload(self):
        self.state['dice_mode']='manual'
        apply_action(self.state,self.world,'attack',{'from':'alberta','to':'ontario','dice':'2'},1,False)
        saved=json.loads(json.dumps(self.state));hydrate(saved,self.world,[],'world')
        self.assertEqual(saved['battle_request'],self.state['battle_request'])
        with self.assertRaises(ValueError):apply_action(saved,self.world,'advance',{},1,False)
    def test_neutral_has_no_human_turn_to_wait_for(self):
        self.state['dice_mode']='manual';self.state['territories']['ontario']['owner']='neutral'
        result=apply_action(self.state,self.world,'attack',{'from':'alberta','to':'ontario','dice':'2'},1,False)
        self.assertIn('defenseRolls',result);self.assertIsNone(self.state['battle_request'])
    def test_event_history_keeps_order_across_reconnect_and_is_bounded(self):
        self.state['territories']['alberta']['armies']=200
        self.state['territories']['ontario']['armies']=200
        with patch('conquest_turns.secrets.randbelow',return_value=2):
            for _ in range(40):apply_action(self.state,self.world,'attack',{'from':'alberta','to':'ontario','dice':'3'},1,False)
        restored=json.loads(json.dumps(self.state));hydrate(restored,self.world,[],'world')
        self.assertEqual([e['sequence'] for e in public_game(restored,self.world,2,False)['battle_events']],list(range(9,41)))
        self.assertEqual(restored['last_battle']['sequence'],40)
