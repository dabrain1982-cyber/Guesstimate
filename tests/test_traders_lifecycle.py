"""Targeted lifecycle regressions; exclusively disposable application fixtures."""
from unittest.mock import patch
from test_pc_games import PcGamesTests, BASE


class TradersLifecycleTests(PcGamesTests):
    def test_waiting_lobby_closes_without_running_emulator_and_can_create_again(self):
        room = self.create()
        host, token = self.clients[0]
        self.assertIn('lobby beenden', host.get(room).get_data(as_text=True))
        with patch('pc_games._service', side_effect=RuntimeError('not running')):
            result = host.post(room+'/aktion', data={'csrf_token': token, 'command': 'close'})
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.get_json()['redirect'], BASE)
        self.assertEqual(host.get(room+'/status').get_json()['status'], 'closed')
        self.assertNotEqual(self.create(), room)

    def test_restart_retains_players_colors_and_away_reservations(self):
        room = self.create()
        host, ht = self.clients[0]
        guest, gt = self.clients[1]
        guest.post(room+'/beitreten', data={'csrf_token': gt})
        with patch('pc_games._service', return_value={'ok': True}):
            host.post(room+'/starten', data={'csrf_token': ht})
            guest.post(room+'/verlassen', data={'csrf_token': gt})
        before = host.get(room+'/status').get_json()['players']
        with patch('pc_games._service', return_value={'ok': True}) as service:
            response = host.post(room+'/aktion', data={'csrf_token': ht, 'command': 'restart'})
            service.assert_called_once_with('/rooms/1/reset', {})
        self.assertEqual(response.get_json()['redirect'], room)
        after = host.get(room+'/status').get_json()
        self.assertEqual(after['status'], 'waiting')
        self.assertEqual(after['players'], before)
        with self.app.app_context():
            self.assertIsNone(self.app.get_db().execute('SELECT started_at FROM pc_game_rooms WHERE id=1').fetchone()[0])
        self.assertIn('spiel starten', host.get(room).get_data(as_text=True))

    def test_restart_failure_preserves_current_game_and_cannot_restart_waiting(self):
        room = self.create()
        host, token = self.clients[0]
        self.assertEqual(host.post(room+'/aktion', data={'csrf_token': token, 'command': 'restart'}).status_code, 409)
        with patch('pc_games._service', return_value={'ok': True}):
            host.post(room+'/starten', data={'csrf_token': token})
        with patch('pc_games._service', side_effect=RuntimeError('save failed')):
            response = host.post(room+'/aktion', data={'csrf_token': token, 'command': 'restart'})
        self.assertEqual(response.status_code, 503)
        self.assertEqual(host.get(room+'/status').get_json()['status'], 'playing')

    def test_lifecycle_host_permission_csrf_and_closed_guard(self):
        room = self.create()
        host, ht = self.clients[0]
        guest, gt = self.clients[1]
        guest.post(room+'/beitreten', data={'csrf_token': gt})
        for command in ('restart', 'close'):
            self.assertEqual(guest.post(room+'/aktion', data={'csrf_token': gt, 'command': command}).status_code, 403)
            self.assertEqual(host.post(room+'/aktion', data={'command': command}).status_code, 400)
        self.assertNotIn('lobby beenden', guest.get(room).get_data(as_text=True))
        with patch('pc_games._service', return_value={'ok': True}):
            host.post(room+'/aktion', data={'csrf_token': ht, 'command': 'close'})
            self.assertEqual(host.post(room+'/aktion', data={'csrf_token': ht, 'command': 'close'}).status_code, 200)
            self.assertEqual(host.post(room+'/aktion', data={'csrf_token': ht, 'command': 'restart'}).status_code, 409)

    def test_close_during_start_cannot_resurrect_closed_lobby(self):
        room = self.create()
        host, ht = self.clients[0]
        def service(path, data):
            if path.endswith('/start'):
                response = host.post(room+'/aktion', data={'csrf_token': ht, 'command': 'close'})
                self.assertEqual(response.status_code, 200)
            return {'ok': True}
        with patch('pc_games._service', side_effect=service):
            host.post(room+'/starten', data={'csrf_token': ht})
        self.assertEqual(host.get(room+'/status').get_json()['status'], 'closed')
