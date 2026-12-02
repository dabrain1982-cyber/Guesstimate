"""Map changes must preserve saves and make the rendered routes legal."""
import json
import unittest
from unittest.mock import patch
from conquest_worlds import load_world, saved_world_id
from conquest_turns import hydrate, apply_action, reinforcement
from conquest_victory import mission_complete
import test_conquest as fixtures


def polygon_area(poly):
    return abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(poly,poly[1:]+poly[:1])))/2


def intersection(first, second):
    """Independent convex polygon intersection for detecting overlapping land."""
    out=first
    for a,b in zip(second,second[1:]+second[:1]):
        current=out;out=[]
        for p,q in zip(current,current[1:]+current[:1]):
            dp=(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
            dq=(b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0])
            if dp>=-1e-8:out.append(p)
            if (dp>=-1e-8)!=(dq>=-1e-8):
                t=dp/(dp-dq);out.append([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])])
        if not out:break
    return out


class FantasyGeometryTests(unittest.TestCase):
    def setUp(self):
        self.world=load_world('fantasy-v1')
        self.rows={r['id']:r for r in self.world['territories']}

    def test_42_unique_connected_countries_and_all_drawn_routes_are_legal(self):
        self.assertEqual(len(self.rows),42)
        self.assertEqual(len({r['name'] for r in self.rows.values()}),42)
        todo=[next(iter(self.rows))];seen=set()
        while todo:
            key=todo.pop()
            if key in seen:continue
            seen.add(key);todo.extend(self.rows[key]['neighbors'])
        self.assertEqual(seen,set(self.rows))
        drawn={frozenset(border['owners']) for border in self.world['presentation']['borders']}
        sea={frozenset(pair) for pair in self.world['seaConnections']}
        for key,row in self.rows.items():
            for other in row['neighbors']:
                self.assertIn(key,self.rows[other]['neighbors'])
                self.assertIn(frozenset((key,other)),drawn|sea)
        for a,b in (tuple(pair) for pair in drawn|sea):
            self.assertIn(b,self.rows[a]['neighbors'])
        self.assertIn('eisenpass',self.rows['dornwald']['neighbors'])

    def test_land_cells_do_not_overlap_and_each_army_anchor_is_inside_its_land(self):
        parts=[]
        for row in self.rows.values():
            anchor=row['anchor'];covers=False
            for poly in row['parts']:
                # All stored pieces are convex; compare a tiny square at the anchor.
                square=[[anchor[0]+x,anchor[1]+y] for x,y in [(-.01,-.01),(.01,-.01),(.01,.01),(-.01,.01)]]
                if polygon_area(intersection(square,poly))>.0003:covers=True
                parts.append((row['id'],poly,(min(p[0] for p in poly),min(p[1] for p in poly),max(p[0] for p in poly),max(p[1] for p in poly))))
            self.assertTrue(covers,row['id'])
        for i,(name,a,box) in enumerate(parts):
            for other,b,otherbox in parts[i+1:]:
                if min(box[2],otherbox[2])<=max(box[0],otherbox[0]) or min(box[3],otherbox[3])<=max(box[1],otherbox[1]):continue
                self.assertLess(polygon_area(intersection(a,b)),.1,(name,other))

    def test_bonuses_missions_and_manual_battle_use_fantasy_data(self):
        state={'participants':[{'id':'1','name':'A'},{'id':'2','name':'B'}],
               'territories':{key:{'owner':'2','armies':1} for key in self.rows},
               'phase':'attack','current_member_id':'1','world_id':'fantasy-v1','dice_mode':'manual'}
        for row in self.rows.values():
            if row['continent'] in ('waldmark','feuerlande'):state['territories'][row['id']]['owner']='1'
        hydrate(state,self.world,[],'missions')
        self.assertTrue(mission_complete(state,self.world,'1','mission-waldmark-feuerlande'))
        self.assertEqual(reinforcement(state,self.world)['total'],10)
        state['territories']['dornwald']['armies']=6
        with patch('conquest_turns.secrets.randbelow',return_value=5):
            apply_action(state,self.world,'attack',{'from':'dornwald','to':'eisenpass','dice':'3'},1,False)
        restored=json.loads(json.dumps(state));hydrate(restored,self.world,[],'world')
        self.assertEqual(restored['battle_request'],state['battle_request'])
        with patch('conquest_turns.secrets.randbelow',return_value=0):
            result=apply_action(restored,self.world,'defend',{},2,False)
        self.assertTrue(result['conquered'])
        apply_action(restored,self.world,'occupy',{'count':'3'},1,False)
        self.assertEqual(restored['territories']['eisenpass'],{'owner':'1','armies':3})
        self.assertEqual(restored['last_battle']['attackRolls'],[6,6,6])


