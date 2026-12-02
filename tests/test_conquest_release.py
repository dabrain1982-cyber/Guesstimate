"""Exercise the actual production entry with isolated accounts and prefix URLs."""
from datetime import date
from pathlib import Path
import json
import runpy
import unittest
from unittest.mock import patch

import test_conquest as fixtures


class ProductionConquestTests(unittest.TestCase):
    setUp = fixtures.ConquestTests.setUp
    tearDown = fixtures.ConquestTests.tearDown
    create_lobby = fixtures.ConquestTests.create_lobby

    def test_public_entry_enables_bot_seats_without_developer_mode(self):
        with patch('app.app', self.app):
            runpy.run_path(str(Path(__file__).parents[1] / 'production_runtime.py'))
        self.assertFalse(self.app.config['LOCAL_DEVELOPMENT'])
        self.assertFalse(self.app.config['DEBUG'])
        self.assertTrue(self.app.config['CONQUEST_OFFLINE_BOTS'])
        self.assertEqual(self.app.config['PUBLIC_RELEASE'], '1.5')
        room = self.create_lobby()
        client, token = self.clients[0]
        base = f'/karten/welteroberung/{room}'
        for _ in range(5):
            self.assertEqual(client.post(base + '/bot-hinzufuegen', data={'csrf_token': token}).status_code, 302)
        prefix = {'X-Forwarded-Prefix': '/guesstimate'}
        html = client.get(base, headers=prefix).get_data(as_text=True)
        self.assertIn('6/6 Plätze belegt', html)
        self.assertIn('/guesstimate/static/conquest-lobby.css', html)
        self.assertNotIn('Entwicklertest', html)
        self.assertEqual(client.post(base + '/starten', data={'csrf_token': token}).status_code, 302)
        html = client.get(base, headers=prefix).get_data(as_text=True)
        self.assertIn('/guesstimate/karten/welteroberung/', html)
        self.assertIn('/computerzug', html)
        self.assertIn('/guesstimate/static/conquest/world.json', html)
        with self.app.app_context():
            self.assertEqual(self.app.get_db().execute('SELECT count(*) FROM users').fetchone()[0], 3)

    def test_profile_and_achievement_summary_use_conquest_name(self):
        client, _ = self.clients[0]
        for path in ('/profil', '/spieler/1', '/'):
            response = client.get(path)
            self.assertEqual(response.status_code, 200)
            html = response.get_data(as_text=True)
            self.assertIn('<h3>Conquest</h3>', html)
            self.assertNotIn('<h3>Risiko</h3>', html)

    def test_release_snapshot_binds_existing_questions_without_reset(self):
        from deploy.validate_release import validate_release
        self.assertEqual(validate_release(for_publication=True), [])
        root = Path(__file__).parents[1]
        release = json.loads((root / 'release.json').read_text(encoding='utf-8'))
        snapshot = json.loads((root / release['question_library']['manifest']).read_text(encoding='utf-8'))
        self.assertFalse(snapshot['new_question_import'])
        self.assertFalse(snapshot['reset_usage'])
        actual = {p.relative_to(root).as_posix() for p in (root / 'fragen').rglob('*.json')}
        self.assertEqual({e['path'] for e in snapshot['files']}, actual)
