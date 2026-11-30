import base64
import hashlib
import hmac
import json
import re
import unittest
from datetime import datetime
from pathlib import Path
from unittest.mock import patch
import test_card_table as fixtures

BASE='/karten/pc-spiele/traders'

class PcGamesTests(unittest.TestCase):
    setUp=fixtures.CardTableTests.setUp
    tearDown=fixtures.CardTableTests.tearDown

    def create(self):
        host,token=self.clients[0]
        result=host.post(BASE+'/erstellen',data={'csrf_token':token})
        self.assertEqual(result.status_code,302)
        return result.headers['Location']

    def add_player(self,number):
        with self.app.app_context():
            db=self.app.get_db()
            uid=db.execute("INSERT INTO users(username,display_name,pin_hash,created_at) VALUES(?,?,?,?)",(f'pc{number}',f'PC {number}','unused',datetime.now().isoformat())).lastrowid
            db.commit()
        client=self.app.test_client();token=f'pc-token-{number}'
        with client.session_transaction() as session:
            session.update(user_id=uid,csrf_token=token,login_recorded_on=datetime.now().date().isoformat())
        self.clients.append((client,token))
        return client,token

    def test_category_and_shared_lobby_keep_auth_and_prefix(self):
        self.assertEqual(self.app.test_client().get('/karten/pc-spiele').status_code,302)
        host,_=self.clients[0]
        page=host.get('/karten/pc-spiele',headers={'X-Forwarded-Prefix':'/guesstimate'}).get_data(as_text=True)
        self.assertIn('href="/guesstimate'+BASE+'"',page)
        self.assertIn('pc-games.css',page)
        self.assertNotIn('data-rules-open',page)
        page=host.get(BASE).get_data(as_text=True)
        self.assertIn('data-lobby-overview',page)
        room=self.create();page=host.get(room).get_data(as_text=True)
        self.assertIn('data-lobby-game="traders"',page)
        self.assertIn('profile-window',page)
        self.assertIn('spiel starten',page)
        self.assertNotIn('bereit melden',page)

    def test_flyer_keeps_daily_quiz_action_and_uses_shared_copy(self):
        page=self.clients[0][0].get('/').get_data(as_text=True)
        self.assertIn('data-game-slide="6"',page)
        self.assertIn('pc-games-flyer-copy',page)
        self.assertIn('data-carousel-next',page)
        self.assertNotIn('data-carousel-action',page)
        self.assertIn('action="/runde/starten"',page)

    def test_capacity_host_only_and_csrf(self):
        room=self.create()
        fourth=self.add_player(4);fifth=self.add_player(5)
        for client,token in self.clients[1:4]:
            self.assertEqual(client.post(room+'/beitreten',data={'csrf_token':token}).status_code,302)
        self.assertEqual(fifth[0].post(room+'/beitreten',data={'csrf_token':fifth[1]}).status_code,409)
        guest,token=self.clients[1]
        self.assertEqual(guest.post(room+'/starten',data={'csrf_token':token}).status_code,403)
        self.assertEqual(self.clients[0][0].post(room+'/starten').status_code,400)
        self.assertEqual(fifth[0].get(room+'/status').status_code,403)
        with patch('pc_games._service',return_value={'ok':True}) as service:
            result=self.clients[0][0].post(room+'/starten',data={'csrf_token':self.clients[0][1]})
            self.assertEqual(result.status_code,302)
            service.assert_called_once_with('/rooms/1/start',{'seats':[1,2,3,4]})

    def test_service_failure_does_not_start_and_reserved_seat_returns(self):
        room=self.create();host,ht=self.clients[0];guest,gt=self.clients[1]
        guest.post(room+'/beitreten',data={'csrf_token':gt})
        with patch('pc_games._service',side_effect=RuntimeError('Offline')):
            host.post(room+'/starten',data={'csrf_token':ht})
        self.assertEqual(host.get(room+'/status').get_json()['status'],'waiting')
        with patch('pc_games._service',return_value={'ok':True}):
            host.post(room+'/starten',data={'csrf_token':ht})
            guest.post(room+'/verlassen',data={'csrf_token':gt})
            self.assertEqual(guest.get(room+'/spiel').status_code,403)
            self.assertEqual(guest.post(room+'/sitzung',data={'csrf_token':gt}).status_code,403)
            self.assertIn('Dein Platz ist reserviert',guest.get(BASE).get_data(as_text=True))
            guest.post(room+'/beitreten',data={'csrf_token':gt})
        state=host.get(room+'/status').get_json()
        self.assertEqual(state['players'][1]['seat'],2)
        self.assertEqual(state['players'][1]['status'],'active')

    def test_ticket_is_signed_and_host_actions_are_guarded(self):
        room=self.create();host,ht=self.clients[0];guest,gt=self.clients[1]
        guest.post(room+'/beitreten',data={'csrf_token':gt})
        key=Path(self.tempdir.name)/'gateway.secret';key.write_text('local-test-key')
        self.app.config['TRADERS_SECRET_FILE']=str(key)
        with patch('pc_games._service',return_value={'ok':True}):
            host.post(room+'/starten',data={'csrf_token':ht})
            self.assertEqual(guest.post(room+'/aktion',data={'csrf_token':gt,'command':'restore'}).status_code,403)
            host.post(room+'/aktion',data={'csrf_token':ht,'command':'save'})
        self.assertEqual(host.get(room+'/status').get_json()['status'],'paused')
        token=guest.post(room+'/sitzung',data={'csrf_token':gt}).get_json()['token']
        body,sig=token.split('.')
        self.assertEqual(base64.urlsafe_b64decode(sig+'=='),hmac.new(b'local-test-key',body.encode(),hashlib.sha256).digest())
        claims=json.loads(base64.urlsafe_b64decode(body+'=='))
        self.assertEqual((claims['room'],claims['seat'],claims['host']),(1,2,False))
        self.assertEqual(host.get(room+'/spiel').status_code,200)

    def test_waiting_host_handoff_and_duplicate_create(self):
        room=self.create();host,ht=self.clients[0];guest,gt=self.clients[1]
        self.assertEqual(self.create(),room)
        guest.post(room+'/beitreten',data={'csrf_token':gt})
        host.post(room+'/verlassen',data={'csrf_token':ht})
        self.assertIn('spiel starten',guest.get(room).get_data(as_text=True))

    def test_pc_keyboard_reuses_same_controls_and_keeps_host_actions_private(self):
        room=self.create();host,ht=self.clients[0];guest,gt=self.clients[1]
        guest.post(room+'/beitreten',data={'csrf_token':gt})
        key=Path(self.tempdir.name)/'gateway.secret';key.write_text('local-test-key')
        self.app.config['TRADERS_SECRET_FILE']=str(key)
        with patch('pc_games._service',return_value={'ok':True}):
            host.post(room+'/starten',data={'csrf_token':ht})
        page=host.get(room+'/spiel').get_data(as_text=True)
        self.assertEqual(page.count('<canvas '),1)
        self.assertEqual(page.count('data-game-key='),9)
        self.assertIn('data-room-view',page)
        self.assertIn('data-pause-toggle',page)
        self.assertIn('type="module"',page)
        self.assertNotIn('traders-toolbar',page)
        guest_page=guest.get(room+'/spiel').get_data(as_text=True)
        self.assertNotIn('data-command=',guest_page)
        self.assertNotIn('data-system-open',guest_page)
        self.assertNotIn('data-pause-toggle',guest_page)
        self.assertEqual(guest_page.count('data-game-key='),9)

    def test_start_freezes_membership_before_gateway_start(self):
        from concurrent.futures import ThreadPoolExecutor
        room=self.create();host,ht=self.clients[0];guest,gt=self.clients[1]
        def service(path,data):
            with ThreadPoolExecutor(max_workers=1) as pool:
                status=pool.submit(lambda:guest.post(room+'/beitreten',data={'csrf_token':gt}).status_code).result(timeout=3)
            self.assertEqual(status,409)
            self.assertEqual(data,{'seats':[1]})
            return {'ok':True}
        with patch('pc_games._service',side_effect=service):
            self.assertEqual(host.post(room+'/starten',data={'csrf_token':ht}).status_code,302)

    def test_close_returns_to_overview_and_closes_the_lobby(self):
        room=self.create();host,ht=self.clients[0]
        with patch('pc_games._service',return_value={'ok':True}) as service:
            host.post(room+'/starten',data={'csrf_token':ht})
            result=host.post(room+'/aktion',data={'csrf_token':ht,'command':'close'})
            self.assertEqual(result.get_json()['redirect'],BASE)
            service.assert_called_with('/rooms/1/close',{})
        self.assertNotIn('data-overview-lobby="1"',host.get(BASE).get_data(as_text=True))
        self.assertIn('Diese Partie wurde geschlossen',host.get(room).get_data(as_text=True))

if __name__=='__main__':unittest.main()