class FantasyLobbyTests(unittest.TestCase):
    setUp=fixtures.ConquestTests.setUp
    tearDown=fixtures.ConquestTests.tearDown
    create_lobby=fixtures.ConquestTests.create_lobby

    def test_archived_fantasy_world_remains_loadable_but_is_not_offered(self):
        lobby=self.create_lobby();host,token=self.clients[0];guest,guesttoken=self.clients[1]
        guest.post(f'/karten/welteroberung/{lobby}/beitreten',data={'csrf_token':guesttoken})
        endpoint=f'/karten/welteroberung/{lobby}/einstellungen'
        self.assertEqual(guest.post(endpoint,data={'csrf_token':guesttoken,'world_id':'fantasy-v1'}).status_code,403)
        self.assertEqual(host.post(endpoint,data={'csrf_token':token,'world_id':'../world.json'}).status_code,400)
        self.assertEqual(host.post(endpoint,data={'csrf_token':token,'world_id':'fantasy-v1'}).status_code,302)
        page = host.get(f'/karten/welteroberung/{lobby}').get_data(as_text=True)
        self.assertNotIn('name="world_id" value="fantasy-v1"', page)
        self.assertNotIn('name="world_id" value="sturmreiche-60"', page)
        self.assertIn('name="world_id" value="world" required', page)
        self.assertIn('name="world_id" value="sturmreiche-54" required', page)
        host.post(f'/karten/welteroberung/{lobby}/starten',data={'csrf_token':token})
        for client,_ in self.clients[:2]:
            game=client.get(f'/karten/welteroberung/{lobby}/status').get_json()['game']
            self.assertEqual(game['world_id'],'fantasy-v1')
            self.assertEqual(set(game['territories']),{r['id'] for r in load_world('fantasy-v1')['territories']})
            self.assertIsNotNone(game['inventory']['mission'])
        self.assertIn('conquest/worlds/fantasy-v1.json',host.get(f'/karten/welteroberung/{lobby}').get_data(as_text=True))
        self.assertEqual(host.post(endpoint,data={'csrf_token':token,'world_id':'world'}).status_code,403)

    def test_legacy_save_without_world_id_keeps_original_geography(self):
        lobby=self.create_lobby();host,token=self.clients[0];guest,guesttoken=self.clients[1]
        guest.post(f'/karten/welteroberung/{lobby}/beitreten',data={'csrf_token':guesttoken})
        host.post(f'/karten/welteroberung/{lobby}/starten',data={'csrf_token':token})
        with self.app.app_context():
            db=self.app.get_db();state=json.loads(db.execute('SELECT state_json FROM conquest_lobbies WHERE id=?',(lobby,)).fetchone()[0])
            state.pop('world_id',None)
            db.execute("UPDATE conquest_lobbies SET state_json=?, world_id='fantasy-v1' WHERE id=?",(json.dumps(state),lobby));db.commit()
        game=host.get(f'/karten/welteroberung/{lobby}/status').get_json()['game']
        self.assertEqual(game['world_id'],'world');self.assertIn('alberta',game['territories'])
        self.assertIn('conquest/world.json',host.get(f'/karten/welteroberung/{lobby}').get_data(as_text=True))
        self.assertEqual(saved_world_id({}),'world')
