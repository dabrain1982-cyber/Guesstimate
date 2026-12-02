"""The reduced political map uses the same combat and save mechanics."""
from collections import Counter
import unittest
from conquest import _prepare_automatic_state
from conquest_cards import catalog
from conquest_setup import setup_remaining, setup_target
from conquest_turns import apply_action, hydrate
from conquest_worlds import load_world, saved_world_id
import test_conquest_sturmreiche_60 as original_tests


class ReducedMapTests(unittest.TestCase):
    state = original_tests.SturmreicheRulesTests.state
    test_closed_borders = original_tests.SturmreicheRulesTests.test_every_closed_border_rejects_attack_and_fortify_in_both_directions
    test_open_routes = original_tests.SturmreicheRulesTests.test_every_drawn_route_allows_attack_and_friendly_movement_both_ways

    def setUp(self):
        self.world=load_world('sturmreiche-54')
        self.rows={r['id']:r for r in self.world['territories']}

    def test_graph_and_saved_editions(self):
        self.assertEqual(len(self.rows),54)
        old=load_world('sturmreiche-60')
        self.assertEqual(len(old['territories']),60)
        removed={r['id'] for r in old['territories']}-set(self.rows)
        self.assertEqual(removed,{'firnpass','eichenhain','keulenhain','torfhain','kornmark','funkenpass'})
        for world in [self.world,old]:
            state=_prepare_automatic_state([{'id':'1','display_name':'A'},{'id':'2','display_name':'B'}],'world',world)
            self.assertEqual(saved_world_id(state),world['id'])
            self.assertEqual(set(state['territories']),{r['id'] for r in world['territories']})
        routes=self.world['presentation']['routes']
        self.assertEqual(len(routes),92)
        self.assertEqual(len(self.world['seaConnections']),8)
        self.assertEqual({frozenset(r['ends']) for r in routes},
                         {frozenset((r['id'],n)) for r in self.rows.values() for n in r['neighbors']})
        for removed_id in [None,*self.rows]:
            remaining=set(self.rows)-{removed_id};todo=[next(iter(remaining))];seen=set()
            while todo:
                ident=todo.pop()
                if ident in seen:continue
                seen.add(ident);todo.extend(n for n in self.rows[ident]['neighbors'] if n!=removed_id)
            self.assertEqual(remaining,seen)

    def test_setup_cards_and_unchanged_rules(self):
        self.assertEqual(self.world['rules'],load_world('sturmreiche-60')['rules'])
        self.assertEqual(len(catalog(self.world)),56)
        self.assertEqual(Counter(self.world['cardSymbols'].values()),{'infantry':18,'cavalry':18,'artillery':18,'wild':2})
        for count in range(2,7):
            members=[{'id':str(i),'display_name':str(i)} for i in range(1,count+1)]
            state=_prepare_automatic_state(members,'missions',self.world)
            hydrate(state,self.world,members);state['setup']['batch']=3
            for step in range(300):
                if state['phase']!='setup':break
                owner=setup_target(state)
                key=next(k for k,r in state['territories'].items() if str(r['owner'])==owner)
                apply_action(state,self.world,'place',{'to':key,'count':min(3,setup_remaining(state))},state['current_member_id'],False)
            self.assertEqual(state['phase'],'reinforce')
            self.assertEqual(len(state['card_deck']),56)

    def test_island_landings_use_the_requested_countries(self):
        links={frozenset(pair) for pair in self.world['seaConnections']}
        for pair in [('krummriff','nebelmoor'),('windfeste','dornwald'),('sturmklippe','silberhang')]:
            self.assertIn(frozenset(pair),links)
        self.assertNotIn(frozenset(('windfeste','kuestenhain')),links)
        self.assertNotIn(frozenset(('sturmklippe','frostgrat')),links)
        self.assertNotIn('sturmklippe',self.rows['frostgrat']['neighbors'])
        self.assertNotIn('frostgrat',self.rows['sturmklippe']['neighbors'])
        self.assertIn('dornwald',self.rows['windfeste']['neighbors'])
        self.assertNotIn('kuestenhain',self.rows['windfeste']['neighbors'])
        # A previous game's map keeps its original landing and remains loadable.
        old=load_world('sturmreiche-60')
        self.assertIn(frozenset(('windfeste','kuestenhain')),
                      {frozenset(pair) for pair in old['seaConnections']})


if __name__=='__main__':unittest.main()
