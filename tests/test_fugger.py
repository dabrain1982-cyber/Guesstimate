import base64
import hashlib
import hmac
import json
import unittest
from pathlib import Path
from unittest.mock import patch
from concurrent.futures import ThreadPoolExecutor
import test_card_table as fixtures
from test_pc_games import PcGamesTests

BASE='/karten/pc-spiele/fugger-ii'

class FuggerTests(unittest.TestCase):
    setUp=fixtures.CardTableTests.setUp
    tearDown=fixtures.CardTableTests.tearDown
    add_player=PcGamesTests.add_player

    def create(self):
        c,t=self.clients[0]
        r=c.post(BASE+'/erstellen',data={'csrf_token':t})
        self.assertEqual(r.status_code,302)
        return r.headers['Location']

    def test_tile_common_lobby_auth_and_prefix(self):
        self.assertEqual(self.app.test_client().get(BASE).status_code,302)
        c,t=self.clients[0]
        page=c.get('/karten/pc-spiele',headers={'X-Forwarded-Prefix':'/guesstimate'}).get_data(as_text=True)
        self.assertIn('href="/guesstimate'+BASE+'"',page)
        self.assertIn('href="/guesstimate/karten/pc-spiele/traders"',page)
        self.assertEqual(c.get('/GamesCollection/Pc-Spiele/FuggerII').headers['Location'],BASE)
        self.assertIn('data-lobby-overview',c.get(BASE).get_data(as_text=True))
        room=self.create();page=c.get(room).get_data(as_text=True)
        self.assertIn('data-lobby-game="fugger"',page)
        self.assertIn('profile-window',page)
        self.assertIn('mindestens zwei menschliche Spieler',page)
        self.assertNotIn('data-rules-open',page)

    def test_six_seats_host_csrf_and_outsider(self):
        room=self.create()
        for n in range(4,8):self.add_player(n)
        for c,t in self.clients[1:6]:self.assertEqual(c.post(room+'/beitreten',data={'csrf_token':t}).status_code,302)
        c,t=self.clients[6]
        self.assertEqual(c.post(room+'/beitreten',data={'csrf_token':t}).status_code,409)
        self.assertEqual(c.get(room+'/status').status_code,403)
        self.assertEqual(self.clients[1][0].post(room+'/starten',data={'csrf_token':self.clients[1][1]}).status_code,403)
        self.assertEqual(self.clients[0][0].post(room+'/starten').status_code,400)
        with patch('fugger._service',return_value={'ok':True}) as service:
            self.clients[0][0].post(room+'/starten',data={'csrf_token':self.clients[0][1]})
            seats=service.call_args.args[1]['members']
            self.assertEqual([m['seat'] for m in seats],list(range(1,7)))
            self.assertEqual(len(set(m['uid'] for m in seats)),6)

    def test_failed_start_reserved_seat_and_revocation(self):
        room=self.create();host,ht=self.clients[0];guest,gt=self.clients[1]
        guest.post(room+'/beitreten',data={'csrf_token':gt})
        with patch('fugger._service',side_effect=RuntimeError('Offline')):host.post(room+'/starten',data={'csrf_token':ht})
        self.assertEqual(host.get(room+'/status').json['status'],'waiting')
        with patch('fugger._service',return_value={'ok':True}) as service:
            host.post(room+'/starten',data={'csrf_token':ht})
            guest.post(room+'/verlassen',data={'csrf_token':gt})
            service.assert_called_with('/rooms/1/release',{'seat':2})
            self.assertEqual(guest.get(room+'/spiel').status_code,403)
            self.assertEqual(guest.post(room+'/sitzung',data={'csrf_token':gt}).status_code,403)
            self.assertIn('Dein Platz ist reserviert',guest.get(BASE).get_data(as_text=True))
            guest.post(room+'/beitreten',data={'csrf_token':gt})
            service.assert_called_with('/rooms/1/allow',{'seat':2,'uid':2})
        self.assertEqual(host.get(room+'/status').json['players'][1]['seat'],2)

    def test_game_scoped_ticket_host_tools_and_profile(self):
        room=self.create();host,ht=self.clients[0];guest,gt=self.clients[1]
        guest.post(room+'/beitreten',data={'csrf_token':gt})
        key=Path(self.tempdir.name)/'secret';key.write_text('test-secret-only-for-fugger')
        self.app.config['FUGGER_SECRET_FILE']=str(key)
        with patch('fugger._service',return_value={'ok':True}):
            host.post(room+'/starten',data={'csrf_token':ht})
            self.assertEqual(guest.post(room+'/aktion',data={'csrf_token':gt,'command':'restore'}).status_code,403)
            host.post(room+'/aktion',data={'csrf_token':ht,'command':'save'})
        self.assertEqual(host.get(room+'/status').json['status'],'paused')
        body,sig=guest.post(room+'/sitzung',data={'csrf_token':gt}).json['token'].split('.')
        self.assertEqual(base64.urlsafe_b64decode(sig+'=='),hmac.new(key.read_bytes(),body.encode(),hashlib.sha256).digest())
        claims=json.loads(base64.urlsafe_b64decode(body+'=='))
        self.assertEqual((claims['game'],claims['room'],claims['uid'],claims['seat'],claims['host']),('fugger-ii',1,2,2,False))
        page=host.get(room+'/spiel').get_data(as_text=True)
        self.assertIn('variant-a-profile-canonical',page)
        self.assertEqual(page.count('<canvas '),1)
        self.assertIn('data-fugger-command',page)
        self.assertNotIn('data-fugger-command',guest.get(room+'/spiel').get_data(as_text=True))

    def test_duplicate_create_and_waiting_host_transfer(self):
        room=self.create();self.assertEqual(self.create(),room)
        h,ht=self.clients[0];g,gt=self.clients[1]
        g.post(room+'/beitreten',data={'csrf_token':gt});h.post(room+'/verlassen',data={'csrf_token':ht})
        self.assertIn('spiel starten',g.get(room).get_data(as_text=True))

    def test_start_freezes_membership(self):
        room=self.create();h,ht=self.clients[0];g,gt=self.clients[1]
        def service(path,data):
            with ThreadPoolExecutor(max_workers=1) as pool:
                status=pool.submit(lambda:g.post(room+'/beitreten',data={'csrf_token':gt}).status_code).result(timeout=3)
            self.assertEqual(status,409)
            self.assertEqual(data,{'host':1,'members':[{'uid':1,'seat':1,'active':True}]})
            return {'ok':True}
        with patch('fugger._service',side_effect=service):h.post(room+'/starten',data={'csrf_token':ht})
        self.assertEqual(h.get(room+'/status').json['status'],'playing')

    def test_room_and_traders_are_separate_close_lifecycle(self):
        room=self.create();h,ht=self.clients[0]
        trader=h.post('/karten/pc-spiele/traders/erstellen',data={'csrf_token':ht})
        self.assertEqual(trader.status_code,302)
        with patch('fugger._service',return_value={'ok':True}):
            h.post(room+'/starten',data={'csrf_token':ht})
            result=h.post(room+'/aktion',data={'csrf_token':ht,'command':'restart'})
            self.assertEqual(result.json['redirect'],room)
        self.assertEqual(h.get(room+'/status').json['status'],'waiting')
        result=h.post(room+'/aktion',data={'csrf_token':ht,'command':'close'})
        self.assertEqual(result.json['redirect'],BASE)
        self.assertIn('Diese Lobby wurde geschlossen',h.get(room).get_data(as_text=True))
        self.assertEqual(h.get(trader.headers['Location']+'/status').json['status'],'waiting')

if __name__=='__main__':unittest.main()

